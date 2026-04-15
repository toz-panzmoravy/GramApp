import { useMemo, useState } from 'react'
import type { IngredientCategory, Recipe } from '../../db/models'
import { categoryLabels } from '../../lib/categories'

const categories: IngredientCategory[] = ['dort', 'zakusek', 'cukrovi', 'jine']

type BaseRecipeInput = Omit<Recipe, 'id' | 'createdAt' | 'updatedAt'>

type Props = {
  title: string
  submitLabel: string
  initial?: Partial<BaseRecipeInput>
  onSubmit: (input: BaseRecipeInput) => Promise<void> | void
  onCancel?: () => void
}

const inputCls =
  'w-full rounded-xl border border-zinc-200 px-3 py-2 text-sm outline-none ring-amber-400/30 transition focus:border-amber-400 focus:ring-4'

export function RecipeForm({ title, submitLabel, initial, onSubmit, onCancel }: Props) {
  const defaults: BaseRecipeInput = useMemo(
    () => ({
      name: initial?.name ?? '',
      category: initial?.category ?? 'jine',
      note: initial?.note ?? '',
      servings: initial?.servings,
    }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [],
  )

  const [name, setName] = useState(defaults.name)
  const [category, setCategory] = useState<IngredientCategory>(defaults.category)
  const [note, setNote] = useState(defaults.note ?? '')
  const [servings, setServings] = useState<number | ''>(defaults.servings ?? '')
  const [busy, setBusy] = useState(false)
  const canSubmit = name.trim().length > 0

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
            category,
            note: note.trim() || undefined,
            servings: servings === '' ? undefined : servings,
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
          <span className="text-xs font-semibold uppercase tracking-wide text-zinc-500">Název receptu</span>
          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            className={inputCls}
            placeholder="např. Čokoládový dort"
            autoFocus
          />
        </label>

        <label className="grid gap-1.5">
          <span className="text-xs font-semibold uppercase tracking-wide text-zinc-500">Kategorie</span>
          <select
            value={category}
            onChange={(e) => setCategory(e.target.value as IngredientCategory)}
            className="rounded-xl border border-zinc-200 bg-white px-3 py-2 text-sm outline-none ring-amber-400/30 transition focus:border-amber-400 focus:ring-4"
          >
            {categories.map((c) => (
              <option key={c} value={c}>{categoryLabels[c]}</option>
            ))}
          </select>
        </label>

        <label className="grid gap-1.5">
          <span className="text-xs font-semibold uppercase tracking-wide text-zinc-500">Počet porcí (volitelně)</span>
          <input
            type="number"
            min={0}
            step={1}
            value={servings}
            onChange={(e) => setServings(e.target.value === '' ? '' : Number(e.target.value))}
            className={inputCls}
            placeholder="např. 12"
          />
        </label>

        <label className="grid gap-1.5 sm:col-span-2">
          <span className="text-xs font-semibold uppercase tracking-wide text-zinc-500">Poznámka (volitelně)</span>
          <textarea
            value={note}
            onChange={(e) => setNote(e.target.value)}
            rows={2}
            className={inputCls}
            placeholder="postup, varianty…"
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
