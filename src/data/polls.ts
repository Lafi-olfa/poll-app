import type { Poll, Voter } from '../types'

const daysFromNow = (days: number): string => new Date(Date.now() + days * 24 * 60 * 60 * 1000).toISOString()
const daysAgo = (days: number): string => new Date(Date.now() - days * 24 * 60 * 60 * 1000).toISOString()

const voters = (names: string[], seed: string): Voter[] => names.map((name, index) => ({
  name,
  avatarSeed: `${seed}-${index + 1}`,
  voterId: `sample-${seed}-${index + 1}`,
}))

export const starterPolls: Poll[] = [
  {
    id: 'poll-movie-night',
    title: 'Friday movie night',
    question: 'What should we watch this Friday?',
    category: 'FRIENDS',
    createdAt: daysAgo(1),
    closesAt: daysFromNow(2),
    multiSelect: false,
    status: 'open',
    options: [
      { id: 'movie-1', label: 'The Grand Budapest Hotel', voters: voters(['Jamie', 'Alex', 'Morgan'], 'movie-a') },
      { id: 'movie-2', label: 'Spider-Man: Into the Spider-Verse', voters: voters(['Riley', 'Sam'], 'movie-b') },
      { id: 'movie-3', label: 'A comfort rewatch', voters: voters(['Taylor'], 'movie-c') },
    ],
    suggestions: [{ id: 'suggest-1', label: 'Paddington 2', suggestedBy: 'Morgan', avatarSeed: 'morgan' }],
  },
  {
    id: 'poll-brunch',
    title: 'Sunday brunch spot',
    question: 'Where are we meeting for brunch?',
    category: 'WEEKEND PLANS',
    createdAt: daysAgo(2),
    closesAt: daysFromNow(1),
    multiSelect: true,
    status: 'open',
    options: [
      { id: 'brunch-1', label: 'The sunny patio', voters: voters(['Jamie', 'Riley', 'Sam', 'Casey'], 'brunch-a') },
      { id: 'brunch-2', label: 'Little Fern Café', voters: voters(['Alex', 'Morgan'], 'brunch-b') },
      { id: 'brunch-3', label: 'Make pancakes at home', voters: voters(['Taylor', 'Jordan'], 'brunch-c') },
    ],
    suggestions: [],
  },
  {
    id: 'poll-cabin',
    title: 'Cabin weekend, settled!',
    question: 'Which weekend works for the cabin trip?',
    category: 'TRIP PLANNING',
    createdAt: daysAgo(12),
    closesAt: daysAgo(2),
    multiSelect: false,
    status: 'closed',
    options: [
      { id: 'cabin-1', label: 'June 14–16', voters: voters(['Jamie', 'Alex', 'Morgan', 'Riley', 'Sam'], 'cabin-a') },
      { id: 'cabin-2', label: 'June 21–23', voters: voters(['Taylor', 'Jordan'], 'cabin-b') },
      { id: 'cabin-3', label: 'June 28–30', voters: voters(['Casey'], 'cabin-c') },
    ],
    suggestions: [],
  },
]
