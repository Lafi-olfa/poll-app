import { useState } from 'react'

type PollTab = 'My Polls' | 'Closed'

interface NavbarProps {
    activeTab: PollTab
    onTabChange: (tab: PollTab) => void
    onCreate: () => void
    onAccount: () => void
    onSignOut: () => void | Promise<void>
    closedCount: number
    displayName: string
    avatarSeed: string
    email: string
    isGuest: boolean
    darkMode: boolean
    onToggleTheme: () => void
}

const pollTabs: PollTab[] = ['My Polls', 'Closed']

export default function Navbar({ activeTab, onTabChange, onCreate, onAccount, onSignOut, closedCount, displayName, avatarSeed, email, isGuest, darkMode, onToggleTheme }: NavbarProps) {
    const [profileOpen, setProfileOpen] = useState(false)

    return (
        <header className="relative z-10 w-full border-b-2 border-cream-deep bg-card text-cocoa">
            <nav className="mx-auto flex min-h-[var(--nav-height)] w-[calc(100%_-_3rem)] max-w-[var(--page-max-width)] items-center gap-[clamp(1.5rem,5vw,4.5rem)] max-[640px]:min-h-[4.25rem] max-[640px]:w-[calc(100%_-_2rem)] max-[640px]:flex-wrap max-[640px]:gap-x-4 max-[640px]:gap-y-0 max-[640px]:pt-2" aria-label="Main navigation">
                <a className="inline-flex shrink-0 items-center gap-2.5 text-cocoa no-underline focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-teal" href="#home" aria-label="tieBreak home">
                    <span className="flex h-8 w-8 rotate-[-8deg] items-end justify-center gap-0.5 overflow-hidden rounded-full border-2 border-cocoa p-1 max-[640px]:h-[1.8rem] max-[640px]:w-[1.8rem]" aria-hidden="true">
                        <span className="h-[7px] w-1 rounded-t-full bg-tangerine" />
                        <span className="h-3 w-1 rounded-t-full bg-teal" />
                        <span className="h-[9px] w-1 rounded-t-full bg-butter-deep" />
                    </span>
                    <span className="font-display text-[1.55rem] font-extrabold leading-none tracking-[-0.055em] max-[640px]:text-[1.35rem]">tie<span className="text-tangerine-deep">Break</span></span>
                </a>

                <div className="flex self-stretch items-stretch gap-1 max-[640px]:order-3 max-[640px]:mt-2 max-[640px]:h-[3.25rem] max-[640px]:w-full" role="tablist" aria-label="Poll lists">
                    {pollTabs.map((tab) => (
                        <button
                            className={`relative inline-flex items-center gap-2 px-3 text-base font-bold transition-colors focus-visible:z-10 focus-visible:outline-3 focus-visible:outline-offset-[-3px] focus-visible:outline-teal max-[640px]:px-3 ${activeTab === tab ? "text-cocoa after:absolute after:inset-x-3 after:bottom-[-2px] after:h-[3px] after:rounded-t after:bg-tangerine after:content-['']" : 'text-cocoa-soft hover:text-cocoa'}`}
                            key={tab}
                            type="button"
                            role="tab"
                            aria-selected={activeTab === tab}
                            onClick={() => onTabChange(tab)}
                        >
                            {tab}
                            {tab === 'Closed' && <span className="min-w-5 rounded-full bg-cream-deep px-1.5 py-0.5 text-center text-xs leading-tight text-cocoa-soft">{closedCount}</span>}
                        </button>
                    ))}
                </div>

                <div className="ml-auto flex items-center gap-4 max-[640px]:gap-1.5 max-[360px]:gap-0.5">
                    <button className="inline-flex min-h-[2.65rem] items-center justify-center gap-2 rounded-full border-2 border-tangerine-deep bg-tangerine-deep px-4 py-2 text-base font-bold leading-none text-cream-bright shadow-press-tangerine transition-transform hover:bg-[#a93619] active:translate-y-px focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-teal max-[640px]:min-h-10 max-[640px]:px-3 max-[360px]:px-2 max-[360px]:text-sm" type="button" onClick={onCreate}>
                        <svg className="h-4 w-4" aria-hidden="true" viewBox="0 0 20 20" fill="none">
                            <path d="M10 4v12M4 10h12" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
                        </svg>
                        <span>New Poll</span>
                    </button>

                    <button className="inline-grid h-10 w-10 shrink-0 place-items-center rounded-full border-2 border-cream-deep bg-cream text-xl leading-none text-cocoa transition-colors hover:bg-cream-deep focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-teal max-[640px]:h-9 max-[640px]:w-9" type="button" onClick={onToggleTheme} aria-label={darkMode ? 'Switch to light theme' : 'Switch to dark theme'} title={darkMode ? 'Light theme' : 'Dark theme'}>
                        {darkMode ? '☀' : '☾'}
                    </button>

                    <div className="relative">
                        <button
                            className={`inline-flex min-h-11 items-center gap-2 rounded-full border border-transparent py-1 pl-1 pr-2.5 text-base font-bold text-cocoa transition-colors hover:border-cream-deep hover:bg-cream focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-teal max-[640px]:p-0.5 ${profileOpen ? 'border-cream-deep bg-cream' : ''}`}
                            type="button"
                            aria-label="Open profile menu"
                            aria-haspopup="menu"
                            aria-expanded={profileOpen}
                            onClick={() => setProfileOpen((open) => !open)}
                        >
                            <img className="h-[2.1rem] w-[2.1rem] shrink-0 rounded-full border-2 border-cocoa bg-teal-soft object-cover" src={`https://api.dicebear.com/9.x/avataaars/svg?seed=${encodeURIComponent(avatarSeed)}`} alt="" />
                            <span className="max-w-28 truncate max-[640px]:hidden">{displayName}</span>
                            <svg className="h-4 w-4 text-cocoa-soft max-[640px]:hidden" aria-hidden="true" viewBox="0 0 16 16" fill="none">
                                <path d="m4 6 4 4 4-4" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" />
                            </svg>
                        </button>
                        {profileOpen && (
                            <div className="absolute right-0 top-[calc(100%_+_0.65rem)] z-20 w-[14.5rem] rounded-2xl border-2 border-cocoa bg-card p-2 shadow-[4px_5px_0_rgba(56,38,26,0.12)]" role="menu" aria-label="Profile">
                                <div className="mb-1 flex items-center gap-2.5 border-b border-dashed border-cream-deep p-2">
                                    <img className="h-[2.1rem] w-[2.1rem] shrink-0 rounded-full border-2 border-cocoa bg-teal-soft object-cover" src={`https://api.dicebear.com/9.x/avataaars/svg?seed=${encodeURIComponent(avatarSeed)}`} alt="" />
                                    <span className="grid min-w-0 gap-0.5"><strong className="truncate text-sm leading-tight">{displayName}</strong><small className="truncate text-xs leading-tight text-cocoa-soft">{email || 'Guest mode · saved on this device'}</small></span>
                                </div>
                                <button className="w-full rounded-xl px-2.5 py-3 text-left text-sm font-bold text-cocoa hover:bg-cream focus-visible:outline-3 focus-visible:outline-teal" type="button" role="menuitem" onClick={() => { setProfileOpen(false); onAccount() }}>Account settings</button>
                                <button className="w-full rounded-xl px-2.5 py-3 text-left text-sm font-bold text-cocoa hover:bg-cream focus-visible:outline-3 focus-visible:outline-teal" type="button" role="menuitem" onClick={() => { setProfileOpen(false); void onSignOut() }}>{isGuest ? 'Sign in / create account' : 'Sign out'}</button>
                            </div>
                        )}
                    </div>
                </div>
            </nav>
        </header>
    )
}