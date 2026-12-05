const en = {
  name: 'Cannibal',
  description:
    'You have the ability of the recently killed executee. If they are evil, you are poisoned until a good player dies by execution.',
  quote: 'You are what you eat.',
  lines: [
    {
      type: 'PASSIVE',
      text: 'When a player dies by execution, you gain their ability. Each new execution replaces it.',
    },
    { type: 'CAVEAT', text: 'You are not told which ability you have.' },
    {
      type: 'CAVEAT',
      text: 'If they were evil, you are poisoned until a good player dies by execution, and the Storyteller pretends you have a good ability.',
    },
    { type: 'WIN', text: 'Execute the Demon to win.' },
  ],

  fakeAbilityTitle: 'Cannibal: Fake Ability',
  fakeAbilityDescription:
    '{player} was evil, so the Cannibal is poisoned. Choose the good ability the Cannibal will think they have (ideally the character {player} was bluffing).',

  history: {
    gainedAbility: '{player} gained the {role} ability from {target}',
    gainedFakeAbility:
      '{player} ate the evil {target} and is poisoned, pretending to have the {role} ability',
  },
} as const

export default en
