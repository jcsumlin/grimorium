import { useMemo, useState } from 'react'
import {
  RoleDefinition,
  SetupActionProps,
  SetupActionResult,
} from '../../../types'
import { getScriptRoles, getTrueTeam } from '../../../index'
import {
  useI18n,
  registerRoleTranslations,
  getRoleTranslations,
} from '../../../../i18n'
import { DefaultRoleReveal } from '../../../../../components/items/DefaultRoleReveal'
import { SetupActionLayout } from '../../../../../components/layouts'
import { RolePickerGrid } from '../../../../../components/inputs'
import type { GameState } from '../../../../types'

import en from './i18n/en'

registerRoleTranslations('lunatic', 'en', en)

/** Demon characters the Lunatic may believe they are; those in play first. */
export function getLunaticBelievedRoleOptions(
  state: GameState,
  scriptId?: string,
) {
  const demonsInPlay = new Set(
    state.players
      .filter((p) => getTrueTeam(p) === 'demon')
      .map((p) => p.roleId),
  )
  return (
    getScriptRoles(scriptId)
      // Entries can be undefined while modules are still loading
      .filter((role) => !!role && role.team === 'demon')
      .sort(
        (a, b) =>
          Number(demonsInPlay.has(b.id)) - Number(demonsInPlay.has(a.id)),
      )
  )
}

export function createLunaticSetupResult(
  playerId: string,
  believedRoleId: string,
): SetupActionResult {
  return {
    changeRole: believedRoleId,
    addEffects: {
      [playerId]: [
        {
          type: 'lunatic',
          data: { actualRole: 'lunatic' },
          expiresAt: 'never',
        },
      ],
    },
  }
}

function LunaticSetupAction({
  player,
  state,
  scriptId,
  onComplete,
}: SetupActionProps) {
  const { language } = useI18n()
  const roleT = getRoleTranslations('lunatic', language)
  const [selectedRole, setSelectedRole] = useState<string | null>(null)
  const options = useMemo(
    () => getLunaticBelievedRoleOptions(state, scriptId),
    [state, scriptId],
  )

  return (
    <SetupActionLayout
      icon='drama'
      title={roleT.setupTitle}
      playerName={player.name}
      description={roleT.setupDescription}
      confirmDisabled={!selectedRole}
      onConfirm={() =>
        selectedRole &&
        onComplete(createLunaticSetupResult(player.id, selectedRole))
      }
    >
      <h3 className='text-sm font-medium text-parchment-400 uppercase tracking-wider mb-3'>
        {roleT.chooseBelievedDemon}
      </h3>
      <RolePickerGrid
        roles={options}
        state={state}
        selected={selectedRole ? [selectedRole] : []}
        onSelect={(roleId) =>
          setSelectedRole((prev) => (prev === roleId ? null : roleId))
        }
        selectionCount={1}
        colorMode='team'
      />
    </SetupActionLayout>
  )
}

/**
 * Lunatic — Outsider.
 * "You think you are a Demon, but you are not. The Demon knows who you are
 * & who you choose at night."
 *
 * Like the Drunk, the Lunatic never plays as "Lunatic": the setup action
 * changes their role to the Demon they believe they are and adds the
 * `lunatic` effect, which carries the real identity and the behaviour.
 */
const definition: RoleDefinition = {
  id: 'lunatic',
  team: 'outsider',
  icon: 'drama',
  nightOrder: null, // Wakes as their believed Demon
  chaos: 65,
  RoleReveal: DefaultRoleReveal, // Never shown: they see their believed Demon
  NightAction: null,
  SetupAction: LunaticSetupAction,
}

export default definition
