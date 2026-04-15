import { Database, Home, Package, UtensilsCrossed } from 'lucide-react'
import { NavLink, Outlet } from 'react-router-dom'
import { ToastContainer } from '../common/ToastContainer'
import { Header } from './Header'
import { Sidebar } from './Sidebar'

const mobileNav = [
  { to: '/', label: 'Domů', icon: Home, end: true },
  { to: '/suroviny', label: 'Suroviny', icon: Package, end: false },
  { to: '/recepty', label: 'Recepty', icon: UtensilsCrossed, end: false },
  { to: '/data', label: 'Data', icon: Database, end: false },
]

export function AppShell() {
  return (
    <div className="min-h-screen bg-zinc-50">
      <div className="mx-auto flex min-h-screen w-full max-w-7xl">
        <aside className="hidden w-60 shrink-0 border-r border-zinc-200 bg-white md:block">
          <Sidebar />
        </aside>
        <div className="flex min-w-0 flex-1 flex-col">
          <Header />
          <main className="flex-1 p-4 pb-24 md:p-6 md:pb-6">
            <Outlet />
          </main>
        </div>
      </div>

      <nav className="fixed bottom-0 left-0 right-0 z-20 border-t border-zinc-200 bg-white/95 backdrop-blur-sm md:hidden">
        <div className="mx-auto flex max-w-7xl">
          {mobileNav.map(({ to, label, icon: Icon, end }) => (
            <NavLink
              key={to}
              to={to}
              end={end}
              className={({ isActive }) =>
                [
                  'flex flex-1 flex-col items-center justify-center gap-0.5 py-2.5 text-[10px] font-semibold transition-colors',
                  isActive ? 'text-amber-600' : 'text-zinc-400',
                ].join(' ')
              }
            >
              {({ isActive }) => (
                <>
                  <Icon size={20} className={isActive ? 'text-amber-500' : 'text-zinc-400'} />
                  {label}
                </>
              )}
            </NavLink>
          ))}
        </div>
      </nav>

      <ToastContainer />
    </div>
  )
}
