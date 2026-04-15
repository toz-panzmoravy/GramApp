import Dexie, { type Table } from 'dexie'
import type { Ingredient, PriceHistory, Recipe, RecipeIngredient } from './models'

export class GramAppDB extends Dexie {
  ingredients!: Table<Ingredient, number>
  priceHistory!: Table<PriceHistory, number>
  recipes!: Table<Recipe, number>
  recipeIngredients!: Table<RecipeIngredient, number>

  constructor() {
    super('gramapp')

    this.version(1).stores({
      ingredients: '++id, name, updatedAt',
      priceHistory: '++id, ingredientId, recordedAt',
      recipes: '++id, name, updatedAt, category',
      recipeIngredients: '++id, recipeId, ingredientId',
    })
  }
}

export const db = new GramAppDB()

export function nowIso() {
  return new Date().toISOString()
}

