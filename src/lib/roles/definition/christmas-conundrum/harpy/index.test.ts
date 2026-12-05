import { describe, it, expect, beforeEach } from 'vitest'
import definition, { createHarpyResult } from '.'
import { resolveHarpyMadness } from '../../../../../components/screens/HarpyMadnessScreen'
import { applyNightAction, startNight } from '../../../../game'
import {
  applyPipelineChanges,
  getAvailableDayActions,
  resolveIntents,
} from '../../../../pipeline'
import { getCurrentState, hasEffect, isAlive } from '../../../../types'
import type { Game } from '../../../../types'
import {
  makePlayer,
  makeState,
  makeGame,
  addEffectTo,
  resetPlayerCounter,
} from '../../../../__tests__/helpers'

beforeEach(() => resetPlayerCounter())

const t = {
  game: {
    harpyMadnessAction: 'Harpy',
    harpyMadnessActionDescription: '',
    cerenovusMadnessAction: 'Cerenovus',
    cerenovusMadnessActionDescription: '',
  },
}

function setup(harpyEffects: string[] = []): Game {
  let harpy = makePlayer({ id: 'harpy', roleId: 'harpy' })
  for (const e of harpyEffects) harpy = addEffectTo(harpy, e)
  return makeGame(
    makeState({
      phase: 'night',
      round: 1,
      players: [
        makePlayer({ id: 'imp', roleId: 'imp' }),
        harpy,
        makePlayer({ id: 'mad', roleId: 'empath' }),
        makePlayer({ id: 'target', roleId: 'chef' }),
        makePlayer({ id: 'other', roleId: 'monk' }),
      ],
    }),
  )
}

const find = (game: Game, id: string) =>
  getCurrentState(game).players.find((p) => p.id === id)!

function choose(game: Game): Game {
  return applyNightAction(
    game,
    createHarpyResult(find(game, 'harpy'), 'mad', 'target'),
  )
}

function asDay(game: Game): Game {
  return applyPipelineChanges(game, {
    entries: [{ type: 'day_started', message: [], data: {} }],
    stateUpdates: { phase: 'day' },
  })
}

describe('Harpy', () => {
  it('wakes while it has its ability', () => {
    const harpy = makePlayer({ roleId: 'harpy' })
    expect(definition.shouldWake!(makeGame(), harpy)).toBe(true)
    expect(definition.shouldWake!(makeGame(), addEffectTo(harpy, 'dead'))).toBe(
      false,
    )
  })

  it('makes the 1st player mad and gives the Storyteller a day action', () => {
    const game = asDay(choose(setup()))
    expect(hasEffect(find(game, 'mad'), 'harpy_mad')).toBe(true)
    const actions = getAvailableDayActions(getCurrentState(game), t)
    expect(actions.map((a) => a.playerId)).toEqual(['mad'])
  })

  it('kills the chosen players when the madness is broken', () => {
    const game = asDay(choose(setup()))
    const result = resolveHarpyMadness(getCurrentState(game), 'mad', [
      'mad',
      'target',
    ])!
    let after = applyPipelineChanges(game, {
      entries: result.entries,
      removeEffects: result.removeEffects,
    })
    const pipeline = resolveIntents(
      result.intents!,
      getCurrentState(after),
      after,
    )
    if (pipeline.type !== 'resolved') throw new Error('expected resolved')
    after = applyPipelineChanges(after, pipeline.stateChanges)

    expect(isAlive(find(after, 'mad'))).toBe(false)
    expect(isAlive(find(after, 'target'))).toBe(false)
    expect(hasEffect(find(after, 'mad'), 'harpy_mad')).toBe(false)
  })

  it('only kills living players', () => {
    let game = asDay(choose(setup()))
    game = applyPipelineChanges(game, {
      entries: [],
      addEffects: { target: [{ type: 'dead', expiresAt: 'never' }] },
    })
    const result = resolveHarpyMadness(getCurrentState(game), 'mad', [
      'target',
    ])!
    expect(result.intents).toEqual([])
  })

  it('has no effect while drunk or poisoned', () => {
    const game = choose(setup(['poisoned']))
    expect(hasEffect(find(game, 'mad'), 'harpy_mad')).toBe(false)
  })

  it('ends the madness at the end of the day', () => {
    const night = startNight(asDay(choose(setup())))
    expect(hasEffect(find(night, 'mad'), 'harpy_mad')).toBe(false)
  })
})
