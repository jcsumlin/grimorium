import { EffectDefinition } from '../../types'
import { registerEffectTranslations } from '../../../i18n'

import en from './i18n/en'

registerEffectTranslations('lunatic', 'en', en)

/**
 * Lunatic — "You think you are a Demon, but you are not. The Demon knows who
 * you are & who you choose at night."
 *
 * Applied by the Lunatic's setup action, which also changes their `roleId`
 * to the Demon they believe they are. The game then wakes them as that
 * Demon, while this effect:
 * - stores the ground truth (`data.actualRole: 'lunatic'`), read by
 *   `getTrueRoleId()` for win checks and real-team checks;
 * - makes their ability malfunction, so their "attacks" do nothing;
 * - makes information roles see the Lunatic, an Outsider, and good;
 * - wakes them just before the real Demon, who learns their choices.
 */
const definition: EffectDefinition = {
  id: 'lunatic',
  icon: 'drama',
  defaultType: 'nerf',
  poisonsAbility: true,
  nightOrderOffset: -1,
  revealedToDemon: true,
  demonLearnsChoices: true,
  perceptionModifiers: [
    {
      context: ['role', 'team', 'alignment'],
      modify: (perception) => ({
        ...perception,
        roleId: 'lunatic',
        team: 'outsider',
        alignment: 'good',
      }),
    },
  ],
}

export default definition
