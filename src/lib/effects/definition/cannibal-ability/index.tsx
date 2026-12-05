import { EffectDefinition, EffectDescriptionProps } from '../../types'
import {
  registerEffectTranslations,
  getEffectTranslations,
  getRoleName,
  interpolate,
} from '../../../i18n'
import type { Language } from '../../../i18n/types'

import en from './i18n/en'

registerEffectTranslations('cannibal_ability', 'en', en)

function CannibalAbilityDescription({
  instance,
  language,
}: EffectDescriptionProps) {
  const t = getEffectTranslations('cannibal_ability', language as Language)
  const roleId = instance.data?.roleId as string | undefined
  if (!roleId) return null
  const role = getRoleName(roleId, language as Language)
  return (
    <span>
      {interpolate(
        (instance.data?.evil ? t.fakeAbilityOf : t.abilityOf) as string,
        { role },
      )}
    </span>
  )
}

/**
 * Cannibal Ability — the ability the Cannibal currently has.
 *
 * Instance data:
 * - `roleId` — the character whose ability they have (for an evil
 *   executee, the good character the Storyteller pretends they have);
 * - `executeeId` — who was executed;
 * - `evil` — whether the executee was evil (the ability is then fake);
 * - `grantedEffects` — effect types added for that character's passive
 *   ability, removed when the Cannibal eats again.
 */
const definition: EffectDefinition = {
  id: 'cannibal_ability',
  icon: 'chefHat',
  defaultType: 'buff',
  grantsAbilityOf: (instance) =>
    typeof instance.data?.roleId === 'string'
      ? instance.data.roleId
      : undefined,
  Description: CannibalAbilityDescription,
}

export default definition
