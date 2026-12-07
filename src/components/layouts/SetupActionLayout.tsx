import { ReactNode } from 'react'
import { useI18n } from '../../lib/i18n'
import { Button, Icon } from '../atoms'
import { IconName } from '../atoms/icon'

type Props = {
  icon: IconName
  title: string
  playerName: string
  description: string
  confirmDisabled: boolean
  onConfirm: () => void
  children: ReactNode
}

/**
 * Narrator-only screen for a role's pre-revelation setup action: header,
 * explanation, content, and a confirm footer.
 */
export function SetupActionLayout({
  icon,
  title,
  playerName,
  description,
  confirmDisabled,
  onConfirm,
  children,
}: Props) {
  const { t } = useI18n()
  return (
    <div className='min-h-app bg-gradient-to-b from-grimoire-purple via-grimoire-dark to-grimoire-darker flex flex-col'>
      <div className='sticky top-0 z-10 bg-grimoire-dark/95 backdrop-blur-sm border-b border-mystic-gold/20 px-4 py-3'>
        <div className='flex items-center gap-3 max-w-lg md:max-w-2xl xl:max-w-3xl mx-auto'>
          <div className='w-10 h-10 rounded-full bg-amber-900/30 border border-amber-700/50 flex items-center justify-center'>
            <Icon name={icon} size='md' className='text-amber-400' />
          </div>
          <div>
            <h1 className='font-tarot text-lg text-parchment-100 tracking-wider uppercase'>
              {title}
            </h1>
            <p className='text-xs text-parchment-500'>{playerName}</p>
          </div>
        </div>
      </div>

      <div className='flex-1 px-4 py-4 max-w-lg md:max-w-2xl xl:max-w-3xl mx-auto w-full overflow-y-auto'>
        <div className='rounded-xl border border-amber-700/30 bg-amber-900/10 p-4 mb-4'>
          <p className='text-sm text-parchment-300'>{description}</p>
        </div>
        {children}
      </div>

      <div className='sticky bottom-0 bg-grimoire-dark/95 backdrop-blur-sm border-t border-mystic-gold/20 px-4 py-3'>
        <div className='max-w-lg md:max-w-2xl xl:max-w-3xl mx-auto'>
          <Button
            onClick={onConfirm}
            disabled={confirmDisabled}
            fullWidth
            size='lg'
            variant='gold'
          >
            <Icon name='check' size='md' className='mr-2' />
            {t.common.confirm}
          </Button>
        </div>
      </div>
    </div>
  )
}
