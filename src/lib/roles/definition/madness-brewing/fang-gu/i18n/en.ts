const en = {
  name: 'Fang Gu',
  description:
    'Each night*, choose a player: they die. The 1st Outsider this kills becomes an evil Fang Gu & you die instead. [+1 Outsider]',
  quote: 'A new skin for an old hunger.',
  lines: [
    {
      type: 'NIGHT',
      text: 'Each night (except the first), choose a player to kill.',
    },
    {
      type: 'KILL',
      text: 'The first time you attack an Outsider, they do not die. They become an evil Fang Gu, and you die instead.',
    },
    { type: 'CAVEAT', text: 'This only happens once per game.' },
    { type: 'SETUP', text: 'There is one extra Outsider in play.' },
    {
      type: 'TEAM',
      text: 'On the first night, you learn who your Minions are.',
    },
    { type: 'WIN', text: 'Keep a Demon alive to win.' },
  ],

  info: 'Choose a Victim',

  history: {
    jumped: '{player} became the new Fang Gu, and {demon} died in their place',
  },
} as const

export default en
