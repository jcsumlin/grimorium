import { EffectDefinition } from '../../types'
import { IntentHandler, KillIntent } from '../../../pipeline/types'
import type { Game } from '../../../types'
import { isAlive } from '../../../types'
import {
  getCharacterEffectTypes,
  getRole,
  getTrueTeam,
} from '../../../roles'
import { registerEffectTranslations } from '../../../i18n'

import en from './i18n/en'

registerEffectTranslations('fang_gu', 'en', en)

/** Whether a Fang Gu has already jumped this game (the "ONCE" reminder). */
export function hasFangGuJumped(game: Game): boolean {
  return game.history.some(
    (entry) => entry.type === 'role_changed' && entry.data.fangGuJump === true,
  )
}

/**
 * Fang Gu passive — "The 1st Outsider this kills becomes an evil Fang Gu &
 * you die instead. [Once per game]"
 *
 * Priority 20: runs after protection (Safe at 5), so if the Outsider would
 * not die, nothing happens. The kill is prevented; the attacking Fang Gu
 * dies and the Outsider becomes the new Fang Gu.
 */
const jumpHandler: IntentHandler = {
  intentType: 'kill',
  priority: 20,
  appliesTo: (intent, effectPlayer, state) => {
    if (intent.type !== 'kill') return false
    if (intent.sourceId !== effectPlayer.id || intent.cause !== 'demon') {
      return false
    }
    if (intent.targetId === effectPlayer.id) return false
    const target = state.players.find((p) => p.id === intent.targetId)
    return !!target && isAlive(target) && getTrueTeam(target) === 'outsider'
  },
  handle: (intent, effectPlayer, state, game) => {
    if (hasFangGuJumped(game)) return { action: 'allow' }

    const kill = intent as KillIntent
    const target = state.players.find((p) => p.id === kill.targetId)!
    const newRole = getRole('fang_gu')

    return {
      action: 'prevent',
      reason: 'fang_gu_jump',
      stateChanges: {
        entries: [
          {
            type: 'role_changed',
            message: [
              {
                type: 'i18n',
                key: 'roles.fang_gu.history.jumped',
                params: { player: target.id, demon: effectPlayer.id },
              },
            ],
            data: {
              playerId: target.id,
              fromRole: target.roleId,
              toRole: 'fang_gu',
              fangGuJump: true,
              previousDemonId: effectPlayer.id,
            },
          },
          // The new Fang Gu does not attack tonight.
          ...(state.phase === 'night'
            ? [
                {
                  type: 'night_skipped' as const,
                  message: [
                    {
                      type: 'i18n' as const,
                      key: 'history.noActionTonight',
                      params: { role: 'fang_gu' },
                    },
                  ],
                  data: {
                    roleId: 'fang_gu',
                    playerId: target.id,
                    reason: 'became_demon_after_demon_action',
                  },
                },
              ]
            : []),
        ],
        changeRoles: { [target.id]: 'fang_gu' },
        addEffects: {
          [effectPlayer.id]: [
            {
              type: 'dead',
              data: { cause: 'fang_gu_jump' },
              expiresAt: 'never',
            },
          ],
          [target.id]: [
            ...(newRole?.initialEffects ?? []),
            { type: 'pending_role_reveal', expiresAt: 'never' },
          ],
        },
        removeEffects: { [target.id]: getCharacterEffectTypes(target) },
      },
    }
  },
}

const definition: EffectDefinition = {
  id: 'fang_gu',
  icon: 'cat',
  defaultType: 'passive',
  handlers: [jumpHandler],
}

export default definition
