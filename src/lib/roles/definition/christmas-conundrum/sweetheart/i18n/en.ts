const en = {
  name: 'Sweetheart',
  description: 'When you die, 1 player is drunk from now on.',
  quote: 'Every heart that breaks leaves someone reeling.',
  lines: [
    {
      type: 'ON_DEATH',
      text: 'When you die, by day or night, the Storyteller makes 1 player drunk for the rest of the game.',
    },
    { type: 'WIN', text: 'Execute the Demon to win.' },
  ],

  chooseDrunkTitle: 'The Sweetheart died',
  chooseDrunkDescription:
    '{player} died. Choose a player who is drunk for the rest of the game.',

  history: {
    madeDrunk: '{player} died: {target} is drunk from now on',
  },
} as const

export default en
