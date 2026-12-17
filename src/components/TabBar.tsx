import { NavLink } from 'react-router-dom'

const icons = {
  prayers: (
    // crescent moon
    <path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z" />
  ),
  book: (
    <>
      <path d="M12 6.5C10 5 7 4.5 4 5v13c3-.5 6 0 8 1.5 2-1.5 5-2 8-1.5V5c-3-.5-6 0-8 1.5z" />
      <path d="M12 6.5v13" />
    </>
  ),
  play: (
    <>
      <rect x="3" y="7" width="18" height="11" rx="5" />
      <path d="M8 11v3M6.5 12.5h3" />
      <circle cx="15.5" cy="11.5" r=".6" fill="currentColor" />
      <circle cx="17" cy="13.5" r=".6" fill="currentColor" />
    </>
  ),
}

const TABS = [
  { to: '/prayers', label: 'Prayers', icon: icons.prayers },
  { to: '/book', label: 'Our Book', icon: icons.book },
  { to: '/play', label: 'Play', icon: icons.play },
] as const

export function TabBar() {
  return (
    <nav
      aria-label="Main"
      className="fixed inset-x-0 bottom-0 z-10 border-t border-line bg-card/90 pb-[env(safe-area-inset-bottom)] backdrop-blur
                 md:static md:mx-auto md:mt-1 md:w-fit md:rounded-full md:border md:pb-0 md:shadow-soft"
    >
      <ul className="mx-auto flex max-w-md justify-around md:gap-1 md:p-1">
        {TABS.map((t) => (
          <li key={t.to} className="flex-1 md:flex-none">
            <NavLink
              to={t.to}
              className={({ isActive }) =>
                `flex min-h-14 flex-col items-center justify-center gap-0.5 text-xs transition duration-300 ease-gentle
                 md:min-h-11 md:flex-row md:gap-2 md:rounded-full md:px-5 md:text-sm
                 ${isActive ? 'text-pink-deep md:bg-pink-soft' : 'text-ink-soft hover:text-ink'}`
              }
            >
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                {t.icon}
              </svg>
              {t.label}
            </NavLink>
          </li>
        ))}
      </ul>
    </nav>
  )
}
