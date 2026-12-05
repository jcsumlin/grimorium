import { EffectDefinition } from '../../types'
import { registerEffectTranslations } from '../../../i18n'

import en from './i18n/en'

registerEffectTranslations('ability_spent', 'en', en)

/**
 * Ability Spent — marks a player whose once-per-game ability has been used
 * (the "NO ABILITY" reminder). Roles check for it in `shouldWake`.
 *
 * Instance data: `{ roleId }` — the role whose ability was spent.
 */
const definition: EffectDefinition = {
  id: 'ability_spent',
  icon: 'zapOff',
  defaultType: 'marker',
}

export default definition
