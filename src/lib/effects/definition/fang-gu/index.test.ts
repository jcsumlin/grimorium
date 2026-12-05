import { describe, it, expect, beforeEach } from 'vitest'
import { resolveIntent, applyPipelineChanges } from '../../../pipeline'
import { getCurrentState, hasEffect, isAlive } from '../../../types'
import type { Game, PlayerState } from '../../../types'
import { KillIntent } from '../../../pipeline/types'
import {
  makePlayer,
  makeState,
  addEffectTo,
  makeGame,
  resetPlayerCounter,
} from '../../../__tests__/helpers'

beforeEach(() => resetPlayerCounter())

function setup(target: PlayerState, extraHistory?: (game: Game) => Game) {
  const fangGu = addEffectTo(
    makePlayer({ id: 'fg', roleId: 'fang_gu' }),
    'fang_gu',
  )
  const state = makeState({
    phase: 'night',
    round: 2,
    players: [
      fangGu,
      target,
      makePlayer({ id: 'p1', roleId: 'villager' }),
      makePlayer({ id: 'p2', roleId: 'villager' }),
      makePlayer({ id: 'p3', roleId: 'poisoner' }),
    ],
  })
  let game = makeGame(state)
  if (extraHistory) game = extraHistory(game)
  return game
}

function attack(game: Game, targetId: string) {
  const intent: KillIntent = {
    type: 'kill',
    sourceId: 'fg',
    targetId,
    cause: 'demon',
  }
  const result = resolveIntent(intent, getCurrentState(game), game)
  if (result.type === 'needs_input') throw new Error('unexpected input')
  return {
    result,
    state: getCurrentState(applyPipelineChanges(game, result.stateChanges)),
  }
}

const find = (players: PlayerState[], id: string) =>
  players.find((p) => p.id === id)!

describe('Fang Gu jump', () => {
  it('turns the first Outsider attacked into the Fang Gu and kills the old one', () => {
    const game = setup(makePlayer({ id: 'out', roleId: 'saint' }))
    const { result, state } = attack(game, 'out')

    expect(result.type).toBe('prevented')
    const outsider = find(state.players, 'out')
    expect(outsider.roleId).toBe('fang_gu')
    expect(isAlive(outsider)).toBe(true)
    expect(hasEffect(outsider, 'pending_role_reveal')).toBe(true)
    expect(hasEffect(outsider, 'fang_gu')).toBe(true)
    expect(isAlive(find(state.players, 'fg'))).toBe(false)
  })

  it('removes the old character effects (Saint martyrdom)', () => {
    const saint = addEffectTo(
      makePlayer({ id: 'out', roleId: 'saint' }),
      'martyrdom',
    )
    const { state } = attack(setup(saint), 'out')
    expect(hasEffect(find(state.players, 'out'), 'martyrdom')).toBe(false)
  })

  it('treats a Drunk who believes they are a Townsfolk as an Outsider', () => {
    const drunk = addEffectTo(
      makePlayer({ id: 'out', roleId: 'monk' }),
      'drunk',
      { actualRole: 'drunk' },
    )
    const { state } = attack(setup(drunk), 'out')
    const newFangGu = find(state.players, 'out')
    expect(newFangGu.roleId).toBe('fang_gu')
    expect(hasEffect(newFangGu, 'drunk')).toBe(false)
  })

  it('only happens once per game', () => {
    const first = setup(makePlayer({ id: 'out', roleId: 'saint' }))
    const jumped = applyPipelineChanges(first, {
      entries: [
        {
          type: 'role_changed',
          message: [],
          data: { fangGuJump: true },
        },
      ],
    })
    const { result, state } = attack(jumped, 'out')
    expect(result.type).toBe('resolved')
    expect(isAlive(find(state.players, 'out'))).toBe(false)
    expect(find(state.players, 'out').roleId).toBe('saint')
    expect(isAlive(find(state.players, 'fg'))).toBe(true)
  })

  it('kills non-Outsiders normally', () => {
    const { result, state } = attack(
      setup(makePlayer({ id: 'out', roleId: 'villager' })),
      'out',
    )
    expect(result.type).toBe('resolved')
    expect(isAlive(find(state.players, 'out'))).toBe(false)
    expect(isAlive(find(state.players, 'fg'))).toBe(true)
  })

  it('does not jump when the Outsider is protected', () => {
    const protectedSaint = addEffectTo(
      makePlayer({ id: 'out', roleId: 'saint' }),
      'safe',
    )
    const { result, state } = attack(setup(protectedSaint), 'out')
    expect(result.type).toBe('prevented')
    expect(find(state.players, 'out').roleId).toBe('saint')
    expect(isAlive(find(state.players, 'fg'))).toBe(true)
  })

  it('does not jump onto a dead Outsider', () => {
    const deadSaint = addEffectTo(
      makePlayer({ id: 'out', roleId: 'saint' }),
      'dead',
    )
    const { state } = attack(setup(deadSaint), 'out')
    expect(find(state.players, 'out').roleId).toBe('saint')
    expect(isAlive(find(state.players, 'fg'))).toBe(true)
  })
})
