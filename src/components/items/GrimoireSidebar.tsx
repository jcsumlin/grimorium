import { useMemo } from 'react'
import { GameState, PlayerState, hasEffect } from '../../lib/types'
import { getEndgameStatus } from '../../lib/endgame'
import { getRole } from '../../lib/roles'
import { getTeam } from '../../lib/teams'
import { useI18n, getRoleName, interpolate } from '../../lib/i18n'
import { Icon, IconName } from '../atoms'
import { Grimoire } from './Grimoire'
import { PlayerRoleIcon, filterVisibleEffects } from './PlayerRoleIcon'
import { getEffect } from '../../lib/effects'
import { cn } from '../../lib/utils'

type Props = {
  state: GameState
  onPlayerSelect: (player: PlayerState) => void
  onOpenHistory: () => void
  onCollapse: () => void
  /** Extra controls rendered in the header (e.g. script QR button). */
  headerExtra?: React.ReactNode
}

/**
 * Desktop-only "left page" of the open grimoire: a town-square seating
 * chart of every player plus the detailed player list. Storyteller-only —
 * GameScreen never renders it while a player-facing screen is shown.
 */
export function GrimoireSidebar({
  state,
  onPlayerSelect,
  onOpenHistory,
  onCollapse,
  headerExtra,
}: Props) {
  const { t } = useI18n()

  return (
    <div className='h-full flex flex-col grimoire-page border-r border-mystic-gold/15'>
      {/* Header */}
      <div className='flex items-center gap-2 px-5 pt-5 pb-3'>
        <Icon name='bookUser' size='md' className='text-mystic-gold' />
        <h2 className='font-tarot text-base text-parchment-100 tracking-widest-xl uppercase flex-1'>
          {t.game.grimoire}
        </h2>
        {headerExtra}
        <SidebarIconButton
          icon='history'
          label={t.common.history}
          onClick={onOpenHistory}
        />
        <SidebarIconButton
          icon='panelLeftClose'
          label={t.ui.hideGrimoire}
          onClick={onCollapse}
        />
      </div>

      <div className='flex-1 overflow-y-auto px-4 pb-6 scrollbar-thin'>
        <TownSquare state={state} onPlayerSelect={onPlayerSelect} />

        <div className='flex items-center gap-3 my-4 px-1'>
          <div className='h-px flex-1 bg-gradient-to-r from-transparent to-mystic-gold/30' />
          <span className='font-tarot text-[10px] tracking-widest-xl uppercase text-mystic-gold/70'>
            {t.ui.townSquare}
          </span>
          <div className='h-px flex-1 bg-gradient-to-l from-transparent to-mystic-gold/30' />
        </div>

        <div className='rounded-xl border border-white/5 bg-black/20'>
          <Grimoire state={state} compact onPlayerSelect={onPlayerSelect} />
        </div>
      </div>
    </div>
  )
}

function SidebarIconButton({
  icon,
  label,
  onClick,
}: {
  icon: IconName
  label: string
  onClick: () => void
}) {
  return (
    <button
      onClick={onClick}
      title={label}
      aria-label={label}
      className='w-9 h-9 rounded-full flex items-center justify-center text-parchment-400 hover:text-mystic-gold hover:bg-mystic-gold/10 transition-colors'
    >
      <Icon name={icon} size='md' />
    </button>
  )
}

// =============================================================================
// Town Square — players seated in a circle, clockwise from the top
// =============================================================================

function TownSquare({
  state,
  onPlayerSelect,
}: {
  state: GameState
  onPlayerSelect: (player: PlayerState) => void
}) {
  const { t } = useI18n()
  const status = useMemo(() => getEndgameStatus(state), [state])
  const count = state.players.length

  // Tokens shrink a little for big games so the ring never overlaps.
  const tokenSize = count > 15 ? 'sm' : 'md'
  // Radius as % of the square container.
  const radius = 40

  const phaseLabel =
    state.phase === 'night'
      ? `${t.game.night} ${state.round}`
      : state.phase === 'day'
        ? `${t.game.day} ${state.round}`
        : t.ui.phaseSetup
  const phaseIcon: IconName =
    state.phase === 'night' ? 'moon' : state.phase === 'setup' ? 'scrollText' : 'sun'

  return (
    <div className='relative aspect-square w-full max-w-[360px] mx-auto'>
      {/* Decorative rings */}
      <div className='absolute inset-[9%] rounded-full border border-mystic-gold/15' />
      <div className='absolute inset-[24%] rounded-full border border-dashed border-mystic-gold/10' />
      <div className='absolute inset-[30%] rounded-full bg-[radial-gradient(circle,rgba(212,175,55,0.08),transparent_70%)]' />

      {/* Centre: phase + alive counts */}
      <div className='absolute inset-0 flex flex-col items-center justify-center pointer-events-none'>
        <Icon
          name={phaseIcon}
          size='lg'
          className={
            state.phase === 'night' ? 'text-indigo-300' : 'text-amber-400'
          }
        />
        <div className='font-tarot text-sm tracking-widest-xl uppercase text-parchment-100 mt-1'>
          {phaseLabel}
        </div>
        <div className='text-[11px] text-parchment-400 mt-0.5 tabular-nums'>
          {interpolate(t.ui.aliveOfTotal, {
            alive: status.alive,
            total: count,
          })}
        </div>
        {state.phase !== 'setup' && (
          <div className='flex items-center gap-2 mt-1.5 text-[11px] tabular-nums'>
            <span className='text-sky-300'>{status.aliveGood}</span>
            <span className='text-parchment-500'>·</span>
            <span className='text-red-400'>{status.aliveEvil}</span>
          </div>
        )}
      </div>

      {state.players.map((player, i) => {
        const angle = (i / count) * 2 * Math.PI - Math.PI / 2
        const left = 50 + radius * Math.cos(angle)
        const top = 50 + radius * Math.sin(angle)
        return (
          <div
            key={player.id}
            className='absolute -translate-x-1/2 -translate-y-1/2'
            style={{ left: `${left}%`, top: `${top}%` }}
          >
            <SeatToken
              player={player}
              size={tokenSize}
              onClick={() => onPlayerSelect(player)}
            />
          </div>
        )
      })}
    </div>
  )
}

function SeatToken({
  player,
  size,
  onClick,
}: {
  player: PlayerState
  size: 'sm' | 'md'
  onClick: () => void
}) {
  const { language } = useI18n()
  const role = getRole(player.roleId)
  const team = role ? getTeam(role.team) : null
  const isDead = hasEffect(player, 'dead')
  const effects = filterVisibleEffects(player.effects)

  return (
    <button
      onClick={onClick}
      title={`${player.name} — ${getRoleName(player.roleId, language)}`}
      className={cn(
        'group flex flex-col items-center gap-0.5 w-16 rounded-lg p-0.5',
        'transition-transform hover:scale-110 focus-visible:outline focus-visible:outline-1 focus-visible:outline-mystic-gold',
        isDead && 'opacity-55',
      )}
    >
      <div className='relative'>
        <div
          className={cn(
            'rounded-full transition-shadow',
            team?.isEvil
              ? 'group-hover:shadow-[0_0_12px_rgba(220,38,38,0.5)]'
              : 'group-hover:shadow-[0_0_12px_rgba(212,175,55,0.45)]',
          )}
        >
          <PlayerRoleIcon player={player} size={size} />
        </div>
        {effects.length > 0 && (
          <div className='absolute -top-1 -right-2 flex -space-x-1'>
            {effects.slice(0, 3).map((e) => {
              const def = getEffect(e.type)
              return (
                <span
                  key={e.id}
                  className='w-4 h-4 rounded-full bg-grimoire-darker border border-mystic-gold/40 flex items-center justify-center'
                >
                  <Icon
                    name={(def?.icon ?? 'sparkles') as IconName}
                    size='xs'
                    className='text-mystic-gold'
                  />
                </span>
              )
            })}
          </div>
        )}
      </div>
      <span
        className={cn(
          'text-[10px] leading-tight max-w-full truncate',
          isDead ? 'text-parchment-500 line-through' : 'text-parchment-200',
        )}
      >
        {player.name}
      </span>
    </button>
  )
}
