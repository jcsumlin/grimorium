import { RoleDefinition } from '../../../types'
import { registerRoleTranslations } from '../../../../i18n'
import { DefaultRoleReveal } from '../../../../../components/items/DefaultRoleReveal'

import en from './i18n/en'

registerRoleTranslations('cannibal', 'en', en)

/**
 * Cannibal — Townsfolk.
 * "You have the ability of the recently killed executee. If they are evil,
 * you are poisoned until a good player dies by execution."
 *
 * The `cannibal` effect watches executions and gives the Cannibal a
 * `cannibal_ability` effect naming the borrowed character. The game then
 * wakes the Cannibal as that character (`grantsAbilityOf`), runs its night
 * action, and applies its passive effects and win conditions.
 */
const definition: RoleDefinition = {
  id: 'cannibal',
  team: 'townsfolk',
  icon: 'chefHat',
  nightOrder: null, // Wakes as the borrowed character
  chaos: 60,
  initialEffects: [{ type: 'cannibal', expiresAt: 'never' }],
  RoleReveal: DefaultRoleReveal,
  NightAction: null,
}

export default definition
