import { useMemo, useState } from 'react'
import type { Ingredient, Unit } from '../../db/models'

const unitOptions: Unit[] = ['g', 'kg', 'ml', 'l', 'ks']

type BaseIngredientInput = Omit<Ingredient, 'id' | 'createdAt' | 'updatedAt'>

type Props = {
  title: string
  submitLabel: string
  initial?: Partial<BaseIngredientInput>
  onSubmit: (input: BaseIngredientInput) => Promise<void> | void
  onCancel?: () => void
}

const inputCls =
  'w-full rounded-xl border border-zinc-200 px-3 py-2 text-sm outline-none ring-amber-400/30 transition focus:border-amber-400 focus:ring-4'

export function IngredientForm({ title, submitLabel, initial, onSubmit, onCancel }: Props) {
  const defaults: BaseIngredientInput = useMemo(
    () => ({
      name: initial?.name ?? '',
      manufacturer: initial?.manufacturer ?? '',
      unit: initial?.unit ?? 'g',
      packageSize: initial?.packageSize ?? 1000,
      packageUnit: initial?.packageUnit ?? 'g',
      currentPrice: initial?.currentPrice ?? 0,
      note: initial?.note ?? '',
    }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [],
  )

  const [name, setName] = useState(defaults.name)
  const [manufacturer, setManufacturer] = useState<string>(defaults.manufacturer ?? '')
  const [unit, setUnit] = useState<Unit>(defaults.unit)
  const [packageSize, setPackageSize] = useState<number>(defaults.packageSize)
  const [packageUnit, setPackageUnit] = useState<Unit>(defaults.packageUnit)
  const [currentPrice, setCurrentPrice] = useState<number>(defaults.currentPrice)
  const [note, setNote] = useState<string>(defaults.note ?? '')
  const [busy, setBusy] = useState(false)
  const canSubmit = name.trim().length > 0 && packageSize > 0

  return (
    <form
      className="rounded-2xl border border-zinc-200 bg-white p-5"
      onSubmit={async (e) => {
        e.preventDefault()
        if (!canSubmit || busy) return
        setBusy(true)
        try {
          await onSubmit({
            name: name.trim(),
            manufacturer: manufacturer.trim() || undefined,
            unit,
            packageSize,
            packageUnit,
            currentPrice,
            note: note.trim() || undefined,
          })
        } finally {
          setBusy(false)
        }
      }}
    >
      <div className="mb-4 flex items-center justify-between gap-3">
        <div className="text-sm font-semibold text-zinc-900">{title}</div>
        {onCancel && (
          <button
            type="button"
            className="rounded-lg px-2 py-1 text-sm text-zinc-500 hover:bg-zinc-100 hover:text-zinc-700"
            onClick={onCancel}
          >
            Zrušit
          </button>
        )}
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <label className="grid gap-1.5 sm:col-span-2">
          <span className="text-xs font-semibold uppercase tracking-wide text-zinc-500">Název</span>
          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            className={inputCls}
            placeholder="např. Cukr krupice"
            autoFocus
          />
        </label>

        <label className="grid gap-1.5 sm:col-span-2">
          <span className="text-xs font-semibold uppercase tracking-wide text-zinc-500">Výrobce / značka (volitelně)</span>
          <input
            value={manufacturer}
            onChange={(e) => setManufacturer(e.target.value)}
            className={inputCls}
            placeholder="např. Miil, Dr.Oetker…"
          />
        </label>

        <label className="grid gap-1.5">
          <span className="text-xs font-semibold uppercase tracking-wide text-zinc-500">Velikost balení</span>
          <div className="flex gap-2">
            <input
              type="number"
              min={0}
              step={1}
              value={packageSize}
              onChange={(e) => setPackageSize(Number(e.target.value))}
              className={inputCls}
            />
            <select
              value={packageUnit}
              onChange={(e) => setPackageUnit(e.target.value as Unit)}
              className="w-20 shrink-0 rounded-xl border border-zinc-200 bg-white px-2 py-2 text-sm outline-none ring-amber-400/30 transition focus:border-amber-400 focus:ring-4"
            >
              {unitOptions.map((u) => (
                <option key={u} value={u}>{u}</option>
              ))}
            </select>
          </div>
        </label>

        <label className="grid gap-1.5">
          <span className="text-xs font-semibold uppercase tracking-wide text-zinc-500">Cena za balení (Kč)</span>
          <input
            type="number"
            min={0}
            step={0.1}
            value={currentPrice}
            onChange={(e) => setCurrentPrice(Number(e.target.value))}
            className={inputCls}
          />
        </label>

        <label className="grid gap-1.5">
          <span className="text-xs font-semibold uppercase tracking-wide text-zinc-500">Preferovaná jednotka</span>
          <select
            value={unit}
            onChange={(e) => setUnit(e.target.value as Unit)}
            className="rounded-xl border border-zinc-200 bg-white px-3 py-2 text-sm outline-none ring-amber-400/30 transition focus:border-amber-400 focus:ring-4"
          >
            {unitOptions.map((u) => (
              <option key={u} value={u}>{u}</option>
            ))}
          </select>
        </label>

        <label className="grid gap-1.5 sm:col-span-2">
          <span className="text-xs font-semibold uppercase tracking-wide text-zinc-500">Poznámka (volitelně)</span>
          <textarea
            value={note}
            onChange={(e) => setNote(e.target.value)}
            rows={2}
            className={inputCls}
            placeholder="např. bio, bezlepková…"
          />
        </label>
      </div>

      <div className="mt-5 flex items-center justify-end gap-2">
        {onCancel && (
          <button
            type="button"
            className="rounded-xl px-4 py-2 text-sm font-semibold text-zinc-600 hover:bg-zinc-100"
            onClick={onCancel}
          >
            Zrušit
          </button>
        )}
        <button
          disabled={!canSubmit || busy}
          className="rounded-xl bg-amber-500 px-5 py-2 text-sm font-semibold text-white shadow-sm hover:bg-amber-600 disabled:opacity-50"
          type="submit"
        >
          {busy ? 'Ukládám…' : submitLabel}
        </button>
      </div>
    </form>
  )
}
