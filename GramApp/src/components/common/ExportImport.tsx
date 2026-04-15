import { useRef, useState } from 'react'
import { db } from '../../db'
import type { Ingredient, PriceHistory, Recipe, RecipeIngredient } from '../../db/models'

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

export function ExportImport() {
  const inputRef = useRef<HTMLInputElement | null>(null)
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState<string | null>(null)

  return (
    <div className="grid gap-3">
      {message ? (
        <div className="rounded-2xl border border-zinc-200 bg-white p-3 text-sm text-zinc-700">
          {message}
        </div>
      ) : null}

      <div className="rounded-2xl border border-zinc-200 bg-white p-4">
        <div className="text-sm font-semibold text-zinc-900">Export</div>
        <div className="mt-1 text-sm text-zinc-600">Stáhne zálohu všech dat do JSON souboru.</div>
        <div className="mt-3">
          <button
            type="button"
            disabled={busy}
            className="rounded-xl bg-zinc-900 px-4 py-2 text-sm font-semibold text-white hover:bg-zinc-800 disabled:opacity-50"
            onClick={async () => {
              setBusy(true)
              setMessage(null)
              try {
                const payload: BackupPayload = {
                  version: 1,
                  exportedAt: new Date().toISOString(),
                  ingredients: await db.ingredients.toArray(),
                  priceHistory: await db.priceHistory.toArray(),
                  recipes: await db.recipes.toArray(),
                  recipeIngredients: await db.recipeIngredients.toArray(),
                }
                downloadJson(`gramapp-backup-${new Date().toISOString().slice(0, 10)}.json`, payload)
                setMessage('Záloha byla stažena.')
              } catch (e) {
                setMessage(e instanceof Error ? e.message : 'Chyba při exportu.')
              } finally {
                setBusy(false)
              }
            }}
          >
            Exportovat JSON
          </button>
        </div>
      </div>

      <div className="rounded-2xl border border-zinc-200 bg-white p-4">
        <div className="text-sm font-semibold text-zinc-900">Import</div>
        <div className="mt-1 text-sm text-zinc-600">
          Načte data ze zálohy. V MVP import <span className="font-medium">přepíše</span> aktuální data.
        </div>
        <div className="mt-3 flex flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={busy}
            className="rounded-xl border border-zinc-200 bg-white px-4 py-2 text-sm font-semibold text-zinc-900 hover:bg-zinc-50 disabled:opacity-50"
            onClick={() => inputRef.current?.click()}
          >
            Vybrat JSON…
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
              setMessage(null)
              try {
                const text = await file.text()
                const parsed = JSON.parse(text) as Partial<BackupPayload>
                if (parsed.version !== 1) throw new Error('Neznámá verze zálohy.')

                await db.transaction(
                  'rw',
                  db.ingredients,
                  db.priceHistory,
                  db.recipes,
                  db.recipeIngredients,
                  async () => {
                    await db.recipeIngredients.clear()
                    await db.priceHistory.clear()
                    await db.recipes.clear()
                    await db.ingredients.clear()

                    await db.ingredients.bulkPut(parsed.ingredients ?? [])
                    await db.recipes.bulkPut(parsed.recipes ?? [])
                    await db.priceHistory.bulkPut(parsed.priceHistory ?? [])
                    await db.recipeIngredients.bulkPut(parsed.recipeIngredients ?? [])
                  },
                )

                setMessage('Import dokončen.')
              } catch (err) {
                setMessage(err instanceof Error ? err.message : 'Chyba při importu.')
              } finally {
                setBusy(false)
              }
            }}
          />
        </div>
      </div>
    </div>
  )
}

