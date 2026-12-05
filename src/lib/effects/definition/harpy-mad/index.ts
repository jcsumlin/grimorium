import { EffectDefinition } from '../../types'
import { DayActionDefinition } from '../../../pipeline/types'
import { hasEffect } from '../../../types'
import { registerEffectTranslations } from '../../../i18n'
import { HarpyMadnessScreen } from '../../../../components/screens/HarpyMadnessScreen'

import en from './i18n/en'

registerEffectTranslations('harpy_mad', 'en', en)

const harpyMadnessAction: DayActionDefinition = {
  id: 'harpy_madness',
  icon: 'bird',
  getLabel: (t) => t.game.harpyMadnessAction,
  getDescription: (t) => t.game.harpyMadnessActionDescription,
  condition: (player) => hasEffect(player, 'harpy_mad'),
  ActionComponent: HarpyMadnessScreen,
}

/**
 * Harpy Mad — the Harpy's first choice must be mad that their second
 * choice (`data.targetId`) is evil, or one or both of them might die.
 *
 * Added with `sourcePlayerId` set to the Harpy, so it ends if the Harpy
 * dies, and expires at the end of the day (the Harpy chooses again that
 * night). While it is active, the Storyteller has a day action to rule that
 * the madness was broken.
 */
const definition: EffectDefinition = {
  id: 'harpy_mad',
  icon: 'bird',
  defaultType: 'nerf',
  dayActions: [harpyMadnessAction],
}

export default definition
