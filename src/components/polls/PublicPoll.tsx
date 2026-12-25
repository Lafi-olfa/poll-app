import { useState, type FormEvent } from 'react'
import type { Poll, UserProfile, UpdatePoll } from '../../types'
import { Avatar } from '../ui'
import { avatarSeeds, getWinners, makeId, timeLeft } from '../../utils/polls'

interface PublicPollProps {
  poll: Poll
  visitorId: string
  user: UserProfile
  now: number
  onBack: () => void
  onUpdate: UpdatePoll
  announce: (message: string) => void
}

interface SuggestionFormProps {
  suggestion: string
  setSuggestion: (suggestion: string) => void
  onSubmit: (event: FormEvent<HTMLFormElement>) => void
  id: string
}

export default function PublicPoll({ poll, visitorId, user, now, onBack, onUpdate, announce }: PublicPollProps) {
  const isTieBreaker = poll.tieBreaker?.status === 'open' && new Date(poll.tieBreaker.closesAt).getTime() > now
  const isOpen = isTieBreaker || (poll.status === 'open' && new Date(poll.closesAt).getTime() > now)
  const tieBreakerHasVotes = poll.tieBreaker?.options.some((option) => option.voters.length > 0) ?? false
  const votingOptions = isTieBreaker || (poll.tieBreaker?.status === 'closed' && tieBreakerHasVotes) ? poll.tieBreaker?.options ?? [] : poll.options
  const hasVoted = votingOptions.some((option) => option.voters.some((voter) => voter.voterId === visitorId))
  const [selected, setSelected] = useState<string[]>([])
  const [name, setName] = useState(user.guest ? '' : user.name)
  const [avatarSeed, setAvatarSeed] = useState(user.avatarSeed || avatarSeeds[0])
  const [suggesting, setSuggesting] = useState(false)
  const [suggestion, setSuggestion] = useState('')
  const maxVotes = Math.max(1, ...votingOptions.map((option) => option.voters.length))

  function choose(optionId: string): void {
    if (poll.multiSelect && !isTieBreaker) setSelected((current) => current.includes(optionId) ? current.filter((id) => id !== optionId) : [...current, optionId])
    else setSelected([optionId])
  }

  function submitVote(event: FormEvent<HTMLFormElement>): void {
    event.preventDefault()
    const voterName = name.trim()
    if (!voterName || selected.length === 0) return
    onUpdate(poll.id, (current) => {
      if (isTieBreaker && current.tieBreaker?.status === 'open') {
        if (current.tieBreaker.options.some((option) => option.voters.some((voter) => voter.voterId === visitorId))) return current
        return { ...current, tieBreaker: { ...current.tieBreaker, options: current.tieBreaker.options.map((option) => selected.includes(option.id) ? { ...option, voters: [...option.voters, { name: voterName, avatarSeed, voterId: visitorId }] } : option) } }
      }
      if (current.options.some((option) => option.voters.some((voter) => voter.voterId === visitorId))) return current
      return { ...current, options: current.options.map((option) => selected.includes(option.id) ? { ...option, voters: [...option.voters, { name: voterName, avatarSeed, voterId: visitorId }] } : option) }
    })
    announce('Your vote is in. Thanks for weighing in!')
  }

  function submitSuggestion(event: FormEvent<HTMLFormElement>): void {
    event.preventDefault()
    const label = suggestion.trim()
    if (!label) return
    onUpdate(poll.id, (current) => ({ ...current, suggestions: [...(current.suggestions || []), { id: makeId(), label, suggestedBy: name.trim() || 'A friend', avatarSeed }] }))
    setSuggestion('')
    setSuggesting(false)
    announce('Your suggestion was sent to the poll creator.')
  }

  return (
    <main className="public-page">
      <a className="public-brand" href="/" onClick={(event) => { event.preventDefault(); onBack() }}><span className="brand-mark" aria-hidden="true"><span/><span/><span/></span><span className="brand-name">tie<span>Break</span></span></a>
      <article className="public-poll-card">
        <div className="public-poll-top"><span className="poll-category">{isTieBreaker ? 'SUDDEN-DEATH ROUND' : poll.category}</span><span className={`status-pill ${isOpen ? 'status-open' : 'status-closed'}`}><i />{isTieBreaker && poll.tieBreaker ? timeLeft(poll.tieBreaker.closesAt, now) : isOpen ? timeLeft(poll.closesAt, now) : 'Poll closed'}</span></div>
        <h1>{poll.title}</h1><p className="public-question">{poll.question}</p>
        {isOpen && !hasVoted ? (
          <div>
            <form onSubmit={submitVote}>
              <p className="vote-instruction">{isTieBreaker ? 'One last pick to break the tie. Choose your favorite.' : poll.multiSelect ? 'Pick all the options that sound good to you.' : 'Choose your favorite — there’s no wrong answer.'}</p>
              <div className="vote-options">{votingOptions.map((option) => <button className={`vote-option${selected.includes(option.id) ? ' is-selected' : ''}`} type="button" key={option.id} aria-pressed={selected.includes(option.id)} onClick={() => choose(option.id)}><span className="selection-indicator">{selected.includes(option.id) ? '✓' : ''}</span><span>{option.label}</span></button>)}</div>
              <label className="field-label" htmlFor="voter-name">Your name</label><input id="voter-name" className="text-input" required maxLength={32} placeholder="What should we call you?" value={name} onChange={(event) => setName(event.target.value)} />
              <fieldset className="avatar-picker"><legend>Pick your little face</legend><div>{avatarSeeds.map((seed) => <button className={`avatar-choice${avatarSeed === seed ? ' selected' : ''}`} type="button" key={seed} aria-label={`Choose ${seed} avatar`} aria-pressed={avatarSeed === seed} onClick={() => setAvatarSeed(seed)}><Avatar seed={seed} size="large" /></button>)}</div></fieldset>
              <button className="button button-primary button-vote" type="submit" disabled={!name.trim() || selected.length === 0}>Cast my vote <span aria-hidden="true">→</span></button>
            </form>
            {!isTieBreaker && poll.options.length < 10 && <button className="text-button suggest-toggle" type="button" onClick={() => setSuggesting((value) => !value)}>Have another idea? Suggest an option</button>}
            {suggesting && <SuggestionForm suggestion={suggestion} setSuggestion={setSuggestion} onSubmit={submitSuggestion} id="suggest-option" />}
          </div>
        ) : (
          <section className="vote-results">
            <div className={`vote-thanks${!isOpen ? ' closed-thanks' : ''}`}><span aria-hidden="true">{hasVoted ? '✓' : isOpen ? '✳' : '◷'}</span><div><strong>{hasVoted ? 'Your vote is in!' : isOpen ? 'Take a look at the results' : 'Voting has closed'}</strong><small>{hasVoted ? 'You helped the group decide.' : isOpen ? 'Cast a vote to add your voice.' : 'Here’s where the group landed.'}</small></div></div>
            {votingOptions.map((option) => <div className="public-result" key={option.id}><div className="result-label-row"><span>{option.label}</span><strong>{option.voters.length} {option.voters.length === 1 ? 'vote' : 'votes'}</strong></div><div className="result-track"><span style={{ width: `${(option.voters.length / maxVotes) * 100}%` }} /></div></div>)}
            {!isOpen && <div className="public-reveal"><strong>{getWinners(poll).length > 1 ? 'A perfect tie!' : getWinners(poll).length ? `The group picked ${getWinners(poll)[0].label}!` : 'No votes were cast.'}</strong>{getWinners(poll).length > 0 && <span>{poll.tieBreaker?.status === 'closed' ? 'Sudden death settled it!' : 'Nice one, everyone.'}</span>}</div>}
            {isOpen && <button className="text-button suggest-toggle" type="button" onClick={() => setSuggesting((value) => !value)}>Suggest another option</button>}
            {suggesting && <SuggestionForm suggestion={suggestion} setSuggestion={setSuggestion} onSubmit={submitSuggestion} id="suggest-option-after" />}
          </section>
        )}
        <footer className="public-card-footer"><span>Made for deciding together</span><span>tieBreak ✳</span></footer>
      </article>
      <p className="public-privacy">No account needed to vote. Your name and avatar are only shown to this group.</p>
    </main>
  )
}

function SuggestionForm({ suggestion, setSuggestion, onSubmit, id }: SuggestionFormProps) {
  return (
    <form className="suggest-form" onSubmit={onSubmit}>
      <label className="field-label" htmlFor={id}>Your suggestion</label>
      <div className="suggest-input-row"><input id={id} className="text-input" maxLength={70} required value={suggestion} onChange={(event) => setSuggestion(event.target.value)} placeholder="Add another choice"/><button className="button button-teal" type="submit">Send</button></div>
      <small>The poll creator will review it before it appears.</small>
    </form>
  )
}
