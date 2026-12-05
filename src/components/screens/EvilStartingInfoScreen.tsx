import { useMemo, useState } from 'react'
import type { Game, GameState, PlayerState } from '../../lib/types'
import {
  getAllRoles,
  getRole,
  getTrueRoleId,
  getTrueTeam,
} from '../../lib/roles'
import { SCRIPTS, receivesEvilStartingInfo } from '../../lib/scripts'
import { getPlayersRevealedToDemon } from '../../lib/pipeline'
import { isGoodTeam } from '../../lib/teams'
import type { NightActionResult } from '../../lib/roles/types'
import {
  getRoleDescription,
  getRoleName,
  interpolate,
  useI18n,
} from '../../lib/i18n'
import { Icon } from '../atoms'
import { PlayerPickerList, RolePickerGrid } from '../inputs'
import { EvilTeamReveal, StepSection } from '../items'
import {
  HandbackButton,
  NarratorSetupLayout,
  NightActionLayout,
  PlayerFacingScreen,
} from '../layouts'

type Props = {
  game: Game
  state: GameState
  player: PlayerState
  kind: 'minion' | 'demon'
  onComplete: (result: NightActionResult) => void
}

export function getDemonBluffCandidates(game: Game, state: GameState) {
  const rolesInPlay = new Set(
    state.players.map((candidate) => {
      const actualRole = candidate.effects.find(
        (effect) => typeof effect.data?.actualRole === 'string',
      )?.data?.actualRole
      return typeof actualRole === 'string' ? actualRole : candidate.roleId
    }),
  )
  const scriptRoles = new Set(
    SCRIPTS[game.scriptId as keyof typeof SCRIPTS]?.roles ?? [],
  )

  return getAllRoles().filter(
    (role) =>
      scriptRoles.has(role.id) &&
      isGoodTeam(role.team) &&
      !rolesInPlay.has(role.id),
  )
}

/** Bluffs for a player who only believes they are the Demon: any good role. */
function getAnyGoodScriptRoles(game: Game) {
  const scriptRoles = new Set(
    SCRIPTS[game.scriptId as keyof typeof SCRIPTS]?.roles ?? [],
  )
  return getAllRoles().filter(
    (role) => scriptRoles.has(role.id) && isGoodTeam(role.team),
  )
}

export function EvilStartingInfoScreen({
  game,
  state,
  player,
  kind,
  onComplete,
}: Props) {
  const { t, language } = useI18n()
  // A Lunatic is woken as the Demon but gets made-up information.
  const isBeliever = kind === 'demon' && getTrueTeam(player) !== 'demon'
  // In 5–6 player games the real Demon only learns hidden players
  // (Lunatic, Marionette): no Minions, no bluffs.
  const smallGame = !receivesEvilStartingInfo(state.players.length)
  const needsBluffs = kind === 'demon' && !smallGame
  const revealedToDemon =
    kind === 'demon' && !isBeliever ? getPlayersRevealedToDemon(state) : []
  const minionCount = state.players.filter(
    (p) => getTrueTeam(p) === 'minion',
  ).length

  const [selectedBluffs, setSelectedBluffs] = useState<string[]>([])
  const [fakeMinions, setFakeMinions] = useState<string[]>([])
  const [readyToReveal, setReadyToReveal] = useState(!needsBluffs)

  const bluffOptions = useMemo(() => {
    return isBeliever
      ? getAnyGoodScriptRoles(game)
      : getDemonBluffCandidates(game, state)
  }, [game.scriptId, state.players, isBeliever])

  const toggleFakeMinion = (playerId: string) => {
    setFakeMinions((current) =>
      current.includes(playerId)
        ? current.filter((id) => id !== playerId)
        : current.length < minionCount
          ? [...current, playerId]
          : current,
    )
  }

  const finish = () => {
    onComplete({
      entries: [
        {
          type: 'starting_info',
          message: [
            {
              type: 'i18n',
              key: 'history.evilStartingInfoShown',
              params: { player: player.id },
            },
          ],
          data: {
            playerId: player.id,
            roleId: player.roleId,
            kind,
            ...(needsBluffs ? { bluffRoleIds: selectedBluffs } : {}),
            ...(isBeliever ? { fake: true, shownMinionIds: fakeMinions } : {}),
            ...(revealedToDemon.length > 0
              ? { revealedPlayerIds: revealedToDemon.map((p) => p.id) }
              : {}),
          },
        },
      ],
    })
  }

  const toggleBluff = (roleId: string) => {
    setSelectedBluffs((current) => {
      if (current.includes(roleId)) {
        return current.filter((id) => id !== roleId)
      }
      return current.length < 3 ? [...current, roleId] : current
    })
  }

  if (!readyToReveal) {
    return (
      <NarratorSetupLayout
        icon='flameKindling'
        roleName={
          isBeliever ? t.game.fakeDemonInfoTitle : t.game.demonStartingInfo
        }
        playerName={player.name}
        audience='narrator'
        onShowToPlayer={() => setReadyToReveal(true)}
        showToPlayerDisabled={
          selectedBluffs.length !== 3 ||
          (isBeliever && fakeMinions.length !== minionCount)
        }
      >
        <div className='text-center mb-4'>
          <h3 className='text-lg font-semibold text-amber-200'>
            {isBeliever ? t.game.fakeDemonInfoTitle : t.game.selectDemonBluffs}
          </h3>
          <p className='text-sm text-stone-400 mt-1'>
            {isBeliever
              ? interpolate(t.game.fakeDemonInfoDescription, {
                  player: player.name,
                })
              : t.game.selectDemonBluffsDescription}
          </p>
        </div>

        {isBeliever && minionCount > 0 && (
          <StepSection
            step={1}
            label={interpolate(t.game.selectFakeMinions, {
              count: minionCount,
            })}
            count={{ current: fakeMinions.length, max: minionCount }}
          >
            <PlayerPickerList
              players={state.players.filter((p) => p.id !== player.id)}
              selected={fakeMinions}
              onSelect={toggleFakeMinion}
              selectionCount={minionCount}
              variant='red'
            />
          </StepSection>
        )}

        <StepSection
          step={isBeliever && minionCount > 0 ? 2 : 1}
          label={t.game.stepSelectBluffs}
          count={{ current: selectedBluffs.length, max: 3 }}
        >
          <RolePickerGrid
            roles={bluffOptions}
            state={state}
            selected={selectedBluffs}
            onSelect={toggleBluff}
            selectionCount={3}
            colorMode='team'
          />
        </StepSection>
      </NarratorSetupLayout>
    )
  }

  const bluffRoles = selectedBluffs.map((id) => getRole(id)).filter(Boolean)

  return (
    <PlayerFacingScreen playerName={player.name}>
      <NightActionLayout
        player={player}
        title={
          kind === 'minion'
            ? t.game.minionStartingInfo
            : t.game.demonStartingInfo
        }
        description={
          kind === 'minion'
            ? t.game.minionStartingInfoDescription
            : t.game.demonStartingInfoDescription
        }
      >
        {!smallGame && (
          <div className='mb-6'>
            <EvilTeamReveal
              state={state}
              viewer={player}
              members={
                isBeliever
                  ? state.players
                      .filter((p) => fakeMinions.includes(p.id))
                      .map((p) => ({
                        playerId: p.id,
                        playerName: p.name,
                        team: 'minion' as const,
                      }))
                  : undefined
              }
            />
          </div>
        )}

        {revealedToDemon.length > 0 && (
          <div className='mb-6'>
            <p className='text-sm text-red-300 text-center font-medium mb-3'>
              {t.game.demonAlsoLearns}
            </p>
            <div className='space-y-2'>
              {revealedToDemon.map((revealed) => {
                const trueRole = getRole(getTrueRoleId(revealed))
                return (
                  <div
                    key={revealed.id}
                    className='p-3 rounded-lg flex items-center gap-3 bg-red-900/30 border border-red-700/40'
                  >
                    <Icon
                      name={trueRole?.icon ?? 'drama'}
                      size='md'
                      className='text-red-300'
                    />
                    <div>
                      <div className='text-parchment-100 font-medium'>
                        {revealed.name}
                      </div>
                      <div className='text-xs text-red-400/70'>
                        {getRoleName(getTrueRoleId(revealed), language)}
                      </div>
                    </div>
                  </div>
                )
              })}
            </div>
          </div>
        )}

        {needsBluffs && (
          <div className='mb-6'>
            <p className='text-sm text-indigo-300 text-center font-medium mb-3'>
              {t.game.theseAreYourBluffs}
            </p>
            <div className='grid grid-cols-1 gap-3'>
              {bluffRoles.map((role) =>
                role ? (
                  <div
                    key={role.id}
                    className='rounded-xl border-2 border-indigo-500/30 bg-gradient-to-b from-indigo-900/30 to-blue-900/20 p-4'
                  >
                    <div className='flex items-start gap-3'>
                      <div className='w-10 h-10 rounded-full bg-indigo-800/40 border border-indigo-500/30 flex items-center justify-center flex-shrink-0'>
                        <Icon
                          name={role.icon}
                          size='md'
                          className='text-indigo-300'
                        />
                      </div>
                      <div className='flex-1 min-w-0'>
                        <div className='text-parchment-100 font-tarot tracking-wider uppercase text-sm'>
                          {getRoleName(role.id, language)}
                        </div>
                        <p className='text-xs text-parchment-400 mt-1 leading-snug'>
                          {getRoleDescription(role.id, language)}
                        </p>
                      </div>
                    </div>
                  </div>
                ) : null,
              )}
            </div>
          </div>
        )}

        <HandbackButton onClick={finish} fullWidth size='lg' variant='evil'>
          <Icon name='check' size='md' className='mr-2' />
          {t.common.continue}
        </HandbackButton>
      </NightActionLayout>
    </PlayerFacingScreen>
  )
}
