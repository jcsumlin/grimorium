import { describe, it, expect, beforeEach } from 'vitest'
import { resolveIntent, applyPipelineChanges } from '../../../pipeline'
import { getCurrentState, hasEffect, isAlive } from '../../../types'
import type { Game, PlayerState } from '../../../types'
import {
  makePlayer,
  makeState,
  makeGame,
  addEffectTo,
  resetPlayerCounter,
} from '../../../__tests__/helpers'

beforeEach(() => resetPlayerCounter())

const grandmother = () =>
  addEffectTo(
    makePlayer({ id: 'granny', roleId: 'grandmother' }),
    'grandmother',
  )

function grandchild(roleId = 'empath', ...effects: string[]): PlayerState {
  let player = makePlayer({ id: 'kid', roleId })
  player = {
    ...player,
    effects: [
      {
        id: 'gc',
        type: 'grandchild',
        sourcePlayerId: 'granny',
        expiresAt: 'never',
      },
    ],
  }
  for (const effect of effects) player = addEffectTo(player, effect)
  return player
}

function run(game: Game, intent: Parameters<typeof resolveIntent>[0]): Game {
  const result = resolveIntent(intent, getCurrentState(game), game)
  if (result.type === 'needs_input') throw new Error('unexpected input')
  return applyPipelineChanges(game, result.stateChanges)
}

const find = (game: Game, id: string) =>
  getCurrentState(game).players.find((p) => p.id === id)!

const demonKill = (targetId: string) => ({
  type: 'kill' as const,
  sourceId: 'imp',
  targetId,
  cause: 'demon',
})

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

describe('Grandmother', () => {
  it('dies when the Demon kills her Grandchild', () => {
    const game = run(
      makeGameWith([grandmother(), grandchild()]),
      demonKill('kid'),
    )
    expect(isAlive(find(game, 'kid'))).toBe(false)
    expect(isAlive(find(game, 'granny'))).toBe(false)
  })

  it('survives when her Grandchild is executed', () => {
    const game = run(makeGameWith([grandmother(), grandchild()], 'day'), {
      type: 'execute',
      playerId: 'kid',
      cause: 'execution',
    })
    expect(isAlive(find(game, 'kid'))).toBe(false)
    expect(isAlive(find(game, 'granny'))).toBe(true)
  })

  it('survives when her Grandchild is protected', () => {
    const game = run(
      makeGameWith([grandmother(), grandchild('soldier', 'safe')]),
      demonKill('kid'),
    )
    expect(isAlive(find(game, 'kid'))).toBe(true)
    expect(isAlive(find(game, 'granny'))).toBe(true)
  })

  it('survives when she is protected herself', () => {
    const game = run(
      makeGameWith([addEffectTo(grandmother(), 'safe'), grandchild()]),
      demonKill('kid'),
    )
    expect(isAlive(find(game, 'kid'))).toBe(false)
    expect(isAlive(find(game, 'granny'))).toBe(true)
  })

  it('survives when she is poisoned', () => {
    const game = run(
      makeGameWith([addEffectTo(grandmother(), 'poisoned'), grandchild()]),
      demonKill('kid'),
    )
    expect(isAlive(find(game, 'kid'))).toBe(false)
    expect(isAlive(find(game, 'granny'))).toBe(true)
  })

  it('loses the Grandchild marker when she dies', () => {
    const game = run(
      makeGameWith([grandmother(), grandchild()]),
      demonKill('granny'),
    )
    expect(hasEffect(find(game, 'kid'), 'grandchild')).toBe(false)
  })
})
