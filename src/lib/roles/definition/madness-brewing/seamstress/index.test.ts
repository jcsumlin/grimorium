import { describe, it, expect, beforeEach } from 'vitest'
import definition, { registerAsSameAlignment } from '.'
import { applyPerceptionOverrides } from '../../../../pipeline'
import {
  makePlayer,
  makeState,
  makeGame,
  addEffectTo,
  resetPlayerCounter,
} from '../../../../__tests__/helpers'

beforeEach(() => resetPlayerCounter())

const seamstress = () => makePlayer({ id: 'seam', roleId: 'seamstress' })

describe('Seamstress', () => {
  it('wakes every night until the ability is spent', () => {
    const game = makeGame(makeState({ round: 3 }))
    expect(definition.shouldWake!(game, seamstress())).toBe(true)
    expect(
      definition.shouldWake!(game, addEffectTo(seamstress(), 'ability_spent')),
    ).toBe(false)
    expect(
      definition.shouldWake!(game, addEffectTo(seamstress(), 'dead')),
    ).toBe(false)
  })

  it('reports two evil players as the same alignment', () => {
    const a = makePlayer({ roleId: 'poisoner' })
    const b = makePlayer({ roleId: 'imp' })
    const state = makeState({ players: [seamstress(), a, b] })
    expect(registerAsSameAlignment(state, state.players[0], a, b)).toBe(true)
  })

  it('reports a good and an evil player as different alignments', () => {
    const a = makePlayer({ roleId: 'villager' })
    const b = makePlayer({ roleId: 'imp' })
    const state = makeState({ players: [seamstress(), a, b] })
    expect(registerAsSameAlignment(state, state.players[0], a, b)).toBe(false)
  })

  it('lets a Recluse register as evil (false positive)', () => {
    const recluse = addEffectTo(
      makePlayer({ id: 'recluse', roleId: 'recluse' }),
      'misregister',
      { canRegisterAs: { teams: ['minion', 'demon'], alignments: ['evil'] } },
    )
    const imp = makePlayer({ id: 'imp', roleId: 'imp' })
    const base = makeState({ players: [seamstress(), recluse, imp] })
    const state = applyPerceptionOverrides(base, {
      recluse: { alignment: 'evil' },
    })
    expect(
      registerAsSameAlignment(
        state,
        state.players[0],
        state.players[1],
        state.players[2],
      ),
    ).toBe(true)
  })

  it('lets a Spy register as good (false negative)', () => {
    const spy = addEffectTo(
      makePlayer({ id: 'spy', roleId: 'spy' }),
      'misregister',
      {
        canRegisterAs: { teams: ['townsfolk'], alignments: ['good'] },
      },
    )
    const villager = makePlayer({ id: 'v', roleId: 'villager' })
    const base = makeState({ players: [seamstress(), spy, villager] })
    const state = applyPerceptionOverrides(base, { spy: { alignment: 'good' } })
    expect(
      registerAsSameAlignment(
        state,
        state.players[0],
        state.players[1],
        state.players[2],
      ),
    ).toBe(true)
  })
})
