import { Clock, Plus, Trash2 } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { PageLoader } from '../components/common/Spinner'
import { IngredientForm } from '../components/ingredients/IngredientForm'
import { PriceHistoryChart } from '../components/ingredients/PriceHistoryChart'
import type { PriceHistory, Unit } from '../db/models'
import { formatCurrencyCzk, safeRound } from '../db/models'
import { deletePriceHistory } from '../db/repositories'
import { useIngredientStore } from '../stores/ingredientStore'
import { useToastStore } from '../stores/toastStore'

const unitOptions: Unit[] = ['g', 'kg', 'ml', 'l', 'ks']

const inputCls =
  'w-full rounded-xl border border-zinc-200 px-3 py-2 text-sm outline-none ring-amber-400/30 transition focus:border-amber-400 focus:ring-4'

export function IngredientDetailPage() {
  const params = useParams()
  const navigate = useNavigate()
  const id = Number(params.id)
  const { getById, update, remove, loadPriceHistory, addPrice } = useIngredientStore()
  const toast = useToastStore((s) => s.show)

  const [loading, setLoading] = useState(true)
  const [ingredientName, setIngredientName] = useState<string>('')
  const [ingredient, setIngredient] = useState<Awaited<ReturnType<typeof getById>>>(undefined)
  const [history, setHistory] = useState<PriceHistory[]>([])

  const [price, setPrice] = useState<number>(0)
  const [packageSize, setPackageSize] = useState<number>(0)
  const [packageUnit, setPackageUnit] = useState<Unit>('g')
  const [shop, setShop] = useState<string>('')
  const [addingPrice, setAddingPrice] = useState(false)
  const canAddPrice = price > 0 && packageSize > 0

  useEffect(() => {
    let alive = true
    ;(async () => {
      if (!Number.isFinite(id)) { navigate('/suroviny', { replace: true }); return }
      setLoading(true)
      const [ing, hist] = await Promise.all([getById(id), loadPriceHistory(id)])
      if (!alive) return
      setIngredient(ing)
      setHistory(hist)
      setIngredientName(ing?.name ?? '')
      if (ing) {
        setPrice(ing.currentPrice ?? 0)
        setPackageSize(ing.packageSize ?? 0)
        setPackageUnit(ing.packageUnit ?? 'g')
      }
      setLoading(false)
    })()
    return () => { alive = false }
  }, [getById, id, loadPriceHistory, navigate])

  if (loading) return <PageLoader />

  if (!ingredient) {
    return (
      <div className="grid gap-3">
        <div className="rounded-2xl border border-zinc-200 bg-white p-4 text-sm text-zinc-700">Surovina nenalezena.</div>
        <Link className="text-sm font-medium text-amber-600 hover:underline" to="/suroviny">← Zpět na seznam</Link>
      </div>
    )
  }

  return (
    <div className="grid gap-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="min-w-0">
          <h1 className="truncate text-lg font-bold text-zinc-900">{ingredientName || 'Detail suroviny'}</h1>
          <p className="text-sm text-zinc-500">Editace vlastností a cenová historie.</p>
        </div>
        <button
          type="button"
          className="flex items-center gap-2 rounded-xl border border-red-200 bg-white px-4 py-2 text-sm font-semibold text-red-600 hover:bg-red-50"
          onClick={async () => {
            if (!confirm('Opravdu chceš smazat tuto surovinu?')) return
            await remove(id)
            navigate('/suroviny')
          }}
        >
          <Trash2 size={14} />
          Smazat
        </button>
      </div>

      <IngredientForm
        title="Upravit surovinu"
        submitLabel="Uložit změny"
        initial={ingredient}
        onSubmit={async (input) => {
          await update(id, input)
          setIngredientName(input.name)
          const hist = await loadPriceHistory(id)
          setHistory(hist)
          toast('Surovina uložena.')
        }}
      />

      <div className="rounded-2xl border border-zinc-200 bg-white p-5">
        <div className="mb-4 flex items-center gap-2">
          <Plus size={16} className="text-amber-500" />
          <span className="text-sm font-semibold text-zinc-900">Zaznamenat novou cenu</span>
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <label className="col-span-2 grid gap-1.5">
            <span className="text-xs font-semibold uppercase tracking-wide text-zinc-500">Cena za balení (Kč)</span>
            <input
              type="number" min={0} step={0.1} value={price}
              onChange={(e) => setPrice(Number(e.target.value))}
              className={inputCls}
            />
          </label>

          <label className="grid gap-1.5">
            <span className="text-xs font-semibold uppercase tracking-wide text-zinc-500">Velikost balení</span>
            <input
              type="number" min={0} step={1} value={packageSize}
              onChange={(e) => setPackageSize(Number(e.target.value))}
              className={inputCls}
            />
          </label>

          <label className="grid gap-1.5">
            <span className="text-xs font-semibold uppercase tracking-wide text-zinc-500">Jednotka</span>
            <select
              value={packageUnit} onChange={(e) => setPackageUnit(e.target.value as Unit)}
              className="rounded-xl border border-zinc-200 bg-white px-3 py-2 text-sm outline-none ring-amber-400/30 transition focus:border-amber-400 focus:ring-4"
            >
              {unitOptions.map((u) => <option key={u} value={u}>{u}</option>)}
            </select>
          </label>

          <label className="col-span-2 grid gap-1.5 sm:col-span-4">
            <span className="text-xs font-semibold uppercase tracking-wide text-zinc-500">Obchod (volitelně)</span>
            <input
              value={shop} onChange={(e) => setShop(e.target.value)}
              className={inputCls} placeholder="např. Makro, Lidl…"
            />
          </label>
        </div>
        <div className="mt-4 flex justify-end">
          <button
            type="button"
            disabled={!canAddPrice || addingPrice}
            className="flex items-center gap-2 rounded-xl bg-amber-500 px-5 py-2 text-sm font-semibold text-white hover:bg-amber-600 disabled:opacity-50"
            onClick={async () => {
              setAddingPrice(true)
              try {
                await addPrice({ ingredientId: id, price, packageSize, packageUnit, shop: shop.trim() || undefined })
                const hist = await loadPriceHistory(id)
                setHistory(hist)
                setShop('')
                toast('Cena uložena do historie.')
              } finally {
                setAddingPrice(false)
              }
            }}
          >
            <Plus size={14} />
            {addingPrice ? 'Ukládám…' : 'Uložit cenu'}
          </button>
        </div>
      </div>

      <PriceHistoryChart history={history} />

      <div className="overflow-hidden rounded-2xl border border-zinc-200 bg-white">
        <div className="flex items-center gap-2 border-b border-zinc-100 px-5 py-4">
          <Clock size={15} className="text-amber-500" />
          <span className="text-sm font-semibold text-zinc-900">Historie cen</span>
          <span className="ml-auto rounded-full bg-zinc-100 px-2 py-0.5 text-xs font-semibold text-zinc-600">
            {history.length}
          </span>
        </div>
        <div className="divide-y divide-zinc-50">
          {history.length === 0 ? (
            <div className="px-5 py-6 text-sm text-zinc-500">Zatím žádné záznamy.</div>
          ) : (
            history.map((h) => (
              <div key={h.id} className="flex items-center gap-3 px-5 py-3">
                <div className="min-w-0 flex-1">
                  <div className="font-semibold text-zinc-900">{formatCurrencyCzk(h.price)}</div>
                  <div className="text-xs text-zinc-400">
                    {safeRound(h.packageSize, 2)} {h.packageUnit}
                    {h.shop ? ` · ${h.shop}` : ''}
                  </div>
                </div>
                <div className="shrink-0 text-xs text-zinc-400">
                  {new Date(h.recordedAt).toLocaleDateString('cs-CZ')}
                </div>
                <button
                  type="button"
                  className="ml-1 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-zinc-300 hover:bg-red-50 hover:text-red-500"
                  onClick={async () => {
                    if (!h.id || !confirm('Smazat záznam?')) return
                    await deletePriceHistory(h.id)
                    const hist = await loadPriceHistory(id)
                    setHistory(hist)
                  }}
                >
                  <Trash2 size={13} />
                </button>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  )
}
