import { Plus, UtensilsCrossed } from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { SearchInput } from '../components/common/SearchInput'
import { RecipeForm } from '../components/recipes/RecipeForm'
import { db } from '../db'
import type { Recipe } from '../db/models'
import { calcRecipeRowCostCzk, formatCurrencyCzk } from '../db/models'
import { categoryColors, categoryLabels } from '../lib/categories'
import { useRecipeStore } from '../stores/recipeStore'

type Totals = Record<number, number>

async function computeRecipeTotals(recipes: Recipe[]) {
  const ids = recipes.map((r) => r.id).filter((x): x is number => typeof x === 'number')
  const [allItems, allIngredients] = await Promise.all([
    db.recipeIngredients.where('recipeId').anyOf(ids).toArray(),
    db.ingredients.toArray(),
  ])
  const byIngredientId = new Map(allIngredients.map((i) => [i.id!, i]))
  const totals: Totals = {}
  for (const r of recipes) {
    if (!r.id) continue
    const items = allItems.filter((x) => x.recipeId === r.id)
    let sum = 0
    for (const it of items) {
      const ing = byIngredientId.get(it.ingredientId)
      if (!ing) continue
      const cost = calcRecipeRowCostCzk({ ingredientPrice: ing.currentPrice, ingredientPackageSize: ing.packageSize, ingredientPackageUnit: ing.packageUnit, amount: it.amount, unit: it.unit })
      if (cost != null) sum += cost
    }
    totals[r.id] = sum
  }
  return totals
}

export function RecipesPage() {
  const navigate = useNavigate()
  const { items, loading, error, load, create } = useRecipeStore()
  const [q, setQ] = useState('')
  const [showForm, setShowForm] = useState(false)
  const [totals, setTotals] = useState<Totals>({})

  useEffect(() => { void load() }, [load])
  useEffect(() => {
    let alive = true
    ;(async () => {
      const t = await computeRecipeTotals(items)
      if (!alive) return
      setTotals(t)
    })()
    return () => { alive = false }
  }, [items])

  const filtered = useMemo(() => {
    const query = q.trim().toLowerCase()
    if (!query) return items
    return items.filter((r) => r.name.toLowerCase().includes(query))
  }, [items, q])

  return (
    <div className="grid gap-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-lg font-bold text-zinc-900">Recepty</h1>
          <p className="text-sm text-zinc-500">Skládej recepty ze surovin a počítej cenu.</p>
        </div>
        <button
          type="button"
          className="flex items-center gap-2 rounded-xl bg-amber-500 px-4 py-2 text-sm font-semibold text-white shadow-sm hover:bg-amber-600"
          onClick={() => setShowForm((v) => !v)}
        >
          <Plus size={15} />
          {showForm ? 'Zavřít' : 'Přidat recept'}
        </button>
      </div>

      {showForm && (
        <RecipeForm
          title="Nový recept"
          submitLabel="Vytvořit"
          onCancel={() => setShowForm(false)}
          onSubmit={async (input) => {
            const id = await create(input)
            setShowForm(false)
            navigate(`/recepty/${id}`)
          }}
        />
      )}

      <div className="grid gap-3">
        {items.length > 0 && (
          <SearchInput value={q} onChange={setQ} placeholder="Hledat recept…" />
        )}
        {error && (
          <div className="rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">{error}</div>
        )}
        {loading ? (
          <div className="rounded-2xl border border-zinc-200 bg-white p-8 text-center text-sm text-zinc-400">Načítám…</div>
        ) : filtered.length === 0 && items.length === 0 ? (
          <div className="flex flex-col items-center justify-center gap-3 rounded-2xl border border-dashed border-zinc-300 bg-white px-6 py-12 text-center">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-amber-50">
              <UtensilsCrossed size={22} className="text-amber-500" />
            </div>
            <div>
              <div className="font-semibold text-zinc-900">Žádné recepty</div>
              <div className="mt-0.5 text-sm text-zinc-500">Vytvoř první recept a přidej do něj suroviny.</div>
            </div>
            <button
              type="button"
              onClick={() => setShowForm(true)}
              className="mt-1 flex items-center gap-2 rounded-xl bg-amber-500 px-4 py-2 text-sm font-semibold text-white hover:bg-amber-600"
            >
              <Plus size={15} />
              Přidat recept
            </button>
          </div>
        ) : (
          <div className="overflow-hidden rounded-2xl border border-zinc-200 bg-white">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-zinc-100 bg-zinc-50/80 text-xs font-semibold uppercase tracking-wide text-zinc-500">
                <tr>
                  <th className="px-4 py-3">Název</th>
                  <th className="hidden px-4 py-3 sm:table-cell">Kategorie</th>
                  <th className="px-4 py-3">Cena</th>
                  <th className="w-8 px-2 py-3" />
                </tr>
              </thead>
              <tbody>
                {filtered.map((r) => (
                  <tr key={r.id} className="group border-t border-zinc-100 transition-colors hover:bg-amber-50/40">
                    <td className="px-4 py-3">
                      <Link
                        className="font-semibold text-zinc-900 hover:text-amber-700 group-hover:underline"
                        to={`/recepty/${r.id}`}
                      >
                        {r.name}
                      </Link>
                    </td>
                    <td className="hidden px-4 py-3 sm:table-cell">
                      <span className={`inline-flex items-center rounded-full px-2 py-0.5 text-xs font-semibold ${categoryColors[r.category]}`}>
                        {categoryLabels[r.category]}
                      </span>
                    </td>
                    <td className="px-4 py-3 font-medium text-zinc-900">
                      {r.id && totals[r.id] != null ? formatCurrencyCzk(totals[r.id]) : '—'}
                    </td>
                    <td className="px-2 py-3 text-right text-zinc-300 group-hover:text-amber-400">›</td>
                  </tr>
                ))}
                {filtered.length === 0 && items.length > 0 && (
                  <tr>
                    <td className="px-4 py-6 text-zinc-500" colSpan={4}>Žádné výsledky pro „{q}".</td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  )
}
