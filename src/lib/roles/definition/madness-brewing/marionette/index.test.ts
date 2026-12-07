import { describe, it, expect, beforeEach } from 'vitest'
import { getMarionetteCandidates, getMarionetteReplacementOptions } from '.'
import {
  makePlayer,
  makeState,
  addEffectTo,
  resetPlayerCounter,
} from '../../../../__tests__/helpers'

beforeEach(() => resetPlayerCounter())

describe('Marionette setup', () => {
  const ids = (players: { id: string }[]) => players.map((p) => p.id).sort()

  it('offers good players sitting next to the Demon', () => {
    const state = makeState({
      players: [
        makePlayer({ id: 'a', roleId: 'monk' }),
        makePlayer({ id: 'imp', roleId: 'imp' }),
        makePlayer({ id: 'b', roleId: 'saint' }),
        makePlayer({ id: 'far', roleId: 'empath' }),
        makePlayer({ id: 'holder', roleId: 'marionette' }),
      ],
    })
    expect(ids(getMarionetteCandidates(state, 'holder', 'oracle'))).toEqual([
      'a',
      'b',
    ])
  })

  it('skips Minions, Drunks and players with their own setup', () => {
    const state = makeState({
      players: [
        makePlayer({ id: 'poisoner', roleId: 'poisoner' }),
        makePlayer({ id: 'imp', roleId: 'imp' }),
        addEffectTo(makePlayer({ id: 'drunk', roleId: 'monk' }), 'drunk', {
          actualRole: 'drunk',
        }),
        makePlayer({ id: 'holder', roleId: 'marionette' }),
      ],
    })
    expect(getMarionetteCandidates(state, 'holder', 'oracle')).toEqual([])
  })

  it('lets the token holder be the Marionette when next to the Demon', () => {
    const state = makeState({
      players: [
        makePlayer({ id: 'holder', roleId: 'marionette' }),
        makePlayer({ id: 'imp', roleId: 'imp' }),
        makePlayer({ id: 'p', roleId: 'poisoner' }),
      ],
    })
    expect(ids(getMarionetteCandidates(state, 'holder', 'oracle'))).toEqual([
      'holder',
    ])
  })

  it('ignores a Lunatic who believes they are the Demon', () => {
    const state = makeState({
      players: [
        makePlayer({ id: 'a', roleId: 'monk' }),
        addEffectTo(makePlayer({ id: 'lun', roleId: 'imp' }), 'lunatic', {
          actualRole: 'lunatic',
        }),
        makePlayer({ id: 'b', roleId: 'oracle' }),
        makePlayer({ id: 'holder', roleId: 'marionette' }),
      ],
    })
    expect(getMarionetteCandidates(state, 'holder', 'empath')).toEqual([])
  })

  it('replaces the token with an out-of-play Townsfolk without its own setup', () => {
    const state = makeState({
      players: [makePlayer({ roleId: 'monk' }), makePlayer({ roleId: 'imp' })],
    })
    const options = getMarionetteReplacementOptions(state).map((r) => r.id)
    expect(options).not.toContain('monk')
    expect(options).not.toContain('fortune_teller')
    expect(options).toContain('oracle')
  })
  it('only offers Townsfolk from the game script', () => {
    const state = makeState({
      players: [makePlayer({ roleId: 'monk' }), makePlayer({ roleId: 'imp' })],
    })
    const options = getMarionetteReplacementOptions(state, 'trouble-brewing').map(
      (r) => r.id,
    )
    expect(options).toContain('empath')
    expect(options).not.toContain('oracle')
  })
})
