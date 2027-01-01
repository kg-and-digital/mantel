import { BookUser, LayoutGrid, LogOut, Plus, Timeline, Settings } from 'lucide-react'
import { NavLink, Outlet } from 'react-router'
import { useLogOut } from '../lib/auth'

const NAV = [
  { to: '/', label: 'Timeline', icon: Timeline, end: true },
  { to: '/spaces', label: 'Spaces', icon: LayoutGrid, end: false },
  { to: '/contacts', label: 'Contacts', icon: BookUser, end: false },
  { to: '/settings', label: 'Settings', icon: Settings, end: false },
]

export function AppShell() {
  const logOut = useLogOut()

  return (
    <div className="min-h-dvh md:flex">
      {/* Desktop sidebar */}
      <aside className="sticky top-0 hidden h-dvh w-60 shrink-0 flex-col border-r border-line px-4 py-6 md:flex">
        <p className="px-3 font-display text-2xl tracking-tight">Mantel</p>
        <NavLink
          to="/entries/new"
          className="mt-6 flex items-center justify-center gap-2 rounded-lg bg-button px-4 py-2.5 text-sm font-semibold text-white hover:bg-button-hover"
        >
          <Plus size={18} strokeWidth={1.5} aria-hidden />
          Log work
        </NavLink>
        <nav className="mt-6 flex flex-col gap-1" aria-label="Main">
          {NAV.map(({ to, label, icon: Icon, end }) => (
            <NavLink
              key={to}
              to={to}
              end={end}
              className={({ isActive }) =>
                `relative flex items-center gap-3 rounded-lg px-3 py-2 text-sm ${
                  isActive
                    ? 'bg-surface-muted font-semibold text-ink before:absolute before:inset-y-2 before:left-0 before:w-0.5 before:rounded-full before:bg-brass'
                    : 'text-ink-muted hover:bg-surface-muted'
                }`
              }
            >
              <Icon size={18} strokeWidth={1.5} aria-hidden />
              {label}
            </NavLink>
          ))}
        </nav>
        <button
          type="button"
          onClick={logOut}
          className="mt-auto flex items-center gap-3 rounded-lg px-3 py-2 text-sm text-ink-muted hover:bg-surface-muted"
        >
          <LogOut size={18} strokeWidth={1.5} aria-hidden />
          Log out
        </button>
      </aside>

      {/* Mobile top bar */}
      <header className="flex items-center justify-between px-5 pt-5 md:hidden">
        <p className="font-display text-xl tracking-tight">Mantel</p>
        <div className="flex items-center gap-1">
          {/* The bottom bar keeps Timeline | + | Spaces; Contacts and Settings live up here on phones. */}
          <NavLink
            to="/contacts"
            aria-label="Contacts"
            className={({ isActive }) =>
              `rounded-lg p-2 hover:bg-surface-muted ${isActive ? 'text-brass' : 'text-ink-subtle'}`
            }
          >
            <BookUser size={18} strokeWidth={1.5} aria-hidden />
          </NavLink>
          <NavLink
            to="/settings"
            aria-label="Settings"
            className={({ isActive }) =>
              `rounded-lg p-2 hover:bg-surface-muted ${isActive ? 'text-brass' : 'text-ink-subtle'}`
            }
          >
            <Settings size={18} strokeWidth={1.5} aria-hidden />
          </NavLink>
          <button
            type="button"
            onClick={logOut}
            aria-label="Log out"
            className="rounded-lg p-2 text-ink-subtle hover:bg-surface-muted"
          >
            <LogOut size={18} strokeWidth={1.5} aria-hidden />
          </button>
        </div>
      </header>

      <div className="min-w-0 flex-1 pb-28 md:pb-12">
        <Outlet />
      </div>

      {/* Mobile bottom nav: Timeline | + | Spaces */}
      <nav
        aria-label="Main"
        className="fixed inset-x-0 bottom-0 z-40 border-t border-line bg-surface pb-[env(safe-area-inset-bottom)] md:hidden"
      >
        <div className="grid grid-cols-3 items-center">
          <MobileTab {...NAV[0]} />
          <div className="flex justify-center">
            <NavLink
              to="/entries/new"
              aria-label="Log work"
              className="-mt-6 flex size-14 items-center justify-center rounded-full bg-accent text-white shadow-xs hover:bg-accent-hover"
            >
              <Plus size={26} strokeWidth={1.5} aria-hidden />
            </NavLink>
          </div>
          <MobileTab {...NAV[1]} />
        </div>
      </nav>
    </div>
  )
}

function MobileTab({ to, label, icon: Icon, end }: (typeof NAV)[number]) {
  return (
    <NavLink
      to={to}
      end={end}
      className={({ isActive }) =>
        `flex flex-col items-center gap-1 py-2.5 text-xs ${isActive ? 'font-semibold text-ink' : 'text-ink-subtle'}`
      }
    >
      {({ isActive }) => (
        <>
          <Icon size={22} strokeWidth={1.5} aria-hidden className={isActive ? 'text-brass' : undefined} />
          {label}
        </>
      )}
    </NavLink>
  )
}
