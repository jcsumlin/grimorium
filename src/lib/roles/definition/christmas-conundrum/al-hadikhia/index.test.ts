import { describe, it, expect, beforeEach } from 'vitest'
import definition, { createAlHadikhiaResult } from '.'
import { applyNightAction } from '../../../../game'
import { applyPipelineChanges, resolveIntents } from '../../../../pipeline'
import { getCurrentState, isAlive } from '../../../../types'
import type { Game } from '../../../../types'
import type { NightActionResult } from '../../../types'
import {
  makePlayer,
  makeState,
  makeGame,
  addEffectTo,
  resetPlayerCounter,
} from '../../../../__tests__/helpers'

beforeEach(() => resetPlayerCounter())

const demon = () => makePlayer({ id: 'al', roleId: 'al_hadikhia' })

function setup(): Game {
  return makeGame(
    makeState({
      phase: 'night',
      round: 2,
      players: [
        demon(),
        makePlayer({ id: 'a', roleId: 'empath' }),
        makePlayer({ id: 'b', roleId: 'chef' }),
        addEffectTo(makePlayer({ id: 'c', roleId: 'monk' }), 'dead'),
        makePlayer({ id: 'd', roleId: 'saint' }),
      ],
    }),
  )
}

function apply(game: Game, result: NightActionResult): Game {
  let after = applyNightAction(game, result)
  if (result.intents?.length) {
    const pipeline = resolveIntents(
      result.intents,
      getCurrentState(after),
      after,
    )
    if (pipeline.type !== 'resolved') throw new Error('expected resolved')
    after = applyPipelineChanges(after, pipeline.stateChanges)
  }
  return after
}

const alive = (game: Game) =>
  getCurrentState(game)
    .players.filter(isAlive)
    .map((p) => p.id)

describe('Al-Hadikhia', () => {
  it('wakes while alive', () => {
    expect(definition.shouldWake!(makeGame(), demon())).toBe(true)
  })

  it('kills all 3 when they all choose to live', () => {
    const game = setup()
    const after = apply(
      game,
      createAlHadikhiaResult(getCurrentState(game), demon(), [
        { playerId: 'a', live: true },
        { playerId: 'b', live: true },
        { playerId: 'c', live: true },
      ]),
    )
    expect(alive(after)).toEqual(['al', 'd'])
  })

  it('kills those who choose to die and revives dead players who choose to live', () => {
    const game = setup()
    const after = apply(
      game,
      createAlHadikhiaResult(getCurrentState(game), demon(), [
        { playerId: 'a', live: false },
        { playerId: 'b', live: true },
        { playerId: 'c', live: true },
      ]),
    )
    expect(alive(after)).toEqual(['al', 'b', 'c', 'd'])
    expect(after.history.some((e) => e.type === 'resurrected')).toBe(true)
  })

  it('does nothing while drunk or poisoned', () => {
    const game = setup()
    const result = createAlHadikhiaResult(
      getCurrentState(game),
      addEffectTo(demon(), 'poisoned'),
      [
        { playerId: 'a', live: false },
        { playerId: 'b', live: true },
        { playerId: 'c', live: true },
      ],
    )
    expect(alive(apply(game, result))).toEqual(alive(game))
  })

  it('may choose no one', () => {
    const game = setup()
    const result = createAlHadikhiaResult(getCurrentState(game), demon(), [])
    expect(result.intents).toBeUndefined()
    expect(alive(apply(game, result))).toEqual(alive(game))
  })
})
