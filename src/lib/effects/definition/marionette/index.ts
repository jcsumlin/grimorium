import { EffectDefinition } from '../../types'
import { registerEffectTranslations } from '../../../i18n'

import en from './i18n/en'

registerEffectTranslations('marionette', 'en', en)

/**
 * Marionette — "You think you are a good character, but you are not. The
 * Demon knows who you are. [You neighbour the Demon]"
 *
 * Applied by the Marionette's setup action to a good player next to the
 * Demon; that player keeps their good character as the one they believe
 * they are. This effect:
 * - stores the ground truth (`data.actualRole: 'marionette'`);
 * - makes their ability malfunction (they are treated as drunk);
 * - makes information roles see the Marionette, a Minion, and evil;
 * - tells the real Demon who they are on the first night.
 */
const definition: EffectDefinition = {
  id: 'marionette',
  icon: 'drama',
  defaultType: 'nerf',
  poisonsAbility: true,
  revealedToDemon: true,
  perceptionModifiers: [
    {
      context: ['role', 'team', 'alignment'],
      modify: (perception) => ({
        ...perception,
        roleId: 'marionette',
        team: 'minion',
        alignment: 'evil',
      }),
    },
  ],
}

export default definition
