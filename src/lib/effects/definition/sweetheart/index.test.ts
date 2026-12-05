import { describe, it, expect, beforeEach } from 'vitest'
import { resolveIntent, applyPipelineChanges } from '../../../pipeline'
import { getCurrentState, isAlive } from '../../../types'
import type { Game, PlayerState } from '../../../types'
import type { Intent } from '../../../pipeline/types'
import { isMalfunctioning } from '../..'
import {
  makePlayer,
  makeState,
  makeGame,
  addEffectTo,
  resetPlayerCounter,
} from '../../../__tests__/helpers'

beforeEach(() => resetPlayerCounter())

const sweetheart = () =>
  addEffectTo(makePlayer({ id: 'sweet', roleId: 'sweetheart' }), 'sweetheart')

function makeGameWith(
  players: PlayerState[],
  phase: 'night' | 'day' = 'night',
) {
  return makeGame(
    makeState({
      phase,
      round: 2,
      players: [
        makePlayer({ id: 'imp', roleId: 'imp' }),
        makePlayer({ id: 'empath', roleId: 'empath' }),
        ...players,
      ],
    }),
  )
}

const find = (game: Game, id: string) =>
  getCurrentState(game).players.find((p) => p.id === id)!

function dieAndChoose(game: Game, intent: Intent, chosen: string): Game {
  const result = resolveIntent(intent, getCurrentState(game), game)
  if (result.type !== 'needs_input') throw new Error('expected input')
  const resumed = result.resume(chosen)
  if (resumed.type !== 'resolved') throw new Error('expected resolved')
  return applyPipelineChanges(game, resumed.stateChanges)
}

describe('Sweetheart', () => {
  it('makes a player drunk for good when killed at night', () => {
    const game = dieAndChoose(
      makeGameWith([sweetheart()]),
      { type: 'kill', sourceId: 'imp', targetId: 'sweet', cause: 'demon' },
      'empath',
    )
    expect(isAlive(find(game, 'sweet'))).toBe(false)
    expect(isMalfunctioning(find(game, 'empath'))).toBe(true)
  })

  it('also triggers when executed', () => {
    const game = dieAndChoose(
      makeGameWith([sweetheart()], 'day'),
      { type: 'execute', playerId: 'sweet', cause: 'execution' },
      'empath',
    )
    expect(isMalfunctioning(find(game, 'empath'))).toBe(true)
  })

  it('does not trigger when protected', () => {
    const game = makeGameWith([addEffectTo(sweetheart(), 'safe')])
    const result = resolveIntent(
      { type: 'kill', sourceId: 'imp', targetId: 'sweet', cause: 'demon' },
      getCurrentState(game),
      game,
    )
    expect(result.type).toBe('prevented')
  })
})
