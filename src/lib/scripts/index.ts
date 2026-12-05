import { ScriptDefinition, ScriptId, RoleDistribution } from './types'
import { RoleId } from '../roles/types'
import { TeamId } from '../teams/types'

export type { ScriptId, ScriptDefinition, RoleDistribution } from './types'
export type { GeneratorPreset, GeneratedPool } from './types'

export const MIN_BASE_PLAYERS = 5
export const MAX_BASE_PLAYERS = 15

/** Minions and the Demon do not learn each other in a 5- or 6-player game. */
export function receivesEvilStartingInfo(playerCount: number): boolean {
  return playerCount >= 7
}

// ============================================================================
// ALL ROLE IDS (static list to avoid circular dependency with roles module)
// ============================================================================

const ALL_ROLE_IDS: RoleId[] = [
  'villager',
  'imp',
  'washerwoman',
  'librarian',
  'investigator',
  'chef',
  'empath',
  'fortune_teller',
  'undertaker',
  'monk',
  'ravenkeeper',
  'soldier',
  'virgin',
  'slayer',
  'mayor',
  'saint',
  'scarlet_woman',
  'recluse',
  'poisoner',
  'drunk',
  'butler',
  'baron',
  'spy',
  'noble',
  'oracle',
  'seamstress',
  'vigormortis',
  'fang_gu',
  'lunatic',
  'marionette',
  'cannibal',
  'grandmother',
  'balloonist',
  'dreamer',
  'town_crier',
  'farmer',
  'sweetheart',
  'harpy',
  'cerenovus',
  'ojo',
  'al_hadikhia',
  'lord_of_typhon',
]

// ============================================================================
// SCRIPT DEFINITIONS
// ============================================================================

export const SCRIPTS: Record<ScriptId, ScriptDefinition> = {
  'trouble-brewing': {
    id: 'trouble-brewing',
    icon: 'scrollText',
    roles: [
      'washerwoman',
      'librarian',
      'investigator',
      'chef',
      'empath',
      'fortune_teller',
      'undertaker',
      'monk',
      'ravenkeeper',
      'soldier',
      'virgin',
      'slayer',
      'mayor',
      'saint',
      'recluse',
      'scarlet_woman',
      'poisoner',
      'drunk',
      'butler',
      'baron',
      'spy',
      'imp',
    ],
    enforceDistribution: true,
  },
  'madness-brewing': {
    id: 'madness-brewing',
    icon: 'flask',
    roles: [
      'noble',
      'librarian',
      'empath',
      'fortune_teller',
      'oracle',
      'monk',
      'slayer',
      'seamstress',
      'soldier',
      'ravenkeeper',
      'cannibal',
      'mayor',
      'saint',
      'recluse',
      'drunk',
      'lunatic',
      'poisoner',
      'spy',
      'baron',
      'marionette',
      'imp',
      'vigormortis',
      'fang_gu',
    ],
    enforceDistribution: true,
  },
  'christmas-conundrum': {
    id: 'christmas-conundrum',
    icon: 'gift',
    roles: [
      'noble',
      'washerwoman',
      'librarian',
      'grandmother',
      'empath',
      'balloonist',
      'fortune_teller',
      'dreamer',
      'town_crier',
      'seamstress',
      'farmer',
      'ravenkeeper',
      'virgin',
      'saint',
      'sweetheart',
      'recluse',
      'drunk',
      'poisoner',
      'harpy',
      'cerenovus',
      'marionette',
      'imp',
      'ojo',
      'al_hadikhia',
      'lord_of_typhon',
    ],
    enforceDistribution: true,
  },
  custom: {
    id: 'custom',
    icon: 'settings',
    roles: ALL_ROLE_IDS,
    enforceDistribution: false,
  },
}

// ============================================================================
// SCRIPT HELPERS
// ============================================================================

export function getScript(scriptId: ScriptId): ScriptDefinition {
  return SCRIPTS[scriptId]
}

export function getAllScripts(): ScriptDefinition[] {
  return Object.values(SCRIPTS)
}

// ============================================================================
// ROLE DISTRIBUTION
// ============================================================================

/**
 * Returns the official BotC recommended role distribution for a given player count.
 * Based on the standard distribution table:
 * 5: 3/0/1/1, 6: 3/1/1/1, 7: 5/0/1/1, 8: 5/1/1/1, 9: 5/2/1/1,
 * 10: 7/0/2/1, 11: 7/1/2/1, 12: 7/2/2/1, 13: 9/0/3/1, etc.
 */
export function getRecommendedDistribution(
  playerCount: number,
): RoleDistribution | null {
  if (playerCount < 5) return null

  const demon = 1
  let minion: number
  let outsider: number

  if (playerCount <= 6) {
    minion = 1
    outsider = playerCount - 5
  } else {
    const k = Math.floor((playerCount - 7) / 3)
    minion = 1 + k
    outsider = (playerCount - 7) % 3
  }

  const townsfolk = playerCount - demon - minion - outsider

  return { townsfolk, outsider, minion, demon }
}

/**
 * Applies distribution modifiers (e.g., Baron: { outsider: +2, townsfolk: -2 }).
 * Ensures no team count goes below 0.
 *
 * Takes modifiers directly to avoid circular dependency with roles module.
 * Callers should extract `distributionModifier` from the relevant role definitions.
 */
export function applyDistributionModifiers(
  base: RoleDistribution,
  modifiers: (Partial<Record<TeamId, number>> | undefined)[],
): RoleDistribution {
  const result = { ...base }

  for (const modifier of modifiers) {
    if (!modifier) continue
    const entries = Object.entries(modifier) as [TeamId, number][]
    const isTransfer = entries.reduce((sum, [, delta]) => sum + delta, 0) === 0

    // Removals first, clamped at zero. For a zero-sum modifier (a token swap
    // like Vigormortis' [-1 Outsider]) only add back as many tokens as were
    // actually removed: "if there are no Outsiders to remove, add no
    // Townsfolk".
    let removed = 0
    for (const [teamId, delta] of entries) {
      if (delta >= 0) continue
      const actual = Math.min(result[teamId], -delta)
      result[teamId] -= actual
      removed += actual
    }
    let budget = isTransfer ? removed : Infinity
    for (const [teamId, delta] of entries) {
      if (delta <= 0) continue
      const actual = Math.min(delta, budget)
      result[teamId] += actual
      budget -= actual
    }
  }

  return result
}

/**
 * Every distribution allowed by the selected roles: the required
 * modifiers, each optional one (e.g., the Balloonist's "+0 or +1 Outsider")
 * applied or not. The first entry has no optional modifier applied.
 */
export function getDistributionOptions(
  base: RoleDistribution,
  modifiers: (Partial<Record<TeamId, number>> | undefined)[],
  optionalModifiers: (Partial<Record<TeamId, number>> | undefined)[] = [],
): RoleDistribution[] {
  let options = [applyDistributionModifiers(base, modifiers)]
  for (const optional of optionalModifiers) {
    if (!optional) continue
    const extended = options.map((option) =>
      applyDistributionModifiers(option, [optional]),
    )
    options = [...options, ...extended].filter(
      (option, index, all) =>
        all.findIndex((o) => JSON.stringify(o) === JSON.stringify(option)) ===
        index,
    )
  }
  return options
}
