import type { GameState } from '../../../types'
import { getTrueTeam } from '../../../roles'

/**
 * The closest Townsfolk clockwise and counterclockwise of a player, by real
 * character. Outsiders, Minions and Demons are skipped; dead Townsfolk count.
 * Returns 0–2 unique player IDs.
 */
export function getNearestTownsfolkNeighbors(
  state: GameState,
  playerId: string,
): string[] {
  const players = state.players
  const index = players.findIndex((player) => player.id === playerId)
  if (index === -1) return []

  const result: string[] = []
  for (const step of [1, -1]) {
    for (let offset = 1; offset < players.length; offset++) {
      const candidate =
        players[(index + step * offset + players.length) % players.length]
      if (getTrueTeam(candidate) === 'townsfolk') {
        if (!result.includes(candidate.id)) result.push(candidate.id)
        break
      }
    }
  }
  return result
}
