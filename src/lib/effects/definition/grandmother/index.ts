import { EffectDefinition } from '../../types'
import { IntentHandler, KillIntent } from '../../../pipeline/types'
import { isAlive } from '../../../types'
import { registerEffectTranslations } from '../../../i18n'

import en from './i18n/en'

registerEffectTranslations('grandmother', 'en', en)

/**
 * Grandmother passive — "If the Demon kills your grandchild, you die too."
 *
 * Priority 22 (observation): runs after protection and the Fang Gu jump,
 * so it only fires when the Grandchild really dies. The Grandmother's own
 * death is queued as a follow-up Demon kill, so a Monk or Soldier still
 * protects her. A drunk, poisoned or dead Grandmother is skipped by the
 * pipeline, so she survives.
 */
const grandchildKilledHandler: IntentHandler = {
  intentType: 'kill',
  priority: 22,
  appliesTo: (intent, grandmother, state) => {
    if (intent.type !== 'kill' || intent.cause !== 'demon') return false
    if (intent.targetId === grandmother.id) return false
    const target = state.players.find((p) => p.id === intent.targetId)
    return (
      !!target &&
      isAlive(target) &&
      target.effects.some(
        (e) => e.type === 'grandchild' && e.sourcePlayerId === grandmother.id,
      )
    )
  },
  handle: (intent, grandmother) => {
    const kill = intent as KillIntent
    return {
      action: 'allow',
      stateChanges: {
        entries: [
          {
            type: 'effect_added',
            message: [
              {
                type: 'i18n',
                key: 'roles.grandmother.history.grandchildKilled',
                params: { player: grandmother.id, target: kill.targetId },
              },
            ],
            data: {
              roleId: 'grandmother',
              playerId: grandmother.id,
              grandchildId: kill.targetId,
            },
          },
        ],
        followUpIntents: [
          {
            type: 'kill',
            sourceId: kill.sourceId,
            targetId: grandmother.id,
            cause: 'demon',
          },
        ],
      },
    }
  },
}

const definition: EffectDefinition = {
  id: 'grandmother',
  icon: 'armchair',
  defaultType: 'passive',
  handlers: [grandchildKilledHandler],
}

export default definition
