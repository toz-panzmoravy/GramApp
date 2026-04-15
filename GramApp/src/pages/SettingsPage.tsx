import { Database, Download, Upload } from 'lucide-react'
import { useRef, useState } from 'react'
import { db } from '../db'
import type { Ingredient, PriceHistory, Recipe, RecipeIngredient } from '../db/models'
import { useToastStore } from '../stores/toastStore'

type BackupPayload = {
  version: 1
  exportedAt: string
  ingredients: Ingredient[]
  priceHistory: PriceHistory[]
  recipes: Recipe[]
  recipeIngredients: RecipeIngredient[]
}

function downloadJson(filename: string, data: unknown) {
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  a.click()
  URL.revokeObjectURL(url)
}

export function SettingsPage() {
  const inputRef = useRef<HTMLInputElement | null>(null)
  const [busy, setBusy] = useState(false)
  const toast = useToastStore((s) => s.show)

  return (
    <div className="grid gap-4">
      <div>
        <h1 className="text-lg font-bold text-zinc-900">Data</h1>
        <p className="text-sm text-zinc-500">Záloha a obnova lokálních dat.</p>
      </div>

      <div className="rounded-2xl border border-zinc-200 bg-white p-5">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-100">
            <Download size={18} className="text-emerald-600" />
          </div>
          <div>
            <div className="text-sm font-semibold text-zinc-900">Export zálohy</div>
            <div className="text-xs text-zinc-500">Stáhne všechna data jako JSON soubor.</div>
          </div>
        </div>
        <div className="mt-4">
          <button
            type="button"
            disabled={busy}
            className="flex items-center gap-2 rounded-xl bg-emerald-600 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-700 disabled:opacity-50"
            onClick={async () => {
              setBusy(true)
              try {
                const payload: BackupPayload = {
                  version: 1,
                  exportedAt: new Date().toISOString(),
                  ingredients: await db.ingredients.toArray(),
                  priceHistory: await db.priceHistory.toArray(),
                  recipes: await db.recipes.toArray(),
                  recipeIngredients: await db.recipeIngredients.toArray(),
                }
                downloadJson(`gramapp-${new Date().toISOString().slice(0, 10)}.json`, payload)
                toast('Záloha stažena.')
              } catch (e) {
                toast(e instanceof Error ? e.message : 'Chyba při exportu.', 'error')
              } finally {
                setBusy(false)
              }
            }}
          >
            <Download size={14} />
            Exportovat JSON
          </button>
        </div>
      </div>

      <div className="rounded-2xl border border-zinc-200 bg-white p-5">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-amber-100">
            <Upload size={18} className="text-amber-600" />
          </div>
          <div>
            <div className="text-sm font-semibold text-zinc-900">Import zálohy</div>
            <div className="text-xs text-zinc-500">
              Obnoví data ze souboru.{' '}
              <span className="font-semibold text-red-600">Stávající data budou přepsána.</span>
            </div>
          </div>
        </div>
        <div className="mt-4">
          <button
            type="button"
            disabled={busy}
            className="flex items-center gap-2 rounded-xl border border-zinc-200 bg-white px-4 py-2 text-sm font-semibold text-zinc-700 hover:bg-zinc-50 disabled:opacity-50"
            onClick={() => inputRef.current?.click()}
          >
            <Upload size={14} />
            Vybrat JSON soubor…
          </button>
          <input
            ref={inputRef}
            type="file"
            accept="application/json"
            className="hidden"
            onChange={async (e) => {
              const file = e.target.files?.[0]
              e.target.value = ''
              if (!file) return
              setBusy(true)
              try {
                const text = await file.text()
                const parsed = JSON.parse(text) as Partial<BackupPayload>
                if (parsed.version !== 1) throw new Error('Neznámá verze zálohy.')
                await db.transaction('rw', db.ingredients, db.priceHistory, db.recipes, db.recipeIngredients, async () => {
                  await db.recipeIngredients.clear()
                  await db.priceHistory.clear()
                  await db.recipes.clear()
                  await db.ingredients.clear()
                  await db.ingredients.bulkPut(parsed.ingredients ?? [])
                  await db.recipes.bulkPut(parsed.recipes ?? [])
                  await db.priceHistory.bulkPut(parsed.priceHistory ?? [])
                  await db.recipeIngredients.bulkPut(parsed.recipeIngredients ?? [])
                })
                toast('Import dokončen.')
              } catch (err) {
                toast(err instanceof Error ? err.message : 'Chyba při importu.', 'error')
              } finally {
                setBusy(false)
              }
            }}
          />
        </div>
      </div>

      <div className="rounded-2xl border border-zinc-100 bg-zinc-50 p-4">
        <div className="flex items-start gap-3">
          <Database size={15} className="mt-0.5 shrink-0 text-zinc-400" />
          <div className="text-xs text-zinc-500">
            Data jsou uložena v prohlížeči (IndexedDB). Při vymazání dat prohlížeče se smažou i data aplikace. Pravidelně exportuj zálohu.
          </div>
        </div>
      </div>
    </div>
  )
}
