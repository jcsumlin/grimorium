import { describe, it, expect, beforeEach } from 'vitest'
import definition, { getGrandchildCandidates, getGrandchildShownRole } from '.'
import { applyPerceptionOverrides } from '../../../../pipeline'
import {
  makePlayer,
  makeState,
  makeGame,
  addEffectTo,
  resetPlayerCounter,
} from '../../../../__tests__/helpers'

beforeEach(() => resetPlayerCounter())

const granny = () => makePlayer({ id: 'granny', roleId: 'grandmother' })

describe('Grandmother', () => {
  it('wakes on the first night only', () => {
    expect(
      definition.shouldWake!(makeGame(makeState({ round: 1 })), granny()),
    ).toBe(true)
    expect(
      definition.shouldWake!(makeGame(makeState({ round: 2 })), granny()),
    ).toBe(false)
  })

  it('offers only good players as the Grandchild', () => {
    const state = makeState({
      players: [
        granny(),
        makePlayer({ id: 'tf', roleId: 'empath' }),
        addEffectTo(makePlayer({ id: 'drunk', roleId: 'chef' }), 'drunk', {
          actualRole: 'drunk',
        }),
        makePlayer({ id: 'minion', roleId: 'poisoner' }),
        addEffectTo(makePlayer({ id: 'mario', roleId: 'chef' }), 'marionette', {
          actualRole: 'marionette',
        }),
      ],
    })
    expect(
      getGrandchildCandidates(state, state.players[0]).map((p) => p.id),
    ).toEqual(['tf', 'drunk'])
    expect(getGrandchildCandidates(state, state.players[0], true)).toHaveLength(
      4,
    )
  })

  it('shows a Drunk Grandchild as the Drunk', () => {
    const drunk = addEffectTo(makePlayer({ roleId: 'chef' }), 'drunk', {
      actualRole: 'drunk',
    })
    const state = makeState({ players: [granny(), drunk] })
    expect(getGrandchildShownRole(state, state.players[0], drunk)).toBe('drunk')
  })

  it('shows a misregistering player as the character they register as', () => {
    const spy = addEffectTo(
      makePlayer({ id: 'spy', roleId: 'spy' }),
      'misregister',
      {
        canRegisterAs: { teams: ['townsfolk'], alignments: ['good'] },
      },
    )
    const state = applyPerceptionOverrides(
      makeState({ players: [granny(), spy] }),
      {
        spy: { roleId: 'empath', team: 'townsfolk', alignment: 'good' },
      },
    )
    expect(
      getGrandchildShownRole(state, state.players[0], state.players[1]),
    ).toBe('empath')
  })
})
