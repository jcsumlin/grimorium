import { describe, it, expect, beforeEach } from 'vitest'
import definition, { didMinionNominate, getNominatorsOfLastDay } from '.'
import { applyPerceptionOverrides } from '../../../../pipeline'
import {
  makePlayer,
  makeState,
  makeGame,
  makeGameWithHistory,
  addEffectTo,
  resetPlayerCounter,
} from '../../../../__tests__/helpers'

beforeEach(() => resetPlayerCounter())

const crier = () => makePlayer({ id: 'crier', roleId: 'town_crier' })

describe('Town Crier', () => {
  it('wakes every night except the first', () => {
    expect(
      definition.shouldWake!(makeGame(makeState({ round: 1 })), crier()),
    ).toBe(false)
    expect(
      definition.shouldWake!(makeGame(makeState({ round: 2 })), crier()),
    ).toBe(true)
  })

  it('collects the nominators of the day before tonight', () => {
    const game = makeGameWithHistory([
      { type: 'day_started' },
      { type: 'nomination', data: { nominatorId: 'old', nomineeId: 'x' } },
      { type: 'night_started' },
      { type: 'day_started' },
      { type: 'nomination', data: { nominatorId: 'a', nomineeId: 'x' } },
      { type: 'nomination', data: { nominatorId: 'b', nomineeId: 'y' } },
      { type: 'night_started' },
      { type: 'night_action', data: {} },
    ])
    expect(getNominatorsOfLastDay(game)).toEqual(['a', 'b'])
  })

  it('learns yes when a Minion nominated', () => {
    const state = makeState({
      players: [crier(), makePlayer({ id: 'min', roleId: 'poisoner' })],
    })
    expect(didMinionNominate(state, state.players[0], ['min'])).toBe(true)
    expect(didMinionNominate(state, state.players[0], [])).toBe(false)
  })

  it('counts a Marionette as a Minion', () => {
    const mario = addEffectTo(
      makePlayer({ id: 'm', roleId: 'chef' }),
      'marionette',
      {
        actualRole: 'marionette',
      },
    )
    const state = makeState({ players: [crier(), mario] })
    expect(didMinionNominate(state, state.players[0], ['m'])).toBe(true)
  })

  it('lets a Recluse register as a Minion (false positive)', () => {
    const recluse = addEffectTo(
      makePlayer({ id: 'r', roleId: 'recluse' }),
      'misregister',
      {
        canRegisterAs: { teams: ['minion', 'demon'], alignments: ['evil'] },
      },
    )
    const state = applyPerceptionOverrides(
      makeState({ players: [crier(), recluse] }),
      {
        r: { team: 'minion' },
      },
    )
    expect(didMinionNominate(state, state.players[0], ['r'])).toBe(true)
  })

  it('lets a Spy register as good (false negative)', () => {
    const spy = addEffectTo(
      makePlayer({ id: 's', roleId: 'spy' }),
      'misregister',
      {
        canRegisterAs: {
          teams: ['townsfolk', 'outsider'],
          alignments: ['good'],
        },
      },
    )
    const state = applyPerceptionOverrides(
      makeState({ players: [crier(), spy] }),
      {
        s: { team: 'townsfolk', alignment: 'good' },
      },
    )
    expect(didMinionNominate(state, state.players[0], ['s'])).toBe(false)
  })
})
