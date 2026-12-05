import { describe, it, expect } from 'vitest'
import definition from '.'
import {
  makePlayer,
  makeGame,
  addEffectTo,
} from '../../../../__tests__/helpers'

describe('Vigormortis', () => {
  it('wakes while alive', () => {
    const player = makePlayer({ roleId: 'vigormortis' })
    expect(definition.shouldWake!(makeGame(), player)).toBe(true)
    expect(
      definition.shouldWake!(makeGame(), addEffectTo(player, 'dead')),
    ).toBe(false)
  })

  // Minion empowerment and poisoning are tested in effects/definition/vigormortis.
})
