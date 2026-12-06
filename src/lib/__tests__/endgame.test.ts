import { describe, it, expect, beforeEach } from 'vitest'
import { getEndgameStatus } from '../endgame'
import { PlayerState } from '../types'
import {
  makePlayer,
  makeState,
  addEffectTo,
  resetPlayerCounter,
} from './helpers'

function dead(player: PlayerState, usedGhostVote = false): PlayerState {
  const p = addEffectTo(player, 'dead')
  return usedGhostVote ? addEffectTo(p, 'used_dead_vote') : p
}

const good = () => makePlayer({ roleId: 'villager' })
const minion = () => makePlayer({ roleId: 'poisoner' })
const demon = () => makePlayer({ roleId: 'imp' })

describe('getEndgameStatus', () => {
  beforeEach(() => resetPlayerCounter())

  it('is calm early in the game', () => {
    const players = [demon(), minion(), good(), good(), good(), good(), good()]
    const status = getEndgameStatus(makeState({ phase: 'day', players }))
    expect(status.alive).toBe(7)
    expect(status.deathsUntilEvilWins).toBe(5)
    expect(status.voteThreshold).toBe(4)
    expect(status.alerts).toEqual([])
    expect(status.severity).toBe('calm')
  })

  it('flags an evil living majority without treating it as a win, counting good ghost votes', () => {
    // 14 players: 1 Demon + 3 Minions alive, 3 good alive, 7 good dead (2 spent their vote)
    const players = [
      demon(),
      minion(),
      minion(),
      minion(),
      good(),
      good(),
      good(),
      ...Array.from({ length: 5 }, () => dead(good())),
      dead(good(), true),
      dead(good(), true),
    ]
    const status = getEndgameStatus(makeState({ phase: 'day', players }))
    expect(status.alive).toBe(7)
    expect(status.aliveEvil).toBe(4)
    expect(status.aliveGood).toBe(3)
    expect(status.goodGhostVotes).toBe(5)
    expect(status.goodVotes).toBe(8)
    expect(status.alerts).toEqual(['evil_majority'])
    expect(status.severity).toBe('warning')
  })

  it('warns when good cannot reach the vote threshold on their own', () => {
    const players = [
      demon(),
      minion(),
      minion(),
      good(),
      good(),
      dead(good(), true),
    ]
    const status = getEndgameStatus(makeState({ phase: 'day', players }))
    expect(status.voteThreshold).toBe(3)
    expect(status.goodVotes).toBe(2)
    expect(status.alerts).toContain('good_cannot_reach_threshold')
    expect(status.severity).toBe('critical')
  })

  it('suggests an evil win when every living player is evil', () => {
    const players = [demon(), minion(), minion(), dead(good()), dead(good())]
    const status = getEndgameStatus(makeState({ phase: 'day', players }))
    expect(status.alerts).toEqual(['all_evil'])
    expect(status.severity).toBe('critical')
  })

  it('flags the final day with 3 alive and the final night with 3 alive', () => {
    const players = [demon(), good(), good(), dead(good()), dead(good())]
    expect(
      getEndgameStatus(makeState({ phase: 'day', players })).alerts,
    ).toContain('final_day')
    expect(
      getEndgameStatus(makeState({ phase: 'night', players })).alerts,
    ).toContain('final_night')
  })

  it('flags the risky execution day with 4 alive', () => {
    const players = [demon(), good(), good(), good(), dead(good())]
    const status = getEndgameStatus(makeState({ phase: 'day', players }))
    expect(status.alerts).toEqual(['final_day_risky_execution'])
    expect(status.severity).toBe('warning')
    expect(
      getEndgameStatus(makeState({ phase: 'night', players })).alerts,
    ).toEqual(['final_day_tomorrow'])
  })

  it('uses the true character, not the believed one', () => {
    // A Drunk who thinks they are a Townsfolk is still good; a Lunatic who
    // thinks they are the Demon is still good.
    const lunatic = addEffectTo(makePlayer({ roleId: 'imp' }), 'lunatic', {
      actualRole: 'lunatic',
    })
    const players = [demon(), lunatic, good()]
    const status = getEndgameStatus(makeState({ phase: 'day', players }))
    expect(status.aliveEvil).toBe(1)
    expect(status.aliveGood).toBe(2)
  })
})
