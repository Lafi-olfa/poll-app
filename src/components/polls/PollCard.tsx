import { Avatar } from '../ui'
import { formatDate, getVoteCount, getWinners, timeLeft } from '../../utils/polls'
import type { Poll } from '../../types'

interface PollCardProps {
  poll: Poll
  now: number
  onOpen: () => void
  onShare: () => void
}

export default function PollCard({ poll, now, onOpen, onShare }: PollCardProps) {
  const count = getVoteCount(poll)
  const leader = getWinners(poll)[0]

  return (
    <article className="poll-card">
      <button className="poll-card-open" type="button" onClick={onOpen} aria-label={`Manage ${poll.title}`}>
        <div className="poll-card-top"><span className="poll-category">{poll.category}</span><span className={`status-pill ${poll.status === 'open' ? 'status-open' : 'status-closed'}`}><i />{poll.status === 'open' ? 'Voting open' : 'Closed'}</span></div>
        <h3>{poll.title}</h3>
        <p className="poll-question">{poll.question}</p>
        {poll.tieBreaker?.status === 'open' ? (
          <div className="card-leader winner-leader"><span className="mini-label">SUDDEN DEATH IS LIVE</span><strong>Waiting for the tie-break vote</strong></div>
        ) : poll.status === 'open' ? (
          <div className="card-leader"><span className="mini-label">CURRENT FRONT-RUNNER</span><strong>{leader?.label || 'Waiting for the first vote'}</strong></div>
        ) : (
          <div className="card-leader winner-leader"><span className="mini-label">THE WINNER</span><strong>{leader?.label || 'No votes this time'}</strong></div>
        )}
      </button>
      <div className="poll-card-footer">
        <div className="vote-meta">
          <span className="avatar-stack" aria-hidden="true">{poll.options.flatMap((option) => option.voters).slice(0, 4).map((voter) => <Avatar key={voter.voterId} seed={voter.avatarSeed} size="tiny" />)}</span>
          <span><strong>{count}</strong> {count === 1 ? 'vote' : 'votes'}</span>
          <span className="meta-dot">·</span>
          <span>{poll.status === 'open' ? timeLeft(poll.closesAt, now) : `Closed ${formatDate(poll.closesAt)}`}</span>
        </div>
        <button className="icon-button share-card-button" type="button" aria-label={`Copy link for ${poll.title}`} onClick={onShare}>
          <svg aria-hidden="true" viewBox="0 0 20 20" fill="none"><path d="M8.3 11.7a3.5 3.5 0 0 0 5 .1l2.4-2.4a3.5 3.5 0 0 0-5-5L9.3 5.8M11.7 8.3a3.5 3.5 0 0 0-5-.1L4.3 10.6a3.5 3.5 0 0 0 5 5l1.4-1.4" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round"/></svg>
        </button>
      </div>
    </article>
  )
}
