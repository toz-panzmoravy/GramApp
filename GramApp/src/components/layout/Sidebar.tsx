import { Database, Home, Package, UtensilsCrossed } from 'lucide-react'
import { NavLink } from 'react-router-dom'

const navItems = [
  { to: '/', label: 'Dashboard', icon: Home, end: true },
  { to: '/suroviny', label: 'Suroviny', icon: Package, end: false },
  { to: '/recepty', label: 'Recepty', icon: UtensilsCrossed, end: false },
  { to: '/data', label: 'Data', icon: Database, end: false },
]

export function Sidebar() {
  return (
    <div className="flex h-full flex-col">
      <div className="border-b border-zinc-100 px-5 py-5">
        <div className="flex items-center gap-2">
          <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-amber-500 text-white">
            <UtensilsCrossed size={16} />
          </div>
          <div>
            <div className="text-sm font-bold tracking-tight text-zinc-900">GramApp</div>
            <div className="text-[10px] leading-tight text-zinc-400">Kalkulace surovin</div>
          </div>
        </div>
      </div>

      <nav className="flex flex-col gap-0.5 p-3">
        {navItems.map(({ to, label, icon: Icon, end }) => (
          <NavLink
            key={to}
            to={to}
            end={end}
            className={({ isActive }) =>
              [
                'flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors',
                isActive
                  ? 'bg-amber-50 text-amber-700'
                  : 'text-zinc-600 hover:bg-zinc-50 hover:text-zinc-900',
              ].join(' ')
            }
          >
            {({ isActive }) => (
              <>
                <Icon
                  size={16}
                  className={isActive ? 'text-amber-500' : 'text-zinc-400'}
                />
                {label}
              </>
            )}
          </NavLink>
        ))}
      </nav>

      <div className="mt-auto border-t border-zinc-100 p-4 text-[11px] text-zinc-400">
        Data ukládána lokálně v prohlížeči.
      </div>
    </div>
  )
}
