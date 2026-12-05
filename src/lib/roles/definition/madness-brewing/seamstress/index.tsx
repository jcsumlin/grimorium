import { useState, useMemo } from 'react'
import { RoleDefinition, NightActionResult } from '../../../types'
import { hasEffect, isAlive } from '../../../../types'
import {
  useI18n,
  interpolate,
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
import { GameState, PlayerState } from '../../../../types'
import { perceive, getAmbiguousPlayers } from '../../../../pipeline'
import { isMalfunctioning } from '../../../../effects'

import en from './i18n/en'

registerRoleTranslations('seamstress', 'en', en)

/** Whether two players register as the same alignment to the Seamstress. */
export function registerAsSameAlignment(
  state: GameState,
  observer: PlayerState,
  first: PlayerState,
  second: PlayerState,
): boolean {
  return (
    perceive(first, observer, 'alignment', state).alignment ===
    perceive(second, observer, 'alignment', state).alignment
  )
}

type Phase =
  | 'step_list'
  | 'select_players'
  | 'configure_perceptions'
  | 'configure_malfunction'
  | 'show_result'

/**
 * Seamstress — Townsfolk.
 * "Once per game, at night, choose 2 players (not yourself): you learn if
 * they are the same alignment."
 *
 * Wakes every night until the ability is used. The player may decline; the
 * ability is only spent once they choose. A spent ability is marked with
 * the `ability_spent` effect.
 */
const definition: RoleDefinition = {
  id: 'seamstress',
  team: 'townsfolk',
  icon: 'scissors',
  nightOrder: 75,
  firstNightOrder: 75,
  otherNightOrder: 74,
  chaos: 15,
  shouldWake: (_game, player) =>
    isAlive(player) && !hasEffect(player, 'ability_spent'),

  nightSteps: [
    {
      id: 'select_players',
      icon: 'users',
      getLabel: (t) => t.game.stepSelectPlayers,
      audience: 'player_choice',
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
      icon: 'scissors',
      getLabel: (t) => t.game.stepShowResult,
      audience: 'player_reveal',
    },
  ],

  RoleReveal: DefaultRoleReveal,

  NightAction: ({ state, player, onComplete }) => {
    const { t, language } = useI18n()
    const roleT = getRoleTranslations('seamstress', language)
    const roleName = getRoleName('seamstress', language)
    const malfunctioning = isMalfunctioning(player)

    const [phase, setPhase] = useState<Phase>('step_list')
    const [selectedPlayers, setSelectedPlayers] = useState<string[]>([])
    const [selectPlayersDone, setSelectPlayersDone] = useState(false)
    const [registrationValue, setRegistrationValue] = useState<boolean | null>(
      null,
    )
    const [malfunctionValue, setMalfunctionValue] = useState<boolean | null>(
      null,
    )

    const chosen = useMemo(
      () =>
        selectedPlayers
          .map((id) => state.players.find((p) => p.id === id))
          .filter((p): p is PlayerState => !!p),
      [selectedPlayers, state.players],
    )

    const needsPerceptionConfig =
      !malfunctioning &&
      selectPlayersDone &&
      getAmbiguousPlayers(chosen, 'alignment').length > 0

    const calculated =
      chosen.length === 2 &&
      registerAsSameAlignment(state, player, chosen[0], chosen[1])
    const result = malfunctionValue ?? registrationValue ?? calculated

    const steps: NightStep[] = useMemo(() => {
      const list: NightStep[] = [
        {
          id: 'select_players',
          icon: 'users',
          label: t.game.stepSelectPlayers,
          status: selectPlayersDone ? 'done' : 'pending',
          audience: 'player_choice',
        },
      ]
      if (needsPerceptionConfig) {
        list.push({
          id: 'configure_perceptions',
          icon: 'hatGlasses',
          label: t.game.stepConfigurePerceptions,
          status: registrationValue !== null ? 'done' : 'pending',
          audience: 'narrator',
        })
      }
      if (malfunctioning) {
        list.push({
          id: 'configure_malfunction',
          icon: 'flask',
          label: t.game.stepConfigureMalfunction,
          status: malfunctionValue !== null ? 'done' : 'pending',
          audience: 'narrator',
        })
      }
      list.push({
        id: 'show_result',
        icon: 'scissors',
        label: t.game.stepShowResult,
        status: 'pending',
        audience: 'player_reveal',
      })
      return list
    }, [
      selectPlayersDone,
      needsPerceptionConfig,
      registrationValue,
      malfunctioning,
      malfunctionValue,
      t,
    ])

    const handleTogglePlayer = (playerId: string) => {
      setSelectedPlayers((prev) =>
        prev.includes(playerId)
          ? prev.filter((id) => id !== playerId)
          : prev.length < 2
            ? [...prev, playerId]
            : prev,
      )
    }

    const handleDecline = () => {
      onComplete({
        entries: [
          {
            type: 'night_action',
            message: [
              {
                type: 'i18n',
                key: 'roles.seamstress.history.declined',
                params: { player: player.id },
              },
            ],
            data: {
              roleId: 'seamstress',
              playerId: player.id,
              action: 'declined',
            },
          },
        ],
      })
    }

    const handleComplete = () => {
      if (chosen.length !== 2) return
      const completeResult: NightActionResult = {
        entries: [
          {
            type: 'night_action',
            message: [
              {
                type: 'i18n',
                key: result
                  ? 'roles.seamstress.history.sameAlignment'
                  : 'roles.seamstress.history.differentAlignment',
                params: {
                  player: player.id,
                  player1: chosen[0].id,
                  player2: chosen[1].id,
                },
              },
            ],
            data: {
              roleId: 'seamstress',
              playerId: player.id,
              action: 'check',
              checkedPlayers: selectedPlayers,
              result: result ? 'same' : 'different',
              ...(malfunctioning
                ? {
                    malfunctioned: true,
                    actualResult: calculated ? 'same' : 'different',
                  }
                : {}),
              ...(registrationValue !== null
                ? { registrationConfigured: true }
                : {}),
            },
          },
        ],
        addEffects: {
          [player.id]: [
            {
              type: 'ability_spent',
              data: { roleId: 'seamstress' },
              expiresAt: 'never',
            },
          ],
        },
      }
      onComplete(completeResult)
    }

    if (phase === 'step_list') {
      return (
        <NightStepListLayout
          icon='scissors'
          roleName={roleName}
          playerName={player.name}
          steps={steps}
          onSelectStep={(stepId) => setPhase(stepId as Phase)}
        />
      )
    }

    if (phase === 'select_players') {
      return (
        <NarratorSetupLayout
          icon='scissors'
          roleName={roleName}
          audience='player_choice'
          playerName={player.name}
          onShowToPlayer={() => {
            if (selectedPlayers.length !== 2) return
            setSelectPlayersDone(true)
            setPhase('step_list')
          }}
          showToPlayerDisabled={selectedPlayers.length !== 2}
          showToPlayerLabel={t.common.confirm}
        >
          <StepSection
            step={1}
            label={interpolate(roleT.selectTwoPlayers, {
              player: player.name,
            })}
            count={{ current: selectedPlayers.length, max: 2 }}
          >
            <PlayerPickerList
              players={state.players.filter((p) => p.id !== player.id)}
              selected={selectedPlayers}
              onSelect={handleTogglePlayer}
              selectionCount={2}
              variant='blue'
            />
          </StepSection>

          <div className='mt-4 pt-4 border-t border-parchment-700/30 text-center'>
            <button
              type='button'
              onClick={handleDecline}
              className='text-sm text-parchment-400 hover:text-parchment-200 underline underline-offset-2'
            >
              {roleT.declineToUse}
            </button>
          </div>
        </NarratorSetupLayout>
      )
    }

    if (
      phase === 'configure_malfunction' ||
      phase === 'configure_perceptions'
    ) {
      const isMalfunction = phase === 'configure_malfunction'
      return (
        <MalfunctionConfigStep
          type='boolean'
          roleIcon='scissors'
          roleName={roleName}
          playerName={player.name}
          trueLabel={roleT.sameAlignmentOption}
          falseLabel={roleT.differentAlignmentOption}
          reason={isMalfunction ? 'malfunction' : 'registration'}
          onComplete={(value: boolean) => {
            if (isMalfunction) setMalfunctionValue(value)
            else setRegistrationValue(value)
            setPhase('step_list')
          }}
        />
      )
    }

    const resultTeam = result ? 'townsfolk' : 'minion'
    return (
      <PlayerFacingScreen playerName={player.name}>
        <TeamBackground teamId={resultTeam}>
          <OracleCard
            icon='scissors'
            teamId={resultTeam}
            title={roleT.info}
            subtitle={roleName}
          >
            <VisionReveal
              players={chosen.map((p) => p.name)}
              verdict={result ? roleT.sameAlignment : roleT.differentAlignment}
              verdictIcon={result ? 'check' : 'x'}
              teamId={resultTeam}
            />
          </OracleCard>
          <HandbackCardLink onClick={handleComplete} isEvil={!result}>
            {t.common.continue}
          </HandbackCardLink>
        </TeamBackground>
      </PlayerFacingScreen>
    )
  },
}

export default definition
