export function Spinner({ size = 20 }: { size?: number }) {
  return (
    <svg
      className="animate-spin text-amber-500"
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2.5}
    >
      <circle cx="12" cy="12" r="10" strokeOpacity={0.25} />
      <path d="M12 2a10 10 0 0 1 10 10" strokeLinecap="round" />
    </svg>
  )
}

export function PageLoader() {
  return (
    <div className="flex items-center justify-center gap-2 rounded-2xl border border-zinc-200 bg-white p-8 text-sm text-zinc-500">
      <Spinner />
      <span>Načítám…</span>
    </div>
  )
}
