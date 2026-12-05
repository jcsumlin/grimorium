import { useMemo, useState } from 'react'
import { RoleDefinition, NightActionResult } from '../../../types'
import type { PlayerState } from '../../../../types'
import { getRole, getScriptRoles } from '../../../index'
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
  OracleCard,
  VisionReveal,
  TeamBackground,
} from '../../../../../components/items'
import {
  PlayerPickerList,
  RolePickerGrid,
} from '../../../../../components/inputs'
import { hasActiveAbility, isMalfunctioning } from '../../../../effects'

import en from './i18n/en'

registerRoleTranslations('cerenovus', 'en', en)

/**
 * The Cerenovus' choice: `targetId` must be mad that they are `roleId`
 * tomorrow. A drunk or poisoned Cerenovus still wakes the player, but they
 * cannot be executed for breaking the madness.
 */
export function createCerenovusResult(
  cerenovus: PlayerState,
  targetId: string,
  roleId: string,
): NightActionResult {
  const malfunctioning = isMalfunctioning(cerenovus)
  return {
    entries: [
      {
        type: 'night_action',
        message: [
          {
            type: 'i18n',
            key: 'roles.cerenovus.history.madeMad',
            params: { player: targetId, role: roleId },
          },
        ],
        data: {
          roleId: 'cerenovus',
          playerId: cerenovus.id,
          action: 'madness',
          targetId,
          madAsRoleId: roleId,
          ...(malfunctioning ? { malfunctioned: true } : {}),
        },
      },
    ],
    ...(!malfunctioning && {
      addEffects: {
        [targetId]: [
          {
            type: 'cerenovus_mad',
            data: { cerenovusId: cerenovus.id, roleId },
            sourcePlayerId: cerenovus.id,
            expiresAt: 'end_of_day' as const,
          },
        ],
      },
    }),
  }
}

type Phase = 'step_list' | 'choose' | 'wake_player'

/**
 * Cerenovus — Minion.
 * "Each night, choose a player & a good character: they are "mad" they
 * are this character tomorrow, or might be executed."
 */
const definition: RoleDefinition = {
  id: 'cerenovus',
  team: 'minion',
  icon: 'brain',
  nightOrder: 12,
  firstNightOrder: 12,
  otherNightOrder: 12,
  chaos: 55,
  shouldWake: (_game, player) => hasActiveAbility(player),

  nightSteps: [
    {
      id: 'choose',
      icon: 'brain',
      getLabel: (t) => t.game.stepChooseTarget,
      audience: 'player_choice',
    },
    {
      id: 'wake_player',
      icon: 'brain',
      getLabel: (t) => t.game.stepShowResult,
      audience: 'player_reveal',
    },
  ],

  RoleReveal: DefaultRoleReveal,

  NightAction: ({ game, state, player, onComplete }) => {
    const { t, language } = useI18n()
    const roleT = getRoleTranslations('cerenovus', language)
    const roleName = getRoleName('cerenovus', language)

    const [phase, setPhase] = useState<Phase>('step_list')
    const [targetId, setTargetId] = useState<string | null>(null)
    const [roleId, setRoleId] = useState<string | null>(null)
    const [chooseDone, setChooseDone] = useState(false)

    const goodRoles = useMemo(
      () => getScriptRoles(game.scriptId).filter((r) => isGoodTeam(r.team)),
      [game.scriptId],
    )
    const target = state.players.find((p) => p.id === targetId)
    const madRole = roleId ? getRole(roleId) : undefined

    const steps: NightStep[] = [
      {
        id: 'choose',
        icon: 'brain',
        label: t.game.stepChooseTarget,
        status: chooseDone ? 'done' : 'pending',
        audience: 'player_choice',
      },
      {
        id: 'wake_player',
        icon: 'brain',
        label: roleT.stepWakePlayer,
        status: 'pending',
        audience: 'player_reveal',
      },
    ]

    if (phase === 'step_list') {
      return (
        <NightStepListLayout
          icon='brain'
          roleName={roleName}
          playerName={player.name}
          isEvil
          steps={steps}
          onSelectStep={(stepId) => setPhase(stepId as Phase)}
        />
      )
    }

    if (phase === 'choose') {
      return (
        <NarratorSetupLayout
          audience='player_choice'
          icon='brain'
          roleName={roleName}
          playerName={player.name}
          onShowToPlayer={() => {
            if (!targetId || !roleId) return
            setChooseDone(true)
            setPhase('step_list')
          }}
          showToPlayerDisabled={!targetId || !roleId}
          showToPlayerLabel={t.common.confirm}
        >
          <StepSection step={1} label={roleT.choosePlayer}>
            <PlayerPickerList
              players={state.players}
              selected={targetId ? [targetId] : []}
              onSelect={(id) =>
                setTargetId((prev) => (prev === id ? null : id))
              }
              selectionCount={1}
              variant='red'
            />
          </StepSection>
          <StepSection step={2} label={roleT.chooseCharacter}>
            <RolePickerGrid
              roles={goodRoles}
              state={state}
              selected={roleId ? [roleId] : []}
              onSelect={setRoleId}
              selectionCount={1}
              colorMode='team'
            />
          </StepSection>
        </NarratorSetupLayout>
      )
    }

    if (!target || !roleId) return null

    return (
      <PlayerFacingScreen playerName={target.name}>
        <TeamBackground teamId='minion'>
          <OracleCard
            icon='brain'
            teamId='minion'
            title={roleT.madnessTitle}
            subtitle={roleName}
          >
            <VisionReveal
              players={[getRoleName(roleId, language)]}
              verdict={roleT.beMadThatYouAre}
              verdictIcon={madRole?.icon ?? 'brain'}
              teamId='minion'
            />
          </OracleCard>
          <HandbackCardLink
            onClick={() =>
              onComplete(createCerenovusResult(player, target.id, roleId))
            }
            isEvil
          >
            {t.common.continue}
          </HandbackCardLink>
        </TeamBackground>
      </PlayerFacingScreen>
    )
  },
}

export default definition
