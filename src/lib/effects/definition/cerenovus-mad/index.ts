import { EffectDefinition } from '../../types'
import { DayActionDefinition } from '../../../pipeline/types'
import { hasEffect } from '../../../types'
import { registerEffectTranslations } from '../../../i18n'
import { CerenovusMadnessScreen } from '../../../../components/screens/CerenovusMadnessScreen'

import en from './i18n/en'

registerEffectTranslations('cerenovus_mad', 'en', en)

const cerenovusMadnessAction: DayActionDefinition = {
  id: 'cerenovus_madness',
  icon: 'brain',
  getLabel: (t) => t.game.cerenovusMadnessAction,
  getDescription: (t) => t.game.cerenovusMadnessActionDescription,
  condition: (player) => hasEffect(player, 'cerenovus_mad'),
  ActionComponent: CerenovusMadnessScreen,
}

/**
 * Cerenovus Mad — the player must be mad that they are the good character
 * in `data.roleId` today, or they might be executed.
 *
 * Added with `sourcePlayerId` set to the Cerenovus and expires at the end
 * of the day. Dead players can be made mad too. While it is active, the
 * Storyteller has a day action to execute the player, which ends the day.
 */
const definition: EffectDefinition = {
  id: 'cerenovus_mad',
  icon: 'brain',
  defaultType: 'nerf',
  dayActions: [cerenovusMadnessAction],
}

export default definition
