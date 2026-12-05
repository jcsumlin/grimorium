import { describe, it, expect, beforeEach } from 'vitest'
import { resolveIntents, applyPipelineChanges } from '../pipeline'
import { getCurrentState, isAlive } from '../types'
import {
  makePlayer,
  makeState,
  makeGame,
  addEffectTo,
  resetPlayerCounter,
} from './helpers'

beforeEach(() => resetPlayerCounter())

describe('resolveIntents', () => {
  it('resolves several intents into one result', () => {
    const game = makeGame(
      makeState({
        phase: 'night',
        round: 2,
        players: [
          makePlayer({ id: 'demon', roleId: 'imp' }),
          makePlayer({ id: 'a', roleId: 'villager' }),
          makePlayer({ id: 'b', roleId: 'villager' }),
        ],
      }),
    )
    const result = resolveIntents(
      [
        { type: 'kill', sourceId: 'demon', targetId: 'a', cause: 'demon' },
        { type: 'kill', sourceId: 'demon', targetId: 'b', cause: 'demon' },
      ],
      getCurrentState(game),
      game,
    )
    expect(result.type).toBe('resolved')
    if (result.type !== 'resolved') return
    const after = getCurrentState(
      applyPipelineChanges(game, result.stateChanges),
    )
    expect(after.players.filter(isAlive).map((p) => p.id)).toEqual(['demon'])
  })

  it('lets each intent see the state left by the ones before it', () => {
    // The second kill of the same player must not add a second death.
    const game = makeGame(
      makeState({
        phase: 'night',
        round: 2,
        players: [
          makePlayer({ id: 'demon', roleId: 'imp' }),
          makePlayer({ id: 'a', roleId: 'villager' }),
        ],
      }),
    )
    const kill = {
      type: 'kill' as const,
      sourceId: 'demon',
      targetId: 'a',
      cause: 'demon',
    }
    const result = resolveIntents([kill, kill], getCurrentState(game), game)
    if (result.type !== 'resolved') throw new Error('expected resolved')
    expect(result.stateChanges.addEffects?.a).toHaveLength(1)
  })

  it('keeps a lone intent prevented when protected', () => {
    const game = makeGame(
      makeState({
        phase: 'night',
        round: 2,
        players: [
          makePlayer({ id: 'demon', roleId: 'imp' }),
          addEffectTo(makePlayer({ id: 'a', roleId: 'soldier' }), 'safe'),
        ],
      }),
    )
    const result = resolveIntents(
      [{ type: 'kill', sourceId: 'demon', targetId: 'a', cause: 'demon' }],
      getCurrentState(game),
      game,
    )
    expect(result.type).toBe('prevented')
  })
})
