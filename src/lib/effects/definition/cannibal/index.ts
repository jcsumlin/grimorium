import { EffectDefinition } from '../../types'
import {
  ExecuteIntent,
  HandlerResult,
  IntentHandler,
} from '../../../pipeline/types'
import type { GameState, PlayerState } from '../../../types'
import { isAlive } from '../../../types'
import { getRole, getTrueRoleId, getTrueTeam } from '../../../roles'
import type { EffectToAdd } from '../../../roles/types'
import { isEvilTeam } from '../../../teams'
import { registerEffectTranslations } from '../../../i18n'
import { CannibalFakeAbilityUI } from '../../../../components/items/CannibalFakeAbilityUI'

import en from './i18n/en'

registerEffectTranslations('cannibal', 'en', en)

/** Effect types tied to the Cannibal's current ability, cleared on a new lunch. */
function getCurrentAbilityEffects(cannibal: PlayerState): string[] {
  const types = new Set<string>(['cannibal_ability', 'cannibal_poisoned'])
  for (const effect of cannibal.effects) {
    if (effect.type !== 'cannibal_ability') continue
    for (const type of (effect.data?.grantedEffects as string[]) ?? []) {
      types.add(type)
    }
  }
  // A spent once-per-game ability (e.g., Seamstress) belongs to the old one.
  types.add('ability_spent')
  return [...types]
}

/**
 * Build the state changes for the Cannibal gaining `roleId`'s ability from
 * `executee`. `evil` means the executee was evil: the ability is fake and the
 * Cannibal is poisoned.
 */
export function createCannibalLunch(
  state: GameState,
  cannibal: PlayerState,
  executee: PlayerState,
  roleId: string,
  evil: boolean,
): HandlerResult {
  const passiveEffects: EffectToAdd[] = (
    getRole(roleId)?.initialEffects ?? []
  ).map((effect) => ({ ...effect }))

  // Move the Lunch marker to the new executee.
  const removeEffects: Record<string, string[]> = {
    [cannibal.id]: getCurrentAbilityEffects(cannibal),
  }
  for (const player of state.players) {
    if (
      player.effects.some(
        (e) => e.type === 'cannibal_lunch' && e.sourcePlayerId === cannibal.id,
      )
    ) {
      removeEffects[player.id] = ['cannibal_lunch']
    }
  }

  return {
    action: 'allow',
    stateChanges: {
      entries: [
        {
          type: 'effect_added',
          message: [
            {
              type: 'i18n',
              key: evil
                ? 'roles.cannibal.history.gainedFakeAbility'
                : 'roles.cannibal.history.gainedAbility',
              params: {
                player: cannibal.id,
                target: executee.id,
                role: roleId,
              },
            },
          ],
          data: {
            roleId: 'cannibal',
            playerId: cannibal.id,
            executeeId: executee.id,
            gainedRoleId: roleId,
            evil,
          },
        },
      ],
      removeEffects,
      addEffects: {
        [cannibal.id]: [
          {
            type: 'cannibal_ability',
            data: {
              roleId,
              executeeId: executee.id,
              evil,
              grantedEffects: passiveEffects.map((e) => e.type),
            },
            expiresAt: 'never',
          },
          ...passiveEffects,
          ...(evil
            ? [{ type: 'cannibal_poisoned', expiresAt: 'never' as const }]
            : []),
        ],
        [executee.id]: [
          {
            type: 'cannibal_lunch',
            sourcePlayerId: cannibal.id,
            expiresAt: 'never',
          },
        ],
      },
    },
  }
}

/**
 * Cannibal passive — "You have the ability of the recently killed
 * executee. If they are evil, you are poisoned until a good player dies by
 * execution."
 *
 * Priority 25 (observation): runs after anything that could stop the
 * execution, and only when the executee is alive (so they actually die).
 * Runs even while the Cannibal is poisoned: they still gain the ability,
 * and a good executee is what cures the Cannibal's poisoning.
 */
const lunchHandler: IntentHandler = {
  intentType: 'execute',
  priority: 25,
  runsWhileMalfunctioning: true,
  appliesTo: (intent, effectPlayer, state) => {
    if (intent.type !== 'execute') return false
    if (intent.playerId === effectPlayer.id) return false
    const executee = state.players.find((p) => p.id === intent.playerId)
    return !!executee && isAlive(executee)
  },
  handle: (intent, cannibal, state) => {
    const executee = state.players.find(
      (p) => p.id === (intent as ExecuteIntent).playerId,
    )!
    const team = getTrueTeam(executee)
    const evil = !!team && isEvilTeam(team)

    if (!evil) {
      return createCannibalLunch(
        state,
        cannibal,
        executee,
        getTrueRoleId(executee),
        false,
      )
    }

    // Evil executee: the Storyteller chooses which good ability the
    // Cannibal is made to think they have.
    return {
      action: 'request_ui',
      UIComponent: CannibalFakeAbilityUI,
      resume: (roleId: unknown) =>
        createCannibalLunch(state, cannibal, executee, roleId as string, true),
    }
  },
}

const definition: EffectDefinition = {
  id: 'cannibal',
  icon: 'chefHat',
  defaultType: 'passive',
  keptWhenBelieved: true,
  handlers: [lunchHandler],
}

export default definition
