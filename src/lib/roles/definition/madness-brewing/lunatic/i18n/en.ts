const en = {
  name: 'Lunatic',
  description:
    'You think you are a Demon, but you are not. The Demon knows who you are & who you choose at night.',
  quote: 'The voices say I am the one. The voices are very convincing.',
  lines: [
    { type: 'PASSIVE', text: 'You believe you are the Demon. You are not.' },
    {
      type: 'CAVEAT',
      text: 'You are woken as the Demon and choose players to attack, but nobody dies from your choice.',
    },
    {
      type: 'INFO',
      text: 'The real Demon knows who you are and who you chose each night.',
    },
    { type: 'WIN', text: 'Execute the Demon to win.' },
  ],

  setupTitle: 'Lunatic Setup',
  setupDescription:
    'Choose which Demon the Lunatic believes they are. They will see this Demon during role revelation and be woken as it each night, but their attacks do nothing.',
  chooseBelievedDemon: 'Choose the believed Demon',
} as const

export default en
