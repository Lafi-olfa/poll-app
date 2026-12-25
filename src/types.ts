export interface Voter {
  name: string
  avatarSeed: string
  voterId: string
}

export interface PollOption {
  id: string
  label: string
  voters: Voter[]
}

export interface PollSuggestion {
  id: string
  label: string
  suggestedBy: string
  avatarSeed?: string
}

export interface TieBreaker {
  status: 'open' | 'closed'
  closesAt: string
  options: PollOption[]
}

export interface Poll {
  id: string
  title: string
  question: string
  category: string
  createdAt: string
  closesAt: string
  multiSelect: boolean
  status: 'open' | 'closed'
  options: PollOption[]
  suggestions?: PollSuggestion[]
  tieBreaker?: TieBreaker
}

export interface PollTemplate {
  name: string
  title: string
  question: string
  category: string
  options: string[]
  multiSelect: boolean
}

export interface UserProfile {
  name: string
  email: string
  avatarSeed: string
  guest: boolean
}

export type PollTransform = (poll: Poll) => Poll
export type UpdatePoll = (pollId: string, transform: PollTransform) => void
