import { useMemo, useState } from 'react'
import { RoleDefinition } from '../../../types'
import { isAlive } from '../../../../types'
import type { GameState, PlayerState } from '../../../../types'
import { getRole, getScriptRoles } from '../../../index'
import { isEvilTeam, isGoodTeam } from '../../../../teams'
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
  AlertBox,
  OracleCard,
  VisionReveal,
  TeamBackground,
} from '../../../../../components/items'
import {
  PlayerPickerList,
  RolePickerGrid,
} from '../../../../../components/inputs'
import { perceive, getAmbiguousPlayers } from '../../../../pipeline'
import { isMalfunctioning } from '../../../../effects'

import en from './i18n/en'

registerRoleTranslations('dreamer', 'en', en)

/** The character the Dreamer's target registers as. */
export function getDreamerTruth(
  state: GameState,
  dreamer: PlayerState,
  target: PlayerState,
): string {
  return perceive(target, dreamer, 'role', state).roleId
}

/**
 * Whether a good and an evil character are a legal Dreamer result for this
 * target: one of them must be the character the target registers as. A
 * drunk or poisoned Dreamer, or a target who can misregister (Recluse,
 * Spy), lets the Storyteller show any pair.
 */
export function isValidDreamerResult(
  state: GameState,
  dreamer: PlayerState,
  target: PlayerState,
  goodRoleId: string,
  evilRoleId: string,
): boolean {
  const good = getRole(goodRoleId)
  const evil = getRole(evilRoleId)
  if (!good || !evil || !isGoodTeam(good.team) || !isEvilTeam(evil.team)) {
    return false
  }
  if (isMalfunctioning(dreamer)) return true
  if (getAmbiguousPlayers([target], 'role').length > 0) return true
  const truth = getDreamerTruth(state, dreamer, target)
  return truth === goodRoleId || truth === evilRoleId
}

type Phase = 'step_list' | 'select_player' | 'select_roles' | 'show_result'

/**
 * Dreamer — Townsfolk.
 * "Each night, choose a player (not yourself or Travellers): you learn 1
 * good & 1 evil character, 1 of which is correct."
 */
const definition: RoleDefinition = {
  id: 'dreamer',
  team: 'townsfolk',
  icon: 'cloudMoon',
  nightOrder: 65,
  firstNightOrder: 65,
  otherNightOrder: 62,
  chaos: 20,
  shouldWake: (_game, player) => isAlive(player),

  nightSteps: [
    {
      id: 'select_player',
      icon: 'users',
      getLabel: (t) => t.game.stepChoosePlayer,
      audience: 'player_choice',
    },
    {
      id: 'select_roles',
      icon: 'cloudMoon',
      getLabel: (t) => t.game.stepNarratorSetup,
      audience: 'narrator',
    },
    {
      id: 'show_result',
      icon: 'cloudMoon',
      getLabel: (t) => t.game.stepShowResult,
      audience: 'player_reveal',
    },
  ],

  RoleReveal: DefaultRoleReveal,

  NightAction: ({ game, state, player, onComplete }) => {
    const { t, language } = useI18n()
    const roleT = getRoleTranslations('dreamer', language)
    const roleName = getRoleName('dreamer', language)
    const malfunctioning = isMalfunctioning(player)

    const [phase, setPhase] = useState<Phase>('step_list')
    const [targetId, setTargetId] = useState<string | null>(null)
    const [selectDone, setSelectDone] = useState(false)
    const [goodRoleId, setGoodRoleId] = useState<string | null>(null)
    const [evilRoleId, setEvilRoleId] = useState<string | null>(null)
    const [rolesDone, setRolesDone] = useState(false)

    const target = state.players.find((p) => p.id === targetId)
    const truth = target ? getDreamerTruth(state, player, target) : null
    const scriptRoles = useMemo(
      () => getScriptRoles(game.scriptId),
      [game.scriptId],
    )
    const goodRoles = scriptRoles.filter((r) => isGoodTeam(r.team))
    const evilRoles = scriptRoles.filter((r) => isEvilTeam(r.team))

    const valid =
      !!target &&
      !!goodRoleId &&
      !!evilRoleId &&
      isValidDreamerResult(state, player, target, goodRoleId, evilRoleId)

    const steps: NightStep[] = [
      {
        id: 'select_player',
        icon: 'users',
        label: t.game.stepChoosePlayer,
        status: selectDone ? 'done' : 'pending',
        audience: 'player_choice',
      },
      {
        id: 'select_roles',
        icon: 'cloudMoon',
        label: roleT.stepChooseCharacters,
        status: rolesDone ? 'done' : 'pending',
        audience: 'narrator',
      },
      {
        id: 'show_result',
        icon: 'cloudMoon',
        label: t.game.stepShowResult,
        status: 'pending',
        audience: 'player_reveal',
      },
    ]

    const handleSelectStep = (stepId: string) => {
      // Pre-select the correct character when opening the role step.
      if (stepId === 'select_roles' && truth && !goodRoleId && !evilRoleId) {
        const truthRole = getRole(truth)
        if (truthRole && isGoodTeam(truthRole.team)) setGoodRoleId(truth)
        if (truthRole && isEvilTeam(truthRole.team)) setEvilRoleId(truth)
      }
      setPhase(stepId as Phase)
    }

    const handleComplete = () => {
      if (!target || !goodRoleId || !evilRoleId) return
      onComplete({
        entries: [
          {
            type: 'night_action',
            message: [
              {
                type: 'i18n',
                key: 'roles.dreamer.history.dreamt',
                params: {
                  player: player.id,
                  target: target.id,
                  role: goodRoleId,
                  role2: evilRoleId,
                },
              },
            ],
            data: {
              roleId: 'dreamer',
              playerId: player.id,
              action: 'dream',
              targetId: target.id,
              goodRoleId,
              evilRoleId,
              ...(malfunctioning
                ? { malfunctioned: true, actualRoleId: truth }
                : {}),
            },
          },
        ],
      })
    }

    if (phase === 'step_list') {
      return (
        <NightStepListLayout
          icon='cloudMoon'
          roleName={roleName}
          playerName={player.name}
          steps={steps}
          onSelectStep={handleSelectStep}
        />
      )
    }

    if (phase === 'select_player') {
      return (
        <NarratorSetupLayout
          audience='player_choice'
          icon='cloudMoon'
          roleName={roleName}
          playerName={player.name}
          onShowToPlayer={() => {
            if (!targetId) return
            setSelectDone(true)
            setGoodRoleId(null)
            setEvilRoleId(null)
            setRolesDone(false)
            setPhase('step_list')
          }}
          showToPlayerDisabled={!targetId}
          showToPlayerLabel={t.common.confirm}
        >
          <StepSection
            step={1}
            label={interpolate(roleT.choosePlayer, { player: player.name })}
          >
            <PlayerPickerList
              players={state.players.filter((p) => p.id !== player.id)}
              selected={targetId ? [targetId] : []}
              onSelect={(id) =>
                setTargetId((prev) => (prev === id ? null : id))
              }
              selectionCount={1}
              variant='blue'
            />
          </StepSection>
        </NarratorSetupLayout>
      )
    }

    if (phase === 'select_roles') {
      return (
        <NarratorSetupLayout
          audience='narrator'
          icon='cloudMoon'
          roleName={roleName}
          playerName={player.name}
          onShowToPlayer={() => {
            if (!valid) return
            setRolesDone(true)
            setPhase('step_list')
          }}
          showToPlayerDisabled={!valid}
          showToPlayerLabel={t.common.confirm}
        >
          {target && truth && (
            <AlertBox
              variant='info'
              message={interpolate(
                malfunctioning ? roleT.malfunctionHint : roleT.truthHint,
                {
                  player: target.name,
                  role: getRoleName(truth, language),
                },
              )}
            />
          )}
          <StepSection step={1} label={roleT.chooseGoodCharacter}>
            <RolePickerGrid
              roles={goodRoles}
              state={state}
              selected={goodRoleId ? [goodRoleId] : []}
              onSelect={setGoodRoleId}
              selectionCount={1}
              colorMode='team'
            />
          </StepSection>
          <StepSection step={2} label={roleT.chooseEvilCharacter}>
            <RolePickerGrid
              roles={evilRoles}
              state={state}
              selected={evilRoleId ? [evilRoleId] : []}
              onSelect={setEvilRoleId}
              selectionCount={1}
              colorMode='team'
            />
          </StepSection>
          {goodRoleId && evilRoleId && !valid && (
            <AlertBox message={roleT.mustIncludeTruth} />
          )}
        </NarratorSetupLayout>
      )
    }

    return (
      <PlayerFacingScreen playerName={player.name}>
        <TeamBackground teamId='townsfolk'>
          <OracleCard
            icon='cloudMoon'
            teamId='townsfolk'
            title={roleT.info}
            subtitle={roleName}
          >
            <VisionReveal
              players={target ? [target.name] : []}
              verdict={interpolate(roleT.oneOfThese, {
                good: goodRoleId ? getRoleName(goodRoleId, language) : '',
                evil: evilRoleId ? getRoleName(evilRoleId, language) : '',
              })}
              verdictIcon='cloudMoon'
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
