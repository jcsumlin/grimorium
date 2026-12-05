import { Clock3 } from 'lucide-react'
import { getRoleDescription, getRoleName, useI18n } from '../../lib/i18n'
import { getRole } from '../../lib/roles'
import { SCRIPTS } from '../../lib/scripts'
import { getAllTeams } from '../../lib/teams'
import { Icon, LanguagePicker } from '../atoms'
import './player-script.css'

export function PlayerScript({ roleList }: { roleList: string }) {
  const { t, language } = useI18n()
  const selected = new Set(roleList.split(','))
  const roles = SCRIPTS.custom.roles
    .filter((id) => selected.has(id))
    .map((id) => getRole(id)!)
  const groups = getAllTeams().map((team) => ({
    ...team,
    name: t.ui.scriptTeams[team.id],
    roles: roles.filter((role) => role.team === team.id),
  }))

  return (
    <main className='script-page'>
      <div className='script-sheet'>
        <header className='script-masthead'>
          <span className='script-clock' aria-hidden='true'>
            <Clock3 />
          </span>
          <h1>{t.ui.playerScript}</h1>
          <LanguagePicker variant='floating' />
        </header>
        {roles.length !== selected.size ? (
          <p>{t.ui.invalidScript}</p>
        ) : (
          <>
            <nav className='script-index' aria-label={t.ui.playerScript}>
              {groups.map((team) => (
                <a key={team.id} data-team={team.id} href={'#' + team.id}>
                  <Icon name={team.icon} size='sm' />
                  <span>{team.name}</span>
                  <b>{team.roles.length}</b>
                </a>
              ))}
            </nav>
            {groups.map((team) => (
              <section
                key={team.id}
                id={team.id}
                data-team={team.id}
                className='script-section'
                aria-labelledby={team.id + '-title'}
              >
                <h2 id={team.id + '-title'}>
                  <Icon name={team.icon} size='md' />
                  {team.name}
                </h2>
                {team.roles.length === 0 ? (
                  <p className='script-empty'>{t.ui.emptyScriptTeam}</p>
                ) : (
                  <dl>
                    {team.roles.map((role) => (
                      <div key={role.id} className='script-role'>
                        <dt>
                          <span className='script-token' aria-hidden='true'>
                            <Icon name={role.icon} size='md' />
                          </span>
                          {getRoleName(role.id, language)}
                        </dt>
                        <dd>{getRoleDescription(role.id, language)}</dd>
                      </div>
                    ))}
                  </dl>
                )}
              </section>
            ))}
          </>
        )}
      </div>
    </main>
  )
}
