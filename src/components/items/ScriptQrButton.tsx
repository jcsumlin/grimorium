import * as Dialog from '@radix-ui/react-dialog'
import { QrCode } from 'lucide-react'
import { QRCodeSVG } from 'qrcode.react'
import { useI18n } from '../../lib/i18n'

export function ScriptQrButton({
  players,
}: {
  players: readonly { roleId: string }[]
}) {
  const { t } = useI18n()
  const roles = [...new Set(players.map((player) => player.roleId))].sort()
  const url = new URL(
    import.meta.env.BASE_URL + 'script/' + roles.join(','),
    window.location.origin,
  )

  return (
    <Dialog.Root>
      <Dialog.Trigger asChild>
        <button
          title={t.ui.playerScript}
          aria-label={t.ui.playerScript}
          className='flex h-12 w-12 items-center justify-center rounded-full border border-mystic-gold/30 bg-grimoire-dark text-mystic-gold'
        >
          <QrCode />
        </button>
      </Dialog.Trigger>
      <Dialog.Portal>
        <Dialog.Overlay className='fixed inset-0 z-[60] bg-[#141b29]' />
        <Dialog.Content className='fixed inset-0 z-[61] flex flex-col items-center justify-center gap-5 overflow-y-auto p-5 text-center'>
          <Dialog.Title className='font-display text-3xl text-[#dfc794]'>
            {t.ui.playerScript}
          </Dialog.Title>
          <Dialog.Description className='max-w-xs text-parchment-300'>
            {t.ui.scanScript}
          </Dialog.Description>
          <QRCodeSVG
            value={url.href}
            size={288}
            marginSize={4}
            className='h-auto w-[min(18rem,46dvh,82vw)] shrink-0 rounded-sm ring-1 ring-[#dfc794] ring-offset-8 ring-offset-[#141b29]'
          />
          <Dialog.Close className='mt-3 min-h-11 rounded-full border border-[#dfc794]/60 px-8 py-2 text-[#dfc794]'>
            {t.ui.close}
          </Dialog.Close>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  )
}
