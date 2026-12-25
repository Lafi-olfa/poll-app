import { useCallback, useEffect, useMemo, useRef, useState, type FormEvent } from 'react'
import './App.css'
import Navbar from './components/navbar'
import { AccountModal, CreatePollModal } from './components/polls/PollModals'
import Dashboard from './components/polls/Dashboard'
import ManagePoll from './components/polls/ManagePoll'
import PublicPoll from './components/polls/PublicPoll'
import { starterPolls } from './data/polls'
import { downloadShareCard, getVoteCount, makeId, pollTemplates } from './utils/polls'
import type { Poll, PollTransform, UserProfile } from './types'

type PollTab = 'My Polls' | 'Closed'
type AppScreen = 'dashboard' | 'manage' | 'vote'
type ActiveModal = '' | 'create' | 'account'

interface PollsResponse { polls: Poll[] }
interface ProfileResponse { profile: UserProfile | null }
interface PollsSocketMessage { type?: string; polls?: Poll[] }

const POLLS_KEY = 'tiebreak-polls-v1'
const USER_KEY = 'tiebreak-user-v1'
const VISITOR_KEY = 'tiebreak-visitor-v1'
const THEME_KEY = 'tiebreak-theme-v1'

function readJson<T>(key: string, fallback: T): T {
  try {
    const value = localStorage.getItem(key)
    return value ? JSON.parse(value) as T : fallback
  } catch {
    return fallback
  }
}

function getVisitorId(): string {
  let id = localStorage.getItem(VISITOR_KEY)
  if (!id) {
    id = makeId()
    localStorage.setItem(VISITOR_KEY, id)
  }
  return id
}

function App() {
  const initialPollId = new URLSearchParams(window.location.search).get('poll')
  const [polls, setPolls] = useState<Poll[]>(() => readJson(POLLS_KEY, starterPolls))
  const [user, setUser] = useState<UserProfile>(() => readJson(USER_KEY, { name: 'Jamie', email: '', avatarSeed: 'Jules', guest: true }))
  const [visitorId] = useState(getVisitorId)
  const pollsRef = useRef(polls)
  const [activeTab, setActiveTab] = useState<PollTab>('My Polls')
  const [screen, setScreen] = useState<AppScreen>(initialPollId ? 'vote' : 'dashboard')
  const [selectedPollId, setSelectedPollId] = useState<string | null>(initialPollId)
  const [modal, setModal] = useState<ActiveModal>('')
  const [toast, setToast] = useState('')
  const [query, setQuery] = useState('')
  const [now, setNow] = useState(0)
  const [darkMode, setDarkMode] = useState(() => localStorage.getItem(THEME_KEY) === 'dark')
  const [databaseReady, setDatabaseReady] = useState(false)

  const announce = useCallback((message: string) => {
    setToast(message)
    window.setTimeout(() => setToast(''), 2800)
  }, [])

  useEffect(() => {
    pollsRef.current = polls
    localStorage.setItem(POLLS_KEY, JSON.stringify(polls))
    const channel = typeof BroadcastChannel === 'undefined' ? null : new BroadcastChannel(POLLS_KEY)
    channel?.postMessage(polls)
    channel?.close()
    if (!databaseReady) return
    void fetch('/api/polls', {
      method: 'PUT',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ polls }),
    }).then((response) => {
      if (!response.ok) throw new Error('Poll data could not be saved to MongoDB.')
    }).catch(() => announce('Database save failed. Check the MongoDB connection.'))
  }, [polls, databaseReady, announce])

  useEffect(() => {
    localStorage.setItem(USER_KEY, JSON.stringify(user))
  }, [user])

  useEffect(() => {
    let cancelled = false
    async function loadDatabaseData(): Promise<void> {
      try {
        const [pollResponse, profileResponse] = await Promise.all([
          fetch('/api/polls'),
          fetch(`/api/profile?userId=${encodeURIComponent(visitorId)}`),
        ])
        if (!pollResponse.ok || !profileResponse.ok) throw new Error('Database request failed.')
        const [{ polls: databasePolls }, { profile }] = await Promise.all([
          pollResponse.json() as Promise<PollsResponse>,
          profileResponse.json() as Promise<ProfileResponse>,
        ])
        if (cancelled) return
        if (profile) setUser(profile)
        if (databasePolls.length) {
          setPolls(databasePolls)
        } else {
          const localPolls = readJson<Poll[]>(POLLS_KEY, starterPolls)
          const initialPolls = Array.isArray(localPolls) && localPolls.length ? localPolls : starterPolls
          setPolls(initialPolls)
          await fetch('/api/polls', {
            method: 'PUT',
            headers: { 'content-type': 'application/json' },
            body: JSON.stringify({ polls: initialPolls }),
          })
        }
        setDatabaseReady(true)
      } catch {
        if (!cancelled) {
          setDatabaseReady(true)
          announce('MongoDB is unavailable. Changes are saved on this device only.')
        }
      }
    }
    void loadDatabaseData()
    return () => { cancelled = true }
  }, [visitorId, announce])

  useEffect(() => {
    document.documentElement.classList.toggle('dark-theme', darkMode)
    localStorage.setItem(THEME_KEY, darkMode ? 'dark' : 'light')
  }, [darkMode])

  useEffect(() => {
    const refreshClock = (): void => {
      const currentTime = Date.now()
      setNow(currentTime)
      setPolls((current) => {
        let changed = false
        const next = current.map((poll) => {
          const expiredTieBreaker = poll.tieBreaker?.status === 'open' && new Date(poll.tieBreaker.closesAt).getTime() <= currentTime
          if (expiredTieBreaker) {
            changed = true
            return { ...poll, tieBreaker: { ...poll.tieBreaker!, status: 'closed' as const } }
          }
          if (poll.status === 'open' && new Date(poll.closesAt).getTime() <= currentTime) {
            changed = true
            return { ...poll, status: 'closed' as const }
          }
          return poll
        })
        return changed ? next : current
      })
    }
    const initialTimeout = window.setTimeout(refreshClock, 0)
    const interval = window.setInterval(refreshClock, 30_000)
    return () => {
      window.clearTimeout(initialTimeout)
      window.clearInterval(interval)
    }
  }, [])

  useEffect(() => {
    if (!databaseReady) return undefined
    const applySharedPolls = (nextPolls: Poll[] | undefined): void => {
      if (!Array.isArray(nextPolls)) return
      if (JSON.stringify(nextPolls) !== JSON.stringify(pollsRef.current)) setPolls(nextPolls)
    }
    const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:'
    const socketUrl = import.meta.env.DEV ? 'ws://localhost:3001/ws' : `${protocol}//${window.location.host}/ws`
    const socket = new WebSocket(socketUrl)
    socket.onmessage = (event: MessageEvent<string>) => {
      try {
        const message = JSON.parse(event.data) as PollsSocketMessage
        if (message.type === 'polls:update') applySharedPolls(message.polls)
      } catch { /* Ignore malformed server messages. */ }
    }
    const syncPolls = (event: StorageEvent): void => {
      if (event.key === POLLS_KEY && event.newValue) {
        try { applySharedPolls(JSON.parse(event.newValue) as Poll[]) } catch { /* Ignore malformed cross-tab data. */ }
      }
    }
    const channel = typeof BroadcastChannel === 'undefined' ? null : new BroadcastChannel(POLLS_KEY)
    if (channel) channel.onmessage = (event: MessageEvent<unknown>) => applySharedPolls(event.data as Poll[])
    const syncRoute = (): void => {
      const pollId = new URLSearchParams(window.location.search).get('poll')
      setSelectedPollId(pollId)
      setScreen(pollId ? 'vote' : 'dashboard')
    }
    window.addEventListener('storage', syncPolls)
    window.addEventListener('popstate', syncRoute)
    return () => {
      window.removeEventListener('storage', syncPolls)
      window.removeEventListener('popstate', syncRoute)
      channel?.close()
      socket.close()
    }
  }, [databaseReady])

  const selectedPoll = polls.find((poll) => poll.id === selectedPollId)
  const visiblePolls = useMemo(() => polls
    .filter((poll) => activeTab === 'Closed' ? poll.status === 'closed' : poll.status === 'open')
    .filter((poll) => `${poll.title} ${poll.question} ${poll.category}`.toLowerCase().includes(query.toLowerCase()))
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()), [polls, activeTab, query])
  const openPollCount = polls.filter((poll) => poll.status === 'open').length
  const closedPollCount = polls.filter((poll) => poll.status === 'closed').length
  const totalVotes = polls.reduce((total, poll) => total + getVoteCount(poll), 0)

  function updatePoll(pollId: string, transform: PollTransform): void {
    setPolls((current) => current.map((poll) => poll.id === pollId ? transform(poll) : poll))
  }

  function goToDashboard(): void {
    window.history.pushState({}, '', window.location.pathname)
    setScreen('dashboard')
    setSelectedPollId(null)
  }

  function openManage(pollId: string): void {
    window.history.pushState({}, '', window.location.pathname)
    setScreen('manage')
    setSelectedPollId(pollId)
  }

  function openVote(pollId: string): void {
    window.history.pushState({}, '', `${window.location.pathname}?poll=${encodeURIComponent(pollId)}`)
    setScreen('vote')
    setSelectedPollId(pollId)
  }

  async function sharePoll(poll: Poll): Promise<void> {
    const url = `${window.location.origin}${window.location.pathname}?poll=${encodeURIComponent(poll.id)}`
    try {
      await navigator.clipboard.writeText(url)
      announce('Poll link copied — send it to your friends!')
    } catch {
      window.prompt('Copy this link to share your poll:', url)
    }
  }

  function createPoll(event: FormEvent<HTMLFormElement>): void {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    const title = String(form.get('title') ?? '').trim()
    const question = String(form.get('question') ?? '').trim()
    const optionLabels = form.getAll('option').map((option) => String(option).trim()).filter(Boolean)
    if (!title || !question || optionLabels.length < 2 || optionLabels.length > 10) return
    const hours = Number(form.get('closesIn'))
    const poll: Poll = {
      id: makeId(),
      title,
      question,
      category: String(form.get('category') || 'JUST FOR FUN').trim().toUpperCase(),
      createdAt: new Date().toISOString(),
      closesAt: new Date(Date.now() + hours * 60 * 60 * 1000).toISOString(),
      multiSelect: form.get('multiSelect') === 'on',
      status: 'open',
      options: optionLabels.map((label) => ({ id: makeId(), label, voters: [] })),
      suggestions: [],
    }
    setPolls((current) => [poll, ...current])
    setModal('')
    setActiveTab('My Polls')
    setQuery('')
    openManage(poll.id)
    announce('Your poll is ready to share!')
  }

  async function saveAccount(event: FormEvent<HTMLFormElement>): Promise<void> {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    const name = String(form.get('name') ?? '').trim()
    const email = String(form.get('email') ?? '').trim()
    if (!name || !email) return
    const profile: UserProfile = { name, email, avatarSeed: String(form.get('avatarSeed') || 'Jules'), guest: false }
    try {
      const response = await fetch('/api/profile', {
        method: 'PUT',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ userId: visitorId, ...profile }),
      })
      if (!response.ok) throw new Error('Profile save failed.')
      const { profile: savedProfile } = await response.json() as ProfileResponse
      if (savedProfile) setUser(savedProfile)
      setModal('')
      announce('Your profile is saved to MongoDB.')
    } catch {
      setUser(profile)
      setModal('')
      announce('MongoDB is unavailable. Your profile is saved on this device only.')
    }
  }

  async function selectAccountAction(): Promise<void> {
    if (user.guest) {
      setModal('account')
      return
    }
    try {
      await fetch(`/api/profile?userId=${encodeURIComponent(visitorId)}`, { method: 'DELETE' })
    } catch { /* Local sign-out still works if the database is unavailable. */ }
    setUser({ name: 'Jamie', email: '', avatarSeed: 'Jules', guest: true })
    announce('You are back in guest mode.')
  }

  const openCreateModal = (): void => setModal('create')
  const openAccountModal = (): void => setModal('account')
  const header = screen !== 'vote' && (
    <Navbar
      activeTab={activeTab}
      onTabChange={setActiveTab}
      onCreate={openCreateModal}
      onAccount={openAccountModal}
      onSignOut={selectAccountAction}
      displayName={user.name}
      avatarSeed={user.avatarSeed}
      email={user.email}
      isGuest={user.guest}
      closedCount={closedPollCount}
      darkMode={darkMode}
      onToggleTheme={() => setDarkMode((current) => !current)}
    />
  )

  return (
    <div className="app-shell min-h-screen bg-cream text-cocoa">
      {header}
      {screen === 'dashboard' && (
        <Dashboard
          activeTab={activeTab}
          visiblePolls={visiblePolls}
          openPollCount={openPollCount}
          totalVotes={totalVotes}
          query={query}
          now={now}
          onQueryChange={setQuery}
          onCreate={openCreateModal}
          onOpenPoll={openManage}
          onSharePoll={sharePoll}
        />
      )}
      {screen === 'manage' && selectedPoll && (
        <ManagePoll
          poll={selectedPoll}
          onBack={goToDashboard}
          onShare={() => sharePoll(selectedPoll)}
          onOpenVote={() => openVote(selectedPoll.id)}
          onUpdate={updatePoll}
          onShareCard={() => downloadShareCard(selectedPoll, announce)}
          announce={announce}
        />
      )}
      {screen === 'vote' && selectedPoll && (
        <PublicPoll
          poll={selectedPoll}
          visitorId={visitorId}
          user={user}
          now={now}
          onBack={goToDashboard}
          onUpdate={updatePoll}
          announce={announce}
        />
      )}
      {screen === 'vote' && !selectedPoll && (
        <main className="page-container">
          <section className="empty-state">
            <span className="empty-illustration">?</span>
            <h1>We can’t find that poll</h1>
            <p>The link may be old or the poll may have been removed.</p>
            <button className="button button-primary" type="button" onClick={goToDashboard}>Go to my polls</button>
          </section>
        </main>
      )}
      {modal === 'create' && <CreatePollModal onClose={() => setModal('')} onSubmit={createPoll} templates={pollTemplates} />}
      {modal === 'account' && <AccountModal user={user} onClose={() => setModal('')} onSubmit={saveAccount} />}
      {toast && <div className="toast-message" role="status">{toast}</div>}
    </div>
  )
}

export default App
