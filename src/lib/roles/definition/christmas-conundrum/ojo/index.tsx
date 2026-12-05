import { useMemo, useState } from 'react'
import { RoleDefinition, NightActionResult } from '../../../types'
import { isAlive } from '../../../../types'
import type { GameState, PlayerState } from '../../../../types'
import { getScriptRoles, getTrueRoleId } from '../../../index'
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
} from '../../../../../components/layouts'
import type { NightStep } from '../../../../../components/layouts'
import { StepSection, AlertBox } from '../../../../../components/items'
import { DemonLearnsChoicesNotice } from '../../../../../components/items/DemonLearnsChoicesNotice'
import {
  PlayerPickerList,
  RolePickerGrid,
} from '../../../../../components/inputs'
import { isMalfunctioning } from '../../../../effects'

import en from './i18n/en'

registerRoleTranslations('ojo', 'en', en)

/** Players who really are the chosen character (alive or dead). */
export function getOjoMatches(state: GameState, roleId: string): PlayerState[] {
  return state.players.filter((p) => getTrueRoleId(p) === roleId)
}

/**
 * The Ojo's attack: `victimIds` die. They are the players with the chosen
 * character, or, if it is not in play, whoever the Storyteller chose. When
 * the Ojo is drunk or poisoned, no one dies.
 */
export function createOjoResult(
  ojo: PlayerState,
  chosenRoleId: string,
  victimIds: string[],
  inPlay: boolean,
): NightActionResult {
  const malfunctioning = isMalfunctioning(ojo)
  return {
    entries: [
      {
        type: 'night_action',
        message: [
          {
            type: 'i18n',
            key: inPlay
              ? 'roles.ojo.history.choseInPlay'
              : 'roles.ojo.history.choseNotInPlay',
            params: { player: ojo.id, role: chosenRoleId },
          },
        ],
        data: {
          roleId: 'ojo',
          playerId: ojo.id,
          action: 'kill',
          chosenRoleId,
          inPlay,
          targetIds: victimIds,
          ...(malfunctioning ? { malfunctioned: true } : {}),
        },
      },
    ],
    ...(!malfunctioning && {
      intents: victimIds.map((targetId) => ({
        type: 'kill' as const,
        sourceId: ojo.id,
        targetId,
        cause: 'demon',
      })),
    }),
  }
}

type Phase = 'step_list' | 'choose_character' | 'choose_victims'

/**
 * Ojo — Demon.
 * "Each night*, choose a character: they die. If they are not in play,
 * the Storyteller chooses who dies."
 */
const definition: RoleDefinition = {
  id: 'ojo',
  team: 'demon',
  icon: 'scanEye',
  nightOrder: 30,
  firstNightOrder: null,
  otherNightOrder: 30,
  chaos: 65,
  shouldWake: (_game, player) => isAlive(player),

  nightSteps: [
    {
      id: 'choose_character',
      icon: 'scanEye',
      getLabel: (t) => t.game.stepChooseVictim,
      audience: 'player_choice',
    },
    {
      id: 'choose_victims',
      icon: 'skull',
      getLabel: (t) => t.game.stepNarratorSetup,
      audience: 'narrator',
    },
  ],

  RoleReveal: DefaultRoleReveal,

  NightAction: ({ game, state, player, onComplete }) => {
    const { t, language } = useI18n()
    const roleT = getRoleTranslations('ojo', language)
    const roleName = getRoleName('ojo', language)

    const [phase, setPhase] = useState<Phase>('step_list')
    const [roleId, setRoleId] = useState<string | null>(null)
    const [characterDone, setCharacterDone] = useState(false)
    const [victims, setVictims] = useState<string[]>([])

    const roles = useMemo(() => getScriptRoles(game.scriptId), [game.scriptId])
    const matches = roleId ? getOjoMatches(state, roleId) : []
    const inPlay = matches.length > 0

    const steps: NightStep[] = [
      {
        id: 'choose_character',
        icon: 'scanEye',
        label: roleT.stepChooseCharacter,
        status: characterDone ? 'done' : 'pending',
        audience: 'player_choice',
      },
      {
        id: 'choose_victims',
        icon: 'skull',
        label: roleT.stepResolve,
        status: 'pending',
        audience: 'narrator',
      },
    ]

    if (phase === 'step_list') {
      return (
        <NightStepListLayout
          icon='scanEye'
          roleName={roleName}
          playerName={player.name}
          isEvil
          steps={steps}
          onSelectStep={(stepId) => setPhase(stepId as Phase)}
        />
      )
    }

    if (phase === 'choose_character') {
      return (
        <NarratorSetupLayout
          audience='player_choice'
          icon='scanEye'
          roleName={roleName}
          playerName={player.name}
          onShowToPlayer={() => {
            if (!roleId) return
            setCharacterDone(true)
            setVictims([])
            setPhase('step_list')
          }}
          showToPlayerDisabled={!roleId}
          showToPlayerLabel={t.common.confirm}
        >
          <DemonLearnsChoicesNotice game={game} demon={player} />
          <StepSection step={1} label={roleT.chooseCharacter}>
            <RolePickerGrid
              roles={roles}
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

    if (!roleId) return null
    const victimIds = inPlay
      ? matches.filter(isAlive).map((p) => p.id)
      : victims

    return (
      <NarratorSetupLayout
        audience='narrator'
        icon='scanEye'
        roleName={roleName}
        playerName={player.name}
        onShowToPlayer={() =>
          onComplete(createOjoResult(player, roleId, victimIds, inPlay))
        }
        showToPlayerLabel={t.game.confirmKill}
      >
        {inPlay ? (
          <AlertBox
            message={interpolate(
              victimIds.length > 0 ? roleT.inPlayDies : roleT.inPlayAlreadyDead,
              {
                role: getRoleName(roleId, language),
                player: matches.map((p) => p.name).join(', '),
              },
            )}
          />
        ) : (
          <>
            <AlertBox
              variant='info'
              message={interpolate(roleT.notInPlay, {
                role: getRoleName(roleId, language),
              })}
            />
            <StepSection step={1} label={roleT.chooseVictims}>
              <PlayerPickerList
                players={state.players.filter(isAlive)}
                selected={victims}
                onSelect={(id) =>
                  setVictims((prev) =>
                    prev.includes(id)
                      ? prev.filter((x) => x !== id)
                      : [...prev, id],
                  )
                }
                selectionCount={null}
                variant='red'
              />
            </StepSection>
          </>
        )}
      </NarratorSetupLayout>
    )
  },
}

export default definition
