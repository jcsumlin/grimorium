import { EffectDefinition } from '../../types'
import { registerEffectTranslations } from '../../../i18n'

import en from './i18n/en'

registerEffectTranslations('sweetheart_drunk', 'en', en)

/**
 * Sweetheart Drunk — the player the Sweetheart made drunk when they died.
 * Lasts for the rest of the game. Unlike the Drunk character's `drunk`
 * effect, it does not change how the player registers.
 */
const definition: EffectDefinition = {
  id: 'sweetheart_drunk',
  icon: 'beer',
  defaultType: 'nerf',
  poisonsAbility: true,
}

export default definition
