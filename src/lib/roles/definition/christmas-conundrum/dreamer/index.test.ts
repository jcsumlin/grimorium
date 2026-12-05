import { describe, it, expect, beforeEach } from 'vitest'
import definition, { getDreamerTruth, isValidDreamerResult } from '.'
import {
  makePlayer,
  makeState,
  makeGame,
  addEffectTo,
  resetPlayerCounter,
} from '../../../../__tests__/helpers'

beforeEach(() => resetPlayerCounter())

const dreamer = () => makePlayer({ id: 'dreamer', roleId: 'dreamer' })

describe('Dreamer', () => {
  it('wakes every night while alive', () => {
    expect(definition.shouldWake!(makeGame(), dreamer())).toBe(true)
    expect(
      definition.shouldWake!(makeGame(), addEffectTo(dreamer(), 'dead')),
    ).toBe(false)
  })

  it("requires one of the characters to be the target's", () => {
    const target = makePlayer({ roleId: 'empath' })
    const state = makeState({ players: [dreamer(), target] })
    const me = state.players[0]
    expect(isValidDreamerResult(state, me, target, 'empath', 'imp')).toBe(true)
    expect(isValidDreamerResult(state, me, target, 'chef', 'imp')).toBe(false)
  })

  it('needs exactly one good and one evil character', () => {
    const target = makePlayer({ roleId: 'imp' })
    const state = makeState({ players: [dreamer(), target] })
    expect(
      isValidDreamerResult(state, state.players[0], target, 'imp', 'poisoner'),
    ).toBe(false)
    expect(
      isValidDreamerResult(state, state.players[0], target, 'empath', 'imp'),
    ).toBe(true)
  })

  it('shows a Drunk as the Drunk, not the character they believe', () => {
    const drunk = addEffectTo(makePlayer({ roleId: 'chef' }), 'drunk', {
      actualRole: 'drunk',
    })
    const state = makeState({ players: [dreamer(), drunk] })
    expect(getDreamerTruth(state, state.players[0], drunk)).toBe('drunk')
    expect(
      isValidDreamerResult(state, state.players[0], drunk, 'chef', 'imp'),
    ).toBe(false)
  })

  it('lets a misregistering target be shown any pair', () => {
    const recluse = addEffectTo(
      makePlayer({ roleId: 'recluse' }),
      'misregister',
      {
        canRegisterAs: { teams: ['minion', 'demon'], alignments: ['evil'] },
      },
    )
    const state = makeState({ players: [dreamer(), recluse] })
    expect(
      isValidDreamerResult(state, state.players[0], recluse, 'empath', 'imp'),
    ).toBe(true)
  })

  it('lets a drunk or poisoned Dreamer be shown any pair', () => {
    const target = makePlayer({ roleId: 'empath' })
    const state = makeState({
      players: [addEffectTo(dreamer(), 'poisoned'), target],
    })
    expect(
      isValidDreamerResult(state, state.players[0], target, 'chef', 'imp'),
    ).toBe(true)
  })
})
