import { describe, it, expect, beforeEach } from 'vitest'
import { resolveIntent, applyPipelineChanges } from '../../../pipeline'
import { getCurrentState, hasEffect } from '../../../types'
import type { Game, PlayerState } from '../../../types'
import { getGrantedRoleId, isMalfunctioning } from '../..'
import {
  getNightRolesStatus,
  checkEndOfDayWinConditions,
} from '../../../game'
import { createDrunkSetupResult } from '../../../roles/definition/trouble-brewing/drunk'
import {
  makePlayer,
  makeState,
  makeGame,
  makeGameWithHistory,
  addEffectTo,
  resetPlayerCounter,
} from '../../../__tests__/helpers'

beforeEach(() => resetPlayerCounter())

const cannibal = () =>
  addEffectTo(makePlayer({ id: 'cannibal', roleId: 'cannibal' }), 'cannibal')

function dayGame(players: PlayerState[]): Game {
  return makeGame(makeState({ phase: 'day', round: 2, players }))
}

/** Execute a player, answering any Storyteller prompt with `uiAnswer`. */
function execute(game: Game, playerId: string, uiAnswer?: string): Game {
  let result = resolveIntent(
    { type: 'execute', playerId, cause: 'execution' },
    getCurrentState(game),
    game,
  )
  if (result.type === 'needs_input') {
    if (!uiAnswer) throw new Error('unexpected Storyteller prompt')
    result = result.resume(uiAnswer)
  }
  if (result.type === 'needs_input') throw new Error('still needs input')
  return applyPipelineChanges(game, result.stateChanges)
}

const find = (game: Game, id: string) =>
  getCurrentState(game).players.find((p) => p.id === id)!

describe('Cannibal', () => {
  it('gains the ability of a good executee', () => {
    const game = execute(
      dayGame([cannibal(), makePlayer({ id: 'monk', roleId: 'monk' })]),
      'monk',
    )
    const eater = find(game, 'cannibal')
    expect(getGrantedRoleId(eater)).toBe('monk')
    expect(isMalfunctioning(eater)).toBe(false)
    expect(hasEffect(find(game, 'monk'), 'cannibal_lunch')).toBe(true)
  })

  it('is poisoned with a fake ability chosen by the Storyteller after an evil executee', () => {
    const players = [cannibal(), makePlayer({ id: 'spy', roleId: 'spy' })]
    const prompt = resolveIntent(
      { type: 'execute', playerId: 'spy', cause: 'execution' },
      makeState({ phase: 'day', players }),
      dayGame(players),
    )
    expect(prompt.type).toBe('needs_input')

    const game = execute(dayGame(players), 'spy', 'empath')
    const eater = find(game, 'cannibal')
    expect(getGrantedRoleId(eater)).toBe('empath')
    expect(isMalfunctioning(eater)).toBe(true)
  })

  it('is cured, and switches ability, when a good player is next executed', () => {
    let game = dayGame([
      cannibal(),
      makePlayer({ id: 'spy', roleId: 'spy' }),
      makePlayer({ id: 'oracle', roleId: 'oracle' }),
    ])
    game = execute(game, 'spy', 'empath')
    game = execute(game, 'oracle')

    const eater = find(game, 'cannibal')
    expect(getGrantedRoleId(eater)).toBe('oracle')
    expect(isMalfunctioning(eater)).toBe(false)
    expect(hasEffect(find(game, 'spy'), 'cannibal_lunch')).toBe(false)
    expect(hasEffect(find(game, 'oracle'), 'cannibal_lunch')).toBe(true)
  })

  it('takes on passive abilities and drops them on the next lunch', () => {
    let game = dayGame([
      cannibal(),
      makePlayer({ id: 'soldier', roleId: 'soldier' }),
      makePlayer({ id: 'monk', roleId: 'monk' }),
    ])
    game = execute(game, 'soldier')
    expect(hasEffect(find(game, 'cannibal'), 'safe')).toBe(true)
    game = execute(game, 'monk')
    expect(hasEffect(find(game, 'cannibal'), 'safe')).toBe(false)
  })

  it('gains nothing from executing a dead player', () => {
    const game = execute(
      dayGame([
        cannibal(),
        addEffectTo(makePlayer({ id: 'monk', roleId: 'monk' }), 'dead'),
      ]),
      'monk',
    )
    expect(getGrantedRoleId(find(game, 'cannibal'))).toBeUndefined()
  })

  it('keeps the current ability (and poisoning) when a dead player is executed', () => {
    let game = dayGame([
      cannibal(),
      makePlayer({ id: 'spy', roleId: 'spy' }),
      addEffectTo(makePlayer({ id: 'monk', roleId: 'monk' }), 'dead'),
    ])
    game = execute(game, 'spy', 'empath')
    game = execute(game, 'monk')

    const eater = find(game, 'cannibal')
    expect(getGrantedRoleId(eater)).toBe('empath')
    expect(isMalfunctioning(eater)).toBe(true)
    expect(hasEffect(find(game, 'spy'), 'cannibal_lunch')).toBe(true)
  })

  it('still gains abilities while poisoned', () => {
    const game = execute(
      dayGame([
        addEffectTo(cannibal(), 'poisoned'),
        makePlayer({ id: 'monk', roleId: 'monk' }),
      ]),
      'monk',
    )
    expect(getGrantedRoleId(find(game, 'cannibal'))).toBe('monk')
  })

  it('gains the real character of a Drunk, not the believed one', () => {
    const drunk = addEffectTo(
      makePlayer({ id: 'drunk', roleId: 'monk' }),
      'drunk',
      {
        actualRole: 'drunk',
      },
    )
    const game = execute(dayGame([cannibal(), drunk]), 'drunk')
    expect(getGrantedRoleId(find(game, 'cannibal'))).toBe('drunk')
  })

  it('wakes at night as the borrowed character', () => {
    const eater = addEffectTo(cannibal(), 'cannibal_ability', {
      roleId: 'oracle',
    })
    const game = makeGameWithHistory(
      [{ type: 'night_started', stateOverrides: { phase: 'night', round: 3 } }],
      makeState({
        phase: 'night',
        round: 3,
        players: [
          eater,
          makePlayer({ roleId: 'villager' }),
          makePlayer({ roleId: 'villager' }),
          makePlayer({ roleId: 'saint' }),
          makePlayer({ id: 'vig', roleId: 'vigormortis' }),
        ],
      }),
    )
    expect(getNightRolesStatus(game)).toContainEqual(
      expect.objectContaining({ playerId: 'cannibal', roleId: 'oracle' }),
    )
  })

  it("can win with a borrowed Mayor's peaceful victory", () => {
    const eater = addEffectTo(cannibal(), 'cannibal_ability', {
      roleId: 'mayor',
    })
    const state = makeState({
      phase: 'day',
      round: 3,
      players: [
        eater,
        makePlayer({ roleId: 'villager' }),
        makePlayer({ roleId: 'imp' }),
      ],
    })
    const game = makeGameWithHistory([{ type: 'day_started' }], state)
    expect(checkEndOfDayWinConditions(state, game)).toBe('townsfolk')
  })

  it('works for a Drunk who believes they are the Cannibal (with fake results)', () => {
    const setup = createDrunkSetupResult('drunk', 'cannibal')
    expect(setup.addEffects?.drunk.map((e) => e.type)).toEqual([
      'drunk',
      'cannibal',
    ])
  })
})
