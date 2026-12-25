import type { Poll, PollOption, PollTemplate } from '../types'

export const avatarSeeds = ['Jules', 'Milo', 'Sammy', 'Nova', 'Mochi', 'Pip']

export const pollTemplates: PollTemplate[] = [
  { name: 'Movie night', title: 'Movie night pick', question: 'What should we watch together?', category: 'FILM NIGHT', options: ['A comedy', 'A feel-good favorite', 'Something new'], multiSelect: false },
  { name: 'Dinner plans', title: 'Where should we eat?', question: 'What sounds good for dinner?', category: 'FOOD PLANS', options: ['Tacos', 'Pizza', 'Something homemade'], multiSelect: true },
  { name: 'Pick a date', title: 'When are we getting together?', question: 'Which day works best for everyone?', category: 'GET-TOGETHER', options: ['Friday', 'Saturday', 'Sunday'], multiSelect: true },
]

export function makeId(): string {
  return globalThis.crypto?.randomUUID?.() ?? `poll-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`
}

export function formatDate(date: string): string {
  return new Intl.DateTimeFormat('en', { month: 'short', day: 'numeric' }).format(new Date(date))
}

export function timeLeft(date: string, now: number): string {
  const remaining = new Date(date).getTime() - now
  if (remaining <= 0) return 'Closing soon'
  const hours = Math.ceil(remaining / (60 * 60 * 1000))
  if (hours < 24) return `Closes in ${hours}h`
  const days = Math.ceil(hours / 24)
  return `Closes in ${days} ${days === 1 ? 'day' : 'days'}`
}

export function getVoteCount(poll: Poll): number {
  const allOptions = [...poll.options, ...(poll.tieBreaker?.options || [])]
  return new Set(allOptions.flatMap((option) => option.voters.map((voter) => voter.voterId))).size
}

export function getWinners(poll: Poll): PollOption[] {
  const tieBreakerHasVotes = poll.tieBreaker?.options?.some((option) => option.voters.length > 0)
  const options = poll.tieBreaker?.status === 'closed' && tieBreakerHasVotes ? poll.tieBreaker.options : poll.options
  const highest = Math.max(0, ...options.map((option) => option.voters.length))
  return highest === 0 ? [] : options.filter((option) => option.voters.length === highest)
}

export function getWinningOptions(options: PollOption[]): PollOption[] {
  const highest = Math.max(0, ...options.map((option) => option.voters.length))
  return highest === 0 ? [] : options.filter((option) => option.voters.length === highest)
}

export async function downloadShareCard(poll: Poll, announce: (message: string) => void): Promise<void> {
  const canvas = document.createElement('canvas')
  canvas.width = 1200
  canvas.height = 630
  const context = canvas.getContext('2d')
  if (!context) {
    announce('Could not create the share card in this browser.')
    return
  }

  const theme = getComputedStyle(document.documentElement)
  const colors = {
    paper: theme.getPropertyValue('--color-cream').trim() || '#FAF2E3',
    card: theme.getPropertyValue('--color-card').trim() || '#FFFBF2',
    ink: theme.getPropertyValue('--color-cocoa').trim() || '#38261A',
    soft: theme.getPropertyValue('--color-cocoa-soft').trim() || '#77614C',
    orange: theme.getPropertyValue('--color-tangerine').trim() || '#E2542C',
    teal: theme.getPropertyValue('--color-teal').trim() || '#1F7367',
    butter: theme.getPropertyValue('--color-butter').trim() || '#F3C64F',
    track: theme.getPropertyValue('--color-cream-deep').trim() || '#F0E3C9',
  }
  const winners = getWinners(poll)
  const winnerLabel = winners.length > 1 ? 'IT’S A TIE!' : winners.length ? 'WE HAVE A WINNER!' : 'NO VOTES THIS ROUND'
  const canvasRoundRect = (x: number, y: number, width: number, height: number, radius: number, fill: string): void => {
    context.beginPath()
    context.roundRect(x, y, width, height, radius)
    context.fillStyle = fill
    context.fill()
  }

  context.fillStyle = colors.paper
  context.fillRect(0, 0, canvas.width, canvas.height)
  canvasRoundRect(48, 48, 1104, 534, 32, colors.card)
  context.strokeStyle = colors.ink
  context.lineWidth = 5
  context.beginPath()
  context.roundRect(48, 48, 1104, 534, 32)
  context.stroke()
  canvasRoundRect(86, 84, 13, 44, 7, colors.orange)
  canvasRoundRect(108, 84, 13, 44, 7, colors.teal)
  canvasRoundRect(130, 84, 13, 44, 7, colors.butter)
  context.fillStyle = colors.ink
  context.font = '800 30px Arial, sans-serif'
  context.fillText('tieBreak', 160, 116)
  context.fillStyle = colors.soft
  context.font = '700 18px Arial, sans-serif'
  context.fillText('THE GROUP HAS DECIDED', 88, 180)
  context.fillStyle = colors.ink
  context.font = '800 42px Arial, sans-serif'
  const title = poll.title.length > 42 ? `${poll.title.slice(0, 39)}…` : poll.title
  context.fillText(title, 88, 232)
  canvasRoundRect(88, 262, 250, 42, 21, colors.butter)
  context.fillStyle = colors.ink
  context.font = '800 18px Arial, sans-serif'
  context.fillText(winnerLabel, 108, 290)
  const tieBreakerHasVotes = poll.tieBreaker?.options?.some((option) => option.voters.length > 0)
  const resultOptions = (poll.tieBreaker?.status === 'closed' && tieBreakerHasVotes ? poll.tieBreaker.options : poll.options)
    .slice()
    .sort((a, b) => b.voters.length - a.voters.length)
    .slice(0, 4)
  const max = Math.max(1, ...resultOptions.map((option) => option.voters.length))
  resultOptions.forEach((option, index) => {
    const y = 348 + index * 48
    const label = option.label.length > 36 ? `${option.label.slice(0, 33)}…` : option.label
    context.fillStyle = colors.ink
    context.font = '700 19px Arial, sans-serif'
    context.fillText(label, 90, y)
    context.textAlign = 'right'
    context.fillText(String(option.voters.length), 1108, y)
    context.textAlign = 'left'
    canvasRoundRect(90, y + 11, 1018, 10, 5, colors.track)
    if (option.voters.length > 0) canvasRoundRect(90, y + 11, 1018 * option.voters.length / max, 10, 5, index === 0 ? colors.orange : colors.teal)
  })
  context.fillStyle = colors.soft
  context.font = '600 16px Arial, sans-serif'
  context.fillText(`${getVoteCount(poll)} friends weighed in · made for deciding together`, 90, 555)

  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/png'))
  if (!blob) {
    announce('Could not export the share card.')
    return
  }
  const objectUrl = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = objectUrl
  link.download = `${poll.title.toLowerCase().replace(/[^a-z0-9]+/g, '-')}-results.png`
  link.click()
  URL.revokeObjectURL(objectUrl)
  announce('Your results card has been downloaded.')
}
