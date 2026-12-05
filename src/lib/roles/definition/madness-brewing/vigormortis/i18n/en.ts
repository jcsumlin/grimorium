const en = {
  name: 'Vigormortis',
  description:
    'Each night*, choose a player: they die. Minions you kill keep their ability & poison 1 Townsfolk neighbour. [-1 Outsider]',
  quote: 'Death is no excuse to stop working.',
  lines: [
    {
      type: 'NIGHT',
      text: 'Each night (except the first), choose a player to kill.',
    },
    {
      type: 'KILL',
      text: 'If you kill a Minion, they keep their ability while dead, and one of their closest Townsfolk neighbours becomes poisoned.',
    },
    {
      type: 'CAVEAT',
      text: 'If you die, those Minions lose their ability and the poisoned Townsfolk recover.',
    },
    { type: 'SETUP', text: 'There is one fewer Outsider in play.' },
    {
      type: 'TEAM',
      text: 'On the first night, you learn who your Minions are.',
    },
    { type: 'WIN', text: 'Keep a Demon alive to win.' },
  ],

  info: 'Choose a Victim',

  // Pipeline UI: choosing which Townsfolk neighbour is poisoned
  choosePoisonedTitle: 'Poison a Townsfolk',
  choosePoisonedDescription:
    '{player} keeps their ability. Choose which of their closest Townsfolk neighbours is poisoned.',

  history: {
    minionKeepsAbility:
      '{player} keeps their ability in death, and {target} is poisoned',
    minionKeepsAbilityNoPoison:
      '{player} keeps their ability in death (no Townsfolk to poison)',
  },
} as const

export default en
