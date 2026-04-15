import { Check, Clock, Pencil, Trash2, X } from 'lucide-react'
import { useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import type { Ingredient, Unit } from '../../db/models'
import { calcUnitPriceCzk, formatCurrencyCzk, safeRound, toBaseAmount } from '../../db/models'
import { useToastStore } from '../../stores/toastStore'

const UNITS: Unit[] = ['g', 'kg', 'ml', 'l', 'ks']

function extractRohlikUrl(note?: string): string | null {
  if (!note) return null
  const m = note.match(/https?:\/\/(?:www\.)?rohlik\.cz\/\S+/i)
  return m?.[0] ?? null
}

function stripUrlFromNote(note: string, url: string) {
  // note is usually "url · something · something"
  return note
    .replace(url, '')
    .replace(/\s*·\s*·\s*/g, ' · ')
    .replace(/^\s*·\s*/g, '')
    .replace(/\s*·\s*$/g, '')
    .trim()
}

type RowDraft = {
  name: string
  packageSize: number
  packageUnit: Unit
}

type Props = {
  items: Ingredient[]
  onUpdate: (id: number, draft: RowDraft) => Promise<void>
  onAddPrice: (params: { ingredientId: number; price: number; packageSize: number; packageUnit: Unit }) => Promise<void>
  onDelete: (id: number, name: string) => Promise<void>
}

function EditRow({
  item,
  onSave,
  onCancel,
}: {
  item: Ingredient
  onSave: (draft: RowDraft) => Promise<void>
  onCancel: () => void
}) {
  const [name, setName] = useState(item.name)
  const [packageSize, setPackageSize] = useState(item.packageSize)
  const [packageUnit, setPackageUnit] = useState<Unit>(item.packageUnit)
  const [saving, setSaving] = useState(false)

  const canSave = name.trim().length > 0 && packageSize > 0

  const handleSave = async () => {
    if (!canSave || saving) return
    setSaving(true)
    try {
      await onSave({ name: name.trim(), packageSize, packageUnit })
    } finally {
      setSaving(false)
    }
  }

  const inputCls =
    'w-full rounded-lg border border-amber-300 bg-amber-50/60 px-2 py-1.5 text-sm outline-none focus:border-amber-500 focus:ring-2 focus:ring-amber-200'

  return (
    <tr className="border-t border-zinc-100 bg-amber-50/30">
      <td className="px-3 py-2">
        <input
          value={name}
          onChange={(e) => setName(e.target.value)}
          onKeyDown={(e) => { if (e.key === 'Enter') void handleSave(); if (e.key === 'Escape') onCancel() }}
          className={inputCls}
          autoFocus
        />
      </td>
      <td className="hidden px-3 py-2 sm:table-cell">
        <div className="flex gap-1.5">
          <input
            type="number"
            min={0}
            step={1}
            value={packageSize}
            onChange={(e) => setPackageSize(Number(e.target.value))}
            onKeyDown={(e) => { if (e.key === 'Enter') void handleSave() }}
            className={`${inputCls} w-20`}
          />
          <select
            value={packageUnit}
            onChange={(e) => setPackageUnit(e.target.value as Unit)}
            className="rounded-lg border border-amber-300 bg-amber-50/60 px-1.5 py-1.5 text-sm outline-none focus:border-amber-500"
          >
            {UNITS.map((u) => <option key={u} value={u}>{u}</option>)}
          </select>
        </div>
      </td>
      <td className="px-3 py-2 font-medium text-zinc-900">
        {item.currentPrice > 0 ? formatCurrencyCzk(item.currentPrice) : '—'}
      </td>
      <td className="hidden px-3 py-2 lg:table-cell text-xs text-zinc-400">auto</td>
      <td className="px-2 py-2">
        <div className="flex items-center justify-end gap-1">
          <button
            type="button"
            title="Uložit (Enter)"
            disabled={!canSave || saving}
            onClick={handleSave}
            className="flex h-7 w-7 items-center justify-center rounded-lg bg-amber-500 text-white hover:bg-amber-600 disabled:opacity-40"
          >
            <Check size={13} />
          </button>
          <button
            type="button"
            title="Zrušit (Esc)"
            onClick={onCancel}
            className="flex h-7 w-7 items-center justify-center rounded-lg border border-zinc-200 text-zinc-500 hover:bg-zinc-100"
          >
            <X size={13} />
          </button>
        </div>
      </td>
    </tr>
  )
}

function NormalRow({
  item,
  onEdit,
  onDelete,
  onHistoryOrQuickUpdate,
}: {
  item: Ingredient
  onEdit: () => void
  onDelete: () => void
  onHistoryOrQuickUpdate: () => void
}) {
  const { unitPrice, baseUnit } = calcUnitPriceCzk({
    packageSize: item.packageSize,
    packageUnit: item.packageUnit,
    price: item.currentPrice,
  })
  const unitPriceLabel =
    unitPrice > 0
      ? `${safeRound(unitPrice, unitPrice < 0.01 ? 5 : unitPrice < 1 ? 3 : 2)} Kč/${baseUnit}`
      : '—'

  const { amount: baseSize, baseUnit: sizeBaseUnit } = toBaseAmount(item.packageSize, item.packageUnit)
  const pkgLabel = `${safeRound(baseSize, 2)} ${sizeBaseUnit}`

  const rohlikUrl = extractRohlikUrl(item.note)
  const noteText = item.note && rohlikUrl ? stripUrlFromNote(item.note, rohlikUrl) : item.note

  return (
    <tr className="group border-t border-zinc-100 transition-colors hover:bg-zinc-50/80">
      <td className="px-4 py-2.5">
        <div className="flex min-w-0 items-center gap-2">
          <span className="min-w-0 truncate font-semibold text-zinc-900">{item.name}</span>
          {rohlikUrl && (
            <a
              href={rohlikUrl}
              target="_blank"
              rel="noreferrer"
              className="shrink-0 rounded-full bg-amber-100 px-2 py-0.5 text-[11px] font-semibold text-amber-700 hover:bg-amber-200"
              title="Otevřít na Rohlík.cz"
            >
              Rohlík
            </a>
          )}
        </div>
        {noteText && (
          <div className="truncate text-xs text-zinc-400">{noteText}</div>
        )}
      </td>
      <td className="hidden px-4 py-2.5 text-zinc-600 sm:table-cell">{pkgLabel}</td>
      <td className="px-4 py-2.5 font-medium text-zinc-900">
        {item.currentPrice > 0 ? formatCurrencyCzk(item.currentPrice) : '—'}
      </td>
      <td className="hidden px-4 py-2.5 text-zinc-400 lg:table-cell text-xs">{unitPriceLabel}</td>
      <td className="px-2 py-2.5">
        <div className="flex items-center justify-end gap-1 opacity-0 transition-opacity group-hover:opacity-100 group-focus-within:opacity-100">
          <button
            type="button"
            title="Upravit"
            onClick={onEdit}
            className="flex h-7 w-7 items-center justify-center rounded-lg text-zinc-400 hover:bg-amber-100 hover:text-amber-600"
          >
            <Pencil size={13} />
          </button>
          <button
            type="button"
            title="Aktualizovat cenu / historie"
            onClick={onHistoryOrQuickUpdate}
            className="flex h-7 w-7 items-center justify-center rounded-lg text-zinc-400 hover:bg-zinc-100 hover:text-zinc-700"
          >
            <Clock size={13} />
          </button>
          <button
            type="button"
            title="Smazat"
            onClick={onDelete}
            className="flex h-7 w-7 items-center justify-center rounded-lg text-zinc-400 hover:bg-red-50 hover:text-red-500"
          >
            <Trash2 size={13} />
          </button>
        </div>
      </td>
    </tr>
  )
}

export function IngredientList({ items, onUpdate, onAddPrice, onDelete }: Props) {
  const navigate = useNavigate()
  const toast = useToastStore((s) => s.show)
  const [editingId, setEditingId] = useState<number | null>(null)
  const tableRef = useRef<HTMLTableElement>(null)

  if (items.length === 0) {
    return (
      <div className="rounded-2xl border border-dashed border-zinc-300 bg-white px-6 py-10 text-center text-sm text-zinc-500">
        Žádné výsledky.
      </div>
    )
  }

  return (
    <div className="overflow-hidden rounded-2xl border border-zinc-200 bg-white">
      <table ref={tableRef} className="w-full text-left text-sm">
        <thead className="border-b border-zinc-100 bg-zinc-50/80 text-xs font-semibold uppercase tracking-wide text-zinc-500">
          <tr>
            <th className="px-4 py-2.5">Název</th>
            <th className="hidden px-4 py-2.5 sm:table-cell">Balení</th>
            <th className="px-4 py-2.5">Cena / bal.</th>
            <th className="hidden px-4 py-2.5 lg:table-cell">Cena / jedn.</th>
            <th className="w-28 px-2 py-2.5" />
          </tr>
        </thead>
        <tbody>
          {items.map((item) =>
            editingId === item.id ? (
              <EditRow
                key={item.id}
                item={item}
                onCancel={() => setEditingId(null)}
                onSave={async (draft) => {
                  await onUpdate(item.id!, draft)
                  setEditingId(null)
                  toast('Surovina uložena.')
                }}
              />
            ) : (
              <NormalRow
                key={item.id}
                item={item}
                onEdit={() => setEditingId(item.id ?? null)}
                onHistoryOrQuickUpdate={async () => {
                  const raw = prompt('Nová cena za balení (Kč)', String(item.currentPrice ?? 0))
                  if (raw == null) return
                  const next = Number(raw.replace(',', '.'))
                  if (!Number.isFinite(next) || next <= 0) {
                    toast('Zadej prosím kladné číslo.', 'error')
                    return
                  }
                  await onAddPrice({
                    ingredientId: item.id!,
                    price: next,
                    packageSize: item.packageSize,
                    packageUnit: item.packageUnit,
                  })
                  toast('Cena uložena do historie.')
                  // Pro detailní historii
                  const go = confirm('Otevřít historii cen?')
                  if (go) navigate(`/suroviny/${item.id}`)
                }}
                onDelete={async () => {
                  if (!confirm(`Smazat „${item.name}"?`)) return
                  await onDelete(item.id!, item.name)
                }}
              />
            ),
          )}
        </tbody>
      </table>
    </div>
  )
}
