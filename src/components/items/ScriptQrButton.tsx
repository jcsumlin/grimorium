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
        <Dialog.Overlay className='fixed inset-0 z-[60] bg-grimoire-dark' />
        <Dialog.Content className='fixed inset-0 z-[61] flex flex-col items-center justify-center gap-4 p-4 text-center'>
          <Dialog.Title className='font-display text-2xl text-mystic-gold'>
            {t.ui.playerScript}
          </Dialog.Title>
          <Dialog.Description>{t.ui.scanScript}</Dialog.Description>
          <QRCodeSVG
            value={url.href}
            size={288}
            marginSize={4}
            className='max-h-[50dvh] max-w-full'
          />
          <Dialog.Close className='rounded border border-parchment-500/40 px-5 py-2'>
            {t.ui.close}
          </Dialog.Close>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  )
}
