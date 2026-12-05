const en = {
  name: 'Seamstress',
  description:
    'Once per game, at night, choose 2 players (not yourself): you learn if they are the same alignment.',
  quote: 'Every thread shows its true colour when pulled.',
  lines: [
    {
      type: 'NIGHT',
      text: 'Once per game, at night, choose 2 other players: you learn whether they are on the same side.',
    },
    {
      type: 'INFO',
      text: 'You may wait. You will be woken each night until you use your ability.',
    },
    { type: 'WIN', text: 'Execute the Demon to win.' },
  ],

  info: "Seamstress' Information",
  selectTwoPlayers:
    'Wake {player}. If they want to use their ability, they point to 2 other players.',
  declineToUse: 'They chose not to use their ability tonight',
  sameAlignmentOption: 'YES: same alignment',
  differentAlignmentOption: 'NO: different alignments',
  sameAlignment: 'They are the same alignment',
  differentAlignment: 'They are different alignments',

  history: {
    sameAlignment:
      '{player} learned that {player1} and {player2} are the same alignment',
    differentAlignment:
      '{player} learned that {player1} and {player2} are different alignments',
    declined: '{player} chose not to use their ability tonight',
  },
} as const

export default en
