import { EffectDefinition } from '../../types'
import { registerEffectTranslations } from '../../../i18n'

import en from './i18n/en'

registerEffectTranslations('cannibal_lunch', 'en', en)

/** Cannibal Lunch — marks the executee whose ability the Cannibal has. */
const definition: EffectDefinition = {
  id: 'cannibal_lunch',
  icon: 'chefHat',
  defaultType: 'marker',
}

export default definition
