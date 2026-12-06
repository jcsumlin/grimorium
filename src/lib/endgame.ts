import { GameState, PlayerState, hasEffect, isAlive } from './types'
import { getTrueTeam } from './roles'
import { isEvilTeam } from './teams'

/**
 * Endgame tracking for the Storyteller.
 *
 * Official win conditions (BotC Glossary, "Win"):
 *   - Good wins when the Demon dies.
 *   - Evil wins when only two players are alive.
 * There is no "evil outnumbers good" win: dead players keep one ghost vote,
 * so good can still execute the Demon while evil holds the living majority.
 *
 * Storyteller Advice ("Running Things Smoothly") allows ending the game early
 * when victory is certain — e.g. every living player is evil, so good cannot
 * nominate the Demon — but says to keep playing if the losing team has any way
 * to win. This module surfaces those situations; it never ends the game.
 */

export type EndgameAlert =
  /** Every living player is evil: good cannot win. ST may declare evil the winner. */
  | 'all_evil'
  /** Good's living players + unspent ghost votes cannot reach the execution threshold alone. */
  | 'good_cannot_reach_threshold'
  /** Evil holds at least as many living players as good. */
  | 'evil_majority'
  /** Day, 3 alive: if the Demon is not executed today, evil (almost always) wins. */
  | 'final_day'
  /** Day, 4 alive: executing a non-Demon leaves 3, and a Demon kill tonight ends it. */
  | 'final_day_risky_execution'
  /** Night, 3 alive: a successful Demon kill tonight ends the game. */
  | 'final_night'
  /** Night, 4 alive: a kill tonight makes tomorrow the final day. */
  | 'final_day_tomorrow'

export type EndgameSeverity = 'calm' | 'warning' | 'critical'

export type EndgameStatus = {
  alive: number
  aliveGood: number
  aliveEvil: number
  /** Deaths left before only 2 players are alive (evil's win). */
  deathsUntilEvilWins: number
  /** Votes needed to put someone on the block: half the living, rounded up. */
  voteThreshold: number
  /** Unspent ghost votes held by dead good players. */
  goodGhostVotes: number
  /** Unspent ghost votes held by dead evil players. */
  evilGhostVotes: number
  /** Living good players + their unspent ghost votes. */
  goodVotes: number
  /** Living evil players + their unspent ghost votes. */
  evilVotes: number
  /** Most severe first. */
  alerts: EndgameAlert[]
  severity: EndgameSeverity
}

const CRITICAL_ALERTS: ReadonlySet<EndgameAlert> = new Set([
  'all_evil',
  'good_cannot_reach_threshold',
  'final_day',
  'final_night',
])

function isTrulyEvil(player: PlayerState): boolean {
  const team = getTrueTeam(player)
  return team ? isEvilTeam(team) : false
}

function hasGhostVote(player: PlayerState): boolean {
  return !isAlive(player) && !hasEffect(player, 'used_dead_vote')
}

export function getEndgameStatus(state: GameState): EndgameStatus {
  const alivePlayers = state.players.filter(isAlive)
  const alive = alivePlayers.length
  const aliveEvil = alivePlayers.filter(isTrulyEvil).length
  const aliveGood = alive - aliveEvil

  const ghosts = state.players.filter(hasGhostVote)
  const evilGhostVotes = ghosts.filter(isTrulyEvil).length
  const goodGhostVotes = ghosts.length - evilGhostVotes

  const voteThreshold = Math.ceil(alive / 2)
  const goodVotes = aliveGood + goodGhostVotes
  const evilVotes = aliveEvil + evilGhostVotes

  const alerts: EndgameAlert[] = []

  if (alive > 0 && aliveGood === 0) {
    alerts.push('all_evil')
  } else {
    if (alive > 2 && goodVotes < voteThreshold) {
      alerts.push('good_cannot_reach_threshold')
    }

    if (state.phase === 'day') {
      if (alive === 3) alerts.push('final_day')
      else if (alive === 4) alerts.push('final_day_risky_execution')
    } else if (state.phase === 'night') {
      if (alive === 3) alerts.push('final_night')
      else if (alive === 4) alerts.push('final_day_tomorrow')
    }

    if (aliveGood > 0 && aliveEvil >= aliveGood) {
      alerts.push('evil_majority')
    }
  }

  alerts.sort(
    (a, b) => Number(CRITICAL_ALERTS.has(b)) - Number(CRITICAL_ALERTS.has(a)),
  )

  const severity: EndgameSeverity = alerts.some((a) => CRITICAL_ALERTS.has(a))
    ? 'critical'
    : alerts.length > 0
      ? 'warning'
      : 'calm'

  return {
    alive,
    aliveGood,
    aliveEvil,
    deathsUntilEvilWins: Math.max(0, alive - 2),
    voteThreshold,
    goodGhostVotes,
    evilGhostVotes,
    goodVotes,
    evilVotes,
    alerts,
    severity,
  }
}
