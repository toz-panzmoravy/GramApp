import { ChevronDown, LineChart, Package, Plus, TrendingUp, UtensilsCrossed } from 'lucide-react'
import { useEffect, useMemo, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  CartesianGrid,
  Line,
  LineChart as RLineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { db } from '../db'
import type { Ingredient, IngredientCategory, PriceHistory, RecipeIngredient, Unit } from '../db/models'
import { calcRecipeRowCostCzk, formatCurrencyCzk } from '../db/models'
import { categoryColors, categoryLabels } from '../lib/categories'
import { useIngredientStore } from '../stores/ingredientStore'
import { useRecipeStore } from '../stores/recipeStore'
import { useToastStore } from '../stores/toastStore'

export function DashboardPage() {
  const toast = useToastStore((s) => s.show)

  // Důležité: nepoužívat celý store v useEffect závislostech — při každém load() je nový objekt
  // a vzniká nekonečná smyčka (zamrznutí UI / nekonečný „loading“).
  const ingredientItems = useIngredientStore((s) => s.items)
  const recipeItemsState = useRecipeStore((s) => s.items)
  const loadIngredients = useIngredientStore((s) => s.load)
  const loadRecipes = useRecipeStore((s) => s.load)
  const createIngredient = useIngredientStore((s) => s.create)
  const createRecipe = useRecipeStore((s) => s.create)

  const ingredientCount = ingredientItems.length
  const recipeCount = recipeItemsState.length

  const [ingredientsOpen, setIngredientsOpen] = useState(true)
  const [recipesOpen, setRecipesOpen] = useState(true)

  // Quick-add ingredient
  const ingNameRef = useRef<HTMLInputElement>(null)
  const [newIngName, setNewIngName] = useState('')
  const [newIngSize, setNewIngSize] = useState<number | ''>('')
  const [newIngUnit, setNewIngUnit] = useState<Unit>('g')
  const [newIngPrice, setNewIngPrice] = useState<number | ''>('')
  const [addingIng, setAddingIng] = useState(false)

  // Quick-add recipe
  const recipeNameRef = useRef<HTMLInputElement>(null)
  const [newRecipeName, setNewRecipeName] = useState('')
  const [newRecipeCategory, setNewRecipeCategory] = useState<IngredientCategory>('dort')
  const [addingRecipe, setAddingRecipe] = useState(false)

  const [lastRecipe, setLastRecipe] = useState<{ id: number; name: string; updatedAt: string; items: RecipeIngredient[] } | null>(null)
  const [lastRecipeHistory, setLastRecipeHistory] = useState<PriceHistory[]>([])

  useEffect(() => {
    void loadIngredients()
    void loadRecipes()
  }, [loadIngredients, loadRecipes])

  useEffect(() => {
    let alive = true
    ;(async () => {
      const latest = await db.recipes.orderBy('updatedAt').reverse().first()
      if (!alive) return
      if (!latest?.id) {
        setLastRecipe(null)
        setLastRecipeHistory([])
        return
      }
      const items = await db.recipeIngredients.where('recipeId').equals(latest.id).toArray()
      if (!alive) return
      const ingredientIds = [...new Set(items.map((x) => x.ingredientId))]
      const hist = ingredientIds.length
        ? await db.priceHistory.where('ingredientId').anyOf(ingredientIds).toArray()
        : []
      if (!alive) return
      setLastRecipe({ id: latest.id, name: latest.name, updatedAt: latest.updatedAt, items })
      setLastRecipeHistory(hist)
    })()
    return () => { alive = false }
  }, [ingredientCount, recipeCount])

  const isEmpty = ingredientCount === 0 && recipeCount === 0

  const UNITS: Unit[] = useMemo(() => ['g', 'kg', 'ml', 'l', 'ks'], [])
  const CATEGORIES: IngredientCategory[] = useMemo(() => ['dort', 'zakusek', 'cukrovi', 'jine'], [])

  const inputCls =
    'rounded-xl border border-zinc-200 bg-white px-3 py-2 text-sm outline-none ring-amber-400/30 transition focus:border-amber-400 focus:ring-4 placeholder:text-zinc-400'

  return (
    <div className="grid gap-5">
      <div className="grid gap-3 sm:grid-cols-2">
        <Link
          to="/suroviny"
          className="group flex items-center gap-4 rounded-2xl border border-zinc-200 bg-white p-5 transition-colors hover:border-amber-200 hover:bg-amber-50/40"
        >
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-amber-100 transition-colors group-hover:bg-amber-200">
            <Package size={22} className="text-amber-600" />
          </div>
          <div>
            <div className="text-2xl font-bold text-zinc-900">{ingredientCount}</div>
            <div className="text-sm font-medium text-zinc-600">Surovin</div>
          </div>
          <div className="ml-auto text-xs font-semibold text-amber-600 opacity-0 transition-opacity group-hover:opacity-100">
            Zobrazit →
          </div>
        </Link>

        <Link
          to="/recepty"
          className="group flex items-center gap-4 rounded-2xl border border-zinc-200 bg-white p-5 transition-colors hover:border-amber-200 hover:bg-amber-50/40"
        >
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-amber-100 transition-colors group-hover:bg-amber-200">
            <UtensilsCrossed size={22} className="text-amber-600" />
          </div>
          <div>
            <div className="text-2xl font-bold text-zinc-900">{recipeCount}</div>
            <div className="text-sm font-medium text-zinc-600">Receptů</div>
          </div>
          <div className="ml-auto text-xs font-semibold text-amber-600 opacity-0 transition-opacity group-hover:opacity-100">
            Zobrazit →
          </div>
        </Link>
      </div>

      {isEmpty ? (
        <div className="flex flex-col items-center gap-4 rounded-2xl border border-dashed border-zinc-300 bg-white px-6 py-12 text-center">
          <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-amber-50">
            <UtensilsCrossed size={26} className="text-amber-500" />
          </div>
          <div>
            <div className="text-base font-semibold text-zinc-900">Vítej v GramApp!</div>
            <div className="mt-1 text-sm text-zinc-500">Začni přidáním první suroviny — stačí název, balení a cena.</div>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-2">
            <button
              type="button"
              className="flex items-center gap-2 rounded-xl bg-amber-500 px-4 py-2 text-sm font-semibold text-white hover:bg-amber-600"
              onClick={() => {
                setIngredientsOpen(true)
                ingNameRef.current?.focus()
              }}
            >
              <Plus size={15} />
              Přidat surovinu
            </button>
            <button
              type="button"
              className="flex items-center gap-2 rounded-xl border border-zinc-200 bg-white px-4 py-2 text-sm font-semibold text-zinc-700 hover:bg-zinc-50"
              onClick={() => {
                setRecipesOpen(true)
                recipeNameRef.current?.focus()
              }}
            >
              <Plus size={15} />
              Přidat recept
            </button>
          </div>
        </div>
      ) : (
        <>
          <div className="grid gap-4">
            {/* Poslední změny = vývoj ceny posledního receptu */}
            <div className="rounded-2xl border border-zinc-200 bg-white p-5">
              <div className="mb-3 flex items-center gap-2">
                <TrendingUp size={16} className="text-amber-500" />
                <div className="text-sm font-semibold text-zinc-900">Poslední změny cen</div>
                <div className="ml-auto flex items-center gap-2 text-xs font-semibold text-zinc-500">
                  <LineChart size={14} className="text-zinc-400" />
                  {lastRecipe ? (
                    <Link className="text-amber-600 hover:underline" to={`/recepty/${lastRecipe.id}`}>
                      {lastRecipe.name}
                    </Link>
                  ) : (
                    <span>—</span>
                  )}
                </div>
              </div>

              {(!lastRecipe || lastRecipe.items.length === 0) ? (
                <div className="text-sm text-zinc-500">
                  Přidej recept (a suroviny do receptu). Pak tu uvidíš, jak se mění celkový náklad v čase.
                </div>
              ) : (
                <LastRecipeCostMiniChart
                  recipeItems={lastRecipe.items}
                  ingredients={ingredientItems}
                  history={lastRecipeHistory}
                />
              )}
            </div>

            {/* Suroviny */}
            <div className="overflow-hidden rounded-2xl border border-zinc-200 bg-white">
              <button
                type="button"
                className="flex w-full items-center gap-3 px-5 py-4 text-left hover:bg-zinc-50/60"
                onClick={() => setIngredientsOpen((v) => !v)}
              >
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-amber-100">
                  <Package size={18} className="text-amber-600" />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="text-sm font-semibold text-zinc-900">Suroviny</div>
                  <div className="text-xs text-zinc-500">Rychlé přidání a přehled</div>
                </div>
                <div className="rounded-full bg-zinc-100 px-2 py-0.5 text-xs font-semibold text-zinc-600">
                  {ingredientCount}
                </div>
                <ChevronDown
                  size={18}
                  className={`text-zinc-400 transition-transform ${ingredientsOpen ? 'rotate-180' : ''}`}
                />
              </button>
              {ingredientsOpen && (
                <div className="border-t border-zinc-100 px-5 py-4">
                  <div className="flex flex-wrap gap-2">
                    <input
                      ref={ingNameRef}
                      value={newIngName}
                      onChange={(e) => setNewIngName(e.target.value)}
                      onKeyDown={(e) => { if (e.key === 'Enter') void (async () => {
                        if (!newIngName.trim() || addingIng) return
                        setAddingIng(true)
                        try {
                          const size = newIngSize === '' ? 1000 : newIngSize
                          const price = newIngPrice === '' ? 0 : newIngPrice
                          await createIngredient({
                            name: newIngName.trim(),
                            unit: newIngUnit,
                            packageSize: size,
                            packageUnit: newIngUnit,
                            currentPrice: price,
                          })
                          setNewIngName('')
                          setNewIngSize('')
                          setNewIngPrice('')
                          toast('Surovina přidána.')
                          ingNameRef.current?.focus()
                        } finally {
                          setAddingIng(false)
                        }
                      })() }}
                      placeholder="Název (Enter = přidat)"
                      className={`${inputCls} min-w-0 flex-1`}
                      style={{ minWidth: '180px' }}
                    />
                    <div className="flex gap-1.5">
                      <input
                        type="number"
                        min={0}
                        step={1}
                        value={newIngSize}
                        onChange={(e) => setNewIngSize(e.target.value === '' ? '' : Number(e.target.value))}
                        placeholder="1000"
                        className={`${inputCls} w-20`}
                        title="Velikost balení"
                      />
                      <select
                        value={newIngUnit}
                        onChange={(e) => setNewIngUnit(e.target.value as Unit)}
                        className="rounded-xl border border-zinc-200 bg-white px-2 py-2 text-sm outline-none ring-amber-400/30 transition focus:border-amber-400 focus:ring-4"
                      >
                        {UNITS.map((u) => <option key={u} value={u}>{u}</option>)}
                      </select>
                    </div>
                    <input
                      type="number"
                      min={0}
                      step={0.1}
                      value={newIngPrice}
                      onChange={(e) => setNewIngPrice(e.target.value === '' ? '' : Number(e.target.value))}
                      placeholder="Cena (Kč)"
                      className={`${inputCls} w-28`}
                      title="Cena za balení"
                    />
                    <button
                      type="button"
                      disabled={!newIngName.trim() || addingIng}
                      className="flex shrink-0 items-center gap-1.5 rounded-xl bg-amber-500 px-4 py-2 text-sm font-semibold text-white hover:bg-amber-600 disabled:opacity-40"
                      onClick={async () => {
                        if (!newIngName.trim() || addingIng) return
                        setAddingIng(true)
                        try {
                          const size = newIngSize === '' ? 1000 : newIngSize
                          const price = newIngPrice === '' ? 0 : newIngPrice
                          await createIngredient({
                            name: newIngName.trim(),
                            unit: newIngUnit,
                            packageSize: size,
                            packageUnit: newIngUnit,
                            currentPrice: price,
                          })
                          setNewIngName('')
                          setNewIngSize('')
                          setNewIngPrice('')
                          toast('Surovina přidána.')
                          ingNameRef.current?.focus()
                        } finally {
                          setAddingIng(false)
                        }
                      }}
                    >
                      <Plus size={14} />
                      {addingIng ? 'Přidávám…' : 'Přidat'}
                    </button>
                    <Link
                      to="/suroviny"
                      className="flex items-center gap-2 rounded-xl border border-zinc-200 bg-white px-4 py-2 text-sm font-semibold text-zinc-700 hover:bg-zinc-50"
                    >
                      Zobrazit seznam →
                    </Link>
                  </div>
                </div>
              )}
            </div>

            {/* Recepty */}
            <div className="overflow-hidden rounded-2xl border border-zinc-200 bg-white">
              <button
                type="button"
                className="flex w-full items-center gap-3 px-5 py-4 text-left hover:bg-zinc-50/60"
                onClick={() => setRecipesOpen((v) => !v)}
              >
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-amber-100">
                  <UtensilsCrossed size={18} className="text-amber-600" />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="text-sm font-semibold text-zinc-900">Recepty</div>
                  <div className="text-xs text-zinc-500">Rychlé založení receptu</div>
                </div>
                <div className="rounded-full bg-zinc-100 px-2 py-0.5 text-xs font-semibold text-zinc-600">
                  {recipeCount}
                </div>
                <ChevronDown
                  size={18}
                  className={`text-zinc-400 transition-transform ${recipesOpen ? 'rotate-180' : ''}`}
                />
              </button>
              {recipesOpen && (
                <div className="border-t border-zinc-100 px-5 py-4">
                  <div className="flex flex-wrap gap-2">
                    <input
                      ref={recipeNameRef}
                      value={newRecipeName}
                      onChange={(e) => setNewRecipeName(e.target.value)}
                      placeholder="Název receptu"
                      className={`${inputCls} min-w-0 flex-1`}
                      style={{ minWidth: '220px' }}
                      onKeyDown={(e) => {
                        if (e.key !== 'Enter') return
                        void (async () => {
                          if (!newRecipeName.trim() || addingRecipe) return
                          setAddingRecipe(true)
                          try {
                            const id = await createRecipe({
                              name: newRecipeName.trim(),
                              category: newRecipeCategory,
                              note: '',
                            })
                            setNewRecipeName('')
                            toast('Recept přidán.')
                            // necháme uživatele pokračovat na detail
                            window.location.href = `/recepty/${id}`
                          } finally {
                            setAddingRecipe(false)
                          }
                        })()
                      }}
                    />
                    <select
                      value={newRecipeCategory}
                      onChange={(e) => setNewRecipeCategory(e.target.value as IngredientCategory)}
                      className="rounded-xl border border-zinc-200 bg-white px-3 py-2 text-sm outline-none ring-amber-400/30 transition focus:border-amber-400 focus:ring-4"
                      title="Kategorie"
                    >
                      {CATEGORIES.map((c) => (
                        <option key={c} value={c}>
                          {categoryLabels[c]}
                        </option>
                      ))}
                    </select>
                    <button
                      type="button"
                      disabled={!newRecipeName.trim() || addingRecipe}
                      className="flex shrink-0 items-center gap-1.5 rounded-xl bg-amber-500 px-4 py-2 text-sm font-semibold text-white hover:bg-amber-600 disabled:opacity-40"
                      onClick={async () => {
                        if (!newRecipeName.trim() || addingRecipe) return
                        setAddingRecipe(true)
                        try {
                          const id = await createRecipe({
                            name: newRecipeName.trim(),
                            category: newRecipeCategory,
                            note: '',
                          })
                          setNewRecipeName('')
                          toast('Recept přidán.')
                          window.location.href = `/recepty/${id}`
                        } finally {
                          setAddingRecipe(false)
                        }
                      }}
                    >
                      <Plus size={14} />
                      {addingRecipe ? 'Přidávám…' : 'Vytvořit'}
                    </button>
                    <Link
                      to="/recepty"
                      className="flex items-center gap-2 rounded-xl border border-zinc-200 bg-white px-4 py-2 text-sm font-semibold text-zinc-700 hover:bg-zinc-50"
                    >
                      Zobrazit seznam →
                    </Link>
                    <div className={`ml-auto hidden items-center rounded-full px-2 py-0.5 text-xs font-semibold sm:inline-flex ${categoryColors[newRecipeCategory]}`}>
                      {categoryLabels[newRecipeCategory]}
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        </>
      )}
    </div>
  )
}

function isoDay(iso: string) {
  return new Date(iso).toISOString().slice(0, 10)
}

function formatDayCs(isoDayStr: string) {
  const [y, m, d] = isoDayStr.split('-').map(Number)
  return new Date(y, (m ?? 1) - 1, d ?? 1).toLocaleDateString('cs-CZ')
}

function LastRecipeCostMiniChart(props: {
  recipeItems: RecipeIngredient[]
  ingredients: Ingredient[]
  history: PriceHistory[]
}) {
  const ingredientsById = useMemo(() => {
    const m = new Map<number, Ingredient>()
    for (const i of props.ingredients) if (i.id != null) m.set(i.id, i)
    return m
  }, [props.ingredients])

  const points = useMemo(() => {
    const byIng = new Map<number, PriceHistory[]>()
    for (const h of props.history) {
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
    daysSet.add(isoDay(new Date().toISOString()))
    const days = [...daysSet.values()].sort()

    const getLatestAtDay = (ingredientId: number, day: string) => {
      const arr = byIng.get(ingredientId)
      if (!arr || arr.length === 0) return null
      const dayEnd = `${day}T23:59:59.999Z`
      let best: PriceHistory | null = null
      for (const h of arr) {
        if (h.recordedAt <= dayEnd) best = h
        else break
      }
      return best
    }

    return days.map((day) => {
      let total = 0
      for (const it of props.recipeItems) {
        const ing = ingredientsById.get(it.ingredientId)
        if (!ing) continue
        const at = getLatestAtDay(it.ingredientId, day)
        const cost = calcRecipeRowCostCzk({
          ingredientPrice: at?.price ?? ing.currentPrice,
          ingredientPackageSize: at?.packageSize ?? ing.packageSize,
          ingredientPackageUnit: at?.packageUnit ?? ing.packageUnit,
          amount: it.amount,
          unit: it.unit,
        })
        if (cost != null) total += cost
      }
      return { date: day, total }
    })
  }, [ingredientsById, props.history, props.recipeItems])

  if (points.length < 2) {
    return <div className="text-sm text-zinc-500">Zatím málo záznamů pro graf (min. 2 změny cen).</div>
  }

  return (
    <div className="h-44 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <RLineChart data={points}>
          <CartesianGrid strokeDasharray="3 3" stroke="#e4e4e7" />
          <XAxis
            dataKey="date"
            tickFormatter={(d) => formatDayCs(String(d))}
            minTickGap={24}
            stroke="#71717a"
            fontSize={12}
          />
          <YAxis
            tickFormatter={(v) => `${Math.round(Number(v))} Kč`}
            stroke="#71717a"
            fontSize={12}
            width={56}
          />
          <Tooltip
            formatter={(v) => formatCurrencyCzk(Number(v))}
            labelFormatter={(d) => formatDayCs(String(d))}
            contentStyle={{ borderRadius: 12, border: '1px solid #e4e4e7' }}
          />
          <Line type="monotone" dataKey="total" stroke="#f59e0b" strokeWidth={2} dot={false} />
        </RLineChart>
      </ResponsiveContainer>
    </div>
  )
}
