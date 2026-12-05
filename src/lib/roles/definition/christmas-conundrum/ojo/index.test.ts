import { describe, it, expect, beforeEach } from 'vitest'
import definition, { createOjoResult, getOjoMatches } from '.'
import { applyPipelineChanges, resolveIntents } from '../../../../pipeline'
import { getCurrentState, isAlive } from '../../../../types'
import {
  makePlayer,
  makeState,
  makeGame,
  addEffectTo,
  resetPlayerCounter,
} from '../../../../__tests__/helpers'

beforeEach(() => resetPlayerCounter())

const ojo = () => makePlayer({ id: 'ojo', roleId: 'ojo' })

describe('Ojo', () => {
  it('wakes while alive', () => {
    expect(definition.shouldWake!(makeGame(), ojo())).toBe(true)
    expect(definition.shouldWake!(makeGame(), addEffectTo(ojo(), 'dead'))).toBe(
      false,
    )
  })

  it('matches players by their real character', () => {
    const state = makeState({
      players: [
        ojo(),
        makePlayer({ id: 'empath', roleId: 'empath' }),
        addEffectTo(makePlayer({ id: 'drunk', roleId: 'empath' }), 'drunk', {
          actualRole: 'drunk',
        }),
      ],
    })
    expect(getOjoMatches(state, 'empath').map((p) => p.id)).toEqual(['empath'])
    expect(getOjoMatches(state, 'drunk').map((p) => p.id)).toEqual(['drunk'])
    expect(getOjoMatches(state, 'chef')).toEqual([])
  })

  it('kills every chosen victim', () => {
    const game = makeGame(
      makeState({
        phase: 'night',
        round: 2,
        players: [
          ojo(),
          makePlayer({ id: 'a', roleId: 'empath' }),
          makePlayer({ id: 'b', roleId: 'chef' }),
          makePlayer({ id: 'c', roleId: 'monk' }),
        ],
      }),
    )
    const result = createOjoResult(ojo(), 'washerwoman', ['a', 'b'], false)
    const pipeline = resolveIntents(
      result.intents!,
      getCurrentState(game),
      game,
    )
    if (pipeline.type !== 'resolved') throw new Error('expected resolved')
    const after = getCurrentState(
      applyPipelineChanges(game, pipeline.stateChanges),
    )
    expect(after.players.filter(isAlive).map((p) => p.id)).toEqual(['ojo', 'c'])
  })

  it('kills no one while drunk or poisoned', () => {
    const result = createOjoResult(
      addEffectTo(ojo(), 'poisoned'),
      'empath',
      ['a'],
      true,
    )
    expect(result.intents).toBeUndefined()
  })
})
