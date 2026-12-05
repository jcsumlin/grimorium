import { EffectDefinition } from '../../types'
import { registerEffectTranslations } from '../../../i18n'

import en from './i18n/en'

registerEffectTranslations('vigormortis_empowered', 'en', en)

/**
 * Vigormortis Empowered — a Minion killed by the Vigormortis keeps their
 * ability while dead.
 *
 * Added with `sourcePlayerId` set to the Vigormortis, so it is removed
 * automatically when the Vigormortis dies or changes character
 * (see `removeEffectsFromInactiveSources`).
 */
const definition: EffectDefinition = {
  id: 'vigormortis_empowered',
  icon: 'bone',
  defaultType: 'buff',
  retainsAbilityWhenDead: true,
}

export default definition
