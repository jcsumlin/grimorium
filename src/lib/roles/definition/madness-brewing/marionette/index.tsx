import { useMemo, useState } from 'react'
import {
  RoleDefinition,
  SetupActionProps,
  SetupActionResult,
} from '../../../types'
import { getScriptRoles, getRole, getTrueTeam } from '../../../index'
import {
  useI18n,
  registerRoleTranslations,
  getRoleTranslations,
} from '../../../../i18n'
import { DefaultRoleReveal } from '../../../../../components/items/DefaultRoleReveal'
import { SetupActionLayout } from '../../../../../components/layouts'
import { StepSection, AlertBox } from '../../../../../components/items'
import {
  RolePickerGrid,
  PlayerPickerList,
} from '../../../../../components/inputs'
import type { GameState, PlayerState } from '../../../../types'

import en from './i18n/en'

registerRoleTranslations('marionette', 'en', en)

/**
 * Townsfolk that can replace the Marionette token: not in play, and without
 * a setup action of their own (that setup would otherwise be skipped).
 */
export function getMarionetteReplacementOptions(
  state: GameState,
  scriptId?: string,
) {
  const rolesInPlay = new Set(state.players.map((p) => p.roleId))
  return getScriptRoles(scriptId).filter(
    (role) =>
      !!role && // can be undefined while modules are still loading
      role.team === 'townsfolk' &&
      role.id !== 'villager' &&
      !role.SetupAction &&
      !rolesInPlay.has(role.id),
  )
}

/**
 * Good players who can become the Marionette: sitting directly next to a
 * Demon, not already believing to be someone else, and without a pending
 * setup action. `replacementRoleId` is the role the Marionette token's
 * holder will have.
 */
export function getMarionetteCandidates(
  state: GameState,
  holderId: string,
  replacementRoleId: string | null,
): PlayerState[] {
  const players = state.players.map((p) =>
    p.id === holderId && replacementRoleId
      ? { ...p, roleId: replacementRoleId }
      : p,
  )
  const count = players.length
  const isEligible = (p: PlayerState) =>
    (p.id !== holderId || replacementRoleId !== null) &&
    (getTrueTeam(p) === 'townsfolk' || getTrueTeam(p) === 'outsider') &&
    !p.effects.some((e) => typeof e.data?.actualRole === 'string') &&
    !getRole(p.roleId)?.SetupAction

  const result = new Set<string>()
  players.forEach((p, index) => {
    if (getTrueTeam(p) !== 'demon') return
    for (const neighbour of [
      players[(index + 1) % count],
      players[(index - 1 + count) % count],
    ]) {
      if (isEligible(neighbour)) result.add(neighbour.id)
    }
  })
  return players.filter((p) => result.has(p.id))
}

export function createMarionetteSetupResult(
  marionetteId: string,
  replacementRoleId: string,
): SetupActionResult {
  return {
    changeRole: replacementRoleId,
    addEffects: {
      [marionetteId]: [
        {
          type: 'marionette',
          data: { actualRole: 'marionette' },
          expiresAt: 'never',
        },
      ],
    },
  }
}

function MarionetteSetupAction({
  player,
  state,
  scriptId,
  onComplete,
}: SetupActionProps) {
  const { language } = useI18n()
  const roleT = getRoleTranslations('marionette', language)
  const [replacement, setReplacement] = useState<string | null>(null)
  const [marionette, setMarionette] = useState<string | null>(null)

  const replacementOptions = useMemo(
    () => getMarionetteReplacementOptions(state, scriptId),
    [state],
  )
  const candidates = useMemo(
    () => getMarionetteCandidates(state, player.id, replacement),
    [state, player.id, replacement],
  )

  return (
    <SetupActionLayout
      icon='drama'
      title={roleT.setupTitle}
      playerName={player.name}
      description={roleT.setupDescription}
      confirmDisabled={!replacement || !marionette}
      onConfirm={() =>
        replacement &&
        marionette &&
        onComplete(createMarionetteSetupResult(marionette, replacement))
      }
    >
      <StepSection step={1} label={roleT.chooseReplacement}>
        <RolePickerGrid
          roles={replacementOptions}
          state={state}
          selected={replacement ? [replacement] : []}
          onSelect={(roleId) => {
            setReplacement((prev) => (prev === roleId ? null : roleId))
            setMarionette(null)
          }}
          selectionCount={1}
          colorMode='team'
        />
      </StepSection>

      {replacement && (
        <StepSection step={2} label={roleT.chooseMarionette}>
          {candidates.length > 0 ? (
            <PlayerPickerList
              players={candidates}
              selected={marionette ? [marionette] : []}
              onSelect={(id) =>
                setMarionette((prev) => (prev === id ? null : id))
              }
              selectionCount={1}
              variant='red'
            />
          ) : (
            <AlertBox message={roleT.noCandidates} />
          )}
        </StepSection>
      )}
    </SetupActionLayout>
  )
}

/**
 * Marionette — Minion.
 * "You think you are a good character, but you are not. The Demon knows
 * who you are. [You neighbour the Demon]"
 *
 * Following the official setup, the Marionette token is replaced by a
 * Townsfolk, and the Storyteller then makes a good player next to the
 * Demon the Marionette. That player keeps the good character they were
 * dealt as the one they believe they are; the `marionette` effect carries
 * the real identity and behaviour.
 */
const definition: RoleDefinition = {
  id: 'marionette',
  team: 'minion',
  icon: 'drama',
  nightOrder: null, // Wakes as their believed character
  chaos: 55,
  RoleReveal: DefaultRoleReveal,
  NightAction: null,
  SetupAction: MarionetteSetupAction,
}

export default definition
