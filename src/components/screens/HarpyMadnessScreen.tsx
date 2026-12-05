import { useState } from 'react'
import { GameState, isAlive } from '../../lib/types'
import { useI18n, getRoleTranslations, interpolate } from '../../lib/i18n'
import { DayActionProps, DayActionResult } from '../../lib/pipeline/types'
import { Button, Icon } from '../atoms'
import { NarratorSetupLayout } from '../layouts'
import { cn } from '../../lib/utils'

/**
 * The Storyteller ruled that `madPlayerId` broke their Harpy madness.
 * `killIds` are the players the Storyteller chose to kill (the mad player,
 * the player they had to be mad about, both or neither). Only living
 * players die. Ends the madness for the day.
 */
export function resolveHarpyMadness(
  state: GameState,
  madPlayerId: string,
  killIds: string[],
): DayActionResult | null {
  const madPlayer = state.players.find((p) => p.id === madPlayerId)
  const madness = madPlayer?.effects.find((e) => e.type === 'harpy_mad')
  if (!madPlayer || !madness) return null

  const harpyId = (madness.data?.harpyId as string) ?? madness.sourcePlayerId
  const targetId = madness.data?.targetId as string
  const victims = [...new Set(killIds)].filter((id) => {
    const p = state.players.find((player) => player.id === id)
    return !!p && isAlive(p) && (id === madPlayerId || id === targetId)
  })

  return {
    entries: [
      {
        type: 'madness_broken',
        message: [
          {
            type: 'i18n',
            key: 'roles.harpy.history.madnessBroken',
            params: { player: madPlayerId, target: targetId },
          },
        ],
        data: {
          roleId: 'harpy',
          playerId: madPlayerId,
          harpyId,
          targetId,
          killIds: victims,
        },
      },
    ],
    removeEffects: { [madPlayerId]: ['harpy_mad'] },
    intents: victims.map((id) => ({
      type: 'kill' as const,
      sourceId: harpyId ?? madPlayerId,
      targetId: id,
      cause: 'harpy',
    })),
  }
}

export function HarpyMadnessScreen({
  state,
  playerId,
  onComplete,
  onBack,
}: DayActionProps) {
  const { t, language } = useI18n()
  const roleT = getRoleTranslations('harpy', language)
  const [killIds, setKillIds] = useState<string[]>([])

  const madPlayer = state.players.find((p) => p.id === playerId)
  const madness = madPlayer?.effects.find((e) => e.type === 'harpy_mad')
  const target = state.players.find(
    (p) => p.id === (madness?.data?.targetId as string),
  )
  if (!madPlayer || !madness || !target) return null

  const options = [madPlayer, ...(target.id !== madPlayer.id ? [target] : [])]

  const toggle = (id: string) =>
    setKillIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id],
    )

  return (
    <NarratorSetupLayout
      icon='bird'
      roleName={t.game.harpyMadnessAction}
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
              const result = resolveHarpyMadness(state, playerId, killIds)
              if (result) onComplete(result)
            }}
          >
            {t.common.confirm}
          </Button>
        </div>
      }
    >
      <div className='rounded-xl border border-red-500/30 bg-red-900/20 p-4 mb-5'>
        <p className='text-sm text-red-100'>
          {interpolate(roleT.madnessSummary, {
            player: madPlayer.name,
            target: target.name,
          })}
        </p>
        <p className='text-xs text-red-300/70 mt-2'>{roleT.chooseWhoDies}</p>
      </div>

      <div className='space-y-3'>
        {options.map((p) => {
          const alive = isAlive(p)
          const selected = killIds.includes(p.id)
          return (
            <button
              key={p.id}
              type='button'
              disabled={!alive}
              onClick={() => toggle(p.id)}
              className={cn(
                'w-full min-h-[56px] rounded-xl border px-4 py-3 text-left transition-colors flex items-center gap-3',
                !alive && 'opacity-40',
                selected
                  ? 'bg-red-500/20 border-red-400/60 text-red-100'
                  : 'bg-white/5 border-white/10 text-parchment-300 hover:bg-white/10',
              )}
            >
              <Icon name={selected ? 'skull' : 'circle'} size='md' />
              <span className='flex-1'>{p.name}</span>
              {!alive && (
                <span className='text-xs text-parchment-500'>
                  {roleT.alreadyDead}
                </span>
              )}
            </button>
          )
        })}
      </div>
    </NarratorSetupLayout>
  )
}
