import { Avatar } from '../ui'
import { formatDate, getVoteCount, getWinners, getWinningOptions, makeId } from '../../utils/polls'
import type { Poll, UpdatePoll } from '../../types'

interface ManagePollProps {
  poll: Poll
  onBack: () => void
  onShare: () => void
  onOpenVote: () => void
  onUpdate: UpdatePoll
  onShareCard: () => void
  announce: (message: string) => void
}

export default function ManagePoll({ poll, onBack, onShare, onOpenVote, onUpdate, onShareCard, announce }: ManagePollProps) {
  const count = getVoteCount(poll)
  const tieBreakerHasVotes = poll.tieBreaker?.options?.some((option) => option.voters.length > 0)
  const displayedOptions = poll.tieBreaker?.status === 'open' || (poll.tieBreaker?.status === 'closed' && tieBreakerHasVotes) ? poll.tieBreaker.options : poll.options
  const maxVotes = Math.max(1, ...displayedOptions.map((option) => option.voters.length))
  const winners = getWinners(poll)
  const winnerIds = new Set(winners.map((option) => option.id))
  const allWinnerVoters = [...new Map(winners.flatMap((option) => option.voters).map((voter) => [voter.name.toLowerCase(), voter])).values()]

  function startTieBreaker(): void {
    const tiedIds = new Set(getWinningOptions(poll.options).map((option) => option.id))
    onUpdate(poll.id, (current) => ({
      ...current,
      tieBreaker: {
        status: 'open',
        closesAt: new Date(Date.now() + 12 * 60 * 60 * 1000).toISOString(),
        options: current.options.filter((option) => tiedIds.has(option.id)).map((option) => ({ id: makeId(), label: option.label, voters: [] })),
      },
    }))
    announce('Sudden death is on! Share the poll again for one last vote.')
  }

  function toggleStatus(): void {
    const isClosing = poll.status === 'open'
    onUpdate(poll.id, (current) => ({ ...current, status: isClosing ? 'closed' : 'open', closesAt: isClosing ? new Date().toISOString() : new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString() }))
    announce(isClosing ? 'Voting ended. The reveal is ready!' : 'Poll reopened for another day.')
  }

  function decideSuggestion(suggestionId: string, approve: boolean): void {
    onUpdate(poll.id, (current) => {
      const suggestion = current.suggestions?.find((item) => item.id === suggestionId)
      if (!suggestion) return current
      return {
        ...current,
        suggestions: current.suggestions?.filter((item) => item.id !== suggestionId),
        options: approve ? [...current.options, { id: makeId(), label: suggestion.label, voters: [] }] : current.options,
      }
    })
    announce(approve ? 'Suggestion added to the poll.' : 'Suggestion declined.')
  }

  return (
    <main className="page-container detail-page">
      <button className="back-link" type="button" onClick={onBack}><span aria-hidden="true">←</span> Back to polls</button>
      <section className="detail-heading">
        <div><span className="poll-category">{poll.category}</span><h1>{poll.title}</h1><p>{poll.question}</p></div>
        <div className="detail-actions"><button className="button button-outline" type="button" onClick={onOpenVote}>Preview vote page <span aria-hidden="true">↗</span></button><button className="button button-primary" type="button" onClick={onShare}><span aria-hidden="true">↗</span> Share poll</button></div>
      </section>

      <div className="detail-layout">
        <section className="panel results-panel">
          <div className="panel-heading"><div><p className="eyebrow">{poll.tieBreaker ? 'SUDDEN DEATH ROUND' : 'THE ROOM SO FAR'}</p><h2>{poll.tieBreaker ? 'Tie-break results' : 'Live results'}</h2></div><span className="vote-total"><strong>{count}</strong> {count === 1 ? 'vote' : 'votes'}</span></div>
          {displayedOptions.map((option) => {
            const isWinner = winnerIds.has(option.id) && poll.status === 'closed'
            return (
              <div className={`result-row${isWinner ? ' result-winner' : ''}`} key={option.id}>
                <div className="result-label-row"><span>{option.label}{isWinner && <span className="winner-tag">WINNER</span>}</span><strong>{option.voters.length}</strong></div>
                <div className="result-track"><span style={{ width: `${(option.voters.length / maxVotes) * 100}%` }} /></div>
                {option.voters.length > 0 && <div className="voter-list">{option.voters.map((voter) => <span className="voter-chip" key={voter.voterId}><Avatar seed={voter.avatarSeed} size="small" />{voter.name}</span>)}</div>}
                {option.voters.length === 0 && <p className="result-empty">No votes yet</p>}
              </div>
            )
          })}
          <p className="honest-count">Counts are shown as-is — every vote matters, even the first one.</p>
        </section>

        <aside className="detail-sidebar">
          <section className="panel poll-info-panel"><p className="eyebrow">POLL DETAILS</p><div className="info-line"><span>Status</span><span className={`status-pill ${poll.status === 'open' || poll.tieBreaker?.status === 'open' ? 'status-open' : 'status-closed'}`}><i />{poll.tieBreaker?.status === 'open' ? 'Sudden death' : poll.status === 'open' ? 'Voting open' : 'Closed'}</span></div><div className="info-line"><span>Closes</span><strong>{formatDate(poll.tieBreaker?.status === 'open' ? poll.tieBreaker.closesAt : poll.closesAt)}</strong></div><div className="info-line"><span>Voting style</span><strong>{poll.multiSelect ? 'Pick any that fit' : 'Pick one'}</strong></div><div className="info-line"><span>Options</span><strong>{displayedOptions.length}</strong></div><button className="button button-wide button-outline" type="button" onClick={onShare}>Copy share link</button>{poll.status === 'open' ? <button className="button button-wide button-dark" type="button" onClick={toggleStatus}>End voting & reveal</button> : <button className="button button-wide button-teal" type="button" onClick={toggleStatus}>Reopen poll</button>}{poll.status === 'closed' && winners.length > 1 && !poll.tieBreaker && <button className="button button-wide tie-break-button" type="button" onClick={startTieBreaker}>Start sudden-death tie-break</button>}</section>

          {poll.suggestions && poll.suggestions.length > 0 && <section className="panel suggestion-panel"><div className="panel-heading"><div><p className="eyebrow">FROM YOUR FRIENDS</p><h2>Suggestions</h2></div><span className="suggestion-count">{poll.suggestions.length}</span></div><p className="suggestion-intro">Approve an idea to add it to the choices.</p>{poll.suggestions.map((suggestion) => <div className="suggestion-item" key={suggestion.id}><div><strong>{suggestion.label}</strong><small>Suggested by {suggestion.suggestedBy}</small></div><div className="suggestion-actions"><button type="button" aria-label={`Approve ${suggestion.label}`} onClick={() => decideSuggestion(suggestion.id, true)}>✓</button><button type="button" aria-label={`Decline ${suggestion.label}`} onClick={() => decideSuggestion(suggestion.id, false)}>×</button></div></div>)}</section>}
        </aside>
      </div>

      {poll.tieBreaker?.status === 'open' && <section className="tie-break-live"><span aria-hidden="true">⚡</span><div><strong>Sudden death is live</strong><p>One final vote breaks the tie. The round closes {formatDate(poll.tieBreaker.closesAt)}.</p></div><button className="button button-outline" type="button" onClick={onOpenVote}>Open tie-break vote</button></section>}
      {poll.status === 'closed' && poll.tieBreaker?.status !== 'open' && <section className="reveal-panel"><div className="reveal-confetti" aria-hidden="true">✳</div><p className="eyebrow">THAT’S A WRAP</p><h2>{winners.length > 1 ? 'It’s a tie!' : winners.length === 1 ? 'We have a winner!' : 'No votes this round'}</h2><p>{winners.length ? winners.map((winner) => winner.label).join(' · ') : 'Maybe next time, friends.'}</p>{allWinnerVoters.length > 0 && <div className="backers"><span>Backed by</span>{allWinnerVoters.map((voter) => <span className="voter-chip" key={voter.voterId}><Avatar seed={voter.avatarSeed} size="small" />{voter.name}</span>)}</div>}<button className="button button-outline share-card-action" type="button" onClick={onShareCard}>Download results card <span aria-hidden="true">↓</span></button></section>}
    </main>
  )
}
