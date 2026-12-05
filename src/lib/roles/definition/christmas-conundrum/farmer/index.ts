import { RoleDefinition } from '../../../types'
import { registerRoleTranslations } from '../../../../i18n'
import { DefaultRoleReveal } from '../../../../../components/items/DefaultRoleReveal'

import en from './i18n/en'

registerRoleTranslations('farmer', 'en', en)

/**
 * Farmer — Townsfolk.
 * "When you die at night, an alive good player becomes a Farmer."
 *
 * Behaviour lives on the `farmer` effect, which asks the Storyteller to
 * choose the next Farmer when this one is killed at night.
 */
const definition: RoleDefinition = {
  id: 'farmer',
  team: 'townsfolk',
  icon: 'wheat',
  nightOrder: null,
  chaos: 20,
  initialEffects: [{ type: 'farmer', expiresAt: 'never' }],
  RoleReveal: DefaultRoleReveal,
  NightAction: null,
}

export default definition
