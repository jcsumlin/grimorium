const en = {
  name: 'Cerenovus',
  description:
    'Each night, choose a player & a good character: they are "mad" they are this character tomorrow, or might be executed.',
  quote: 'You are who I say you are.',
  lines: [
    {
      type: 'NIGHT',
      text: 'Each night, choose a player and a good character. Tomorrow they must be mad that they are that character.',
    },
    {
      type: 'CAVEAT',
      text: 'If they break madness, the Storyteller might execute them, ending the day.',
    },
    { type: 'WIN', text: 'Help the Demon survive to win.' },
  ],

  stepWakePlayer: 'Wake the chosen player',
  choosePlayer: 'Choose a player',
  chooseCharacter: 'Choose a good character',
  madnessTitle: 'The Cerenovus chose you',
  beMadThatYouAre:
    'Tomorrow, be mad that you are this character, or you might be executed',
  madnessSummary: '{player} had to be mad that they are this character:',
  executeWarning:
    'Executing them counts as the execution for today. The day ends immediately.',
  executeAndEndDay: 'Execute & end day',

  history: {
    madeMad: '{player} must be mad that they are the {role}',
    madnessBroken:
      '{player} broke their madness that they are the {role} and was executed',
  },
} as const

export default en
