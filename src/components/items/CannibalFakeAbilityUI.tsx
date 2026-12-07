import { useMemo, useState } from 'react'
import { PipelineInputProps, ExecuteIntent } from '../../lib/pipeline/types'
import { useI18n, getRoleTranslations, interpolate } from '../../lib/i18n'
import { getScriptRoles } from '../../lib/roles'
import { isGoodTeam } from '../../lib/teams'
import { RolePickerGrid } from '../inputs/RolePickerGrid'
import { Button, Icon } from '../atoms'

/**
 * Pipeline UI shown when the Cannibal's executee was evil. The Cannibal is
 * poisoned and the Storyteller picks the good ability they will be made to
 * think they have (ideally the character the evil player was bluffing).
 */
export function CannibalFakeAbilityUI({
  state,
  intent,
  scriptId,
  onComplete,
}: PipelineInputProps) {
  const { t, language } = useI18n()
  const roleT = getRoleTranslations('cannibal', language)
  const [selected, setSelected] = useState<string | null>(null)

  const executeeName =
    state.players.find((p) => p.id === (intent as ExecuteIntent).playerId)
      ?.name ?? t.ui.unknown

  const goodRoles = useMemo(
    () =>
      getScriptRoles(scriptId).filter(
        (role) => !!role && isGoodTeam(role.team),
      ),
    [scriptId],
  )

  return (
    <div className='min-h-app bg-gradient-to-b from-grimoire-purple via-grimoire-dark to-grimoire-darker flex flex-col p-6'>
      <div className='max-w-lg md:max-w-2xl xl:max-w-3xl w-full mx-auto flex-1'>
        <div className='text-center mb-6'>
          <div className='w-16 h-16 mx-auto rounded-full bg-amber-500/10 border border-amber-400/30 flex items-center justify-center mb-4'>
            <Icon name='chefHat' size='2xl' className='text-amber-400' />
          </div>
          <h2 className='font-tarot text-xl text-parchment-100 tracking-wider uppercase mb-2'>
            {roleT.fakeAbilityTitle}
          </h2>
          <p className='text-parchment-400 text-sm'>
            {interpolate(roleT.fakeAbilityDescription, {
              player: executeeName,
            })}
          </p>
        </div>

        <div className='mb-6'>
          <RolePickerGrid
            roles={goodRoles}
            state={state}
            selected={selected ? [selected] : []}
            onSelect={(roleId) =>
              setSelected((prev) => (prev === roleId ? null : roleId))
            }
            selectionCount={1}
            colorMode='team'
          />
        </div>
      </div>

      <div className='max-w-lg md:max-w-2xl xl:max-w-3xl w-full mx-auto'>
        <Button
          onClick={() => selected && onComplete(selected)}
          disabled={!selected}
          fullWidth
          size='lg'
          variant='gold'
        >
          <Icon name='check' size='md' className='mr-2' />
          {t.common.confirm}
        </Button>
      </div>
    </div>
  )
}
