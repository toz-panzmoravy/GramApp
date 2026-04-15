import { Package, Plus } from 'lucide-react'
import { useEffect, useMemo, useRef, useState } from 'react'
import { SearchInput } from '../components/common/SearchInput'
import { IngredientList } from '../components/ingredients/IngredientList'
import type { Unit } from '../db/models'
import { useIngredientStore } from '../stores/ingredientStore'
import { useToastStore } from '../stores/toastStore'

const UNITS: Unit[] = ['g', 'kg', 'ml', 'l', 'ks']

const inputCls =
  'rounded-xl border border-zinc-200 bg-white px-3 py-2 text-sm outline-none ring-amber-400/30 transition focus:border-amber-400 focus:ring-4 placeholder:text-zinc-400'

export function IngredientsPage() {
  const { items, loading, error, load, create, update, addPrice, remove } = useIngredientStore()
  const toast = useToastStore((s) => s.show)
  const [q, setQ] = useState('')

  // Quick-add fields
  const [newName, setNewName] = useState('')
  const [newManufacturer, setNewManufacturer] = useState('')
  const [newSize, setNewSize] = useState<number | ''>('')
  const [newUnit, setNewUnit] = useState<Unit>('g')
  const [newPrice, setNewPrice] = useState<number | ''>('')
  const [adding, setAdding] = useState(false)
  const nameRef = useRef<HTMLInputElement>(null)

  useEffect(() => { void load() }, [load])

  const canAdd = newName.trim().length > 0

  const handleAdd = async () => {
    if (!canAdd || adding) return
    setAdding(true)
    try {
      const size = newSize === '' ? 1000 : newSize
      const price = newPrice === '' ? 0 : newPrice
      await create({
        name: newName.trim(),
        manufacturer: newManufacturer.trim() || undefined,
        unit: newUnit,
        packageSize: size,
        packageUnit: newUnit,
        currentPrice: price,
      })
      setNewName('')
      setNewManufacturer('')
      setNewSize('')
      setNewPrice('')
      toast('Surovina přidána.')
      nameRef.current?.focus()
    } finally {
      setAdding(false)
    }
  }

  const filtered = useMemo(() => {
    const query = q.trim().toLowerCase()
    if (!query) return items
    return items.filter((i) => i.name.toLowerCase().includes(query))
  }, [items, q])

  return (
    <div className="grid gap-4">
      <div className="flex items-center justify-between gap-3">
        <div>
          <h1 className="text-lg font-bold text-zinc-900">Suroviny</h1>
          <p className="text-sm text-zinc-500">Rychle přidávej, inline edituj, historii otevři šipkou.</p>
        </div>
        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-amber-100">
          <Package size={18} className="text-amber-600" />
        </div>
      </div>

      {/* Rychlé přidání */}
      <div className="rounded-2xl border border-zinc-200 bg-white p-3">
        <div className="mb-2 flex items-center gap-1.5">
          <Plus size={13} className="text-amber-500" />
          <span className="text-xs font-semibold uppercase tracking-wide text-zinc-500">
            Rychlé přidání
          </span>
        </div>
        <div className="flex flex-wrap gap-2">
          <input
            ref={nameRef}
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
            onKeyDown={(e) => { if (e.key === 'Enter') void handleAdd() }}
            placeholder="Název suroviny (Enter = přidat)"
            className={`${inputCls} min-w-0 flex-1`}
            style={{ minWidth: '160px' }}
            autoFocus
          />
          <input
            value={newManufacturer}
            onChange={(e) => setNewManufacturer(e.target.value)}
            onKeyDown={(e) => { if (e.key === 'Enter') void handleAdd() }}
            placeholder="Výrobce (vol.)"
            className={`${inputCls} w-36`}
            title="Výrobce / značka (volitelně)"
          />
          <div className="flex gap-1.5">
            <input
              type="number"
              min={0}
              step={1}
              value={newSize}
              onChange={(e) => setNewSize(e.target.value === '' ? '' : Number(e.target.value))}
              onKeyDown={(e) => { if (e.key === 'Enter') void handleAdd() }}
              placeholder="1000"
              className={`${inputCls} w-20`}
              title="Velikost balení"
            />
            <select
              value={newUnit}
              onChange={(e) => setNewUnit(e.target.value as Unit)}
              className="rounded-xl border border-zinc-200 bg-white px-2 py-2 text-sm outline-none ring-amber-400/30 transition focus:border-amber-400 focus:ring-4"
            >
              {UNITS.map((u) => <option key={u} value={u}>{u}</option>)}
            </select>
          </div>
          <input
            type="number"
            min={0}
            step={0.1}
            value={newPrice}
            onChange={(e) => setNewPrice(e.target.value === '' ? '' : Number(e.target.value))}
            onKeyDown={(e) => { if (e.key === 'Enter') void handleAdd() }}
            placeholder="Cena (Kč)"
            className={`${inputCls} w-28`}
            title="Cena za balení"
          />
          <button
            type="button"
            disabled={!canAdd || adding}
            onClick={handleAdd}
            className="flex shrink-0 items-center gap-1.5 rounded-xl bg-amber-500 px-4 py-2 text-sm font-semibold text-white shadow-sm hover:bg-amber-600 disabled:opacity-40"
          >
            <Plus size={14} />
            {adding ? 'Přidávám…' : 'Přidat'}
          </button>
        </div>
        <div className="mt-1.5 text-[11px] text-zinc-400">
          Povinné: název. Volitelné: balení (výchozí 1000), jednotka, cena. Podrobnosti lze upravit přes ✏️.
        </div>
      </div>

      <div className="grid gap-3">
        {items.length > 0 && (
          <SearchInput value={q} onChange={setQ} placeholder="Hledat surovinu…" />
        )}
        {error && (
          <div className="rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">{error}</div>
        )}
        {loading ? (
          <div className="rounded-2xl border border-zinc-200 bg-white p-8 text-center text-sm text-zinc-400">
            Načítám…
          </div>
        ) : items.length === 0 ? (
          <div className="flex flex-col items-center gap-3 rounded-2xl border border-dashed border-zinc-300 bg-white px-6 py-10 text-center">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-amber-50">
              <Package size={22} className="text-amber-500" />
            </div>
            <div>
              <div className="font-semibold text-zinc-800">Žádné suroviny</div>
              <div className="mt-0.5 text-sm text-zinc-500">
                Zadej název výše a stiskni Enter nebo klikni Přidat.
              </div>
            </div>
          </div>
        ) : (
          <IngredientList
            items={filtered}
            onUpdate={async (id, draft) => {
              await update(id, {
                name: draft.name,
                packageSize: draft.packageSize,
                packageUnit: draft.packageUnit,
              })
            }}
            onAddPrice={async (params) => {
              await addPrice(params)
            }}
            onDelete={async (id, name) => {
              await remove(id)
              toast(`„${name}" smazána.`, 'info')
            }}
          />
        )}
      </div>
    </div>
  )
}
