const en = {
  name: 'Grandmother',
  description:
    'You start knowing a good player & their character. If the Demon kills them, you die too.',
  quote: 'Mind your manners, dear. Granny is always watching.',
  lines: [
    {
      type: 'FIRST_NIGHT',
      text: 'On the first night, you learn a good player (your Grandchild) and their character.',
    },
    {
      type: 'CAVEAT',
      text: 'If the Demon kills your Grandchild, you die too. Other deaths do not affect you.',
    },
    { type: 'WIN', text: 'Execute the Demon to win.' },
  ],

  info: "Grandmother's Information",
  stepChooseGrandchild: 'Choose the Grandchild',
  chooseGrandchild: 'Choose a good player to be the Grandchild',

  history: {
    learnedGrandchild:
      '{player} learned that {target} is their Grandchild, the {role}',
    grandchildKilled:
      "The Demon killed {target}, {player}'s Grandchild: the Grandmother dies too",
  },
} as const

export default en
