import { TrendingUp } from 'lucide-react'
import {
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import type { PriceHistory } from '../../db/models'

type Props = {
  history: PriceHistory[]
}

export function PriceHistoryChart({ history }: Props) {
  const data = [...history]
    .sort((a, b) => a.recordedAt.localeCompare(b.recordedAt))
    .map((h) => ({
      datum: new Date(h.recordedAt).toLocaleDateString('cs-CZ', { day: '2-digit', month: '2-digit', year: '2-digit' }),
      cena: h.price,
    }))

  if (data.length < 2) {
    return (
      <div className="flex flex-col items-center justify-center gap-2 rounded-2xl border border-dashed border-zinc-200 bg-white px-6 py-8 text-center">
        <TrendingUp size={20} className="text-zinc-300" />
        <div className="text-sm text-zinc-500">Graf se zobrazí po přidání alespoň 2 cenových záznamů.</div>
      </div>
    )
  }

  return (
    <div className="rounded-2xl border border-zinc-200 bg-white p-5">
      <div className="mb-3 flex items-center gap-2">
        <TrendingUp size={16} className="text-amber-500" />
        <span className="text-sm font-semibold text-zinc-900">Vývoj ceny</span>
      </div>
      <div className="h-52">
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={data} margin={{ top: 2, right: 8, bottom: 2, left: 0 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="#f1f1f1" />
            <XAxis dataKey="datum" tick={{ fontSize: 11, fill: '#71717a' }} />
            <YAxis
              tick={{ fontSize: 11, fill: '#71717a' }}
              tickFormatter={(v) => `${v} Kč`}
              width={65}
            />
            <Tooltip
              formatter={(v) => [`${v} Kč`, 'Cena']}
              contentStyle={{ borderRadius: '12px', border: '1px solid #e4e4e7', fontSize: 12 }}
            />
            <Line
              type="monotone"
              dataKey="cena"
              strokeWidth={2.5}
              stroke="#f59e0b"
              dot={{ fill: '#f59e0b', r: 4 }}
              activeDot={{ r: 6 }}
            />
          </LineChart>
        </ResponsiveContainer>
      </div>
    </div>
  )
}
