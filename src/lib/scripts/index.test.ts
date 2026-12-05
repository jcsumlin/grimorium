import { describe, it, expect } from 'vitest'
import { SCRIPTS, applyDistributionModifiers, getDistributionOptions } from '.'
import { getRole } from '../roles'

describe('applyDistributionModifiers', () => {
  const base = { townsfolk: 5, outsider: 1, minion: 1, demon: 1 }

  it('swaps tokens between teams', () => {
    expect(
      applyDistributionModifiers(base, [{ outsider: 2, townsfolk: -2 }]),
    ).toEqual({ townsfolk: 3, outsider: 3, minion: 1, demon: 1 })
  })

  it('adds no Townsfolk when there is no Outsider to remove', () => {
    const noOutsiders = { townsfolk: 5, outsider: 0, minion: 1, demon: 1 }
    expect(
      applyDistributionModifiers(noOutsiders, [{ outsider: -1, townsfolk: 1 }]),
    ).toEqual(noOutsiders)
  })

  it('stacks modifiers in order', () => {
    expect(
      applyDistributionModifiers(base, [
        { outsider: 2, townsfolk: -2 },
        { outsider: -1, townsfolk: 1 },
      ]),
    ).toEqual({ townsfolk: 4, outsider: 2, minion: 1, demon: 1 })
  })
})

describe('Madness Brewing', () => {
  it('has every role registered', () => {
    for (const roleId of SCRIPTS['madness-brewing'].roles) {
      expect(getRole(roleId), roleId).toBeDefined()
    }
  })
})

describe('A Christmas Conundrum', () => {
  it('has every role registered', () => {
    for (const roleId of SCRIPTS['christmas-conundrum'].roles) {
      expect(getRole(roleId), roleId).toBeDefined()
    }
  })

  it('adds a Minion for the Lord of Typhon', () => {
    const base = { townsfolk: 5, outsider: 1, minion: 1, demon: 1 }
    expect(
      applyDistributionModifiers(base, [
        getRole('lord_of_typhon')!.distributionModifier,
      ]),
    ).toEqual({ townsfolk: 4, outsider: 1, minion: 2, demon: 1 })
  })
})

describe('getDistributionOptions', () => {
  it("allows the Balloonist's optional extra Outsider", () => {
    const base = { townsfolk: 5, outsider: 0, minion: 1, demon: 1 }
    expect(
      getDistributionOptions(base, [], [{ outsider: 1, townsfolk: -1 }]),
    ).toEqual([base, { townsfolk: 4, outsider: 1, minion: 1, demon: 1 }])
  })

  it('applies required modifiers to every option', () => {
    const base = { townsfolk: 5, outsider: 0, minion: 1, demon: 1 }
    expect(
      getDistributionOptions(
        base,
        [{ minion: 1, townsfolk: -1 }],
        [{ outsider: 1, townsfolk: -1 }],
      ),
    ).toEqual([
      { townsfolk: 4, outsider: 0, minion: 2, demon: 1 },
      { townsfolk: 3, outsider: 1, minion: 2, demon: 1 },
    ])
  })
})
