const en = {
  name: 'Lord of Typhon',
  description:
    'Each night*, choose a player: they die. [Evil characters are in a line. You are in the middle. +1 Minion. -? to +? Outsiders]',
  quote: 'The storm has an eye. I am it.',
  lines: [
    {
      type: 'SETUP',
      text: 'There is an extra Minion. All evil players sit in a line, with you in the middle.',
    },
    {
      type: 'KILL',
      text: 'Each night except the first, choose a player: they die.',
    },
    { type: 'WIN', text: 'Survive until only 2 players are alive to win.' },
  ],

  info: 'Lord of Typhon',
  setupTitle: 'Form the evil line',
  setupDescription:
    'The Minions must sit in a line with the Lord of Typhon in the middle. These players will swap characters before anyone learns their role.',
  lineAlreadyCorrect:
    'The Minions already sit in a line around the Lord of Typhon.',
  notEnoughMinions:
    'There are not enough Minions to sit on both sides of the Lord of Typhon.',
  swapLine: '{seat} ({seatRole}) swaps with {minion} ({minionRole})',
} as const

export default en
