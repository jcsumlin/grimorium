const en = {
  name: 'Dreamer',
  description:
    'Each night, choose a player (not yourself or Travellers): you learn 1 good & 1 evil character, 1 of which is correct.',
  quote: 'In dreams, every face wears two masks.',
  lines: [
    {
      type: 'NIGHT',
      text: 'Each night, choose another player. You learn 1 good and 1 evil character: one of them is theirs.',
    },
    { type: 'WIN', text: 'Execute the Demon to win.' },
  ],

  info: "Dreamer's Vision",
  stepChooseCharacters: 'Choose characters to show',
  choosePlayer: '{player} chooses a player',
  chooseGoodCharacter: 'Good character',
  chooseEvilCharacter: 'Evil character',
  truthHint: '{player} registers as the {role}: one of the two must be it.',
  malfunctionHint:
    '{player} is the {role}, but the Dreamer is drunk or poisoned: show any pair.',
  mustIncludeTruth: "One of the characters must be the player's character",
  oneOfThese: 'Is the {good} or the {evil}',

  history: {
    dreamt: '{player} dreamt of {target}: the {role} or the {role2}',
  },
} as const

export default en
