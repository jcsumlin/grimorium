const en = {
  name: 'Oracle',
  description: 'Each night*, you learn how many dead players are evil.',
  quote: 'The dead keep their secrets. Mostly.',
  lines: [
    {
      type: 'NIGHT',
      text: 'Each night (except the first), you learn how many dead players are evil.',
    },
    { type: 'WIN', text: 'Execute the Demon to win.' },
  ],

  info: "Oracle's Information",
  deadEvilCount: 'Dead players who are evil:',

  history: {
    sawDeadEvil: '{player} learned that {count} dead players are evil',
  },
} as const

export default en
