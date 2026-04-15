import Dexie, { type Table } from 'dexie'
import type { Ingredient, PriceHistory, Recipe, RecipeIngredient } from './models'
import { db as gramDb } from './index'

class LegacyCukrAppDB extends Dexie {
  ingredients!: Table<Ingredient, number>
  priceHistory!: Table<PriceHistory, number>
  recipes!: Table<Recipe, number>
  recipeIngredients!: Table<RecipeIngredient, number>

  constructor() {
    super('cukrapp')
    this.version(1).stores({
      ingredients: '++id, name, updatedAt',
      priceHistory: '++id, ingredientId, recordedAt',
      recipes: '++id, name, updatedAt, category',
      recipeIngredients: '++id, recipeId, ingredientId',
    })
  }
}

/**
 * One-time best-effort migration:
 * - if the new DB is empty, try copying data from legacy DB name ("cukrapp")
 * - helps when app name was renamed but user wants old local data
 *
 * Note: IndexedDB is per-origin (host+port), so migration only works when opened under same origin
 * as the old data.
 */
export async function migrateLegacyCukrappIfNeeded() {
  const [hasIngredients, hasRecipes] = await Promise.all([
    gramDb.ingredients.limit(1).count(),
    gramDb.recipes.limit(1).count(),
  ])
  if (hasIngredients > 0 || hasRecipes > 0) return { migrated: false as const, reason: 'already_has_data' as const }

  const legacy = new LegacyCukrAppDB()
  try {
    await legacy.open()
  } catch {
    // no legacy db under this origin
    return { migrated: false as const, reason: 'legacy_not_available' as const }
  }

  const [ingredients, recipes, recipeIngredients, priceHistory] = await Promise.all([
    legacy.ingredients.toArray(),
    legacy.recipes.toArray(),
    legacy.recipeIngredients.toArray(),
    legacy.priceHistory.toArray(),
  ])

  const isLegacyEmpty =
    ingredients.length === 0 && recipes.length === 0 && recipeIngredients.length === 0 && priceHistory.length === 0
  if (isLegacyEmpty) return { migrated: false as const, reason: 'legacy_empty' as const }

  await gramDb.transaction(
    'rw',
    gramDb.ingredients,
    gramDb.recipes,
    gramDb.recipeIngredients,
    gramDb.priceHistory,
    async () => {
      // Keep original IDs to preserve relations
      if (ingredients.length) await gramDb.ingredients.bulkPut(ingredients)
      if (recipes.length) await gramDb.recipes.bulkPut(recipes)
      if (recipeIngredients.length) await gramDb.recipeIngredients.bulkPut(recipeIngredients)
      if (priceHistory.length) await gramDb.priceHistory.bulkPut(priceHistory)
    },
  )

  return { migrated: true as const, counts: { ingredients: ingredients.length, recipes: recipes.length } }
}

