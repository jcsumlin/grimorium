import { describe, it, expect, beforeEach } from 'vitest'
import definition, {
  getBalloonistCandidates,
  getLastBalloonistShown,
  getShownCharacterType,
} from '.'
import {
  makePlayer,
  makeState,
  makeGame,
  makeGameWithHistory,
  addEffectTo,
  resetPlayerCounter,
} from '../../../../__tests__/helpers'

beforeEach(() => resetPlayerCounter())

const balloonist = () => makePlayer({ id: 'bal', roleId: 'balloonist' })

function players() {
  return [
    balloonist(),
    makePlayer({ id: 'tf', roleId: 'empath' }),
    makePlayer({ id: 'out', roleId: 'saint' }),
    makePlayer({ id: 'min', roleId: 'poisoner' }),
    makePlayer({ id: 'dem', roleId: 'imp' }),
    addEffectTo(
      makePlayer({ id: 'recluse', roleId: 'recluse' }),
      'misregister',
      {
        canRegisterAs: { teams: ['minion', 'demon'], alignments: ['evil'] },
      },
    ),
  ]
}

describe('Balloonist', () => {
  it('wakes every night while alive', () => {
    expect(definition.shouldWake!(makeGame(), balloonist())).toBe(true)
    expect(
      definition.shouldWake!(makeGame(), addEffectTo(balloonist(), 'dead')),
    ).toBe(false)
  })

  it('can be shown anyone on the first night', () => {
    const state = makeState({ players: players() })
    expect(getBalloonistCandidates(state, state.players[0], null)).toHaveLength(
      5,
    )
  })

  it('must be shown a different character type than last night', () => {
    const state = makeState({ players: players() })
    const ids = getBalloonistCandidates(
      state,
      state.players[0],
      'outsider',
    ).map((p) => p.id)
    expect(ids).toEqual(['tf', 'min', 'dem', 'recluse'])
  })

  it('lets a Recluse count as a Minion after an Outsider (false positive)', () => {
    const state = makeState({ players: players() })
    const recluse = state.players[5]
    expect(
      getShownCharacterType(state, state.players[0], recluse, 'outsider'),
    ).toBe('minion')
  })

  it('can be shown the same type while drunk or poisoned', () => {
    const state = makeState({ players: players() })
    expect(
      getBalloonistCandidates(state, state.players[0], 'outsider', true),
    ).toHaveLength(5)
  })

  it('remembers who was shown last', () => {
    const game = makeGameWithHistory([
      {
        type: 'night_action',
        data: {
          roleId: 'balloonist',
          playerId: 'bal',
          shownPlayerId: 'tf',
          shownTeam: 'townsfolk',
        },
      },
      {
        type: 'night_action',
        data: {
          roleId: 'balloonist',
          playerId: 'bal',
          shownPlayerId: 'min',
          shownTeam: 'minion',
        },
      },
    ])
    expect(getLastBalloonistShown(game, 'bal')).toEqual({
      playerId: 'min',
      team: 'minion',
    })
    expect(getLastBalloonistShown(game, 'other')).toBeNull()
  })
})
