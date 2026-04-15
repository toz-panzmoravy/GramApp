import { CheckCircle, Info, XCircle, X } from 'lucide-react'
import { useToastStore } from '../../stores/toastStore'

export function ToastContainer() {
  const { toasts, dismiss } = useToastStore()

  if (toasts.length === 0) return null

  return (
    <div className="fixed bottom-20 right-4 z-50 flex flex-col gap-2 md:bottom-4">
      {toasts.map((t) => (
        <div
          key={t.id}
          className={[
            'flex min-w-64 max-w-sm items-start gap-3 rounded-2xl px-4 py-3 shadow-lg text-sm font-medium',
            t.type === 'success' && 'bg-emerald-600 text-white',
            t.type === 'error' && 'bg-red-600 text-white',
            t.type === 'info' && 'bg-zinc-800 text-white',
          ]
            .filter(Boolean)
            .join(' ')}
        >
          <span className="mt-0.5 shrink-0">
            {t.type === 'success' && <CheckCircle size={16} />}
            {t.type === 'error' && <XCircle size={16} />}
            {t.type === 'info' && <Info size={16} />}
          </span>
          <span className="flex-1">{t.message}</span>
          <button
            type="button"
            onClick={() => dismiss(t.id)}
            className="mt-0.5 shrink-0 opacity-70 hover:opacity-100"
          >
            <X size={14} />
          </button>
        </div>
      ))}
    </div>
  )
}
