import { describe, expect, it } from 'vitest'
import {
  MAX_BASE_PLAYERS,
  MIN_BASE_PLAYERS,
  receivesEvilStartingInfo,
  SCRIPTS,
} from '../scripts'

describe('game setup', () => {
  it('allows rosters of 5–20 players', () => {
    expect(MIN_BASE_PLAYERS).toBe(5)
    expect(MAX_BASE_PLAYERS).toBe(20)
  })

  it('contains exactly the 22 official Trouble Brewing characters', () => {
    const roles = SCRIPTS['trouble-brewing'].roles

    expect(roles).toHaveLength(22)
    expect(roles).not.toContain('villager')
    expect(new Set(roles).size).toBe(roles.length)
  })
})

describe('starting evil information', () => {
  it('is omitted at 5 and 6 players and given from 7 players onward', () => {
    expect(receivesEvilStartingInfo(5)).toBe(false)
    expect(receivesEvilStartingInfo(6)).toBe(false)
    expect(receivesEvilStartingInfo(7)).toBe(true)
  })
})
