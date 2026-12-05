import { RoleDefinition } from '../../../types'
import { registerRoleTranslations } from '../../../../i18n'
import { DefaultRoleReveal } from '../../../../../components/items/DefaultRoleReveal'

import en from './i18n/en'

registerRoleTranslations('sweetheart', 'en', en)

/**
 * Sweetheart — Outsider.
 * "When you die, 1 player is drunk from now on."
 *
 * Behaviour lives on the `sweetheart` effect.
 */
const definition: RoleDefinition = {
  id: 'sweetheart',
  team: 'outsider',
  icon: 'heart',
  nightOrder: null,
  chaos: 35,
  initialEffects: [{ type: 'sweetheart', expiresAt: 'never' }],
  RoleReveal: DefaultRoleReveal,
  NightAction: null,
}

export default definition
