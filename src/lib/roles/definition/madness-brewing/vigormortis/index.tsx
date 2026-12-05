import { RoleDefinition } from '../../../types'
import { isAlive } from '../../../../types'
import { registerRoleTranslations } from '../../../../i18n'
import { DefaultRoleReveal } from '../../../../../components/items/DefaultRoleReveal'
import { DemonKillNightAction } from '../../../../../components/night_steps'

import en from './i18n/en'

registerRoleTranslations('vigormortis', 'en', en)

/**
 * Vigormortis — Demon.
 * "Each night*, choose a player: they die. Minions you kill keep their
 * ability & poison 1 Townsfolk neighbour. [-1 Outsider]"
 *
 * The kill is a normal Demon kill. The Minion empowerment and neighbour
 * poisoning live on the `vigormortis` effect, which intercepts the kill in
 * the pipeline.
 */
const definition: RoleDefinition = {
  id: 'vigormortis',
  team: 'demon',
  icon: 'bone',
  nightOrder: 30,
  firstNightOrder: null,
  otherNightOrder: 30,
  chaos: 60,
  distributionModifier: { outsider: -1, townsfolk: 1 },
  shouldWake: (_game, player) => isAlive(player),
  initialEffects: [{ type: 'vigormortis', expiresAt: 'never' }],
  nightSteps: [
    {
      id: 'choose_victim',
      icon: 'bone',
      getLabel: (t) => t.game.stepChooseVictim,
      audience: 'player_choice',
    },
  ],
  RoleReveal: DefaultRoleReveal,
  NightAction: (props) => (
    <DemonKillNightAction roleId='vigormortis' icon='bone' {...props} />
  ),
}

export default definition
