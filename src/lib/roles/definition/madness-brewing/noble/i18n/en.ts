const en = {
  name: 'Noble',
  description: 'You start knowing 3 players, 1 and only 1 of which is evil.',
  quote: 'Breeding tells. So does betrayal.',
  lines: [
    {
      type: 'FIRST_NIGHT',
      text: 'On the first night, you learn 3 players. Exactly 1 of them is evil.',
    },
    { type: 'WIN', text: 'Execute the Demon to win.' },
  ],

  info: "Noble's Information",
  selectThreePlayers: 'Select 3 players to show: exactly 1 must be evil',
  evilGroup: 'Can register as evil',
  goodGroup: 'Good',
  mustIncludeExactlyOneEvil: 'Exactly 1 of the 3 players must be evil',
  oneOfThemIsEvil: 'Exactly one of them is evil',

  history: {
    shownPlayers:
      '{player} learned that exactly 1 of {player1}, {player2} and {player3} is evil',
  },
} as const

export default en
