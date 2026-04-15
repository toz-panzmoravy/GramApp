import { create } from 'zustand'
import type { Ingredient, Unit } from '../db/models'
import {
  addPriceHistory,
  createIngredient,
  deleteIngredient,
  getIngredient,
  listIngredients,
  listPriceHistory,
  updateIngredient,
} from '../db/repositories'
import type { PriceHistory } from '../db/models'

type IngredientState = {
  items: Ingredient[]
  loading: boolean
  error?: string
  load: () => Promise<void>

  getById: (id: number) => Promise<Ingredient | undefined>
  create: (input: Omit<Ingredient, 'id' | 'createdAt' | 'updatedAt'>) => Promise<number>
  update: (id: number, patch: Partial<Omit<Ingredient, 'id' | 'createdAt'>>) => Promise<void>
  remove: (id: number) => Promise<void>

  loadPriceHistory: (ingredientId: number) => Promise<PriceHistory[]>
  addPrice: (params: {
    ingredientId: number
    price: number
    packageSize: number
    packageUnit: Unit
    shop?: string
  }) => Promise<void>
}

export const useIngredientStore = create<IngredientState>((set, get) => ({
  items: [],
  loading: false,
  error: undefined,

  load: async () => {
    set({ loading: true, error: undefined })
    try {
      const items = await listIngredients()
      set({ items, loading: false })
    } catch (e) {
      set({ loading: false, error: e instanceof Error ? e.message : 'Chyba při načítání surovin.' })
    }
  },

  getById: async (id: number) => {
    const cached = get().items.find((x) => x.id === id)
    if (cached) return cached
    return await getIngredient(id)
  },

  create: async (input) => {
    const id = await createIngredient(input)
    await get().load()
    return id
  },

  update: async (id, patch) => {
    await updateIngredient(id, patch)
    await get().load()
  },

  remove: async (id) => {
    await deleteIngredient(id)
    await get().load()
  },

  loadPriceHistory: async (ingredientId) => {
    return await listPriceHistory(ingredientId)
  },

  addPrice: async (params) => {
    await addPriceHistory(params)
    await get().load()
  },
}))

