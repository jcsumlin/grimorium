import { RoleDefinition, RoleId } from './types'
import Imp from './definition/imp'
import Villager from './definition/villager'
// Trouble Brewing
import Washerwoman from './definition/trouble-brewing/washerwoman'
import Librarian from './definition/trouble-brewing/librarian'
import Investigator from './definition/trouble-brewing/investigator'
import Chef from './definition/trouble-brewing/chef'
import Empath from './definition/trouble-brewing/empath'
import Monk from './definition/trouble-brewing/monk'
import Soldier from './definition/trouble-brewing/soldier'
import FortuneTeller from './definition/trouble-brewing/fortune-teller'
import Undertaker from './definition/trouble-brewing/undertaker'
import Ravenkeeper from './definition/trouble-brewing/ravenkeeper'
import Virgin from './definition/trouble-brewing/virgin'
import Slayer from './definition/trouble-brewing/slayer'
import Mayor from './definition/trouble-brewing/mayor'
import Saint from './definition/trouble-brewing/saint'
import ScarletWoman from './definition/trouble-brewing/scarlet-woman'
import Recluse from './definition/trouble-brewing/recluse'
import Poisoner from './definition/trouble-brewing/poisoner'
import Drunk from './definition/trouble-brewing/drunk'
import Butler from './definition/trouble-brewing/butler'
import Baron from './definition/trouble-brewing/baron'
import Spy from './definition/trouble-brewing/spy'
// Madness Brewing
import Noble from './definition/madness-brewing/noble'
import Oracle from './definition/madness-brewing/oracle'
import Seamstress from './definition/madness-brewing/seamstress'
import Vigormortis from './definition/madness-brewing/vigormortis'
import FangGu from './definition/madness-brewing/fang-gu'
import Lunatic from './definition/madness-brewing/lunatic'
import Marionette from './definition/madness-brewing/marionette'
import Cannibal from './definition/madness-brewing/cannibal'
// A Christmas Conundrum
import Grandmother from './definition/christmas-conundrum/grandmother'
import Balloonist from './definition/christmas-conundrum/balloonist'
import Dreamer from './definition/christmas-conundrum/dreamer'
import TownCrier from './definition/christmas-conundrum/town-crier'
import Farmer from './definition/christmas-conundrum/farmer'
import Sweetheart from './definition/christmas-conundrum/sweetheart'
import Harpy from './definition/christmas-conundrum/harpy'
import Cerenovus from './definition/christmas-conundrum/cerenovus'
import Ojo from './definition/christmas-conundrum/ojo'
import AlHadikhia from './definition/christmas-conundrum/al-hadikhia'
import LordOfTyphon from './definition/christmas-conundrum/lord-of-typhon'
import type { PlayerState } from '../types'
import type { TeamId } from '../teams'

export const ROLES: Record<RoleId, RoleDefinition> = {
  imp: Imp,
  villager: Villager,
  washerwoman: Washerwoman,
  librarian: Librarian,
  investigator: Investigator,
  chef: Chef,
  empath: Empath,
  fortune_teller: FortuneTeller,
  undertaker: Undertaker,
  monk: Monk,
  ravenkeeper: Ravenkeeper,
  soldier: Soldier,
  virgin: Virgin,
  slayer: Slayer,
  mayor: Mayor,
  saint: Saint,
  scarlet_woman: ScarletWoman,
  recluse: Recluse,
  poisoner: Poisoner,
  drunk: Drunk,
  butler: Butler,
  baron: Baron,
  spy: Spy,
  noble: Noble,
  oracle: Oracle,
  seamstress: Seamstress,
  vigormortis: Vigormortis,
  fang_gu: FangGu,
  lunatic: Lunatic,
  marionette: Marionette,
  cannibal: Cannibal,
  grandmother: Grandmother,
  balloonist: Balloonist,
  dreamer: Dreamer,
  town_crier: TownCrier,
  farmer: Farmer,
  sweetheart: Sweetheart,
  harpy: Harpy,
  cerenovus: Cerenovus,
  ojo: Ojo,
  al_hadikhia: AlHadikhia,
  lord_of_typhon: LordOfTyphon,
}

// Re-export scripts module for backward compatibility
import { SCRIPTS, type ScriptId } from '../scripts'
export { SCRIPTS, type ScriptId }

// Get all roles sorted by night order (roles that wake at night)
export function getNightOrderRoles(): RoleDefinition[] {
  return Object.values(ROLES)
    .filter((role) => role.nightOrder !== null)
    .sort((a, b) => (a.nightOrder ?? 0) - (b.nightOrder ?? 0))
}

export function getRole(roleId: string): RoleDefinition | undefined {
  return ROLES[roleId as RoleId]
}

/**
 * The player's real character. Players who believe they are someone else
 * (e.g., the Drunk) carry an identity-masking effect whose instance data
 * stores the ground truth as `actualRole`.
 */
export function getTrueRoleId(player: PlayerState): string {
  for (const effect of player.effects) {
    const actualRole = effect.data?.actualRole
    if (typeof actualRole === 'string') return actualRole
  }
  return player.roleId
}

/** The team of the player's real character (see `getTrueRoleId`). */
export function getTrueTeam(player: PlayerState): TeamId | undefined {
  return getRole(getTrueRoleId(player))?.team
}

export function getAllRoles(): RoleDefinition[] {
  return Object.values(ROLES)
}

/**
 * The characters on a script, for Storyteller pickers (e.g., the Ojo's
 * character choice). Falls back to every character for custom games.
 */
export function getScriptRoles(scriptId: string | undefined): RoleDefinition[] {
  const script = scriptId ? SCRIPTS[scriptId as ScriptId] : undefined
  const ids =
    script && scriptId !== 'custom' ? script.roles : Object.keys(ROLES)
  return ids
    .map((id) => ROLES[id as RoleId])
    .filter((role) => !!role && role.id !== 'villager')
}

/**
 * Effect types that belong to a player's character and go away when they
 * become someone else: the initial effects of both their believed and real
 * character, plus any identity-masking effect (one storing `actualRole`,
 * e.g. the Drunk's).
 */
export function getCharacterEffectTypes(player: PlayerState): string[] {
  const types = new Set<string>()
  for (const roleId of [player.roleId, getTrueRoleId(player)]) {
    for (const effect of getRole(roleId)?.initialEffects ?? []) {
      types.add(effect.type)
    }
  }
  for (const effect of player.effects) {
    if (typeof effect.data?.actualRole === 'string') types.add(effect.type)
  }
  return [...types]
}

// Re-export distribution helpers from scripts module for backward compatibility
export { getRecommendedDistribution, type RoleDistribution } from '../scripts'

export * from './types'
