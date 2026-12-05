import { describe, it, expect, beforeEach } from 'vitest'
import definition, {
  createTyphonSetupResult,
  getTyphonLineSeats,
  planTyphonSwaps,
} from '.'
import { applySetupAction } from '../../../../game'
import { getCurrentState, hasEffect } from '../../../../types'
import { getTrueTeam } from '../../../index'
import {
  makePlayer,
  makeState,
  makeGame,
  addEffectTo,
  resetPlayerCounter,
} from '../../../../__tests__/helpers'

beforeEach(() => resetPlayerCounter())

describe('Lord of Typhon', () => {
  it('wakes while alive', () => {
    const lord = makePlayer({ roleId: 'lord_of_typhon' })
    expect(definition.shouldWake!(makeGame(), lord)).toBe(true)
  })

  it('needs a Minion on each side', () => {
    const state = makeState({
      players: [
        makePlayer({ id: 'a', roleId: 'empath' }),
        makePlayer({ id: 'lord', roleId: 'lord_of_typhon' }),
        makePlayer({ id: 'b', roleId: 'chef' }),
        makePlayer({ id: 'm1', roleId: 'poisoner' }),
        makePlayer({ id: 'm2', roleId: 'spy' }),
      ],
    })
    expect(getTyphonLineSeats(state, 'lord').map((p) => p.id)).toEqual([
      'b',
      'a',
    ])
    expect(planTyphonSwaps(state, 'lord')).toEqual([
      { seatPlayerId: 'b', minionId: 'm1' },
      { seatPlayerId: 'a', minionId: 'm2' },
    ])
  })

  it('needs no swaps when the line is already formed', () => {
    const state = makeState({
      players: [
        makePlayer({ id: 'm1', roleId: 'poisoner' }),
        makePlayer({ id: 'lord', roleId: 'lord_of_typhon' }),
        makePlayer({ id: 'm2', roleId: 'spy' }),
        makePlayer({ id: 'a', roleId: 'empath' }),
        makePlayer({ id: 'b', roleId: 'chef' }),
      ],
    })
    expect(planTyphonSwaps(state, 'lord')).toEqual([])
    expect(createTyphonSetupResult(state, [])).toEqual({})
  })

  it('swaps characters along with their effects', () => {
    const drunk = addEffectTo(
      makePlayer({ id: 'a', roleId: 'empath' }),
      'drunk',
      {
        actualRole: 'drunk',
      },
    )
    const spy = addEffectTo(
      makePlayer({ id: 'spy', roleId: 'spy' }),
      'misregister',
      {
        canRegisterAs: {
          teams: ['townsfolk', 'outsider'],
          alignments: ['good'],
        },
      },
    )
    const state = makeState({
      phase: 'setup',
      round: 0,
      players: [
        drunk,
        makePlayer({ id: 'lord', roleId: 'lord_of_typhon' }),
        makePlayer({ id: 'm1', roleId: 'poisoner' }),
        makePlayer({ id: 'x', roleId: 'chef' }),
        spy,
      ],
    })
    const swaps = planTyphonSwaps(state, 'lord')
    expect(swaps).toEqual([{ seatPlayerId: 'a', minionId: 'spy' }])

    const game = applySetupAction(
      makeGame(state),
      'lord',
      createTyphonSetupResult(state, swaps),
    )
    const after = getCurrentState(game)
    const seat = after.players.find((p) => p.id === 'a')!
    const old = after.players.find((p) => p.id === 'spy')!
    expect(seat.roleId).toBe('spy')
    expect(hasEffect(seat, 'misregister')).toBe(true)
    expect(hasEffect(seat, 'drunk')).toBe(false)
    expect(getTrueTeam(seat)).toBe('minion')
    expect(old.roleId).toBe('empath')
    expect(hasEffect(old, 'drunk')).toBe(true)
    expect(getTrueTeam(old)).toBe('outsider')
  })

  it('gives a Lunatic who believes they are the Lord of Typhon no line', () => {
    const lunatic = addEffectTo(
      makePlayer({ id: 'lun', roleId: 'lord_of_typhon' }),
      'lunatic',
      { actualRole: 'lunatic' },
    )
    const state = makeState({
      players: [
        makePlayer({ id: 'a', roleId: 'empath' }),
        lunatic,
        makePlayer({ id: 'm1', roleId: 'poisoner' }),
        makePlayer({ id: 'imp', roleId: 'imp' }),
      ],
    })
    expect(planTyphonSwaps(state, 'lun')).toEqual([])
  })
})
