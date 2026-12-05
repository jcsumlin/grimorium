const en = {
  name: 'Town Crier',
  description: 'Each night*, you learn if a Minion nominated today.',
  quote: 'Hear ye, hear ye! Someone has been pointing fingers.',
  lines: [
    {
      type: 'NIGHT',
      text: 'Each night except the first, you learn whether a Minion nominated during the day.',
    },
    { type: 'WIN', text: 'Execute the Demon to win.' },
  ],

  info: "Town Crier's Information",
  yesOption: 'A Minion nominated',
  noOption: 'No Minion nominated',
  yes: 'A Minion nominated today',
  no: 'No Minion nominated today',

  history: {
    minionNominated: '{player} learned that a Minion nominated today',
    noMinionNominated: '{player} learned that no Minion nominated today',
  },
} as const

export default en
