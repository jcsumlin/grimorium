import { EffectDefinition } from '../../types'
import { registerEffectTranslations } from '../../../i18n'

import en from './i18n/en'

registerEffectTranslations('vigormortis_poisoned', 'en', en)

/**
 * Vigormortis Poisoned — a Townsfolk neighbouring a Minion the Vigormortis
 * killed. Poisoned for as long as the Vigormortis has their ability.
 *
 * Kept separate from `poisoned` so it is not cleared when the Poisoner's
 * nightly poison expires. Added with `sourcePlayerId` set to the
 * Vigormortis, so it lifts automatically when the Vigormortis dies or
 * changes character.
 */
const definition: EffectDefinition = {
  id: 'vigormortis_poisoned',
  icon: 'flask',
  defaultType: 'nerf',
  poisonsAbility: true,
}

export default definition
