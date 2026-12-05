import { useMemo, useState } from 'react'
import { RoleDefinition } from '../../../types'
import { isAlive } from '../../../../types'
import type { Game, GameState, PlayerState } from '../../../../types'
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
  VisionReveal,
  TeamBackground,
} from '../../../../../components/items'
import { perceive, getAmbiguousPlayers } from '../../../../pipeline'
import { isMalfunctioning } from '../../../../effects'

import en from './i18n/en'

registerRoleTranslations('town_crier', 'en', en)

/**
 * Players who nominated during the most recent day (the one before the
 * current night).
 */
export function getNominatorsOfLastDay(game: Game): string[] {
  let nightStart = game.history.length
  for (let i = game.history.length - 1; i >= 0; i--) {
    if (game.history[i].type === 'night_started') {
      nightStart = i
      break
    }
  }
  const ids: string[] = []
  for (let i = nightStart - 1; i >= 0; i--) {
    const entry = game.history[i]
    if (entry.type === 'day_started') break
    if (entry.type === 'nomination') {
      ids.unshift(entry.data.nominatorId as string)
    }
  }
  return [...new Set(ids)]
}

/** Whether any of these nominators registers as a Minion to the Town Crier. */
export function didMinionNominate(
  state: GameState,
  townCrier: PlayerState,
  nominatorIds: string[],
): boolean {
  return nominatorIds.some((id) => {
    const nominator = state.players.find((p) => p.id === id)
    return (
      !!nominator &&
      perceive(nominator, townCrier, 'team', state).team === 'minion'
    )
  })
}

type Phase =
  | 'step_list'
  | 'configure_perceptions'
  | 'configure_malfunction'
  | 'show_result'

/**
 * Town Crier — Townsfolk.
 * "Each night*, you learn if a Minion nominated today."
 */
const definition: RoleDefinition = {
  id: 'town_crier',
  team: 'townsfolk',
  icon: 'megaphone',
  nightOrder: 76,
  firstNightOrder: null,
  otherNightOrder: 76,
  chaos: 15,
  shouldWake: (game, player) =>
    isAlive(player) && (game.history.at(-1)?.stateAfter.round ?? 0) > 1,

  nightSteps: [
    {
      id: 'configure_perceptions',
      icon: 'hatGlasses',
      getLabel: (t) => t.game.stepConfigurePerceptions,
      condition: (game, player, state) =>
        !isMalfunctioning(player) &&
        getAmbiguousPlayers(
          state.players.filter((p) =>
            getNominatorsOfLastDay(game).includes(p.id),
          ),
          'team',
        ).length > 0,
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
      icon: 'megaphone',
      getLabel: (t) => t.game.stepShowResult,
      audience: 'player_reveal',
    },
  ],

  RoleReveal: DefaultRoleReveal,

  NightAction: ({ game, state, player, onComplete }) => {
    const { t, language } = useI18n()
    const roleT = getRoleTranslations('town_crier', language)
    const roleName = getRoleName('town_crier', language)
    const malfunctioning = isMalfunctioning(player)

    const [phase, setPhase] = useState<Phase>('step_list')
    const [registrationValue, setRegistrationValue] = useState<boolean | null>(
      null,
    )
    const [malfunctionValue, setMalfunctionValue] = useState<boolean | null>(
      null,
    )

    const nominatorIds = useMemo(() => getNominatorsOfLastDay(game), [game])
    const nominators = state.players.filter((p) => nominatorIds.includes(p.id))
    const needsPerceptionConfig =
      !malfunctioning && getAmbiguousPlayers(nominators, 'team').length > 0

    const calculated = didMinionNominate(state, player, nominatorIds)
    const result = malfunctionValue ?? registrationValue ?? calculated

    const steps: NightStep[] = [
      ...(needsPerceptionConfig
        ? [
            {
              id: 'configure_perceptions',
              icon: 'hatGlasses' as const,
              label: t.game.stepConfigurePerceptions,
              status: (registrationValue !== null
                ? 'done'
                : 'pending') as NightStep['status'],
              audience: 'narrator' as const,
            },
          ]
        : []),
      ...(malfunctioning
        ? [
            {
              id: 'configure_malfunction',
              icon: 'flask' as const,
              label: t.game.stepConfigureMalfunction,
              status: (malfunctionValue !== null
                ? 'done'
                : 'pending') as NightStep['status'],
              audience: 'narrator' as const,
            },
          ]
        : []),
      {
        id: 'show_result',
        icon: 'megaphone',
        label: t.game.stepShowResult,
        status: 'pending',
        audience: 'player_reveal',
      },
    ]

    const handleComplete = () => {
      onComplete({
        entries: [
          {
            type: 'night_action',
            message: [
              {
                type: 'i18n',
                key: result
                  ? 'roles.town_crier.history.minionNominated'
                  : 'roles.town_crier.history.noMinionNominated',
                params: { player: player.id },
              },
            ],
            data: {
              roleId: 'town_crier',
              playerId: player.id,
              action: 'check',
              nominatorIds,
              result,
              ...(malfunctioning
                ? { malfunctioned: true, actualResult: calculated }
                : {}),
              ...(registrationValue !== null
                ? { registrationConfigured: true }
                : {}),
            },
          },
        ],
      })
    }

    if (phase === 'step_list') {
      return (
        <NightStepListLayout
          icon='megaphone'
          roleName={roleName}
          playerName={player.name}
          steps={steps}
          onSelectStep={(stepId) => setPhase(stepId as Phase)}
        />
      )
    }

    if (
      phase === 'configure_perceptions' ||
      phase === 'configure_malfunction'
    ) {
      const isMalfunction = phase === 'configure_malfunction'
      return (
        <MalfunctionConfigStep
          type='boolean'
          roleIcon='megaphone'
          roleName={roleName}
          playerName={player.name}
          trueLabel={roleT.yesOption}
          falseLabel={roleT.noOption}
          reason={isMalfunction ? 'malfunction' : 'registration'}
          onComplete={(value: boolean) => {
            if (isMalfunction) setMalfunctionValue(value)
            else setRegistrationValue(value)
            setPhase('step_list')
          }}
        />
      )
    }

    const resultTeam = result ? 'minion' : 'townsfolk'
    return (
      <PlayerFacingScreen playerName={player.name}>
        <TeamBackground teamId={resultTeam}>
          <OracleCard
            icon='megaphone'
            teamId={resultTeam}
            title={roleT.info}
            subtitle={roleName}
          >
            <VisionReveal
              players={[]}
              verdict={result ? roleT.yes : roleT.no}
              verdictIcon={result ? 'check' : 'x'}
              teamId={resultTeam}
            />
          </OracleCard>
          <HandbackCardLink onClick={handleComplete} isEvil={result}>
            {t.common.continue}
          </HandbackCardLink>
        </TeamBackground>
      </PlayerFacingScreen>
    )
  },
}

export default definition
