import PollCard from './PollCard'
import type { Poll } from '../../types'

type DashboardTab = 'My Polls' | 'Closed'

interface DashboardProps {
  activeTab: DashboardTab
  visiblePolls: Poll[]
  openPollCount: number
  totalVotes: number
  query: string
  now: number
  onQueryChange: (query: string) => void
  onCreate: () => void
  onOpenPoll: (pollId: string) => void
  onSharePoll: (poll: Poll) => void
}

export default function Dashboard({ activeTab, visiblePolls, openPollCount, totalVotes, query, now, onQueryChange, onCreate, onOpenPoll, onSharePoll }: DashboardProps) {
  return (
    <main className="page-container dashboard-page">
      <section className="welcome-row">
        <div>
          <p className="eyebrow">YOUR LITTLE CORNER OF DECISIONS</p>
          <h1>Good things happen<br className="mobile-break" /> when we decide <span>together.</span></h1>
          <p className="welcome-copy">Make the group chat official. Start a poll, share the link, and let everyone have a say.</p>
        </div>
        <div className="welcome-stats" aria-label="Poll activity">
          <div><strong>{openPollCount}</strong><span>open polls</span></div>
          <div><strong>{totalVotes}</strong><span>votes cast</span></div>
        </div>
      </section>

      <section className="poll-section" aria-labelledby="poll-list-heading">
        <div className="section-heading-row">
          <div>
            <p className="eyebrow">THE GROUP HAS SPOKEN (OR WILL SOON)</p>
            <h2 id="poll-list-heading">{activeTab === 'My Polls' ? 'Your polls' : 'All wrapped up'} <span className="section-count">{visiblePolls.length}</span></h2>
          </div>
          <div className="list-tools">
            <label className="search-field">
              <svg aria-hidden="true" viewBox="0 0 20 20" fill="none"><circle cx="8.8" cy="8.8" r="5.8" stroke="currentColor" strokeWidth="1.7"/><path d="m13.2 13.2 4 4" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round"/></svg>
              <input aria-label="Search polls" placeholder="Find a poll" value={query} onChange={(event) => onQueryChange(event.target.value)} />
            </label>
            <button className="button button-primary create-inline" type="button" onClick={onCreate}><span aria-hidden="true">+</span> New poll</button>
          </div>
        </div>

        {visiblePolls.length ? (
          <div className="poll-grid">
            {visiblePolls.map((poll) => <PollCard key={poll.id} poll={poll} now={now} onOpen={() => onOpenPoll(poll.id)} onShare={() => onSharePoll(poll)} />)}
          </div>
        ) : (
          <section className="empty-state empty-polls">
            <span className="empty-illustration">✳</span>
            <h3>{query ? 'No polls found' : activeTab === 'My Polls' ? 'Your first poll starts here' : 'Nothing settled just yet'}</h3>
            <p>{query ? 'Try another search.' : activeTab === 'My Polls' ? 'Pick the question your group can’t agree on. We’ll take it from here.' : 'Once a poll closes, the results will be waiting here.'}</p>
            {!query && activeTab === 'My Polls' && <button className="button button-primary" type="button" onClick={onCreate}>Create your first poll</button>}
          </section>
        )}
        <p className="privacy-note"><span aria-hidden="true">✦</span> No accounts needed to vote. Just a name, an avatar, and your opinion.</p>
      </section>
    </main>
  )
}
