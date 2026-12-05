import { useState } from 'react'
import { RoleDefinition, NightActionResult } from '../../../types'
import type { PlayerState } from '../../../../types'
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
} from '../../../../../components/items'
import { PlayerPickerList } from '../../../../../components/inputs'
import { hasActiveAbility, isMalfunctioning } from '../../../../effects'

import en from './i18n/en'

registerRoleTranslations('harpy', 'en', en)

/**
 * The Harpy's choice: `madId` must be mad that `targetId` is evil tomorrow.
 * A drunk or poisoned Harpy still wakes the player, but nothing happens if
 * they break the madness.
 */
export function createHarpyResult(
  harpy: PlayerState,
  madId: string,
  targetId: string,
): NightActionResult {
  const malfunctioning = isMalfunctioning(harpy)
  return {
    entries: [
      {
        type: 'night_action',
        message: [
          {
            type: 'i18n',
            key: 'roles.harpy.history.madeMad',
            params: { player: madId, target: targetId },
          },
        ],
        data: {
          roleId: 'harpy',
          playerId: harpy.id,
          action: 'madness',
          targetIds: [madId, targetId],
          madPlayerId: madId,
          targetId,
          ...(malfunctioning ? { malfunctioned: true } : {}),
        },
      },
    ],
    ...(!malfunctioning && {
      addEffects: {
        [madId]: [
          {
            type: 'harpy_mad',
            data: { harpyId: harpy.id, targetId },
            sourcePlayerId: harpy.id,
            expiresAt: 'end_of_day' as const,
          },
        ],
      },
    }),
  }
}

type Phase = 'step_list' | 'choose_players' | 'wake_player'

/**
 * Harpy — Minion.
 * "Each night, choose 2 players: tomorrow, the 1st player is mad that the
 * 2nd is evil, or one or both might die."
 *
 * The madness is a `harpy_mad` effect on the 1st player for the next day.
 * If the Storyteller rules it broken, a day action kills one or both.
 */
const definition: RoleDefinition = {
  id: 'harpy',
  team: 'minion',
  icon: 'bird',
  nightOrder: 13,
  firstNightOrder: 13,
  otherNightOrder: 13,
  chaos: 60,
  shouldWake: (_game, player) => hasActiveAbility(player),

  nightSteps: [
    {
      id: 'choose_players',
      icon: 'bird',
      getLabel: (t) => t.game.stepSelectPlayers,
      audience: 'player_choice',
    },
    {
      id: 'wake_player',
      icon: 'bird',
      getLabel: (t) => t.game.stepShowResult,
      audience: 'player_reveal',
    },
  ],

  RoleReveal: DefaultRoleReveal,

  NightAction: ({ state, player, onComplete }) => {
    const { t, language } = useI18n()
    const roleT = getRoleTranslations('harpy', language)
    const roleName = getRoleName('harpy', language)

    const [phase, setPhase] = useState<Phase>('step_list')
    const [selected, setSelected] = useState<string[]>([])
    const [chooseDone, setChooseDone] = useState(false)

    const madPlayer = state.players.find((p) => p.id === selected[0])
    const target = state.players.find((p) => p.id === selected[1])

    const steps: NightStep[] = [
      {
        id: 'choose_players',
        icon: 'bird',
        label: t.game.stepSelectPlayers,
        status: chooseDone ? 'done' : 'pending',
        audience: 'player_choice',
      },
      {
        id: 'wake_player',
        icon: 'bird',
        label: roleT.stepWakeMadPlayer,
        status: 'pending',
        audience: 'player_reveal',
      },
    ]

    const toggle = (id: string) =>
      setSelected((prev) =>
        prev.includes(id)
          ? prev.filter((x) => x !== id)
          : prev.length < 2
            ? [...prev, id]
            : prev,
      )

    if (phase === 'step_list') {
      return (
        <NightStepListLayout
          icon='bird'
          roleName={roleName}
          playerName={player.name}
          isEvil
          steps={steps}
          onSelectStep={(stepId) => setPhase(stepId as Phase)}
        />
      )
    }

    if (phase === 'choose_players') {
      return (
        <NarratorSetupLayout
          audience='player_choice'
          icon='bird'
          roleName={roleName}
          playerName={player.name}
          onShowToPlayer={() => {
            if (selected.length !== 2) return
            setChooseDone(true)
            setPhase('step_list')
          }}
          showToPlayerDisabled={selected.length !== 2}
          showToPlayerLabel={t.common.confirm}
        >
          <StepSection
            step={1}
            label={roleT.choosePlayers}
            count={{ current: selected.length, max: 2 }}
          >
            <PlayerPickerList
              players={state.players}
              selected={selected}
              onSelect={toggle}
              selectionCount={2}
              variant='red'
            />
          </StepSection>
          {madPlayer && target && (
            <p className='text-sm text-parchment-300 text-center mt-4'>
              {interpolate(roleT.choiceSummary, {
                player: madPlayer.name,
                target: target.name,
              })}
            </p>
          )}
        </NarratorSetupLayout>
      )
    }

    if (!madPlayer || !target) return null

    return (
      <PlayerFacingScreen playerName={madPlayer.name}>
        <TeamBackground teamId='minion'>
          <OracleCard
            icon='bird'
            teamId='minion'
            title={roleT.madnessTitle}
            subtitle={roleName}
          >
            <VisionReveal
              players={[target.name]}
              verdict={roleT.beMadThatEvil}
              verdictIcon='bird'
              teamId='minion'
            />
          </OracleCard>
          <HandbackCardLink
            onClick={() =>
              onComplete(createHarpyResult(player, madPlayer.id, target.id))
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
