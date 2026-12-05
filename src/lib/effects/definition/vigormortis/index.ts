import { EffectDefinition } from '../../types'
import {
  HandlerResult,
  IntentHandler,
  KillIntent,
} from '../../../pipeline/types'
import { isAlive } from '../../../types'
import { getTrueTeam } from '../../../roles'
import { registerEffectTranslations } from '../../../i18n'
import { VigormortisPoisonSelectUI } from '../../../../components/items/VigormortisPoisonSelectUI'
import { getNearestTownsfolkNeighbors } from './neighbors'

import en from './i18n/en'

registerEffectTranslations('vigormortis', 'en', en)

/**
 * Vigormortis passive — "Minions you kill keep their ability & poison
 * 1 Townsfolk neighbour."
 *
 * Priority 20: runs after protection (Safe at 5) and redirects, so a
 * protected Minion is never empowered. The kill itself still resolves
 * through the default resolver; this handler only piggybacks the extra
 * effects. Both effects are sourced from the Vigormortis, so they are
 * cleared automatically when the Vigormortis dies or changes character.
 */
const empowerKilledMinionHandler: IntentHandler = {
  intentType: 'kill',
  priority: 20,
  appliesTo: (intent, effectPlayer, state) => {
    if (intent.type !== 'kill') return false
    if (intent.sourceId !== effectPlayer.id || intent.cause !== 'demon') {
      return false
    }
    const target = state.players.find((p) => p.id === intent.targetId)
    return !!target && isAlive(target) && getTrueTeam(target) === 'minion'
  },
  handle: (intent, effectPlayer, state) => {
    const kill = intent as KillIntent

    const empower = (poisonedId: string | null): HandlerResult => ({
      action: 'allow',
      stateChanges: {
        entries: [
          {
            type: 'effect_added',
            message: [
              {
                type: 'i18n',
                key: poisonedId
                  ? 'roles.vigormortis.history.minionKeepsAbility'
                  : 'roles.vigormortis.history.minionKeepsAbilityNoPoison',
                params: {
                  player: kill.targetId,
                  ...(poisonedId ? { target: poisonedId } : {}),
                },
              },
            ],
            data: {
              roleId: 'vigormortis',
              minionId: kill.targetId,
              poisonedId,
            },
          },
        ],
        addEffects: {
          [kill.targetId]: [
            {
              type: 'vigormortis_empowered',
              sourcePlayerId: effectPlayer.id,
              expiresAt: 'never',
            },
          ],
          ...(poisonedId
            ? {
                [poisonedId]: [
                  {
                    type: 'vigormortis_poisoned',
                    sourcePlayerId: effectPlayer.id,
                    data: { minionId: kill.targetId },
                    expiresAt: 'never' as const,
                  },
                ],
              }
            : {}),
        },
      },
    })

    const candidates = getNearestTownsfolkNeighbors(state, kill.targetId)
    if (candidates.length === 0) return empower(null)
    if (candidates.length === 1) return empower(candidates[0])

    // Two different closest Townsfolk: the Storyteller chooses.
    return {
      action: 'request_ui',
      UIComponent: VigormortisPoisonSelectUI,
      resume: (selected: unknown) => empower(selected as string),
    }
  },
}

const definition: EffectDefinition = {
  id: 'vigormortis',
  icon: 'bone',
  defaultType: 'passive',
  handlers: [empowerKilledMinionHandler],
}

export default definition
