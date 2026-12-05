import type { Game, PlayerState } from '../../lib/types'
import { getTrueRoleId, getTrueTeam } from '../../lib/roles'
import { getChoicesRevealedToDemon } from '../../lib/pipeline'
import { useI18n, getRoleName, interpolate } from '../../lib/i18n'
import { Icon } from '../atoms'

/**
 * Shown on a real Demon's night action: tonight's choices of players whose
 * choices the Demon learns (e.g. the Lunatic). Renders nothing otherwise.
 */
export function DemonLearnsChoicesNotice({
  game,
  demon,
}: {
  game: Game
  demon: PlayerState
}) {
  const { t, language } = useI18n()
  if (getTrueTeam(demon) !== 'demon') return null

  const state = game.history.at(-1)?.stateAfter
  const choices = getChoicesRevealedToDemon(game)
  if (!state || choices.length === 0) return null

  const nameOf = (id: string) =>
    state.players.find((p) => p.id === id)?.name ?? t.ui.unknown

  return (
    <div className='rounded-xl border border-red-500/30 bg-red-900/20 p-3 mb-4'>
      <div className='flex items-center gap-2 mb-1'>
        <Icon name='drama' size='md' className='text-red-300 flex-shrink-0' />
        <p className='text-sm text-red-200 font-medium'>
          {t.game.demonLearnsChoicesTitle}
        </p>
      </div>
      {choices.map((choice) => (
        <p key={choice.playerId} className='text-xs text-red-300/80 ml-7'>
          {interpolate(t.game.demonLearnsChoices, {
            player: nameOf(choice.playerId),
            role: getRoleName(
              getTrueRoleId(
                state.players.find((p) => p.id === choice.playerId)!,
              ),
              language,
            ),
            targets: choice.targetIds.map(nameOf).join(', '),
          })}
        </p>
      ))}
    </div>
  )
}
