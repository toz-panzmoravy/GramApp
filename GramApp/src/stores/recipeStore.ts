import { create } from 'zustand'
import type { Recipe, RecipeIngredient, Unit } from '../db/models'
import {
  createRecipe,
  deleteRecipe,
  deleteRecipeIngredient,
  getRecipe,
  listRecipes,
  updateRecipe,
  upsertRecipeIngredient,
} from '../db/repositories'

type RecipeState = {
  items: Recipe[]
  loading: boolean
  error?: string
  load: () => Promise<void>

  getById: (id: number) => Promise<{ recipe: Recipe; items: RecipeIngredient[] } | null>
  create: (input: Omit<Recipe, 'id' | 'createdAt' | 'updatedAt'>) => Promise<number>
  update: (id: number, patch: Partial<Omit<Recipe, 'id' | 'createdAt'>>) => Promise<void>
  remove: (id: number) => Promise<void>

  upsertItem: (input: {
    id?: number
    recipeId: number
    ingredientId: number
    amount: number
    unit: Unit
  }) => Promise<void>
  removeItem: (id: number, recipeId: number) => Promise<void>
}

export const useRecipeStore = create<RecipeState>((set, get) => ({
  items: [],
  loading: false,
  error: undefined,

  load: async () => {
    set({ loading: true, error: undefined })
    try {
      const items = await listRecipes()
      set({ items, loading: false })
    } catch (e) {
      set({ loading: false, error: e instanceof Error ? e.message : 'Chyba při načítání receptů.' })
    }
  },

  getById: async (id) => {
    return await getRecipe(id)
  },

  create: async (input) => {
    const id = await createRecipe(input)
    await get().load()
    return id
  },

  update: async (id, patch) => {
    await updateRecipe(id, patch)
    await get().load()
  },

  remove: async (id) => {
    await deleteRecipe(id)
    await get().load()
  },

  upsertItem: async (input) => {
    await upsertRecipeIngredient(input)
    await get().load()
  },

  removeItem: async (id, recipeId) => {
    await deleteRecipeIngredient(id, recipeId)
    await get().load()
  },
}))

