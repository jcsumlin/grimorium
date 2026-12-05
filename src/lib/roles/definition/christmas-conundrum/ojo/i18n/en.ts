const en = {
  name: 'Ojo',
  description:
    'Each night*, choose a character: they die. If they are not in play, the Storyteller chooses who dies.',
  quote: 'I see you. I know what you are.',
  lines: [
    {
      type: 'KILL',
      text: 'Each night except the first, choose a character (not a player). The player with that character dies.',
    },
    {
      type: 'CAVEAT',
      text: 'If no one has that character, the Storyteller chooses who dies, which may be no one or several players.',
    },
    { type: 'WIN', text: 'Survive until only 2 players are alive to win.' },
  ],

  stepChooseCharacter: 'Choose a character',
  stepResolve: 'Resolve the attack',
  chooseCharacter: 'The Ojo chooses a character',
  inPlayDies: 'The {role} is in play: {player} dies.',
  inPlayAlreadyDead:
    'The {role} is in play ({player}) but already dead: no one dies.',
  notInPlay:
    'The {role} is not in play. Choose who dies: anyone, several players, or no one.',
  chooseVictims: 'Players who die',

  history: {
    choseInPlay: '{player} chose the {role}, who is in play',
    choseNotInPlay:
      '{player} chose the {role}, who is not in play: the Storyteller chose who dies',
  },
} as const

export default en
