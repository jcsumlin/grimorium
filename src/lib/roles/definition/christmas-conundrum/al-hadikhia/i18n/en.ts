const en = {
  name: 'Al-Hadikhia',
  description:
    'Each night*, you may choose 3 players (all players learn who): each silently chooses to live or die, but if all live, all die.',
  quote: 'Choose. Live, or die. But choose wisely, for all of you.',
  lines: [
    {
      type: 'KILL',
      text: 'Each night except the first, you may choose 3 players. Everyone learns who you chose.',
    },
    {
      type: 'CAVEAT',
      text: 'Each chosen player secretly chooses to live or die. If all 3 choose to live, all 3 die. Dead players who choose to live come back to life.',
    },
    { type: 'WIN', text: 'Survive until only 2 players are alive to win.' },
  ],

  stepChoosePlayers: 'Choose 3 players',
  stepRecordChoices: 'Wake each player in turn',
  choosePlayers: 'The Al-Hadikhia chooses 3 players',
  declineToChoose: 'The Al-Hadikhia chooses no one tonight',
  recordChoicesHint:
    'Wake each chosen player in turn, tell them who was chosen, and record whether they choose to live or die.',
  live: 'Live',
  die: 'Die',
  dead: 'dead',
  allLiveWarning: 'All 3 chose to live, so all 3 will die.',

  history: {
    chose: '{player} chose {player1}, {player2} and {player3}',
    declined: '{player} chose no one',
    allLived: 'All 3 chose to live, so all 3 die',
    revived: '{player} chose to live and came back to life',
  },
} as const

export default en
