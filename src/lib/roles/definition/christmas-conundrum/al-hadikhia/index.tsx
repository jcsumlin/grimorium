import { useState } from 'react'
import { RoleDefinition, NightActionResult } from '../../../types'
import { isAlive } from '../../../../types'
import type { GameState, PlayerState } from '../../../../types'
import {
  useI18n,
  registerRoleTranslations,
  getRoleName,
  getRoleTranslations,
} from '../../../../i18n'
import { DefaultRoleReveal } from '../../../../../components/items/DefaultRoleReveal'
import {
  NarratorSetupLayout,
  NightStepListLayout,
} from '../../../../../components/layouts'
import type { NightStep } from '../../../../../components/layouts'
import { StepSection, AlertBox } from '../../../../../components/items'
import { DemonLearnsChoicesNotice } from '../../../../../components/items/DemonLearnsChoicesNotice'
import { PlayerPickerList } from '../../../../../components/inputs'
import { Icon } from '../../../../../components/atoms'
import { isMalfunctioning } from '../../../../effects'
import { cn } from '../../../../utils'

import en from './i18n/en'

registerRoleTranslations('al_hadikhia', 'en', en)

export type AlHadikhiaChoice = { playerId: string; live: boolean }

/**
 * Resolve the Al-Hadikhia's 3 choices. Each chosen player decided to live
 * or die. If all 3 chose to live, all 3 die. Otherwise those who chose to
 * die die, and dead players who chose to live come back to life. When the
 * Al-Hadikhia is drunk or poisoned, nothing happens.
 */
export function createAlHadikhiaResult(
  state: GameState,
  demon: PlayerState,
  choices: AlHadikhiaChoice[],
): NightActionResult {
  const malfunctioning = isMalfunctioning(demon)
  const allLive = choices.length > 0 && choices.every((c) => c.live)
  const isDead = (id: string) => {
    const p = state.players.find((player) => player.id === id)
    return !!p && !isAlive(p)
  }

  const dying = allLive
    ? choices.map((c) => c.playerId)
    : choices.filter((c) => !c.live).map((c) => c.playerId)
  const revived = allLive
    ? []
    : choices.filter((c) => c.live && isDead(c.playerId)).map((c) => c.playerId)

  const choiceEntry = {
    type: 'night_action' as const,
    message: [
      {
        type: 'i18n' as const,
        key:
          choices.length === 0
            ? 'roles.al_hadikhia.history.declined'
            : 'roles.al_hadikhia.history.chose',
        params: {
          player: demon.id,
          ...(choices.length === 3
            ? {
                player1: choices[0].playerId,
                player2: choices[1].playerId,
                player3: choices[2].playerId,
              }
            : {}),
        },
      },
      ...(allLive
        ? [{ type: 'i18n' as const, key: 'roles.al_hadikhia.history.allLived' }]
        : []),
    ],
    data: {
      roleId: 'al_hadikhia',
      playerId: demon.id,
      action: choices.length === 0 ? 'declined' : 'kill',
      targetIds: choices.map((c) => c.playerId),
      choices,
      allLive,
      ...(malfunctioning ? { malfunctioned: true } : {}),
    },
  }

  if (malfunctioning || choices.length === 0) return { entries: [choiceEntry] }

  return {
    entries: [
      choiceEntry,
      ...revived.map((id) => ({
        type: 'resurrected' as const,
        message: [
          {
            type: 'i18n' as const,
            key: 'roles.al_hadikhia.history.revived',
            params: { player: id },
          },
        ],
        data: { playerId: id, source: 'al_hadikhia' },
      })),
    ],
    ...(revived.length > 0 && {
      removeEffects: Object.fromEntries(
        revived.map((id) => [id, ['dead', 'used_dead_vote']]),
      ),
    }),
    intents: dying.map((targetId) => ({
      type: 'kill' as const,
      sourceId: demon.id,
      targetId,
      cause: 'demon',
    })),
  }
}

type Phase = 'step_list' | 'choose_players' | 'record_choices'

/**
 * Al-Hadikhia — Demon.
 * "Each night*, you may choose 3 players (all players learn who): each
 * silently chooses to live or die, but if all live, all die."
 */
const definition: RoleDefinition = {
  id: 'al_hadikhia',
  team: 'demon',
  icon: 'hourglass',
  nightOrder: 30,
  firstNightOrder: null,
  otherNightOrder: 30,
  chaos: 80,
  shouldWake: (_game, player) => isAlive(player),

  nightSteps: [
    {
      id: 'choose_players',
      icon: 'hourglass',
      getLabel: (t) => t.game.stepSelectPlayers,
      audience: 'player_choice',
    },
    {
      id: 'record_choices',
      icon: 'skull',
      getLabel: (t) => t.game.stepNarratorSetup,
      audience: 'player_choice',
    },
  ],

  RoleReveal: DefaultRoleReveal,

  NightAction: ({ game, state, player, onComplete }) => {
    const { t, language } = useI18n()
    const roleT = getRoleTranslations('al_hadikhia', language)
    const roleName = getRoleName('al_hadikhia', language)

    const [phase, setPhase] = useState<Phase>('step_list')
    const [selected, setSelected] = useState<string[]>([])
    const [chooseDone, setChooseDone] = useState(false)
    const [decisions, setDecisions] = useState<Record<string, boolean>>({})

    const steps: NightStep[] = [
      {
        id: 'choose_players',
        icon: 'hourglass',
        label: roleT.stepChoosePlayers,
        status: chooseDone ? 'done' : 'pending',
        audience: 'player_choice',
      },
      {
        id: 'record_choices',
        icon: 'skull',
        label: roleT.stepRecordChoices,
        status: 'pending',
        audience: 'player_choice',
      },
    ]

    const complete = (choices: AlHadikhiaChoice[]) =>
      onComplete(createAlHadikhiaResult(state, player, choices))

    if (phase === 'step_list') {
      return (
        <NightStepListLayout
          icon='hourglass'
          roleName={roleName}
          playerName={player.name}
          isEvil
          steps={steps}
          onSelectStep={(stepId) => setPhase(stepId as Phase)}
        />
      )
    }

    if (phase === 'choose_players') {
      return (
        <NarratorSetupLayout
          audience='player_choice'
          icon='hourglass'
          roleName={roleName}
          playerName={player.name}
          onShowToPlayer={() => {
            if (selected.length !== 3) return
            setChooseDone(true)
            setDecisions({})
            setPhase('step_list')
          }}
          showToPlayerDisabled={selected.length !== 3}
          showToPlayerLabel={t.common.confirm}
        >
          <DemonLearnsChoicesNotice game={game} demon={player} />
          <StepSection
            step={1}
            label={roleT.choosePlayers}
            count={{ current: selected.length, max: 3 }}
          >
            <PlayerPickerList
              players={state.players}
              selected={selected}
              onSelect={(id) =>
                setSelected((prev) =>
                  prev.includes(id)
                    ? prev.filter((x) => x !== id)
                    : prev.length < 3
                      ? [...prev, id]
                      : prev,
                )
              }
              selectionCount={3}
              variant='red'
            />
          </StepSection>
          <div className='mt-4 pt-4 border-t border-parchment-700/30 text-center'>
            <button
              type='button'
              onClick={() => complete([])}
              className='text-sm text-parchment-400 hover:text-parchment-200 underline underline-offset-2'
            >
              {roleT.declineToChoose}
            </button>
          </div>
        </NarratorSetupLayout>
      )
    }

    const chosen = selected
      .map((id) => state.players.find((p) => p.id === id))
      .filter((p): p is PlayerState => !!p)
    const allDecided = chosen.every((p) => decisions[p.id] !== undefined)
    const allLive = allDecided && chosen.every((p) => decisions[p.id])

    return (
      <NarratorSetupLayout
        audience='player_choice'
        icon='hourglass'
        roleName={roleName}
        playerName={player.name}
        onShowToPlayer={() =>
          allDecided &&
          complete(
            chosen.map((p) => ({ playerId: p.id, live: decisions[p.id] })),
          )
        }
        showToPlayerDisabled={!allDecided}
        showToPlayerLabel={t.common.confirm}
      >
        <AlertBox variant='info' message={roleT.recordChoicesHint} />
        <div className='space-y-4'>
          {chosen.map((p) => (
            <div
              key={p.id}
              className='rounded-xl border border-white/10 bg-white/5 p-3'
            >
              <p className='text-parchment-100 font-medium mb-2'>
                {p.name}
                {!isAlive(p) && (
                  <span className='text-xs text-parchment-500 ml-2'>
                    ({roleT.dead})
                  </span>
                )}
              </p>
              <div className='flex gap-2'>
                {[
                  { live: true, label: roleT.live, icon: 'heart' as const },
                  { live: false, label: roleT.die, icon: 'skull' as const },
                ].map((option) => (
                  <button
                    key={String(option.live)}
                    type='button'
                    onClick={() =>
                      setDecisions((prev) => ({ ...prev, [p.id]: option.live }))
                    }
                    className={cn(
                      'flex-1 min-h-[44px] rounded-lg border px-3 py-2 flex items-center justify-center gap-2 transition-colors',
                      decisions[p.id] === option.live
                        ? option.live
                          ? 'bg-emerald-500/20 border-emerald-400/60 text-emerald-100'
                          : 'bg-red-500/20 border-red-400/60 text-red-100'
                        : 'bg-white/5 border-white/10 text-parchment-300 hover:bg-white/10',
                    )}
                  >
                    <Icon name={option.icon} size='sm' />
                    {option.label}
                  </button>
                ))}
              </div>
            </div>
          ))}
        </div>
        {allLive && <AlertBox message={roleT.allLiveWarning} />}
      </NarratorSetupLayout>
    )
  },
}

export default definition
