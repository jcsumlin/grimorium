const en = {
  name: 'Harpy',
  description:
    'Each night, choose 2 players: tomorrow, the 1st player is mad that the 2nd is evil, or one or both might die.',
  quote: 'Say it. Say they are wicked. Or else.',
  lines: [
    {
      type: 'NIGHT',
      text: 'Each night, choose 2 players. The 1st must be mad tomorrow that the 2nd is evil.',
    },
    {
      type: 'CAVEAT',
      text: 'If they break madness, the Storyteller might kill one or both of them.',
    },
    { type: 'WIN', text: 'Help the Demon survive to win.' },
  ],

  stepWakeMadPlayer: 'Wake the 1st player',
  choosePlayers: 'Choose 2 players, in order',
  choiceSummary: '{player} must be mad that {target} is evil',
  madnessTitle: 'The Harpy chose you',
  beMadThatEvil:
    'Tomorrow, be mad that this player is evil, or one or both of you might die',
  madnessSummary: '{player} had to be mad that {target} is evil.',
  chooseWhoDies:
    'Choose who dies. You may pick one, both or neither. Only living players can die.',
  alreadyDead: 'Already dead',

  history: {
    madeMad: '{player} must be mad that {target} is evil',
    madnessBroken: '{player} broke their madness that {target} is evil',
  },
} as const

export default en
