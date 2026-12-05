import { useMemo, useState } from 'react'
import type { FC } from 'react'
import type { PipelineInputProps, Intent } from '../../lib/pipeline/types'
import type { GameState, PlayerState } from '../../lib/types'
import { useI18n, getRoleTranslations, interpolate } from '../../lib/i18n'
import { PlayerPickerList } from '../inputs'
import { Button, Icon } from '../atoms'
import type { IconName } from '../atoms/icon'

type Config = {
  /** Role whose translations hold the title and description. */
  roleId: string
  icon: IconName
  titleKey: string
  /** May use `{player}`: the player the intent is about. */
  descriptionKey: string
  getCandidates: (state: GameState, intent: Intent) => PlayerState[]
  evil?: boolean
}

function getIntentSubjectId(intent: Intent): string {
  switch (intent.type) {
    case 'kill':
      return intent.targetId
    case 'execute':
      return intent.playerId
    case 'nominate':
      return intent.nomineeId
  }
}

/**
 * Build a pipeline UI where the Storyteller picks one player, e.g. who
 * becomes the new Farmer or who the Sweetheart makes drunk. The chosen
 * player's ID is passed to the handler's `resume`.
 */
export function createPipelinePlayerPicker(
  config: Config,
): FC<PipelineInputProps> {
  function PipelinePlayerPicker({
    state,
    intent,
    onComplete,
  }: PipelineInputProps) {
    const { t, language } = useI18n()
    const roleT = getRoleTranslations(config.roleId, language) as Record<
      string,
      string
    >
    const [selected, setSelected] = useState<string | null>(null)
    const candidates = useMemo(
      () => config.getCandidates(state, intent),
      [state, intent],
    )
    const subjectName =
      state.players.find((p) => p.id === getIntentSubjectId(intent))?.name ??
      t.ui.unknown

    return (
      <div className='min-h-app bg-gradient-to-b from-grimoire-purple via-grimoire-dark to-grimoire-darker flex flex-col items-center justify-center p-6'>
        <div className='max-w-sm w-full'>
          <div className='text-center mb-6'>
            <div className='w-16 h-16 mx-auto rounded-full bg-amber-500/10 border border-amber-400/30 flex items-center justify-center mb-4'>
              <Icon name={config.icon} size='2xl' className='text-amber-400' />
            </div>
            <h2 className='font-tarot text-xl text-parchment-100 tracking-wider uppercase mb-2'>
              {roleT[config.titleKey]}
            </h2>
            <p className='text-parchment-400 text-sm'>
              {interpolate(roleT[config.descriptionKey] ?? '', {
                player: subjectName,
              })}
            </p>
          </div>

          <div className='mb-6'>
            <PlayerPickerList
              players={candidates}
              selected={selected ? [selected] : []}
              onSelect={(id) =>
                setSelected((prev) => (prev === id ? null : id))
              }
              selectionCount={1}
              variant={config.evil ? 'red' : 'blue'}
            />
          </div>

          <Button
            onClick={() => selected && onComplete(selected)}
            disabled={!selected}
            fullWidth
            size='lg'
            variant={config.evil ? 'evil' : 'night'}
          >
            <Icon name={config.icon} size='md' className='mr-2' />
            {t.common.confirm}
          </Button>
        </div>
      </div>
    )
  }
  return PipelinePlayerPicker
}
