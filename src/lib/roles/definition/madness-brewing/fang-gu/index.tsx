import { RoleDefinition } from '../../../types'
import { isAlive } from '../../../../types'
import { registerRoleTranslations } from '../../../../i18n'
import { DefaultRoleReveal } from '../../../../../components/items/DefaultRoleReveal'
import { DemonKillNightAction } from '../../../../../components/night_steps'

import en from './i18n/en'

registerRoleTranslations('fang_gu', 'en', en)

/**
 * Fang Gu — Demon.
 * "Each night*, choose a player: they die. The 1st Outsider this kills
 * becomes an evil Fang Gu & you die instead. [+1 Outsider]"
 *
 * The jump lives on the `fang_gu` effect, which intercepts the kill in the
 * pipeline. It happens once per game, across every Fang Gu.
 */
const definition: RoleDefinition = {
  id: 'fang_gu',
  team: 'demon',
  icon: 'cat',
  nightOrder: 30,
  firstNightOrder: null,
  otherNightOrder: 30,
  chaos: 55,
  distributionModifier: { outsider: 1, townsfolk: -1 },
  shouldWake: (_game, player) => isAlive(player),
  initialEffects: [{ type: 'fang_gu', expiresAt: 'never' }],
  nightSteps: [
    {
      id: 'choose_victim',
      icon: 'cat',
      getLabel: (t) => t.game.stepChooseVictim,
      audience: 'player_choice',
    },
  ],
  RoleReveal: DefaultRoleReveal,
  NightAction: (props) => (
    <DemonKillNightAction roleId='fang_gu' icon='cat' {...props} />
  ),
}

export default definition
