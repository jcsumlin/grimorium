import { describe, it, expect, beforeEach } from 'vitest'
import { resolveIntent, applyPipelineChanges } from '../../../pipeline'
import { getCurrentState, hasEffect, isAlive } from '../../../types'
import type { Game, PlayerState } from '../../../types'
import { getFarmerCandidates } from '.'
import {
  makePlayer,
  makeState,
  makeGame,
  addEffectTo,
  resetPlayerCounter,
} from '../../../__tests__/helpers'

beforeEach(() => resetPlayerCounter())

const farmer = () =>
  addEffectTo(makePlayer({ id: 'farmer', roleId: 'farmer' }), 'farmer')

function makeGameWith(
  players: PlayerState[],
  phase: 'night' | 'day' = 'night',
) {
  return makeGame(
    makeState({
      phase,
      round: 2,
      players: [makePlayer({ id: 'imp', roleId: 'imp' }), ...players],
    }),
  )
}

const find = (game: Game, id: string) =>
  getCurrentState(game).players.find((p) => p.id === id)!

const killFarmer = {
  type: 'kill' as const,
  sourceId: 'imp',
  targetId: 'farmer',
  cause: 'demon',
}

describe('Farmer', () => {
  it('asks for a new Farmer when killed at night', () => {
    const soldier = addEffectTo(
      makePlayer({ id: 'soldier', roleId: 'soldier' }),
      'safe',
    )
    const game = makeGameWith([farmer(), soldier])
    const result = resolveIntent(killFarmer, getCurrentState(game), game)
    expect(result.type).toBe('needs_input')
    if (result.type !== 'needs_input') return

    const resumed = result.resume('soldier')
    if (resumed.type !== 'resolved') throw new Error('expected resolved')
    const after = applyPipelineChanges(game, resumed.stateChanges)

    const successor = find(after, 'soldier')
    expect(isAlive(find(after, 'farmer'))).toBe(false)
    expect(successor.roleId).toBe('farmer')
    expect(hasEffect(successor, 'farmer')).toBe(true)
    expect(hasEffect(successor, 'safe')).toBe(false)
    expect(hasEffect(successor, 'pending_role_reveal')).toBe(true)
  })

  it('does nothing when the Farmer dies during the day', () => {
    const game = makeGameWith(
      [farmer(), makePlayer({ id: 'a', roleId: 'empath' })],
      'day',
    )
    const result = resolveIntent(
      { type: 'execute', playerId: 'farmer', cause: 'execution' },
      getCurrentState(game),
      game,
    )
    expect(result.type).toBe('resolved')
  })

  it('does nothing when the Farmer is poisoned', () => {
    const game = makeGameWith([
      addEffectTo(farmer(), 'poisoned'),
      makePlayer({ id: 'a', roleId: 'empath' }),
    ])
    const result = resolveIntent(killFarmer, getCurrentState(game), game)
    expect(result.type).toBe('resolved')
  })

  it('only offers alive good players', () => {
    const state = makeState({
      players: [
        farmer(),
        makePlayer({ id: 'good', roleId: 'empath' }),
        makePlayer({ id: 'outsider', roleId: 'saint' }),
        makePlayer({ id: 'minion', roleId: 'poisoner' }),
        addEffectTo(makePlayer({ id: 'dead', roleId: 'chef' }), 'dead'),
        addEffectTo(
          makePlayer({ id: 'marionette', roleId: 'chef' }),
          'marionette',
          {
            actualRole: 'marionette',
          },
        ),
      ],
    })
    expect(getFarmerCandidates(state, 'farmer').map((p) => p.id)).toEqual([
      'good',
      'outsider',
    ])
  })
})
