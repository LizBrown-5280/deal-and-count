export interface LeaderboardMessage {
  thankYou: string
  farewell: string
}

export const leaderboardMessages: LeaderboardMessage[] = [
  {
    thankYou: 'Thank you for filling the table with laughs!',
    farewell: 'Until the next shuffle \u2022 Good night'
  },
  {
    thankYou: 'Thank you for sharing your night, your stories, and your laughs with us!',
    farewell: 'Until the next hand is dealt \u2022 Sweet dreams and good night'
  },
  {
    thankYou: 'Thank you for making every score count tonight!',
    farewell: 'Until the scorepad opens again \u2022 Over and out, good night'
  },
  {
    thankYou: 'Thank you for making tonight a masterclass in great company!',
    farewell: 'Until the next deck is cut \u2022 Rest up and good night'
  },
  {
    thankYou: 'Thank you for bringing the best energy, bold plays, and bright smiles!',
    farewell: 'Until the next deck is shuffled \u2022 Safe travels tonight'
  },
  {
    thankYou: 'Thank you to our players and scorekeepers for a legendary session!',
    farewell: 'Until the cards are dealt again \u2022 Have a wonderful night'
  }
]

let nextMessageIndex = 0

export const nextLeaderboardMessage = (): LeaderboardMessage => {
  const message = leaderboardMessages[nextMessageIndex % leaderboardMessages.length] ?? leaderboardMessages[0]
  nextMessageIndex++
  return message ?? { thankYou: '', farewell: '' }
}
