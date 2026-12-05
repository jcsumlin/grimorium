import { EffectDefinition } from '../../types'
import { registerEffectTranslations } from '../../../i18n'

import en from './i18n/en'

registerEffectTranslations('cannibal_poisoned', 'en', en)

/**
 * Cannibal Poisoned — the Cannibal's last executee was evil. Lasts until a
 * good player dies by execution (the `cannibal` handler removes it then).
 * Kept separate from `poisoned` so the Poisoner's nightly expiry does not
 * clear it.
 */
const definition: EffectDefinition = {
  id: 'cannibal_poisoned',
  icon: 'flask',
  defaultType: 'nerf',
  poisonsAbility: true,
}

export default definition
