import { EffectDefinition, EffectId, EffectType } from './types'
import type { EffectInstance, PlayerState } from '../types'
import type { TeamId } from '../teams'
import Dead from './definition/dead'
import UsedDeadVote from './definition/used-dead-vote'
import Safe from './definition/safe'
import RedHerring from './definition/red-herring'
import Pure from './definition/pure'
import SlayerBullet from './definition/slayer-bullet'
import Deflect from './definition/deflect'
import Martyrdom from './definition/martyrdom'
import DemonSuccessor from './definition/demon-successor'
import Misregister from './definition/misregister'
import PendingRoleReveal from './definition/pending-role-reveal'
import Poisoned from './definition/poisoned'
import Drunk from './definition/drunk'
import ButlerMaster from './definition/butler-master'
import ImpStarpassPending from './definition/imp-starpass-pending'
import { InfoPingCorrect, InfoPingWrong } from './definition/info-ping'
import AbilitySpent from './definition/ability-spent'
import Vigormortis from './definition/vigormortis'
import VigormortisEmpowered from './definition/vigormortis-empowered'
import VigormortisPoisoned from './definition/vigormortis-poisoned'
import FangGu from './definition/fang-gu'
import Lunatic from './definition/lunatic'
import Marionette from './definition/marionette'
import Cannibal from './definition/cannibal'
import CannibalAbility from './definition/cannibal-ability'
import CannibalPoisoned from './definition/cannibal-poisoned'
import CannibalLunch from './definition/cannibal-lunch'
import Grandmother from './definition/grandmother'
import Grandchild from './definition/grandchild'
import Farmer from './definition/farmer'
import Sweetheart from './definition/sweetheart'
import SweetheartDrunk from './definition/sweetheart-drunk'
import HarpyMad from './definition/harpy-mad'
import CerenovusMad from './definition/cerenovus-mad'
import { isAlive } from '../types'

export const EFFECTS: Record<EffectId, EffectDefinition> = {
  dead: Dead,
  used_dead_vote: UsedDeadVote,
  safe: Safe,
  red_herring: RedHerring,
  pure: Pure,
  slayer_bullet: SlayerBullet,
  deflect: Deflect,
  martyrdom: Martyrdom,
  demon_successor: DemonSuccessor,
  misregister: Misregister,
  pending_role_reveal: PendingRoleReveal,
  poisoned: Poisoned,
  drunk: Drunk,
  butler_master: ButlerMaster,
  imp_starpass_pending: ImpStarpassPending,
  info_ping_correct: InfoPingCorrect,
  info_ping_wrong: InfoPingWrong,
  ability_spent: AbilitySpent,
  vigormortis: Vigormortis,
  vigormortis_empowered: VigormortisEmpowered,
  vigormortis_poisoned: VigormortisPoisoned,
  fang_gu: FangGu,
  lunatic: Lunatic,
  marionette: Marionette,
  cannibal: Cannibal,
  cannibal_ability: CannibalAbility,
  cannibal_poisoned: CannibalPoisoned,
  cannibal_lunch: CannibalLunch,
  grandmother: Grandmother,
  grandchild: Grandchild,
  farmer: Farmer,
  sweetheart: Sweetheart,
  sweetheart_drunk: SweetheartDrunk,
  harpy_mad: HarpyMad,
  cerenovus_mad: CerenovusMad,
}

export function getEffect(effectId: string): EffectDefinition | undefined {
  return EFFECTS[effectId as EffectId]
}

export function getAllEffects(): EffectDefinition[] {
  return Object.values(EFFECTS)
}

/**
 * Check if a player's ability is malfunctioning due to effects
 * like Poisoned or Drunk. Uses the `poisonsAbility` flag on effect definitions.
 */
export function isMalfunctioning(player: {
  effects: Array<{ type: string }>
}): boolean {
  return player.effects.some((e) => {
    const def = EFFECTS[e.type as EffectId]
    return def?.poisonsAbility === true
  })
}

/**
 * Whether a player still has their character ability. Abilities normally
 * stop at death, unless an effect with `retainsAbilityWhenDead` says
 * otherwise (e.g., a Minion killed by the Vigormortis).
 */
export function hasActiveAbility(player: PlayerState): boolean {
  if (isAlive(player)) return true
  return player.effects.some(
    (e) => EFFECTS[e.type as EffectId]?.retainsAbilityWhenDead === true,
  )
}

/**
 * The character whose ability this player has borrowed (e.g., the
 * Cannibal's latest executee), if any. See `grantsAbilityOf`.
 */
export function getGrantedRoleId(player: PlayerState): string | undefined {
  for (const effect of player.effects) {
    const granted = EFFECTS[effect.type as EffectId]?.grantsAbilityOf?.(effect)
    if (granted) return granted
  }
  return undefined
}

/** Whether the player has this character's ability: their own or borrowed. */
export function hasRoleAbility(player: PlayerState, roleId: string): boolean {
  return player.roleId === roleId || getGrantedRoleId(player) === roleId
}

/** Sum of `nightOrderOffset` across the player's effects. */
export function getNightOrderOffset(player: PlayerState): number {
  return player.effects.reduce(
    (sum, e) => sum + (EFFECTS[e.type as EffectId]?.nightOrderOffset ?? 0),
    0,
  )
}

/** Whether any of the player's effects has the given boolean flag. */
export function hasEffectFlag(
  player: PlayerState,
  flag: 'revealedToDemon' | 'demonLearnsChoices',
): boolean {
  return player.effects.some((e) => EFFECTS[e.type as EffectId]?.[flag])
}

/**
 * Resolves the semantic type of an effect instance for badge styling.
 * Same effect can have different types (e.g. safe from Soldier vs Monk).
 */
export function getEffectType(
  instance: EffectInstance,
  def?: EffectDefinition | null,
): EffectType {
  if (!def) return 'marker'
  if (def.getType) return def.getType(instance)
  return def.defaultType ?? 'marker'
}

/**
 * Resolve canRegisterAs for a specific effect instance.
 * Instance data takes precedence over the definition value. This allows
 * a single generic effect (e.g., `misregister`) to be configured differently
 * for different roles (Recluse vs Spy).
 */
export function resolveCanRegisterAs(
  instance: EffectInstance,
  def?: EffectDefinition | null,
): { teams?: TeamId[]; alignments?: ('good' | 'evil')[] } | undefined {
  // Instance data takes precedence
  const instanceData = instance.data?.canRegisterAs as
    | { teams?: TeamId[]; alignments?: ('good' | 'evil')[] }
    | undefined
  if (instanceData) return instanceData
  // Fall back to definition
  return def?.canRegisterAs
}

/** Badge variant for each effect type (for Badge component). */
export const EFFECT_TYPE_BADGE_VARIANT: Record<
  EffectType,
  `effect_${EffectType}`
> = {
  buff: 'effect_buff',
  nerf: 'effect_nerf',
  marker: 'effect_marker',
  passive: 'effect_passive',
  perception: 'effect_perception',
  pending: 'effect_pending',
}

export * from './types'
