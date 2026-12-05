import { useState, useMemo } from 'react'
import { RoleDefinition } from '../../../types'
import {
  useI18n,
  registerRoleTranslations,
  getRoleName,
  getRoleTranslations,
} from '../../../../i18n'
import { DefaultRoleReveal } from '../../../../../components/items/DefaultRoleReveal'
import {
  NightStepListLayout,
  PlayerFacingScreen,
  HandbackCardLink,
} from '../../../../../components/layouts'
import type { NightStep } from '../../../../../components/layouts'
import {
  MalfunctionConfigStep,
  OracleCard,
  NumberReveal,
  TeamBackground,
} from '../../../../../components/items'
import { GameState, PlayerState, isAlive } from '../../../../types'
import {
  perceive,
  getAmbiguousPlayers,
  canRegisterAsAlignment,
} from '../../../../pipeline'
import { isMalfunctioning } from '../../../../effects'

import en from './i18n/en'

registerRoleTranslations('oracle', 'en', en)

const getDeadPlayers = (state: GameState) =>
  state.players.filter((player) => !isAlive(player))

/** Count dead players who register as evil to the Oracle. */
export function countDeadEvil(state: GameState, observer: PlayerState): number {
  return getDeadPlayers(state).filter(
    (player) =>
      perceive(player, observer, 'alignment', state).alignment === 'evil',
  ).length
}

/**
 * Every legal Oracle total when some dead players may register as either
 * alignment (e.g. a dead Recluse or Spy).
 */
export function getPossibleDeadEvilRange(
  state: GameState,
  observer: PlayerState,
): { min: number; max: number } {
  let min = 0
  let max = 0
  for (const player of getDeadPlayers(state)) {
    const actual = perceive(player, observer, 'alignment', state).alignment
    const canBeEvil =
      actual === 'evil' || canRegisterAsAlignment(player, 'evil')
    const canBeGood =
      actual === 'good' || canRegisterAsAlignment(player, 'good')
    if (canBeEvil) max++
    if (canBeEvil && !canBeGood) min++
  }
  return { min, max }
}

type Phase =
  | 'step_list'
  | 'configure_perceptions'
  | 'configure_malfunction'
  | 'show_result'

/**
 * Oracle — Townsfolk.
 * "Each night*, you learn how many dead players are evil."
 */
const definition: RoleDefinition = {
  id: 'oracle',
  team: 'townsfolk',
  icon: 'telescope',
  nightOrder: 72,
  firstNightOrder: null,
  otherNightOrder: 72,
  chaos: 20,
  shouldWake: (_game, player) => isAlive(player),

  nightSteps: [
    {
      id: 'configure_malfunction',
      icon: 'flask',
      getLabel: (t) => t.game.stepConfigureMalfunction,
      condition: (_game, player) => isMalfunctioning(player),
      audience: 'narrator',
    },
    {
      id: 'configure_perceptions',
      icon: 'hatGlasses',
      getLabel: (t) => t.game.stepConfigurePerceptions,
      condition: (_game, player, state) =>
        !isMalfunctioning(player) &&
        getAmbiguousPlayers(getDeadPlayers(state), 'alignment').length > 0,
      audience: 'narrator',
    },
    {
      id: 'show_result',
      icon: 'telescope',
      getLabel: (t) => t.game.stepShowResult,
      audience: 'player_reveal',
    },
  ],

  RoleReveal: DefaultRoleReveal,

  NightAction: ({ state, player, onComplete }) => {
    const { t, language } = useI18n()
    const roleT = getRoleTranslations('oracle', language)
    const [phase, setPhase] = useState<Phase>('step_list')
    const [registrationValue, setRegistrationValue] = useState<number | null>(
      null,
    )
    const [malfunctionValue, setMalfunctionValue] = useState<number | null>(
      null,
    )

    const malfunctioning = isMalfunctioning(player)
    const needsPerceptionConfig = useMemo(
      () =>
        !malfunctioning &&
        getAmbiguousPlayers(getDeadPlayers(state), 'alignment').length > 0,
      [state, malfunctioning],
    )

    const calculated = useMemo(
      () => countDeadEvil(state, player),
      [state, player],
    )
    const registrationRange = useMemo(
      () => getPossibleDeadEvilRange(state, player),
      [state, player],
    )
    const displayed = malfunctionValue ?? registrationValue ?? calculated

    const steps: NightStep[] = useMemo(() => {
      const result: NightStep[] = []
      if (malfunctioning) {
        result.push({
          id: 'configure_malfunction',
          icon: 'flask',
          label: t.game.stepConfigureMalfunction,
          status: malfunctionValue !== null ? 'done' : 'pending',
          audience: 'narrator',
        })
      }
      if (needsPerceptionConfig) {
        result.push({
          id: 'configure_perceptions',
          icon: 'hatGlasses',
          label: t.game.stepConfigurePerceptions,
          status: registrationValue !== null ? 'done' : 'pending',
          audience: 'narrator',
        })
      }
      result.push({
        id: 'show_result',
        icon: 'telescope',
        label: t.game.stepShowResult,
        status: 'pending',
        audience: 'player_reveal',
      })
      return result
    }, [
      malfunctioning,
      needsPerceptionConfig,
      malfunctionValue,
      registrationValue,
      t,
    ])

    const handleComplete = () => {
      onComplete({
        entries: [
          {
            type: 'night_action',
            message: [
              {
                type: 'i18n',
                key: 'roles.oracle.history.sawDeadEvil',
                params: { player: player.id, count: displayed.toString() },
              },
            ],
            data: {
              roleId: 'oracle',
              playerId: player.id,
              action: 'count_dead_evil',
              deadEvil: displayed,
              ...(malfunctioning
                ? { malfunctioned: true, actualDeadEvil: calculated }
                : {}),
              ...(registrationValue !== null
                ? { registrationConfigured: true, actualDeadEvil: calculated }
                : {}),
            },
          },
        ],
      })
    }

    if (phase === 'step_list') {
      return (
        <NightStepListLayout
          icon='telescope'
          roleName={getRoleName('oracle', language)}
          playerName={player.name}
          steps={steps}
          onSelectStep={(stepId) => setPhase(stepId as Phase)}
        />
      )
    }

    if (
      phase === 'configure_malfunction' ||
      phase === 'configure_perceptions'
    ) {
      const isMalfunction = phase === 'configure_malfunction'
      return (
        <MalfunctionConfigStep
          type='number'
          roleIcon='telescope'
          roleName={getRoleName('oracle', language)}
          playerName={player.name}
          numberRange={
            isMalfunction
              ? { min: 0, max: getDeadPlayers(state).length }
              : registrationRange
          }
          reason={isMalfunction ? 'malfunction' : 'registration'}
          onComplete={(value: number) => {
            if (isMalfunction) setMalfunctionValue(value)
            else setRegistrationValue(value)
            setPhase('step_list')
          }}
        />
      )
    }

    const resultTeam = displayed > 0 ? 'minion' : 'townsfolk'
    return (
      <PlayerFacingScreen playerName={player.name}>
        <TeamBackground teamId={resultTeam}>
          <OracleCard
            icon='telescope'
            teamId={resultTeam}
            title={roleT.info}
            subtitle={getRoleName('oracle', language)}
          >
            <NumberReveal
              value={displayed}
              label={roleT.deadEvilCount}
              teamId={resultTeam}
            />
          </OracleCard>
          <HandbackCardLink
            onClick={handleComplete}
            isEvil={resultTeam !== 'townsfolk'}
          >
            {t.common.continue}
          </HandbackCardLink>
        </TeamBackground>
      </PlayerFacingScreen>
    )
  },
}

export default definition
