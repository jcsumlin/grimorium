import { describe, it, expect, beforeEach } from 'vitest'
import {
  checkWinCondition,
  getNextStep,
  getEvilStartingInfoStatus,
} from '../game'
import { perceive, getChoicesRevealedToDemon, resolveIntent } from '../pipeline'
import { isMalfunctioning } from '../effects'
import { getEvilTeamMembers } from '../../components/items/EvilTeamReveal'
import { resolveSlayerShot } from '../../components/screens/SlayerActionScreen'
import type { PlayerState } from '../types'
import {
  makePlayer,
  makeState,
  makeGameWithHistory,
  addEffectTo,
  resetPlayerCounter,
} from './helpers'

beforeEach(() => resetPlayerCounter())

/** A Lunatic who believes they are the given Demon. */
const lunatic = (id = 'lunatic', believed = 'imp') =>
  addEffectTo(makePlayer({ id, roleId: believed }), 'lunatic', {
    actualRole: 'lunatic',
  })

/** A Marionette who believes they are the given good character. */
const marionette = (id = 'marionette', believed = 'empath') =>
  addEffectTo(makePlayer({ id, roleId: believed }), 'marionette', {
    actualRole: 'marionette',
  })

const villagers = (count: number) =>
  Array.from({ length: count }, (_, i) =>
    makePlayer({ id: `v${i}`, roleId: 'villager' }),
  )

function nightGame(players: PlayerState[], round = 2) {
  const base = makeState({ phase: 'night', round, players })
  return makeGameWithHistory(
    [{ type: 'night_started', stateOverrides: { phase: 'night', round } }],
    base,
  )
}

describe('Lunatic', () => {
  it('registers as the Lunatic, an Outsider, and good', () => {
    const player = lunatic()
    const observer = makePlayer({ roleId: 'empath' })
    const state = makeState({ players: [player, observer] })
    for (const context of ['role', 'team', 'alignment'] as const) {
      expect(perceive(player, observer, context, state)).toEqual({
        roleId: 'lunatic',
        team: 'outsider',
        alignment: 'good',
      })
    }
  })

  it('has no working Demon ability', () => {
    expect(isMalfunctioning(lunatic())).toBe(true)
  })

  it('does not keep evil alive once the real Demon dies', () => {
    const deadImp = addEffectTo(makePlayer({ roleId: 'imp' }), 'dead')
    const state = makeState({
      players: [lunatic(), deadImp, ...villagers(3)],
    })
    expect(checkWinCondition(state)).toBe('townsfolk')
  })

  it('wakes before the real Demon, whatever the seating', () => {
    const game = nightGame([
      makePlayer({ id: 'imp', roleId: 'imp' }),
      lunatic(),
      ...villagers(3),
    ])
    expect(getNextStep(game)).toMatchObject({
      type: 'night_action',
      playerId: 'lunatic',
    })
  })

  it("reveals the Lunatic's choices tonight to the Demon", () => {
    const players = [
      makePlayer({ id: 'imp', roleId: 'imp' }),
      lunatic(),
      ...villagers(3),
    ]
    const game = makeGameWithHistory(
      [
        { type: 'night_started', stateOverrides: { phase: 'night', round: 2 } },
        {
          type: 'night_action',
          data: { playerId: 'lunatic', roleId: 'imp', targetId: 'v1' },
        },
      ],
      makeState({ phase: 'night', round: 2, players }),
    )
    expect(getChoicesRevealedToDemon(game)).toEqual([
      { playerId: 'lunatic', targetIds: ['v1'] },
    ])
  })

  it('is not hit by the Slayer', () => {
    const state = makeState({
      phase: 'day',
      players: [makePlayer({ id: 'slayer', roleId: 'slayer' }), lunatic()],
    })
    expect(
      resolveSlayerShot(state, 'slayer', 'lunatic')?.intent,
    ).toBeUndefined()
  })

  it('does not trigger a Scarlet Woman when killed', () => {
    const sw = addEffectTo(
      makePlayer({ id: 'sw', roleId: 'scarlet_woman' }),
      'demon_successor',
    )
    const players = [
      lunatic(),
      sw,
      makePlayer({ roleId: 'imp' }),
      ...villagers(3),
    ]
    const game = nightGame(players)
    const state = game.history.at(-1)!.stateAfter
    const result = resolveIntent(
      { type: 'execute', playerId: 'lunatic', cause: 'execution' },
      state,
      game,
    )
    if (result.type === 'needs_input') throw new Error('unexpected input')
    expect(result.stateChanges.changeRoles).toBeUndefined()
  })
})

describe('Marionette', () => {
  it('registers as the Marionette, a Minion, and evil', () => {
    const player = marionette()
    const observer = makePlayer({ roleId: 'empath' })
    const state = makeState({ players: [player, observer] })
    expect(perceive(player, observer, 'alignment', state)).toEqual({
      roleId: 'marionette',
      team: 'minion',
      alignment: 'evil',
    })
  })

  it('has no working ability', () => {
    expect(isMalfunctioning(marionette())).toBe(true)
  })

  it('is hidden from the evil team reveal, as is the Lunatic', () => {
    const viewer = makePlayer({ id: 'poisoner', roleId: 'poisoner' })
    const state = makeState({
      players: [
        viewer,
        makePlayer({ id: 'imp', roleId: 'imp' }),
        marionette(),
        lunatic('lun', 'fang_gu'),
      ],
    })
    expect(getEvilTeamMembers(state, viewer).map((m) => m.playerId)).toEqual([
      'imp',
    ])
  })
})

describe('First-night evil information', () => {
  it('wakes the Lunatic as a Demon but not the Marionette as a Minion', () => {
    const game = nightGame(
      [
        makePlayer({ id: 'imp', roleId: 'imp' }),
        makePlayer({ id: 'poisoner', roleId: 'poisoner' }),
        marionette(),
        lunatic(),
        ...villagers(3),
      ],
      1,
    )
    const statuses = getEvilStartingInfoStatus(game).map((s) => [
      s.playerId,
      s.kind,
    ])
    expect(statuses).toEqual([
      ['poisoner', 'minion'],
      ['imp', 'demon'],
      ['lunatic', 'demon'],
    ])
  })

  it('still wakes the real Demon in a small game to learn the Marionette', () => {
    const game = nightGame(
      [makePlayer({ id: 'imp', roleId: 'imp' }), marionette(), ...villagers(3)],
      1,
    )
    expect(getEvilStartingInfoStatus(game).map((s) => s.playerId)).toEqual([
      'imp',
    ])
  })

  it('skips evil information in a small game with no hidden players', () => {
    const game = nightGame(
      [makePlayer({ id: 'imp', roleId: 'imp' }), ...villagers(4)],
      1,
    )
    expect(getEvilStartingInfoStatus(game)).toEqual([])
  })
})
