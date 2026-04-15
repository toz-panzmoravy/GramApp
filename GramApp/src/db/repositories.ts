import { db, nowIso } from './index'
import type { Ingredient, Recipe, RecipeIngredient, Unit } from './models'

export async function listIngredients() {
  return db.ingredients.orderBy('name').toArray()
}

export async function getIngredient(id: number) {
  return db.ingredients.get(id)
}

export async function createIngredient(input: Omit<Ingredient, 'id' | 'createdAt' | 'updatedAt'>) {
  const ts = nowIso()
  const id = await db.ingredients.add({ ...input, createdAt: ts, updatedAt: ts })
  if (input.currentPrice > 0) {
    await db.priceHistory.add({
      ingredientId: id,
      price: input.currentPrice,
      packageSize: input.packageSize,
      packageUnit: input.packageUnit,
      recordedAt: ts,
    })
  }
  return id
}

export async function updateIngredient(
  id: number,
  patch: Partial<Omit<Ingredient, 'id' | 'createdAt'>>,
) {
  const ts = nowIso()
  await db.ingredients.update(id, { ...patch, updatedAt: ts })
  return ts
}

export async function deleteIngredient(id: number) {
  await db.transaction('rw', db.ingredients, db.priceHistory, db.recipeIngredients, async () => {
    await db.ingredients.delete(id)
    await db.priceHistory.where('ingredientId').equals(id).delete()
    await db.recipeIngredients.where('ingredientId').equals(id).delete()
  })
}

export async function addPriceHistory(params: {
  ingredientId: number
  price: number
  packageSize: number
  packageUnit: Unit
  shop?: string
  recordedAt?: string
}) {
  const recordedAt = params.recordedAt ?? nowIso()
  await db.transaction('rw', db.ingredients, db.priceHistory, async () => {
    await db.priceHistory.add({
      ingredientId: params.ingredientId,
      price: params.price,
      packageSize: params.packageSize,
      packageUnit: params.packageUnit,
      shop: params.shop,
      recordedAt,
    })
    await db.ingredients.update(params.ingredientId, {
      currentPrice: params.price,
      packageSize: params.packageSize,
      packageUnit: params.packageUnit,
      updatedAt: recordedAt,
    })
  })
}

export async function listPriceHistory(ingredientId: number) {
  return db.priceHistory.where('ingredientId').equals(ingredientId).reverse().sortBy('recordedAt')
}

export async function listPriceHistoryForIngredients(ingredientIds: number[]) {
  if (ingredientIds.length === 0) return []
  return db.priceHistory.where('ingredientId').anyOf(ingredientIds).toArray()
}

export async function deletePriceHistory(id: number) {
  await db.priceHistory.delete(id)
}

export async function listRecipes() {
  return db.recipes.orderBy('updatedAt').reverse().toArray()
}

export async function getRecipe(id: number) {
  const recipe = await db.recipes.get(id)
  if (!recipe) return null
  const items = await db.recipeIngredients.where('recipeId').equals(id).toArray()
  return { recipe, items }
}

export async function createRecipe(input: Omit<Recipe, 'id' | 'createdAt' | 'updatedAt'>) {
  const ts = nowIso()
  const id = await db.recipes.add({ ...input, createdAt: ts, updatedAt: ts })
  return id
}

export async function updateRecipe(id: number, patch: Partial<Omit<Recipe, 'id' | 'createdAt'>>) {
  const ts = nowIso()
  await db.recipes.update(id, { ...patch, updatedAt: ts })
  return ts
}

export async function deleteRecipe(id: number) {
  await db.transaction('rw', db.recipes, db.recipeIngredients, async () => {
    await db.recipes.delete(id)
    await db.recipeIngredients.where('recipeId').equals(id).delete()
  })
}

export async function upsertRecipeIngredient(
  input: Omit<RecipeIngredient, 'id'> & { id?: number },
) {
  await db.transaction('rw', db.recipeIngredients, db.recipes, async () => {
    if (input.id) {
      await db.recipeIngredients.update(input.id, {
        recipeId: input.recipeId,
        ingredientId: input.ingredientId,
        amount: input.amount,
        unit: input.unit,
      })
    } else {
      await db.recipeIngredients.add({
        recipeId: input.recipeId,
        ingredientId: input.ingredientId,
        amount: input.amount,
        unit: input.unit,
      })
    }
    await db.recipes.update(input.recipeId, { updatedAt: nowIso() })
  })
}

export async function deleteRecipeIngredient(id: number, recipeId: number) {
  await db.transaction('rw', db.recipeIngredients, db.recipes, async () => {
    await db.recipeIngredients.delete(id)
    await db.recipes.update(recipeId, { updatedAt: nowIso() })
  })
}

