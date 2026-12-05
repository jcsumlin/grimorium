import { useState } from 'react'
import type { NightActionProps, NightActionResult } from '../../lib/roles/types'
import { isMalfunctioning } from '../../lib/effects'
import { getRoleName, getRoleTranslations, useI18n } from '../../lib/i18n'
import { NightActionLayout, NightStepListLayout } from '../layouts'
import type { NightStep } from '../layouts'
import { PlayerPickerList } from '../inputs'
import { DemonLearnsChoicesNotice } from '../items/DemonLearnsChoicesNotice'
import { Button, Icon } from '../atoms'
import { IconName } from '../atoms/icon'

type Props = NightActionProps & {
  roleId: string
  icon: IconName
}

/**
 * Build the result of a Demon choosing a player to kill. When the Demon is
 * malfunctioning the choice is logged but no kill intent is emitted.
 * Role-specific consequences (Fang Gu jump, Vigormortis empowerment) are
 * handled by the Demon's passive effect inside the pipeline.
 */
export function createDemonKillResult(
  roleId: string,
  demonId: string,
  targetId: string,
  malfunctioning: boolean,
): NightActionResult {
  return {
    entries: [
      {
        type: 'night_action',
        message: [
          {
            type: 'i18n',
            key: 'roles.imp.history.choseToKill',
            params: { player: demonId, target: targetId },
          },
        ],
        data: {
          roleId,
          playerId: demonId,
          action: 'kill',
          targetId,
          ...(malfunctioning ? { malfunctioned: true } : {}),
        },
      },
    ],
    ...(!malfunctioning && {
      intent: {
        type: 'kill' as const,
        sourceId: demonId,
        targetId,
        cause: 'demon',
      },
    }),
  }
}

/**
 * Shared night action for Demons whose nightly ability is
 * "choose a player: they die".
 */
export function DemonKillNightAction({
  roleId,
  icon,
  game,
  state,
  player,
  onComplete,
}: Props) {
  const { t, language } = useI18n()
  const roleT = getRoleTranslations(roleId, language)
  const [choosingVictim, setChoosingVictim] = useState(false)
  const [selectedTarget, setSelectedTarget] = useState<string | null>(null)

  if (!choosingVictim) {
    const steps: NightStep[] = [
      {
        id: 'choose_victim',
        icon,
        label: t.game.stepChooseVictim,
        status: 'pending',
        audience: 'player_choice',
      },
    ]
    return (
      <NightStepListLayout
        icon={icon}
        roleName={getRoleName(roleId, language)}
        playerName={player.name}
        isEvil
        steps={steps}
        onSelectStep={() => setChoosingVictim(true)}
      />
    )
  }

  const handleConfirmKill = () => {
    if (!selectedTarget) return
    onComplete(
      createDemonKillResult(
        roleId,
        player.id,
        selectedTarget,
        isMalfunctioning(player),
      ),
    )
  }

  return (
    <NightActionLayout
      player={player}
      title={roleT.info}
      description={t.game.selectVictim}
      audience='player_choice'
    >
      <DemonLearnsChoicesNotice game={game} demon={player} />
      <div className='mb-6'>
        <PlayerPickerList
          players={state.players}
          selected={selectedTarget ? [selectedTarget] : []}
          onSelect={setSelectedTarget}
          selectionCount={1}
          variant='red'
        />
      </div>

      <Button
        onClick={handleConfirmKill}
        disabled={!selectedTarget}
        fullWidth
        size='lg'
        variant='evil'
      >
        <Icon name={icon} size='md' className='mr-2' />
        {t.game.confirmKill}
      </Button>
    </NightActionLayout>
  )
}
