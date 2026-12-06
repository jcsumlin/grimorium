import { useMemo, useState } from 'react'
import { GameState } from '../../lib/types'
import {
  EndgameAlert,
  EndgameStatus,
  getEndgameStatus,
} from '../../lib/endgame'
import { useI18n, interpolate } from '../../lib/i18n'
import { Translations } from '../../lib/i18n/types'
import {
  Button,
  Icon,
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogBody,
  DialogDescription,
} from '../atoms'
import { cn } from '../../lib/utils'

type Props = {
  state: GameState
  /** When provided, shows a "Declare winner" control for ending early. */
  onDeclareWinner?: (winner: 'townsfolk' | 'demon') => void
}

function alertText(
  alert: EndgameAlert,
  status: EndgameStatus,
  t: Translations,
): string {
  switch (alert) {
    case 'all_evil':
      return t.game.endgameAlertAllEvil
    case 'good_cannot_reach_threshold':
      return interpolate(t.game.endgameAlertGoodCannotReachThreshold, {
        votes: status.goodVotes,
        threshold: status.voteThreshold,
      })
    case 'evil_majority':
      return interpolate(
        status.goodGhostVotes === 0
          ? t.game.endgameAlertEvilMajorityNoGhosts
          : t.game.endgameAlertEvilMajority,
        {
          evil: status.aliveEvil,
          alive: status.alive,
          ghost: status.goodGhostVotes,
        },
      )
    case 'final_day':
      return t.game.endgameAlertFinalDay
    case 'final_day_risky_execution':
      return t.game.endgameAlertFinalDayRisky
    case 'final_night':
      return t.game.endgameAlertFinalNight
    case 'final_day_tomorrow':
      return t.game.endgameAlertFinalDayTomorrow
  }
}

/**
 * Storyteller-only overview of how close the game is to ending. The collapsed
 * header shows only public information (alive count); alignment details stay
 * hidden until expanded.
 */
export function EndgameTracker({ state, onDeclareWinner }: Props) {
  const { t } = useI18n()
  const status = useMemo(() => getEndgameStatus(state), [state])
  const [expanded, setExpanded] = useState(status.severity === 'critical')
  const [confirmOpen, setConfirmOpen] = useState(false)

  const tone = {
    calm: {
      border: 'border-white/10',
      bg: 'bg-white/5',
      icon: 'text-parchment-400',
    },
    warning: {
      border: 'border-amber-500/40',
      bg: 'bg-amber-950/30',
      icon: 'text-amber-400',
    },
    critical: {
      border: 'border-red-500/50',
      bg: 'bg-red-950/40',
      icon: 'text-red-400',
    },
  }[status.severity]

  return (
    <div className='mb-6'>
      <button
        onClick={() => setExpanded(!expanded)}
        className='w-full flex items-center gap-2 mb-2 px-1 group'
      >
        <Icon
          name={status.severity === 'calm' ? 'hourglass' : 'alertTriangle'}
          size='sm'
          className={tone.icon}
        />
        <span className='font-tarot text-sm text-parchment-100 tracking-wider uppercase'>
          {t.game.endgameTracker}
        </span>
        <span className='text-parchment-400 text-xs flex-1 text-left truncate'>
          {interpolate(
            status.deathsUntilEvilWins === 1
              ? t.game.endgameAliveSummaryOne
              : t.game.endgameAliveSummary,
            {
              alive: status.alive,
              deaths: status.deathsUntilEvilWins,
            },
          )}
        </span>
        <Icon
          name={expanded ? 'chevronUp' : 'chevronDown'}
          size='sm'
          className='text-parchment-500 group-hover:text-parchment-300 transition-colors'
        />
      </button>

      {expanded && (
        <div className={cn('rounded-xl border p-3 space-y-3', tone.border, tone.bg)}>
          {status.alerts.length > 0 && (
            <ul className='space-y-2'>
              {status.alerts.map((alert) => (
                <li key={alert} className='flex gap-2 text-sm text-parchment-100'>
                  <Icon
                    name='alertTriangle'
                    size='sm'
                    className={cn('mt-0.5 shrink-0', tone.icon)}
                  />
                  <span>{alertText(alert, status, t)}</span>
                </li>
              ))}
            </ul>
          )}

          <div className='grid grid-cols-2 gap-2 text-sm'>
            <Stat label={t.game.endgameAliveGood} value={status.aliveGood} tone='good' />
            <Stat label={t.game.endgameAliveEvil} value={status.aliveEvil} tone='evil' />
            <Stat
              label={t.game.endgameGoodVotes}
              value={status.goodVotes}
              hint={interpolate(t.game.endgameVotesBreakdown, {
                alive: status.aliveGood,
                ghost: status.goodGhostVotes,
              })}
              tone='good'
            />
            <Stat
              label={t.game.endgameEvilVotes}
              value={status.evilVotes}
              hint={interpolate(t.game.endgameVotesBreakdown, {
                alive: status.aliveEvil,
                ghost: status.evilGhostVotes,
              })}
              tone='evil'
            />
            <Stat
              label={t.game.endgameVotesToExecute}
              value={status.voteThreshold}
              className='col-span-2'
            />
          </div>

          <p className='text-parchment-500 text-xs'>{t.game.endgameRulesReminder}</p>

          {onDeclareWinner && (
            <Button
              onClick={() => setConfirmOpen(true)}
              variant={status.alerts.includes('all_evil') ? 'evil' : 'outline'}
              size='sm'
              fullWidth
            >
              <Icon name='trophy' size='sm' className='mr-2' />
              {t.game.declareWinner}
            </Button>
          )}
        </div>
      )}

      {onDeclareWinner && (
        <Dialog open={confirmOpen} onOpenChange={setConfirmOpen}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>{t.game.declareWinnerTitle}</DialogTitle>
            </DialogHeader>
            <DialogBody>
              <DialogDescription className='text-parchment-300 text-sm mb-4'>
                {t.game.declareWinnerDescription}
              </DialogDescription>
              <div className='grid grid-cols-2 gap-2'>
                <Button
                  variant='night'
                  onClick={() => {
                    setConfirmOpen(false)
                    onDeclareWinner('townsfolk')
                  }}
                >
                  {t.game.declareGoodWins}
                </Button>
                <Button
                  variant='evil'
                  onClick={() => {
                    setConfirmOpen(false)
                    onDeclareWinner('demon')
                  }}
                >
                  {t.game.declareEvilWins}
                </Button>
              </div>
            </DialogBody>
          </DialogContent>
        </Dialog>
      )}
    </div>
  )
}

function Stat({
  label,
  value,
  hint,
  tone,
  className,
}: {
  label: string
  value: number
  hint?: string
  tone?: 'good' | 'evil'
  className?: string
}) {
  return (
    <div className={cn('rounded-lg bg-black/20 px-3 py-2', className)}>
      <div className='text-parchment-500 text-xs'>{label}</div>
      <div
        className={cn(
          'font-tarot text-lg',
          tone === 'good' && 'text-blue-300',
          tone === 'evil' && 'text-red-300',
          !tone && 'text-parchment-100',
        )}
      >
        {value}
      </div>
      {hint && <div className='text-parchment-500 text-[11px]'>{hint}</div>}
    </div>
  )
}
