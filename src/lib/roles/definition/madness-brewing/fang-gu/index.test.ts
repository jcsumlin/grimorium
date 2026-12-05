import { describe, it, expect } from 'vitest'
import definition from '.'
import {
  makePlayer,
  makeGame,
  addEffectTo,
} from '../../../../__tests__/helpers'

describe('Fang Gu', () => {
  it('wakes while alive', () => {
    const player = makePlayer({ roleId: 'fang_gu' })
    expect(definition.shouldWake!(makeGame(), player)).toBe(true)
    expect(
      definition.shouldWake!(makeGame(), addEffectTo(player, 'dead')),
    ).toBe(false)
  })

  // The Outsider jump is tested in effects/definition/fang-gu.
})
