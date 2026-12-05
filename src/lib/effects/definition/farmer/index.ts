import { EffectDefinition } from '../../types'
import {
  HandlerResult,
  IntentHandler,
  KillIntent,
} from '../../../pipeline/types'
import type { GameState, PlayerState } from '../../../types'
import { isAlive } from '../../../types'
import {
  getCharacterEffectTypes,
  getRole,
  getTrueTeam,
} from '../../../roles'
import { isGoodTeam } from '../../../teams'
import { registerEffectTranslations } from '../../../i18n'
import { createPipelinePlayerPicker } from '../../../../components/items/PipelinePlayerPicker'

import en from './i18n/en'

registerEffectTranslations('farmer', 'en', en)

/** Alive good players who could become the next Farmer. */
export function getFarmerCandidates(
  state: GameState,
  farmerId: string,
): PlayerState[] {
  return state.players.filter((p) => {
    if (p.id === farmerId || !isAlive(p)) return false
    const team = getTrueTeam(p)
    return !!team && isGoodTeam(team)
  })
}

/**
 * The state changes for `successor` becoming a Farmer: they lose their old
 * character (and its ongoing effects) and learn their new one.
 */
export function createFarmerSuccession(
  farmer: PlayerState,
  successor: PlayerState,
): HandlerResult {
  return {
    action: 'allow',
    stateChanges: {
      entries: [
        {
          type: 'role_changed',
          message: [
            {
              type: 'i18n',
              key: 'roles.farmer.history.becameFarmer',
              params: { player: successor.id, target: farmer.id },
            },
          ],
          data: {
            playerId: successor.id,
            fromRole: successor.roleId,
            toRole: 'farmer',
            previousFarmerId: farmer.id,
          },
        },
      ],
      changeRoles: { [successor.id]: 'farmer' },
      removeEffects: { [successor.id]: getCharacterEffectTypes(successor) },
      addEffects: {
        [successor.id]: [
          ...(getRole('farmer')?.initialEffects ?? []),
          { type: 'pending_role_reveal', expiresAt: 'never' },
        ],
      },
    },
  }
}

const FarmerSuccessorUI = createPipelinePlayerPicker({
  roleId: 'farmer',
  icon: 'wheat',
  titleKey: 'chooseSuccessorTitle',
  descriptionKey: 'chooseSuccessorDescription',
  getCandidates: (state, intent) =>
    getFarmerCandidates(state, (intent as KillIntent).targetId),
})

/**
 * Farmer passive — "When you die at night, an alive good player becomes a
 * Farmer."
 *
 * Priority 23 (observation): only runs when nothing protected the Farmer.
 * Day deaths (executions, Slayer, madness) don't trigger it. A drunk or
 * poisoned Farmer is skipped by the pipeline, so no one becomes a Farmer.
 */
const nightDeathHandler: IntentHandler = {
  intentType: 'kill',
  priority: 23,
  appliesTo: (intent, farmer, state) =>
    intent.type === 'kill' &&
    intent.targetId === farmer.id &&
    state.phase === 'night' &&
    isAlive(farmer) &&
    getFarmerCandidates(state, farmer.id).length > 0,
  handle: (_intent, farmer, state) => ({
    action: 'request_ui',
    UIComponent: FarmerSuccessorUI,
    resume: (successorId: unknown) => {
      const successor = state.players.find((p) => p.id === successorId)
      return successor
        ? createFarmerSuccession(farmer, successor)
        : { action: 'allow' }
    },
  }),
}

const definition: EffectDefinition = {
  id: 'farmer',
  icon: 'wheat',
  defaultType: 'passive',
  handlers: [nightDeathHandler],
}

export default definition
