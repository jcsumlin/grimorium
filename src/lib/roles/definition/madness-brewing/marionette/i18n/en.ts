const en = {
  name: 'Marionette',
  description:
    'You think you are a good character, but you are not. The Demon knows who you are. [You neighbour the Demon]',
  quote: 'Every string leads back to the same hand.',
  lines: [
    {
      type: 'PASSIVE',
      text: 'You believe you are a good character. You are evil.',
    },
    {
      type: 'CAVEAT',
      text: 'Your ability does not work. The Storyteller may give you false information.',
    },
    {
      type: 'SETUP',
      text: 'You sit next to the Demon, and the Demon knows who you are.',
    },
    { type: 'WIN', text: 'Keep a Demon alive to win.' },
  ],

  setupTitle: 'Marionette Setup',
  setupDescription:
    'The Marionette token is replaced by a Townsfolk. Choose that Townsfolk for this player, then choose a good player sitting next to the Demon to secretly be the Marionette. The Marionette keeps the good character they were dealt as the one they believe they are.',
  chooseReplacement: 'Choose the Townsfolk this player gets instead',
  chooseMarionette: 'Choose the Marionette (next to the Demon)',
  noCandidates:
    'No good player next to the Demon can be the Marionette. Choose a different Townsfolk, or reseat the players.',
} as const

export default en
