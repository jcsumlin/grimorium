import { EffectDefinition } from '../../types'
import { IntentHandler } from '../../../pipeline/types'
import { isAlive } from '../../../types'
import { registerEffectTranslations } from '../../../i18n'
import { createPipelinePlayerPicker } from '../../../../components/items/PipelinePlayerPicker'

import en from './i18n/en'

registerEffectTranslations('sweetheart', 'en', en)

const SweetheartDrunkUI = createPipelinePlayerPicker({
  roleId: 'sweetheart',
  icon: 'heart',
  titleKey: 'chooseDrunkTitle',
  descriptionKey: 'chooseDrunkDescription',
  getCandidates: (state) => state.players,
})

function getTargetId(intent: Parameters<IntentHandler['appliesTo']>[0]) {
  if (intent.type === 'kill') return intent.targetId
  if (intent.type === 'execute') return intent.playerId
  return null
}

/**
 * Sweetheart passive — "When you die, 1 player is drunk from now on."
 *
 * Triggers on any death, day or night. Priority 23 (observation): only
 * runs when nothing protected the Sweetheart. The drunkenness is not tied
 * to the Sweetheart, so it lasts for the rest of the game.
 */
const deathHandler: IntentHandler = {
  intentType: ['kill', 'execute'],
  priority: 23,
  appliesTo: (intent, sweetheart) =>
    getTargetId(intent) === sweetheart.id && isAlive(sweetheart),
  handle: (_intent, sweetheart) => ({
    action: 'request_ui',
    UIComponent: SweetheartDrunkUI,
    resume: (playerId: unknown) => ({
      action: 'allow',
      stateChanges: {
        entries: [
          {
            type: 'effect_added',
            message: [
              {
                type: 'i18n',
                key: 'roles.sweetheart.history.madeDrunk',
                params: { player: sweetheart.id, target: playerId as string },
              },
            ],
            data: {
              roleId: 'sweetheart',
              playerId: sweetheart.id,
              targetId: playerId,
            },
          },
        ],
        addEffects: {
          [playerId as string]: [
            {
              type: 'sweetheart_drunk',
              data: { sweetheartId: sweetheart.id },
              expiresAt: 'never',
            },
          ],
        },
      },
    }),
  }),
}

const definition: EffectDefinition = {
  id: 'sweetheart',
  icon: 'heart',
  defaultType: 'passive',
  handlers: [deathHandler],
}

export default definition
