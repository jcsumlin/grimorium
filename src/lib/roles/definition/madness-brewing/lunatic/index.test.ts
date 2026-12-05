import { describe, it, expect } from 'vitest'
import { createLunaticSetupResult, getLunaticBelievedRoleOptions } from '.'
import { makePlayer, makeState } from '../../../../__tests__/helpers'

describe('Lunatic setup', () => {
  it('offers Demons, the one in play first', () => {
    const state = makeState({
      players: [
        makePlayer({ roleId: 'fang_gu' }),
        makePlayer({ roleId: 'lunatic' }),
      ],
    })
    const options = getLunaticBelievedRoleOptions(state).map((r) => r.id)
    expect(options[0]).toBe('fang_gu')
    expect(options).toEqual(expect.arrayContaining(['imp', 'vigormortis']))
  })

  it('becomes the believed Demon while keeping their real identity', () => {
    const result = createLunaticSetupResult('p1', 'imp')
    expect(result.changeRole).toBe('imp')
    expect(result.addEffects?.p1[0]).toMatchObject({
      type: 'lunatic',
      data: { actualRole: 'lunatic' },
    })
  })
})
