import { GameState, PlayerState } from '../../lib/types'
import { getRole, getTrueTeam } from '../../lib/roles'
import { useI18n } from '../../lib/i18n'
import { Icon } from '../atoms'

// ============================================================================
// TYPES
// ============================================================================

type EvilTeamRevealProps = {
  /** Current game state */
  state: GameState
  /** The player viewing this screen (excluded from the list) */
  viewer: PlayerState
  /** Explicit members to show instead (e.g., made-up info for a Lunatic) */
  members?: EvilTeamMember[]
}

export type EvilTeamMember = {
  playerId: string
  playerName: string
  team: 'minion' | 'demon'
}

export function getEvilTeamMembers(
  state: GameState,
  viewer: PlayerState,
): EvilTeamMember[] {
  return state.players
    .filter((player) => player.id !== viewer.id)
    .flatMap((player) => {
      // Only evil players who know they are evil. A Marionette (believes
      // they are good) is learned separately by the Demon; a Lunatic is
      // not evil at all.
      const team = getTrueTeam(player)
      const knowsTeam = getRole(player.roleId)?.team === team
      return knowsTeam && (team === 'minion' || team === 'demon')
        ? [{ playerId: player.id, playerName: player.name, team }]
        : []
    })
    .sort((a, b) => Number(b.team === 'demon') - Number(a.team === 'demon'))
}

// ============================================================================
// COMPONENT
// ============================================================================

/**
 * Shared component for first-night evil team revelation.
 *
 * Evil players learn which players are Minions and Demons, but never their
 * specific characters. The view-model deliberately omits role IDs so the
 * player-facing screen cannot accidentally reveal them.
 */
export function EvilTeamReveal({
  state,
  viewer,
  members,
}: EvilTeamRevealProps) {
  const { t } = useI18n()
  const teamMembers = members ?? getEvilTeamMembers(state, viewer)

  if (teamMembers.length === 0) {
    return (
      <div className='text-center p-4 text-parchment-500'>
        {t.game.noEvilTeammates}
      </div>
    )
  }

  return (
    <div className='space-y-3'>
      {teamMembers.map((member) => {
        const isDemon = member.team === 'demon'

        return (
          <div
            key={member.playerId}
            className={`p-4 rounded-lg flex items-center gap-3 ${
              isDemon
                ? 'bg-red-900/30 border border-red-700/40'
                : 'bg-orange-900/20 border border-orange-700/30'
            }`}
          >
            {/* Generic team icon */}
            <div
              className={`w-10 h-10 rounded-full flex items-center justify-center ${
                isDemon
                  ? 'bg-red-800/40 border border-red-600/30'
                  : 'bg-orange-800/30 border border-orange-600/20'
              }`}
            >
              <Icon
                name={isDemon ? 'flameKindling' : 'swords'}
                size='md'
                className={isDemon ? 'text-red-300' : 'text-orange-300'}
              />
            </div>

            {/* Player info */}
            <div>
              <div className='text-parchment-100 font-medium'>
                {member.playerName}
              </div>
              <div
                className={`text-xs ${isDemon ? 'text-red-400/70' : 'text-orange-400/70'}`}
              >
                {t.teams[member.team].name}
              </div>
            </div>
          </div>
        )
      })}
    </div>
  )
}
