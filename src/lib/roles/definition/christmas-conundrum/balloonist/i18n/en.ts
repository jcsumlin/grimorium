const en = {
  name: 'Balloonist',
  description:
    'Each night, you learn a player of a different character type than last night. [+0 or +1 Outsider]',
  quote: 'From up here, everyone looks so different.',
  lines: [
    {
      type: 'NIGHT',
      text: 'Each night, you learn a player whose character type differs from the player you learned the night before.',
    },
    {
      type: 'CAVEAT',
      text: 'You are not told which character type they are. They may be alive or dead.',
    },
    { type: 'WIN', text: 'Execute the Demon to win.' },
  ],

  info: "Balloonist's Information",
  choosePlayer:
    'Choose a player of a different character type than last night',
  lastShown: 'Last night they learned {player} ({type})',
  differentType: 'A different character type than last night',

  history: {
    shownPlayer: '{player} learned {target}',
  },
} as const

export default en
