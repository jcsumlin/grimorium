import { getRoleDescription, getRoleName, useI18n } from '../../lib/i18n'
import { SCRIPTS } from '../../lib/scripts'
import { LanguagePicker } from '../atoms'

export function PlayerScript({ roleList }: { roleList: string }) {
  const { t, language } = useI18n()
  const selected = new Set(roleList.split(','))
  const roles = SCRIPTS.custom.roles.filter((role) => selected.has(role))
  return (
    <main className='h-dvh overflow-y-auto'>
      <div className='mx-auto max-w-xl px-5 py-8'>
        <header className='mb-6 flex items-center justify-between gap-3'>
          <h1 className='font-display text-3xl text-mystic-gold'>
            {t.ui.playerScript}
          </h1>
          <LanguagePicker variant='floating' />
        </header>
        {roles.length !== selected.size ? (
          <p>{t.ui.invalidScript}</p>
        ) : (
          <dl className='divide-y divide-parchment-500/25'>
            {roles.map((role) => (
              <div key={role} className='py-4'>
                <dt className='font-display text-xl text-parchment-100'>
                  {getRoleName(role, language)}
                </dt>
                <dd className='mt-1 text-parchment-300'>
                  {getRoleDescription(role, language)}
                </dd>
              </div>
            ))}
          </dl>
        )}
      </div>
    </main>
  )
}
