import { describe, it, expect, beforeEach } from 'vitest'
import definition, { countDeadEvil, getPossibleDeadEvilRange } from '.'
import {
  makePlayer,
  makeState,
  makeGame,
  addEffectTo,
  resetPlayerCounter,
} from '../../../../__tests__/helpers'

beforeEach(() => resetPlayerCounter())

const oracle = () => makePlayer({ id: 'oracle', roleId: 'oracle' })
const dead = (id: string, roleId: string) =>
  addEffectTo(makePlayer({ id, roleId }), 'dead')

describe('Oracle', () => {
  it('wakes while alive', () => {
    const player = oracle()
    expect(
      definition.shouldWake!(makeGame(makeState({ round: 2 })), player),
    ).toBe(true)
  })

  it('does not wake when dead', () => {
    const player = addEffectTo(oracle(), 'dead')
    expect(definition.shouldWake!(makeGame(), player)).toBe(false)
  })

  it('counts only dead evil players', () => {
    const state = makeState({
      players: [
        oracle(),
        dead('a', 'poisoner'),
        dead('b', 'villager'),
        dead('c', 'imp'),
        makePlayer({ id: 'd', roleId: 'spy' }),
      ],
    })
    expect(countDeadEvil(state, state.players[0])).toBe(2)
  })

  it('allows a dead Recluse to register as evil (false positive)', () => {
    const recluse = addEffectTo(
      addEffectTo(
        makePlayer({ id: 'recluse', roleId: 'recluse' }),
        'misregister',
        { canRegisterAs: { teams: ['minion', 'demon'], alignments: ['evil'] } },
      ),
      'dead',
    )
    const state = makeState({ players: [oracle(), recluse, dead('a', 'imp')] })
    expect(countDeadEvil(state, state.players[0])).toBe(1)
    expect(getPossibleDeadEvilRange(state, state.players[0])).toEqual({
      min: 1,
      max: 2,
    })
  })

  it('allows a dead Spy to register as good (false negative)', () => {
    const spy = addEffectTo(
      addEffectTo(makePlayer({ id: 'spy', roleId: 'spy' }), 'misregister', {
        canRegisterAs: { teams: ['townsfolk'], alignments: ['good'] },
      }),
      'dead',
    )
    const state = makeState({ players: [oracle(), spy] })
    expect(getPossibleDeadEvilRange(state, state.players[0])).toEqual({
      min: 0,
      max: 1,
    })
  })
})
