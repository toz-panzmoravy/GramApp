import { TrendingUp } from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import {
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import type { Ingredient, PriceHistory, RecipeIngredient } from '../../db/models'
import { calcRecipeRowCostCzk, formatCurrencyCzk } from '../../db/models'
import { listPriceHistoryForIngredients } from '../../db/repositories'

type Point = { date: string; total: number }

function isoDay(iso: string) {
  return new Date(iso).toISOString().slice(0, 10)
}

function formatDayCs(isoDayStr: string) {
  const [y, m, d] = isoDayStr.split('-').map(Number)
  return new Date(y, (m ?? 1) - 1, d ?? 1).toLocaleDateString('cs-CZ')
}

export function RecipeCostChart(props: {
  recipeItems: RecipeIngredient[]
  ingredientsById: Map<number, Ingredient>
}) {
  const ingredientIds = useMemo(() => {
    const s = new Set<number>()
    for (const it of props.recipeItems) s.add(it.ingredientId)
    return [...s.values()]
  }, [props.recipeItems])

  const [history, setHistory] = useState<PriceHistory[]>([])

  useEffect(() => {
    let alive = true
    ;(async () => {
      const data = await listPriceHistoryForIngredients(ingredientIds)
      if (!alive) return
      setHistory(data)
    })()
    return () => {
      alive = false
    }
  }, [ingredientIds])

  const points = useMemo<Point[]>(() => {
    if (props.recipeItems.length === 0) return []

    const byIng = new Map<number, PriceHistory[]>()
    for (const h of history) {
      const arr = byIng.get(h.ingredientId) ?? []
      arr.push(h)
      byIng.set(h.ingredientId, arr)
    }
    for (const [id, arr] of byIng) {
      arr.sort((a, b) => a.recordedAt.localeCompare(b.recordedAt))
      byIng.set(id, arr)
    }

    const daysSet = new Set<string>()
    for (const arr of byIng.values()) for (const h of arr) daysSet.add(isoDay(h.recordedAt))
    // fallback: aspoň dnešek, ať je vidět “aktuální cena”
    daysSet.add(isoDay(new Date().toISOString()))

    const days = [...daysSet.values()].sort()
    const getLatestAtDay = (ingredientId: number, day: string) => {
      const arr = byIng.get(ingredientId)
      if (!arr || arr.length === 0) return null
      // day je YYYY-MM-DD; porovnáváme na úrovni dne (všechny záznamy v ten den bereme jako <=)
      const dayEnd = `${day}T23:59:59.999Z`
      let best: PriceHistory | null = null
      for (const h of arr) {
        if (h.recordedAt <= dayEnd) best = h
        else break
      }
      return best
    }

    const out: Point[] = []
    for (const day of days) {
      let total = 0
      for (const it of props.recipeItems) {
        const ing = props.ingredientsById.get(it.ingredientId)
        if (!ing) continue
        const at = getLatestAtDay(it.ingredientId, day)
        const price = at?.price ?? ing.currentPrice
        const packageSize = at?.packageSize ?? ing.packageSize
        const packageUnit = at?.packageUnit ?? ing.packageUnit
        const cost = calcRecipeRowCostCzk({
          ingredientPrice: price,
          ingredientPackageSize: packageSize,
          ingredientPackageUnit: packageUnit,
          amount: it.amount,
          unit: it.unit,
        })
        if (cost != null) total += cost
      }
      out.push({ date: day, total })
    }
    return out
  }, [history, props.ingredientsById, props.recipeItems])

  if (points.length < 2) {
    return (
      <div className="rounded-2xl border border-zinc-200 bg-white p-5">
        <div className="mb-2 flex items-center gap-2">
          <TrendingUp size={16} className="text-amber-500" />
          <div className="text-sm font-semibold text-zinc-900">Vývoj ceny receptu</div>
        </div>
        <div className="text-sm text-zinc-500">
          Pro graf je potřeba aspoň 2 cenové záznamy (napříč surovinami receptu).
        </div>
      </div>
    )
  }

  return (
    <div className="rounded-2xl border border-zinc-200 bg-white p-5">
      <div className="mb-3 flex items-center gap-2">
        <TrendingUp size={16} className="text-amber-500" />
        <div className="text-sm font-semibold text-zinc-900">Vývoj ceny receptu</div>
        <div className="ml-auto text-xs font-semibold text-zinc-500">{points.length} bodů</div>
      </div>
      <div className="h-52 w-full">
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={points}>
            <CartesianGrid strokeDasharray="3 3" stroke="#e4e4e7" />
            <XAxis
              dataKey="date"
              tickFormatter={(d) => formatDayCs(d)}
              minTickGap={24}
              stroke="#71717a"
              fontSize={12}
            />
            <YAxis
              tickFormatter={(v) => `${Math.round(v)} Kč`}
              stroke="#71717a"
              fontSize={12}
              width={56}
            />
            <Tooltip
              formatter={(v) => formatCurrencyCzk(Number(v))}
              labelFormatter={(d) => formatDayCs(String(d))}
              contentStyle={{
                borderRadius: 12,
                border: '1px solid #e4e4e7',
              }}
            />
            <Line
              type="monotone"
              dataKey="total"
              stroke="#f59e0b"
              strokeWidth={2}
              dot={false}
            />
          </LineChart>
        </ResponsiveContainer>
      </div>
    </div>
  )
}

