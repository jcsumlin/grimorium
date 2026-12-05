import { describe, it, expect, beforeEach } from 'vitest'
import { resolveIntent, applyPipelineChanges } from '../../../pipeline'
import { getCurrentState, hasEffect, isAlive } from '../../../types'
import type { Game, PlayerState } from '../../../types'
import { Intent } from '../../../pipeline/types'
import { hasActiveAbility, isMalfunctioning } from '../..'
import { getRole } from '../../../roles'
import { getNearestTownsfolkNeighbors } from './neighbors'
import {
  makePlayer,
  makeState,
  addEffectTo,
  makeGame,
  resetPlayerCounter,
} from '../../../__tests__/helpers'

beforeEach(() => resetPlayerCounter())

const vigormortis = () =>
  addEffectTo(makePlayer({ id: 'vig', roleId: 'vigormortis' }), 'vigormortis')

function makeGameWith(players: PlayerState[]): Game {
  return makeGame(makeState({ phase: 'night', round: 2, players }))
}

function kill(targetId: string): Intent {
  return { type: 'kill', sourceId: 'vig', targetId, cause: 'demon' }
}

const find = (game: Game, id: string) =>
  getCurrentState(game).players.find((p) => p.id === id)!

describe('getNearestTownsfolkNeighbors', () => {
  it('skips Outsiders, Minions and Drunks to find the closest Townsfolk', () => {
    const state = makeState({
      players: [
        makePlayer({ id: 'a', roleId: 'monk' }),
        makePlayer({ id: 'b', roleId: 'saint' }),
        makePlayer({ id: 'minion', roleId: 'poisoner' }),
        addEffectTo(makePlayer({ id: 'c', roleId: 'empath' }), 'drunk', {
          actualRole: 'drunk',
        }),
        makePlayer({ id: 'd', roleId: 'oracle' }),
      ],
    })
    expect(getNearestTownsfolkNeighbors(state, 'minion')).toEqual(['d', 'a'])
  })

  it('counts dead Townsfolk', () => {
    const state = makeState({
      players: [
        addEffectTo(makePlayer({ id: 'a', roleId: 'monk' }), 'dead'),
        makePlayer({ id: 'minion', roleId: 'spy' }),
        makePlayer({ id: 'b', roleId: 'saint' }),
      ],
    })
    expect(getNearestTownsfolkNeighbors(state, 'minion')).toEqual(['a'])
  })
})

describe('Vigormortis killing a Minion', () => {
  it('empowers the Minion and poisons their only Townsfolk neighbour', () => {
    const game = makeGameWith([
      vigormortis(),
      makePlayer({ id: 'minion', roleId: 'poisoner' }),
      makePlayer({ id: 'tf', roleId: 'monk' }),
      makePlayer({ id: 'out', roleId: 'saint' }),
    ])
    const result = resolveIntent(kill('minion'), getCurrentState(game), game)
    expect(result.type).toBe('resolved')
    if (result.type !== 'resolved') return

    const after = applyPipelineChanges(game, result.stateChanges)
    const minion = find(after, 'minion')
    expect(isAlive(minion)).toBe(false)
    expect(hasActiveAbility(minion)).toBe(true)
    expect(getRole('poisoner')!.shouldWake!(after, minion)).toBe(true)
    expect(isMalfunctioning(find(after, 'tf'))).toBe(true)
  })

  it('asks the Storyteller to choose when two Townsfolk are equally close', () => {
    const game = makeGameWith([
      vigormortis(),
      makePlayer({ id: 'left', roleId: 'monk' }),
      makePlayer({ id: 'minion', roleId: 'spy' }),
      makePlayer({ id: 'right', roleId: 'oracle' }),
    ])
    const result = resolveIntent(kill('minion'), getCurrentState(game), game)
    expect(result.type).toBe('needs_input')
    if (result.type !== 'needs_input') return

    const resumed = result.resume('right')
    expect(resumed.type).toBe('resolved')
    if (resumed.type !== 'resolved') return
    const after = applyPipelineChanges(game, resumed.stateChanges)
    expect(isMalfunctioning(find(after, 'right'))).toBe(true)
    expect(isMalfunctioning(find(after, 'left'))).toBe(false)
  })

  it('does nothing extra when killing a non-Minion', () => {
    const game = makeGameWith([
      vigormortis(),
      makePlayer({ id: 'tf', roleId: 'monk' }),
      makePlayer({ id: 'minion', roleId: 'poisoner' }),
    ])
    const result = resolveIntent(kill('tf'), getCurrentState(game), game)
    if (result.type !== 'resolved') throw new Error('expected resolved')
    const after = applyPipelineChanges(game, result.stateChanges)
    expect(hasActiveAbility(find(after, 'tf'))).toBe(false)
    expect(isMalfunctioning(find(after, 'minion'))).toBe(false)
  })

  it('lifts the poison and the Minion ability when the Vigormortis dies', () => {
    let game = makeGameWith([
      vigormortis(),
      makePlayer({ id: 'minion', roleId: 'poisoner' }),
      makePlayer({ id: 'tf', roleId: 'monk' }),
      makePlayer({ id: 'out', roleId: 'saint' }),
    ])
    const first = resolveIntent(kill('minion'), getCurrentState(game), game)
    if (first.type !== 'resolved') throw new Error('expected resolved')
    game = applyPipelineChanges(game, first.stateChanges)
    expect(isMalfunctioning(find(game, 'tf'))).toBe(true)

    const death = resolveIntent(
      { type: 'execute', playerId: 'vig', cause: 'execution' },
      getCurrentState(game),
      game,
    )
    if (death.type !== 'resolved') throw new Error('expected resolved')
    game = applyPipelineChanges(game, death.stateChanges)

    expect(isMalfunctioning(find(game, 'tf'))).toBe(false)
    expect(hasActiveAbility(find(game, 'minion'))).toBe(false)
  })

  it("keeps the dead Minion's poison on its target", () => {
    const poisoned = addEffectTo(
      makePlayer({ id: 'victim', roleId: 'empath' }),
      'poisoned',
    )
    poisoned.effects[0].sourcePlayerId = 'minion'
    const game = makeGameWith([
      vigormortis(),
      makePlayer({ id: 'minion', roleId: 'poisoner' }),
      poisoned,
    ])
    const result = resolveIntent(kill('minion'), getCurrentState(game), game)
    if (result.type !== 'resolved') throw new Error('expected resolved')
    const after = applyPipelineChanges(game, result.stateChanges)
    expect(hasEffect(find(after, 'victim'), 'poisoned')).toBe(true)
  })
})
