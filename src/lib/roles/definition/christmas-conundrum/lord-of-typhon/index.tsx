import { useMemo } from 'react'
import {
  RoleDefinition,
  SetupActionProps,
  SetupActionResult,
  EffectToAdd,
} from '../../../types'
import { isAlive } from '../../../../types'
import type { GameState, PlayerState } from '../../../../types'
import {
  getCharacterEffectTypes,
  getTrueRoleId,
  getTrueTeam,
} from '../../../index'
import {
  useI18n,
  registerRoleTranslations,
  getRoleName,
  getRoleTranslations,
  interpolate,
} from '../../../../i18n'
import { DefaultRoleReveal } from '../../../../../components/items/DefaultRoleReveal'
import { SetupActionLayout } from '../../../../../components/layouts'
import { AlertBox } from '../../../../../components/items'
import { DemonKillNightAction } from '../../../../../components/night_steps'

import en from './i18n/en'

registerRoleTranslations('lord_of_typhon', 'en', en)

export type TyphonSwap = { seatPlayerId: string; minionId: string }

/**
 * Seats that must hold the Minions: the Lord of Typhon's neighbours, then
 * outwards, alternating sides, so the evil players form a line with the
 * Lord of Typhon in the middle.
 */
export function getTyphonLineSeats(
  state: GameState,
  lordId: string,
): PlayerState[] {
  const players = state.players
  const index = players.findIndex((p) => p.id === lordId)
  // Only the real Lord of Typhon (not a Lunatic who believes it) has a line.
  if (index === -1 || getTrueRoleId(players[index]) !== 'lord_of_typhon') {
    return []
  }
  const minionCount = players.filter((p) => getTrueTeam(p) === 'minion').length
  const seats: PlayerState[] = []
  for (let distance = 1; seats.length < minionCount; distance++) {
    if (distance * 2 > players.length) break
    for (const offset of [distance, -distance]) {
      if (seats.length >= minionCount) break
      const seat = players[(index + offset + players.length) % players.length]
      if (seat.id !== lordId && !seats.some((s) => s.id === seat.id)) {
        seats.push(seat)
      }
    }
  }
  return seats
}

/**
 * Character swaps that put a Minion in every line seat: each seat holding
 * a non-Minion swaps characters with a Minion sitting elsewhere.
 */
export function planTyphonSwaps(
  state: GameState,
  lordId: string,
): TyphonSwap[] {
  const seats = getTyphonLineSeats(state, lordId)
  const seatIds = new Set(seats.map((s) => s.id))
  const toFill = seats.filter((s) => getTrueTeam(s) !== 'minion')
  const spare = state.players.filter(
    (p) => getTrueTeam(p) === 'minion' && !seatIds.has(p.id),
  )
  return toFill.slice(0, spare.length).map((seat, i) => ({
    seatPlayerId: seat.id,
    minionId: spare[i].id,
  }))
}

function characterEffects(player: PlayerState): EffectToAdd[] {
  const types = new Set(getCharacterEffectTypes(player))
  return player.effects
    .filter((e) => types.has(e.type))
    .map((e) => ({
      type: e.type,
      data: e.data,
      sourcePlayerId: e.sourcePlayerId,
      expiresAt: e.expiresAt,
    }))
}

/**
 * Apply the swaps: the two players trade characters, along with the
 * effects that come with them (including identity masks like the Drunk's).
 */
export function createTyphonSetupResult(
  state: GameState,
  swaps: TyphonSwap[],
): SetupActionResult {
  const changeRoles: Record<string, string> = {}
  const addEffects: Record<string, EffectToAdd[]> = {}
  const removeEffects: Record<string, string[]> = {}
  for (const { seatPlayerId, minionId } of swaps) {
    const seat = state.players.find((p) => p.id === seatPlayerId)
    const minion = state.players.find((p) => p.id === minionId)
    if (!seat || !minion) continue
    changeRoles[seat.id] = minion.roleId
    changeRoles[minion.id] = seat.roleId
    removeEffects[seat.id] = getCharacterEffectTypes(seat)
    removeEffects[minion.id] = getCharacterEffectTypes(minion)
    addEffects[seat.id] = characterEffects(minion)
    addEffects[minion.id] = characterEffects(seat)
  }
  return swaps.length > 0 ? { changeRoles, addEffects, removeEffects } : {}
}

function LordOfTyphonSetupAction({
  player,
  state,
  onComplete,
}: SetupActionProps) {
  const { language } = useI18n()
  const roleT = getRoleTranslations('lord_of_typhon', language)
  const swaps = useMemo(
    () => planTyphonSwaps(state, player.id),
    [state, player.id],
  )
  const seats = useMemo(
    () => getTyphonLineSeats(state, player.id),
    [state, player.id],
  )
  const minionCount = state.players.filter(
    (p) => getTrueTeam(p) === 'minion',
  ).length
  const name = (id: string) => state.players.find((p) => p.id === id)

  return (
    <SetupActionLayout
      icon='tornado'
      title={roleT.setupTitle}
      playerName={player.name}
      description={roleT.setupDescription}
      confirmDisabled={false}
      onConfirm={() => onComplete(createTyphonSetupResult(state, swaps))}
    >
      {seats.length < Math.min(minionCount, 2) && (
        <AlertBox message={roleT.notEnoughMinions} />
      )}
      {swaps.length === 0 ? (
        <AlertBox variant='info' message={roleT.lineAlreadyCorrect} />
      ) : (
        <div className='space-y-3'>
          {swaps.map(({ seatPlayerId, minionId }) => {
            const seat = name(seatPlayerId)!
            const minion = name(minionId)!
            return (
              <div
                key={seatPlayerId}
                className='rounded-xl border border-red-500/30 bg-red-900/20 p-3 text-sm text-parchment-200'
              >
                {interpolate(roleT.swapLine, {
                  seat: seat.name,
                  seatRole: getRoleName(seat.roleId, language),
                  minion: minion.name,
                  minionRole: getRoleName(minion.roleId, language),
                })}
              </div>
            )
          })}
        </div>
      )}
    </SetupActionLayout>
  )
}

/**
 * Lord of Typhon — Demon.
 * "Each night*, choose a player: they die. [Evil characters are in a line.
 * You are in the middle. +1 Minion. -? to +? Outsiders]"
 *
 * The setup action moves the Minions into the seats beside the Lord of
 * Typhon by swapping characters, so the evil team sits in a line.
 */
const definition: RoleDefinition = {
  id: 'lord_of_typhon',
  team: 'demon',
  icon: 'tornado',
  nightOrder: 30,
  firstNightOrder: null,
  otherNightOrder: 30,
  chaos: 70,
  distributionModifier: { minion: 1, townsfolk: -1 },
  shouldWake: (_game, player) => isAlive(player),
  nightSteps: [
    {
      id: 'choose_victim',
      icon: 'tornado',
      getLabel: (t) => t.game.stepChooseVictim,
      audience: 'player_choice',
    },
  ],
  RoleReveal: DefaultRoleReveal,
  NightAction: (props) => (
    <DemonKillNightAction roleId='lord_of_typhon' icon='tornado' {...props} />
  ),
  SetupAction: LordOfTyphonSetupAction,
}

export default definition
