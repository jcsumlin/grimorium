import { useState, useMemo } from 'react'
import { RoleDefinition } from '../../../types'
import { isAlive } from '../../../../types'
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
  AlertBox,
  OracleCard,
  VisionReveal,
  TeamBackground,
} from '../../../../../components/items'
import { PlayerPickerList } from '../../../../../components/inputs'
import { Icon } from '../../../../../components/atoms'
import { GameState, PlayerState } from '../../../../types'
import { perceive, canRegisterAsAlignment } from '../../../../pipeline'
import { isMalfunctioning } from '../../../../effects'

import en from './i18n/en'

registerRoleTranslations('noble', 'en', en)

/** Whether a player can register as evil / good to the Noble. */
function getPossibleAlignments(
  target: PlayerState,
  observer: PlayerState,
  state: GameState,
) {
  const actual = perceive(target, observer, 'alignment', state).alignment
  return {
    canBeEvil: actual === 'evil' || canRegisterAsAlignment(target, 'evil'),
    canBeGood: actual === 'good' || canRegisterAsAlignment(target, 'good'),
  }
}

/**
 * Whether 3 players are a legal Noble result: exactly 1 of them can
 * register as evil, allowing for misregistration (Recluse, Spy).
 */
export function isValidNobleSelection(
  players: PlayerState[],
  observer: PlayerState,
  state: GameState,
): boolean {
  if (players.length !== 3) return false
  let mustBeEvil = 0
  let mayBeEvil = 0
  for (const player of players) {
    const { canBeEvil, canBeGood } = getPossibleAlignments(
      player,
      observer,
      state,
    )
    if (canBeEvil && !canBeGood) mustBeEvil++
    if (canBeEvil) mayBeEvil++
  }
  return mustBeEvil <= 1 && mayBeEvil >= 1
}

type Phase = 'step_list' | 'select_players' | 'show_result'

/**
 * Noble — Townsfolk.
 * "You start knowing 3 players, 1 and only 1 of which is evil."
 */
const definition: RoleDefinition = {
  id: 'noble',
  team: 'townsfolk',
  icon: 'gem',
  nightOrder: 85,
  firstNightOrder: 85,
  otherNightOrder: null,
  chaos: 15,
  shouldWake: (game, player) =>
    isAlive(player) && game.history.at(-1)?.stateAfter.round === 1,

  nightSteps: [
    {
      id: 'select_players',
      icon: 'gem',
      getLabel: (t) => t.game.stepSelectPlayers,
      audience: 'narrator',
    },
    {
      id: 'show_result',
      icon: 'gem',
      getLabel: (t) => t.game.stepShowResult,
      audience: 'player_reveal',
    },
  ],

  RoleReveal: DefaultRoleReveal,

  NightAction: ({ state, player, onComplete }) => {
    const { t, language } = useI18n()
    const roleT = getRoleTranslations('noble', language)
    const roleName = getRoleName('noble', language)
    const malfunctioning = isMalfunctioning(player)

    const [phase, setPhase] = useState<Phase>('step_list')
    const [selectedPlayers, setSelectedPlayers] = useState<string[]>([])
    const [selectPlayersDone, setSelectPlayersDone] = useState(false)

    const candidates = state.players.filter((p) => p.id !== player.id)
    const chosen = useMemo(
      () =>
        selectedPlayers
          .map((id) => state.players.find((p) => p.id === id))
          .filter((p): p is PlayerState => !!p),
      [selectedPlayers, state.players],
    )

    const evilGroup = candidates.filter(
      (p) => getPossibleAlignments(p, player, state).canBeEvil,
    )
    const goodGroup = candidates.filter(
      (p) => !getPossibleAlignments(p, player, state).canBeEvil,
    )

    const isValid =
      chosen.length === 3 &&
      (malfunctioning || isValidNobleSelection(chosen, player, state))

    const steps: NightStep[] = [
      {
        id: 'select_players',
        icon: 'gem',
        label: t.game.stepSelectPlayers,
        status: selectPlayersDone ? 'done' : 'pending',
        audience: 'narrator',
      },
      {
        id: 'show_result',
        icon: 'gem',
        label: t.game.stepShowResult,
        status: 'pending',
        audience: 'player_reveal',
      },
    ]

    const handleTogglePlayer = (playerId: string) => {
      setSelectedPlayers((prev) =>
        prev.includes(playerId)
          ? prev.filter((id) => id !== playerId)
          : prev.length < 3
            ? [...prev, playerId]
            : prev,
      )
    }

    const handleComplete = () => {
      if (chosen.length !== 3) return
      onComplete({
        entries: [
          {
            type: 'night_action',
            message: [
              {
                type: 'i18n',
                key: 'roles.noble.history.shownPlayers',
                params: {
                  player: player.id,
                  player1: chosen[0].id,
                  player2: chosen[1].id,
                  player3: chosen[2].id,
                },
              },
            ],
            data: {
              roleId: 'noble',
              playerId: player.id,
              action: 'shown_players',
              shownPlayers: selectedPlayers,
              ...(malfunctioning ? { malfunctioned: true } : {}),
            },
          },
        ],
      })
    }

    if (phase === 'step_list') {
      return (
        <NightStepListLayout
          icon='gem'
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
          audience='narrator'
          icon='gem'
          roleName={roleName}
          playerName={player.name}
          onShowToPlayer={() => {
            if (!isValid) return
            setSelectPlayersDone(true)
            setPhase('step_list')
          }}
          showToPlayerDisabled={!isValid}
          showToPlayerLabel={t.common.confirm}
        >
          {malfunctioning && (
            <div className='rounded-xl border border-amber-500/30 bg-amber-900/20 p-3 mb-4'>
              <div className='flex items-center gap-2'>
                <Icon
                  name='flask'
                  size='md'
                  className='text-amber-400 flex-shrink-0'
                />
                <p className='text-sm text-amber-300 font-medium'>
                  {t.game.malfunctionWarning}
                </p>
              </div>
              <p className='text-xs text-amber-400/70 mt-1 ml-7'>
                {t.game.playerIsMalfunctioning}
              </p>
            </div>
          )}

          <StepSection
            step={1}
            label={roleT.selectThreePlayers}
            count={{ current: selectedPlayers.length, max: 3 }}
          >
            <PlayerPickerList
              players={candidates}
              selected={selectedPlayers}
              onSelect={handleTogglePlayer}
              selectionCount={3}
              variant='blue'
              groups={
                malfunctioning
                  ? undefined
                  : [
                      {
                        label: roleT.evilGroup,
                        playerIds: evilGroup.map((p) => p.id),
                      },
                      {
                        label: roleT.goodGroup,
                        playerIds: goodGroup.map((p) => p.id),
                      },
                    ]
              }
            />
          </StepSection>

          {chosen.length === 3 && !isValid && (
            <AlertBox message={roleT.mustIncludeExactlyOneEvil} />
          )}
        </NarratorSetupLayout>
      )
    }

    return (
      <PlayerFacingScreen playerName={player.name}>
        <TeamBackground teamId='townsfolk'>
          <OracleCard
            icon='gem'
            teamId='townsfolk'
            title={roleT.info}
            subtitle={roleName}
          >
            <VisionReveal
              players={chosen.map((p) => p.name)}
              verdict={roleT.oneOfThemIsEvil}
              verdictIcon='gem'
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
