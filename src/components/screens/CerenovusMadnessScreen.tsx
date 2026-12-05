import { GameState } from '../../lib/types'
import { useI18n, getRoleTranslations, interpolate } from '../../lib/i18n'
import { DayActionProps, DayActionResult } from '../../lib/pipeline/types'
import { Button } from '../atoms'
import { NarratorSetupLayout } from '../layouts'
import { RoleBadge } from '../items/RoleBadge'

/**
 * The Storyteller ruled that `madPlayerId` broke their Cerenovus madness
 * and executes them. This is the day's execution and the day ends at once.
 */
export function resolveCerenovusMadness(
  state: GameState,
  madPlayerId: string,
): DayActionResult | null {
  const madPlayer = state.players.find((p) => p.id === madPlayerId)
  const madness = madPlayer?.effects.find((e) => e.type === 'cerenovus_mad')
  if (!madPlayer || !madness) return null

  return {
    entries: [
      {
        type: 'madness_broken',
        message: [
          {
            type: 'i18n',
            key: 'roles.cerenovus.history.madnessBroken',
            params: {
              player: madPlayerId,
              role: madness.data?.roleId as string,
            },
          },
        ],
        data: {
          roleId: 'cerenovus',
          playerId: madPlayerId,
          cerenovusId: madness.sourcePlayerId,
          madAsRoleId: madness.data?.roleId,
        },
      },
    ],
    removeEffects: { [madPlayerId]: ['cerenovus_mad'] },
    intent: { type: 'execute', playerId: madPlayerId, cause: 'cerenovus' },
    endsDay: true,
  }
}

export function CerenovusMadnessScreen({
  state,
  playerId,
  onComplete,
  onBack,
}: DayActionProps) {
  const { t, language } = useI18n()
  const roleT = getRoleTranslations('cerenovus', language)
  const madPlayer = state.players.find((p) => p.id === playerId)
  const madness = madPlayer?.effects.find((e) => e.type === 'cerenovus_mad')
  if (!madPlayer || !madness) return null

  return (
    <NarratorSetupLayout
      icon='brain'
      roleName={t.game.cerenovusMadnessAction}
      playerName={madPlayer.name}
      audience='narrator'
      footer={
        <div className='flex gap-3'>
          <Button variant='ghost' className='flex-1' onClick={onBack}>
            {t.common.back}
          </Button>
          <Button
            variant='evil'
            className='flex-1'
            onClick={() => {
              const result = resolveCerenovusMadness(state, playerId)
              if (result) onComplete(result)
            }}
          >
            {roleT.executeAndEndDay}
          </Button>
        </div>
      }
    >
      <div className='rounded-xl border border-red-500/30 bg-red-900/20 p-4 mb-5 space-y-3'>
        <p className='text-sm text-red-100'>
          {interpolate(roleT.madnessSummary, { player: madPlayer.name })}
        </p>
        <RoleBadge roleId={madness.data?.roleId as string} />
        <p className='text-xs text-red-300/70'>{roleT.executeWarning}</p>
      </div>
    </NarratorSetupLayout>
  )
}
