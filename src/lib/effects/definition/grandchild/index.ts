import { EffectDefinition } from '../../types'
import { registerEffectTranslations } from '../../../i18n'

import en from './i18n/en'

registerEffectTranslations('grandchild', 'en', en)

/**
 * Grandchild — marks the Grandmother's grandchild. Added with
 * `sourcePlayerId` set to the Grandmother, so it disappears when she dies
 * or changes character. Behaviour lives on the `grandmother` effect.
 */
const definition: EffectDefinition = {
  id: 'grandchild',
  icon: 'baby',
  defaultType: 'marker',
}

export default definition
