import { Plus, Trash2, UtensilsCrossed } from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { PageLoader } from '../components/common/Spinner'
import { RecipeCostChart } from '../components/recipes/RecipeCostChart'
import { RecipeForm } from '../components/recipes/RecipeForm'
import type { Unit } from '../db/models'
import { calcRecipeRowCostCzk, formatCurrencyCzk, safeRound, unitFamily } from '../db/models'
import { categoryColors, categoryLabels } from '../lib/categories'
import { useIngredientStore } from '../stores/ingredientStore'
import { useRecipeStore } from '../stores/recipeStore'
import { useToastStore } from '../stores/toastStore'

const unitOptions: Unit[] = ['g', 'kg', 'ml', 'l', 'ks']

const selectCls =
  'rounded-xl border border-zinc-200 bg-white px-3 py-2 text-sm outline-none ring-amber-400/30 transition focus:border-amber-400 focus:ring-4'

export function RecipeDetailPage() {
  const params = useParams()
  const navigate = useNavigate()
  const recipeId = Number(params.id)
  const toast = useToastStore((s) => s.show)

  const getRecipeById = useRecipeStore((s) => s.getById)
  const updateRecipe = useRecipeStore((s) => s.update)
  const removeRecipe = useRecipeStore((s) => s.remove)
  const upsertRecipeItem = useRecipeStore((s) => s.upsertItem)
  const removeRecipeItem = useRecipeStore((s) => s.removeItem)
  const ingredientItems = useIngredientStore((s) => s.items)
  const loadIngredients = useIngredientStore((s) => s.load)

  const [loading, setLoading] = useState(true)
  const [recipeName, setRecipeName] = useState('')
  const [recipe, setRecipe] = useState<Awaited<ReturnType<typeof getRecipeById>>>(null)

  const [newIngredientId, setNewIngredientId] = useState<number | ''>('')
  const [newAmount, setNewAmount] = useState<string>('') // keep as text to allow easy editing
  const [newUnit, setNewUnit] = useState<Unit>('g')
  const [adding, setAdding] = useState(false)

  useEffect(() => { void loadIngredients() }, [loadIngredients])

  useEffect(() => {
    let alive = true
    ;(async () => {
      if (!Number.isFinite(recipeId)) { navigate('/recepty', { replace: true }); return }
      setLoading(true)
      const data = await getRecipeById(recipeId)
      if (!alive) return
      setRecipe(data)
      setRecipeName(data?.recipe.name ?? '')
      setLoading(false)
    })()
    return () => { alive = false }
  }, [navigate, recipeId, getRecipeById])

  const ingredientsById = useMemo(() => {
    const m = new Map<number, (typeof ingredientItems)[number]>()
    for (const i of ingredientItems) if (i.id != null) m.set(i.id, i)
    return m
  }, [ingredientItems])

  const computed = useMemo(() => {
    const items = recipe?.items ?? []
    let total = 0
    const rows = items.map((it) => {
      const ing = ingredientsById.get(it.ingredientId)
      if (!ing) return { it, ing: null, cost: null as number | null, note: 'Chybí surovina' }
      const cost = calcRecipeRowCostCzk({ ingredientPrice: ing.currentPrice, ingredientPackageSize: ing.packageSize, ingredientPackageUnit: ing.packageUnit, amount: it.amount, unit: it.unit })
      if (cost != null) total += cost
      const note = cost == null
        ? unitFamily(ing.packageUnit) !== unitFamily(it.unit) ? 'Nesedí jednotky' : ing.packageSize <= 0 ? 'Neplatné balení' : 'Nelze spočítat'
        : null
      return { it, ing, cost, note }
    })
    return { rows, total }
  }, [ingredientsById, recipe?.items])

  if (loading) return <PageLoader />

  if (!recipe) {
    return (
      <div className="grid gap-3">
        <div className="rounded-2xl border border-zinc-200 bg-white p-4 text-sm text-zinc-700">Recept nenalezen.</div>
        <Link className="text-sm font-medium text-amber-600 hover:underline" to="/recepty">← Zpět na seznam</Link>
      </div>
    )
  }

  return (
    <div className="grid gap-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="truncate text-lg font-bold text-zinc-900">{recipeName || 'Detail receptu'}</h1>
            <span className={`inline-flex items-center rounded-full px-2 py-0.5 text-xs font-semibold ${categoryColors[recipe.recipe.category]}`}>
              {categoryLabels[recipe.recipe.category]}
            </span>
          </div>
          <p className="mt-0.5 text-sm text-zinc-500">
            Celková cena: <span className="font-semibold text-zinc-900">{formatCurrencyCzk(computed.total)}</span>
            {recipe.recipe.servings ? ` · ${recipe.recipe.servings} porcí · ${formatCurrencyCzk(computed.total / recipe.recipe.servings)} / porce` : ''}
          </p>
        </div>
        <button
          type="button"
          className="flex shrink-0 items-center gap-2 rounded-xl border border-red-200 bg-white px-4 py-2 text-sm font-semibold text-red-600 hover:bg-red-50"
          onClick={async () => {
            if (!confirm('Opravdu chceš smazat tento recept?')) return
            await removeRecipe(recipeId)
            navigate('/recepty')
          }}
        >
          <Trash2 size={14} />
          Smazat recept
        </button>
      </div>

      <RecipeForm
        title="Upravit recept"
        submitLabel="Uložit změny"
        initial={recipe.recipe}
        onSubmit={async (input) => {
          await updateRecipe(recipeId, input)
          setRecipeName(input.name)
          const data = await getRecipeById(recipeId)
          setRecipe(data)
          toast('Recept uložen.')
        }}
      />

      <RecipeCostChart recipeItems={recipe.items} ingredientsById={ingredientsById} />

      <div className="overflow-hidden rounded-2xl border border-zinc-200 bg-white">
        <div className="flex items-center gap-2 border-b border-zinc-100 px-5 py-4">
          <UtensilsCrossed size={15} className="text-amber-500" />
          <span className="text-sm font-semibold text-zinc-900">Suroviny v receptu</span>
          <span className="ml-auto rounded-full bg-zinc-100 px-2 py-0.5 text-xs font-semibold text-zinc-600">
            {computed.rows.length}
          </span>
        </div>

        {computed.rows.length === 0 ? (
          <div className="flex flex-col items-center gap-2 px-5 py-8 text-center">
            <div className="text-sm font-medium text-zinc-600">Recept nemá žádné suroviny.</div>
            <div className="text-xs text-zinc-400">Přidej suroviny níže.</div>
          </div>
        ) : (
          <table className="w-full text-left text-sm">
            <thead className="border-b border-zinc-100 bg-zinc-50/80 text-xs font-semibold uppercase tracking-wide text-zinc-500">
              <tr>
                <th className="px-5 py-3">Surovina</th>
                <th className="px-4 py-3">Množství</th>
                <th className="px-4 py-3">Cena</th>
                <th className="w-8 px-2 py-3" />
              </tr>
            </thead>
            <tbody>
              {computed.rows.map(({ it, ing, cost, note }) => (
                <tr key={it.id} className="group border-t border-zinc-100 transition-colors hover:bg-zinc-50/60">
                  <td className="px-5 py-3">
                    {ing ? (
                      <Link className="font-medium text-zinc-900 hover:text-amber-700" to={`/suroviny/${ing.id}`}>
                        {ing.name}
                      </Link>
                    ) : (
                      <span className="text-zinc-500">Neznámá surovina</span>
                    )}
                    {note && <div className="mt-0.5 text-xs text-amber-700">{note}</div>}
                  </td>
                  <td className="px-4 py-3 text-zinc-600">
                    {safeRound(it.amount, 3)} {it.unit}
                  </td>
                  <td className="px-4 py-3 font-medium text-zinc-900">
                    {cost == null ? '—' : formatCurrencyCzk(cost)}
                  </td>
                  <td className="px-2 py-3 text-right">
                    {it.id && (
                      <button
                        type="button"
                        className="flex h-7 w-7 items-center justify-center rounded-lg text-zinc-300 hover:bg-red-50 hover:text-red-500"
                        onClick={async () => {
                          await removeRecipeItem(it.id!, recipeId)
                          const data = await getRecipeById(recipeId)
                          setRecipe(data)
                        }}
                      >
                        <Trash2 size={13} />
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      <div className="rounded-2xl border border-zinc-200 bg-white p-5">
        <div className="mb-4 flex items-center gap-2">
          <Plus size={16} className="text-amber-500" />
          <span className="text-sm font-semibold text-zinc-900">Přidat surovinu do receptu</span>
        </div>

        {ingredientItems.length === 0 ? (
          <div className="text-sm text-zinc-500">
            Nejdřív si založ{' '}
            <Link className="font-semibold text-amber-600 hover:underline" to="/suroviny">
              suroviny
            </Link>
            .
          </div>
        ) : (
          <>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              <label className="col-span-2 grid gap-1.5">
                <span className="text-xs font-semibold uppercase tracking-wide text-zinc-500">Surovina</span>
                <select
                  value={newIngredientId}
                  onChange={(e) => setNewIngredientId(e.target.value === '' ? '' : Number(e.target.value))}
                  className={selectCls}
                >
                  <option value="">Vyber surovinu…</option>
                  {ingredientItems.map((i) => (
                    <option key={i.id} value={i.id}>{i.name}</option>
                  ))}
                </select>
              </label>

              <label className="grid gap-1.5">
                <span className="text-xs font-semibold uppercase tracking-wide text-zinc-500">Množství</span>
                <input
                  type="number"
                  min={0}
                  step={0.1}
                  value={newAmount}
                  onChange={(e) => setNewAmount(e.target.value)}
                  className="rounded-xl border border-zinc-200 px-3 py-2 text-sm outline-none ring-amber-400/30 transition focus:border-amber-400 focus:ring-4"
                />
              </label>

              <label className="grid gap-1.5">
                <span className="text-xs font-semibold uppercase tracking-wide text-zinc-500">Jednotka</span>
                <select
                  value={newUnit} onChange={(e) => setNewUnit(e.target.value as Unit)}
                  className={selectCls}
                >
                  {unitOptions.map((u) => <option key={u} value={u}>{u}</option>)}
                </select>
              </label>
            </div>

            <div className="mt-4 flex justify-end">
              <button
                type="button"
                disabled={newIngredientId === '' || Number(newAmount) <= 0 || adding}
                className="flex items-center gap-2 rounded-xl bg-amber-500 px-5 py-2 text-sm font-semibold text-white hover:bg-amber-600 disabled:opacity-50"
                onClick={async () => {
                  if (newIngredientId === '') return
                  const amount = Number(String(newAmount).replace(',', '.'))
                  if (!Number.isFinite(amount) || amount <= 0) return
                  setAdding(true)
                  try {
                    await upsertRecipeItem({ recipeId, ingredientId: newIngredientId, amount, unit: newUnit })
                    const data = await getRecipeById(recipeId)
                    setRecipe(data)
                    setNewIngredientId('')
                    setNewAmount('')
                    toast('Surovina přidána do receptu.')
                  } finally {
                    setAdding(false)
                  }
                }}
              >
                <Plus size={14} />
                {adding ? 'Přidávám…' : 'Přidat'}
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  )
}
