import { useState } from 'react'
import { RoleDefinition } from '../../../types'
import { isAlive } from '../../../../types'
import type { Game, GameState, PlayerState } from '../../../../types'
import type { TeamId } from '../../../../teams'
import {
  useI18n,
  registerRoleTranslations,
  getRoleName,
  getRoleTranslations,
  interpolate,
} from '../../../../i18n'
import { DefaultRoleReveal } from '../../../../../components/items/DefaultRoleReveal'
import {
  NarratorSetupLayout,
  NightStepListLayout,
  PlayerFacingScreen,
  HandbackCardLink,
} from '../../../../../components/layouts'
import type { NightStep } from '../../../../../components/layouts'
import {
  StepSection,
  OracleCard,
  VisionReveal,
  TeamBackground,
  AlertBox,
} from '../../../../../components/items'
import { PlayerPickerList } from '../../../../../components/inputs'
import { perceive, canRegisterAsTeam } from '../../../../pipeline'
import { isMalfunctioning } from '../../../../effects'

import en from './i18n/en'

registerRoleTranslations('balloonist', 'en', en)

const CHARACTER_TYPES: TeamId[] = ['townsfolk', 'outsider', 'minion', 'demon']

/** The player (and character type) this Balloonist was shown last. */
export function getLastBalloonistShown(
  game: Game,
  balloonistId: string,
): { playerId: string; team: TeamId } | null {
  for (let i = game.history.length - 1; i >= 0; i--) {
    const entry = game.history[i]
    if (
      entry.type === 'night_action' &&
      entry.data.roleId === 'balloonist' &&
      entry.data.playerId === balloonistId &&
      typeof entry.data.shownPlayerId === 'string'
    ) {
      return {
        playerId: entry.data.shownPlayerId,
        team: entry.data.shownTeam as TeamId,
      }
    }
  }
  return null
}

/** Character types a player can register as to the Balloonist. */
export function getPossibleCharacterTypes(
  state: GameState,
  balloonist: PlayerState,
  target: PlayerState,
): TeamId[] {
  const perceived = perceive(target, balloonist, 'team', state).team
  return CHARACTER_TYPES.filter(
    (team) => team === perceived || canRegisterAsTeam(target, team),
  )
}

/**
 * Players the Balloonist can be shown tonight: any player whose character
 * type can differ from the one shown last night. On the first night, or
 * while drunk or poisoned, any player can be shown.
 */
export function getBalloonistCandidates(
  state: GameState,
  balloonist: PlayerState,
  lastTeam: TeamId | null,
  malfunctioning = false,
): PlayerState[] {
  return state.players.filter(
    (p) =>
      p.id !== balloonist.id &&
      (malfunctioning ||
        lastTeam === null ||
        getPossibleCharacterTypes(state, balloonist, p).some(
          (team) => team !== lastTeam,
        )),
  )
}

/** The character type recorded for a shown player. */
export function getShownCharacterType(
  state: GameState,
  balloonist: PlayerState,
  target: PlayerState,
  lastTeam: TeamId | null,
): TeamId {
  const types = getPossibleCharacterTypes(state, balloonist, target)
  const perceived = perceive(target, balloonist, 'team', state).team
  if (perceived !== lastTeam) return perceived
  return types.find((team) => team !== lastTeam) ?? perceived
}

type Phase = 'step_list' | 'select_player' | 'show_result'

/**
 * Balloonist — Townsfolk.
 * "Each night, you learn a player of a different character type than last
 * night. [+0 or +1 Outsider]"
 *
 * The Storyteller picks the player. The previous player shown is
 * recorded in history so the next night's choices can be checked.
 */
const definition: RoleDefinition = {
  id: 'balloonist',
  team: 'townsfolk',
  icon: 'wind',
  nightOrder: 66,
  firstNightOrder: 66,
  otherNightOrder: 63,
  chaos: 20,
  optionalDistributionModifier: { outsider: 1, townsfolk: -1 },
  shouldWake: (_game, player) => isAlive(player),

  nightSteps: [
    {
      id: 'select_player',
      icon: 'users',
      getLabel: (t) => t.game.stepSelectPlayer,
      audience: 'narrator',
    },
    {
      id: 'show_result',
      icon: 'wind',
      getLabel: (t) => t.game.stepShowResult,
      audience: 'player_reveal',
    },
  ],

  RoleReveal: DefaultRoleReveal,

  NightAction: ({ game, state, player, onComplete }) => {
    const { t, language } = useI18n()
    const roleT = getRoleTranslations('balloonist', language)
    const roleName = getRoleName('balloonist', language)
    const malfunctioning = isMalfunctioning(player)

    const [phase, setPhase] = useState<Phase>('step_list')
    const [shownId, setShownId] = useState<string | null>(null)
    const [selectDone, setSelectDone] = useState(false)

    const last = getLastBalloonistShown(game, player.id)
    const lastPlayer = state.players.find((p) => p.id === last?.playerId)
    const shown = state.players.find((p) => p.id === shownId)

    const steps: NightStep[] = [
      {
        id: 'select_player',
        icon: 'users',
        label: t.game.stepSelectPlayer,
        status: selectDone ? 'done' : 'pending',
        audience: 'narrator',
      },
      {
        id: 'show_result',
        icon: 'wind',
        label: t.game.stepShowResult,
        status: 'pending',
        audience: 'player_reveal',
      },
    ]

    const handleComplete = () => {
      if (!shown) return
      const shownTeam = getShownCharacterType(
        state,
        player,
        shown,
        last?.team ?? null,
      )
      onComplete({
        entries: [
          {
            type: 'night_action',
            message: [
              {
                type: 'i18n',
                key: 'roles.balloonist.history.shownPlayer',
                params: { player: player.id, target: shown.id },
              },
            ],
            data: {
              roleId: 'balloonist',
              playerId: player.id,
              action: 'shown_player',
              shownPlayerId: shown.id,
              shownTeam,
              ...(malfunctioning ? { malfunctioned: true } : {}),
            },
          },
        ],
      })
    }

    if (phase === 'step_list') {
      return (
        <NightStepListLayout
          icon='wind'
          roleName={roleName}
          playerName={player.name}
          steps={steps}
          onSelectStep={(stepId) => setPhase(stepId as Phase)}
        />
      )
    }

    if (phase === 'select_player') {
      return (
        <NarratorSetupLayout
          audience='narrator'
          icon='wind'
          roleName={roleName}
          playerName={player.name}
          onShowToPlayer={() => {
            if (!shownId) return
            setSelectDone(true)
            setPhase('step_list')
          }}
          showToPlayerDisabled={!shownId}
          showToPlayerLabel={t.common.confirm}
        >
          {last && lastPlayer && (
            <AlertBox
              variant='info'
              message={interpolate(roleT.lastShown, {
                player: lastPlayer.name,
                type: t.teams[last.team].name,
              })}
            />
          )}
          <StepSection step={1} label={roleT.choosePlayer}>
            <PlayerPickerList
              players={getBalloonistCandidates(
                state,
                player,
                last?.team ?? null,
                malfunctioning,
              )}
              selected={shownId ? [shownId] : []}
              onSelect={(id) => setShownId((prev) => (prev === id ? null : id))}
              selectionCount={1}
              variant='blue'
            />
          </StepSection>
        </NarratorSetupLayout>
      )
    }

    return (
      <PlayerFacingScreen playerName={player.name}>
        <TeamBackground teamId='townsfolk'>
          <OracleCard
            icon='wind'
            teamId='townsfolk'
            title={roleT.info}
            subtitle={roleName}
          >
            <VisionReveal
              players={shown ? [shown.name] : []}
              verdict={roleT.differentType}
              verdictIcon='wind'
              teamId='townsfolk'
            />
          </OracleCard>
          <HandbackCardLink onClick={handleComplete} isEvil={false}>
            {t.common.continue}
          </HandbackCardLink>
        </TeamBackground>
      </PlayerFacingScreen>
    )
  },
}

export default definition
