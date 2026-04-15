import { ChevronLeft } from 'lucide-react'
import { useLocation, useNavigate } from 'react-router-dom'

const pathTitles: Record<string, string> = {
  '/': 'Dashboard',
  '/suroviny': 'Suroviny',
  '/recepty': 'Recepty',
  '/data': 'Data',
}

function titleForPath(pathname: string) {
  if (pathTitles[pathname]) return pathTitles[pathname]
  if (pathname.startsWith('/suroviny/')) return 'Detail suroviny'
  if (pathname.startsWith('/recepty/')) return 'Detail receptu'
  return 'GramApp'
}

export function Header() {
  const loc = useLocation()
  const navigate = useNavigate()
  const isRoot = loc.pathname === '/'
  const title = titleForPath(loc.pathname)

  return (
    <header className="sticky top-0 z-10 border-b border-zinc-200 bg-white/90 backdrop-blur-sm">
      <div className="flex items-center gap-2 px-4 py-3 md:px-6">
        {!isRoot && (
          <button
            type="button"
            onClick={() => navigate(-1)}
            aria-label="Zpět"
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border border-zinc-200 text-zinc-600 transition-colors hover:bg-zinc-50"
          >
            <ChevronLeft size={16} />
          </button>
        )}
        <span className="truncate text-sm font-semibold text-zinc-900 md:text-base">{title}</span>

        <div className="ml-auto flex items-center gap-2 md:hidden">
          <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-amber-500 text-white">
            <span className="text-[10px] font-bold">GA</span>
          </div>
        </div>
      </div>
    </header>
  )
}
