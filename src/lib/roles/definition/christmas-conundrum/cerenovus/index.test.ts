import { describe, it, expect, beforeEach } from 'vitest'
import definition, { createCerenovusResult } from '.'
import { resolveCerenovusMadness } from '../../../../../components/screens/CerenovusMadnessScreen'
import { applyNightAction } from '../../../../game'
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
    harpyMadnessAction: '',
    harpyMadnessActionDescription: '',
    cerenovusMadnessAction: 'Cerenovus',
    cerenovusMadnessActionDescription: '',
  },
}

function setup(cerenovusEffects: string[] = []): Game {
  let cerenovus = makePlayer({ id: 'cer', roleId: 'cerenovus' })
  for (const e of cerenovusEffects) cerenovus = addEffectTo(cerenovus, e)
  return makeGame(
    makeState({
      phase: 'night',
      round: 1,
      players: [
        makePlayer({ id: 'imp', roleId: 'imp' }),
        cerenovus,
        makePlayer({ id: 'mad', roleId: 'empath' }),
        makePlayer({ id: 'other', roleId: 'monk' }),
      ],
    }),
  )
}

const find = (game: Game, id: string) =>
  getCurrentState(game).players.find((p) => p.id === id)!

describe('Cerenovus', () => {
  it('wakes while it has its ability', () => {
    const cer = makePlayer({ roleId: 'cerenovus' })
    expect(definition.shouldWake!(makeGame(), cer)).toBe(true)
    expect(definition.shouldWake!(makeGame(), addEffectTo(cer, 'dead'))).toBe(
      false,
    )
  })

  it('makes the player mad about being a good character', () => {
    const game = applyNightAction(
      setup(),
      createCerenovusResult(find(setup(), 'cer'), 'mad', 'chef'),
    )
    const madness = find(game, 'mad').effects.find(
      (e) => e.type === 'cerenovus_mad',
    )
    expect(madness?.data?.roleId).toBe('chef')
    expect(getAvailableDayActions(getCurrentState(game), t)).toHaveLength(1)
  })

  it('executes the mad player and ends the day when the madness is broken', () => {
    const game = applyNightAction(
      setup(),
      createCerenovusResult(find(setup(), 'cer'), 'mad', 'chef'),
    )
    const result = resolveCerenovusMadness(getCurrentState(game), 'mad')!
    expect(result.endsDay).toBe(true)

    const pipeline = resolveIntents(
      [result.intent!],
      getCurrentState(game),
      game,
    )
    if (pipeline.type !== 'resolved') throw new Error('expected resolved')
    const after = applyPipelineChanges(game, pipeline.stateChanges)
    expect(isAlive(find(after, 'mad'))).toBe(false)
    expect(after.history.some((e) => e.type === 'execution')).toBe(true)
  })

  it('has no effect while drunk or poisoned', () => {
    const game = setup(['poisoned'])
    const after = applyNightAction(
      game,
      createCerenovusResult(find(game, 'cer'), 'mad', 'chef'),
    )
    expect(hasEffect(find(after, 'mad'), 'cerenovus_mad')).toBe(false)
  })
})
