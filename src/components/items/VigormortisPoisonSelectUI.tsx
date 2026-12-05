import { useMemo, useState } from 'react'
import { PipelineInputProps, KillIntent } from '../../lib/pipeline/types'
import { useI18n, getRoleTranslations, interpolate } from '../../lib/i18n'
import { getNearestTownsfolkNeighbors } from '../../lib/effects/definition/vigormortis/neighbors'
import { PlayerPickerList } from '../inputs'
import { Button, Icon } from '../atoms'

/**
 * Pipeline UI shown when the Vigormortis kills a Minion whose closest
 * clockwise and counterclockwise Townsfolk are different players. The
 * Storyteller chooses which one becomes poisoned.
 */
export function VigormortisPoisonSelectUI({
  state,
  intent,
  onComplete,
}: PipelineInputProps) {
  const { t, language } = useI18n()
  const roleT = getRoleTranslations('vigormortis', language)
  const [selected, setSelected] = useState<string | null>(null)

  const minionId = (intent as KillIntent).targetId
  const minionName =
    state.players.find((p) => p.id === minionId)?.name ?? t.ui.unknown

  const candidates = useMemo(() => {
    const ids = getNearestTownsfolkNeighbors(state, minionId)
    return state.players.filter((p) => ids.includes(p.id))
  }, [state, minionId])

  return (
    <div className='min-h-app bg-gradient-to-b from-red-950 via-grimoire-purple to-grimoire-darker flex flex-col items-center justify-center p-6'>
      <div className='max-w-sm w-full'>
        <div className='text-center mb-6'>
          <div className='w-16 h-16 mx-auto rounded-full bg-red-500/10 border border-red-400/30 flex items-center justify-center mb-4'>
            <Icon name='bone' size='2xl' className='text-red-400' />
          </div>
          <h2 className='font-tarot text-xl text-parchment-100 tracking-wider uppercase mb-2'>
            {roleT.choosePoisonedTitle}
          </h2>
          <p className='text-parchment-400 text-sm'>
            {interpolate(roleT.choosePoisonedDescription, {
              player: minionName,
            })}
          </p>
        </div>

        <div className='mb-6'>
          <PlayerPickerList
            players={candidates}
            selected={selected ? [selected] : []}
            onSelect={setSelected}
            selectionCount={1}
            variant='red'
          />
        </div>

        <Button
          onClick={() => selected && onComplete(selected)}
          disabled={!selected}
          fullWidth
          size='lg'
          variant='evil'
        >
          <Icon name='flask' size='md' className='mr-2' />
          {t.common.confirm}
        </Button>
      </div>
    </div>
  )
}
