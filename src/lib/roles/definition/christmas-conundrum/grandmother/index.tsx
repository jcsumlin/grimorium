import { useState } from 'react'
import { RoleDefinition } from '../../../types'
import { isAlive } from '../../../../types'
import type { GameState, PlayerState } from '../../../../types'
import { getRole, getTrueTeam } from '../../../index'
import { isGoodTeam } from '../../../../teams'
import {
  useI18n,
  registerRoleTranslations,
  getRoleName,
  getRoleTranslations,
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
  MalfunctionConfigStep,
  OracleCard,
  VisionReveal,
  TeamBackground,
} from '../../../../../components/items'
import { PlayerPickerList } from '../../../../../components/inputs'
import { perceive } from '../../../../pipeline'
import { isMalfunctioning } from '../../../../effects'

import en from './i18n/en'

registerRoleTranslations('grandmother', 'en', en)

/**
 * Players who can be the Grandchild: any good player other than the
 * Grandmother. When she is drunk or poisoned, anyone can be shown.
 */
export function getGrandchildCandidates(
  state: GameState,
  grandmother: PlayerState,
  malfunctioning = false,
): PlayerState[] {
  return state.players.filter((p) => {
    if (p.id === grandmother.id) return false
    if (malfunctioning) return true
    const team = getTrueTeam(p)
    return !!team && isGoodTeam(team)
  })
}

/** The character the Grandmother learns for her Grandchild. */
export function getGrandchildShownRole(
  state: GameState,
  grandmother: PlayerState,
  grandchild: PlayerState,
): string {
  return perceive(grandchild, grandmother, 'role', state).roleId
}

type Phase =
  | 'step_list'
  | 'select_grandchild'
  | 'configure_malfunction'
  | 'show_result'

/**
 * Grandmother — Townsfolk.
 * "You start knowing a good player & their character. If the Demon kills
 * them, you die too."
 *
 * The first-night action marks the Grandchild (sourced from the
 * Grandmother). Dying with them is handled by the `grandmother` effect.
 */
const definition: RoleDefinition = {
  id: 'grandmother',
  team: 'townsfolk',
  icon: 'armchair',
  nightOrder: 45,
  firstNightOrder: 45,
  otherNightOrder: null,
  chaos: 25,
  initialEffects: [{ type: 'grandmother', expiresAt: 'never' }],
  shouldWake: (game, player) =>
    isAlive(player) && game.history.at(-1)?.stateAfter.round === 1,

  nightSteps: [
    {
      id: 'select_grandchild',
      icon: 'baby',
      getLabel: (t) => t.game.stepSelectPlayer,
      audience: 'narrator',
    },
    {
      id: 'configure_malfunction',
      icon: 'flask',
      getLabel: (t) => t.game.stepConfigureMalfunction,
      condition: (_game, player) => isMalfunctioning(player),
      audience: 'narrator',
    },
    {
      id: 'show_result',
      icon: 'armchair',
      getLabel: (t) => t.game.stepShowResult,
      audience: 'player_reveal',
    },
  ],

  RoleReveal: DefaultRoleReveal,

  NightAction: ({ game, state, player, onComplete }) => {
    const { t, language } = useI18n()
    const roleT = getRoleTranslations('grandmother', language)
    const roleName = getRoleName('grandmother', language)
    const malfunctioning = isMalfunctioning(player)

    const [phase, setPhase] = useState<Phase>('step_list')
    const [grandchildId, setGrandchildId] = useState<string | null>(null)
    const [selectDone, setSelectDone] = useState(false)
    const [fakeRoleId, setFakeRoleId] = useState<string | null>(null)

    const grandchild = state.players.find((p) => p.id === grandchildId)
    const actualShownRole = grandchild
      ? getGrandchildShownRole(state, player, grandchild)
      : null
    const shownRoleId = fakeRoleId ?? actualShownRole
    const shownRole = shownRoleId ? getRole(shownRoleId) : undefined

    const steps: NightStep[] = [
      {
        id: 'select_grandchild',
        icon: 'baby',
        label: roleT.stepChooseGrandchild,
        status: selectDone ? 'done' : 'pending',
        audience: 'narrator',
      },
      ...(malfunctioning
        ? [
            {
              id: 'configure_malfunction',
              icon: 'flask' as const,
              label: t.game.stepConfigureMalfunction,
              status: (fakeRoleId ? 'done' : 'pending') as NightStep['status'],
              audience: 'narrator' as const,
            },
          ]
        : []),
      {
        id: 'show_result',
        icon: 'armchair',
        label: t.game.stepShowResult,
        status: 'pending',
        audience: 'player_reveal',
      },
    ]

    const handleComplete = () => {
      if (!grandchild || !shownRoleId) return
      onComplete({
        entries: [
          {
            type: 'night_action',
            message: [
              {
                type: 'i18n',
                key: 'roles.grandmother.history.learnedGrandchild',
                params: {
                  player: player.id,
                  target: grandchild.id,
                  role: shownRoleId,
                },
              },
            ],
            data: {
              roleId: 'grandmother',
              playerId: player.id,
              action: 'learned_grandchild',
              targetId: grandchild.id,
              shownRoleId,
              ...(malfunctioning
                ? { malfunctioned: true, actualRoleId: actualShownRole }
                : {}),
            },
          },
        ],
        addEffects: {
          [grandchild.id]: [
            {
              type: 'grandchild',
              sourcePlayerId: player.id,
              expiresAt: 'never',
            },
          ],
        },
      })
    }

    if (phase === 'step_list') {
      return (
        <NightStepListLayout
          icon='armchair'
          roleName={roleName}
          playerName={player.name}
          steps={steps}
          onSelectStep={(stepId) => setPhase(stepId as Phase)}
        />
      )
    }

    if (phase === 'select_grandchild') {
      return (
        <NarratorSetupLayout
          audience='narrator'
          icon='armchair'
          roleName={roleName}
          playerName={player.name}
          onShowToPlayer={() => {
            if (!grandchildId) return
            setSelectDone(true)
            setPhase('step_list')
          }}
          showToPlayerDisabled={!grandchildId}
          showToPlayerLabel={t.common.confirm}
        >
          <StepSection step={1} label={roleT.chooseGrandchild}>
            <PlayerPickerList
              players={getGrandchildCandidates(state, player, malfunctioning)}
              selected={grandchildId ? [grandchildId] : []}
              onSelect={(id) =>
                setGrandchildId((prev) => (prev === id ? null : id))
              }
              selectionCount={1}
              variant='blue'
            />
          </StepSection>
        </NarratorSetupLayout>
      )
    }

    if (phase === 'configure_malfunction') {
      return (
        <MalfunctionConfigStep
          type='role'
          roleIcon='armchair'
          roleName={roleName}
          playerName={player.name}
          state={state}
          scriptId={game.scriptId}
          onComplete={(roleId: string) => {
            setFakeRoleId(roleId)
            setPhase('step_list')
          }}
        />
      )
    }

    return (
      <PlayerFacingScreen playerName={player.name}>
        <TeamBackground teamId='townsfolk'>
          <OracleCard
            icon='armchair'
            teamId='townsfolk'
            title={roleT.info}
            subtitle={roleName}
          >
            <VisionReveal
              players={grandchild ? [grandchild.name] : []}
              verdict={
                shownRoleId
                  ? getRoleName(shownRoleId, language)
                  : t.ui.unknownRole
              }
              verdictIcon={shownRole?.icon ?? 'baby'}
              teamId={shownRole?.team ?? 'townsfolk'}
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
