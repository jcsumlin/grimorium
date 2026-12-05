import { describe, it, expect, beforeEach } from 'vitest'
import definition, { isValidNobleSelection } from '.'
import {
  makePlayer,
  makeState,
  makeGame,
  addEffectTo,
  resetPlayerCounter,
} from '../../../../__tests__/helpers'

beforeEach(() => resetPlayerCounter())

const noble = () => makePlayer({ id: 'noble', roleId: 'noble' })
const good = (id: string) => makePlayer({ id, roleId: 'villager' })
const evil = (id: string) => makePlayer({ id, roleId: 'poisoner' })

describe('Noble', () => {
  it('wakes only on the first night', () => {
    const player = noble()
    const night1 = makeGame(makeState({ round: 1, players: [player] }))
    const night2 = makeGame(makeState({ round: 2, players: [player] }))
    expect(definition.shouldWake!(night1, player)).toBe(true)
    expect(definition.shouldWake!(night2, player)).toBe(false)
  })

  describe('isValidNobleSelection', () => {
    const state = makeState()

    it('accepts exactly 1 evil player', () => {
      expect(
        isValidNobleSelection(
          [good('a'), good('b'), evil('c')],
          noble(),
          state,
        ),
      ).toBe(true)
    })

    it('rejects 0 or 2 evil players', () => {
      expect(
        isValidNobleSelection(
          [good('a'), good('b'), good('c')],
          noble(),
          state,
        ),
      ).toBe(false)
      expect(
        isValidNobleSelection(
          [good('a'), evil('b'), evil('c')],
          noble(),
          state,
        ),
      ).toBe(false)
    })

    it('lets a Recluse register as the evil player (false positive)', () => {
      const recluse = addEffectTo(
        makePlayer({ id: 'recluse', roleId: 'recluse' }),
        'misregister',
        { canRegisterAs: { teams: ['minion', 'demon'], alignments: ['evil'] } },
      )
      expect(
        isValidNobleSelection([good('a'), good('b'), recluse], noble(), state),
      ).toBe(true)
    })

    it('lets a Recluse register as good next to an evil player', () => {
      const recluse = addEffectTo(
        makePlayer({ id: 'recluse', roleId: 'recluse' }),
        'misregister',
        { canRegisterAs: { teams: ['minion', 'demon'], alignments: ['evil'] } },
      )
      expect(
        isValidNobleSelection([good('a'), evil('b'), recluse], noble(), state),
      ).toBe(true)
    })

    it('lets a Spy register as good (false negative)', () => {
      const spy = addEffectTo(
        makePlayer({ id: 'spy', roleId: 'spy' }),
        'misregister',
        {
          canRegisterAs: {
            teams: ['townsfolk', 'outsider'],
            alignments: ['good'],
          },
        },
      )
      expect(
        isValidNobleSelection([spy, evil('b'), good('c')], noble(), state),
      ).toBe(true)
    })

    it('requires exactly 3 players', () => {
      expect(
        isValidNobleSelection([good('a'), evil('b')], noble(), state),
      ).toBe(false)
    })
  })
})
