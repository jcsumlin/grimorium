const en = {
  name: 'Farmer',
  description: 'When you die at night, an alive good player becomes a Farmer.',
  quote: 'The harvest goes on, whoever gathers it.',
  lines: [
    {
      type: 'ON_DEATH',
      text: 'If you die at night, the Storyteller makes an alive good player a Farmer.',
    },
    {
      type: 'CAVEAT',
      text: 'Dying during the day does not create a new Farmer.',
    },
    { type: 'WIN', text: 'Execute the Demon to win.' },
  ],

  chooseSuccessorTitle: 'Choose the new Farmer',
  chooseSuccessorDescription:
    '{player} died at night. Choose an alive good player to become a Farmer.',

  history: {
    becameFarmer: '{player} became a Farmer after {target} died',
  },
} as const

export default en
