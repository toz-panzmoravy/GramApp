import type { IngredientCategory } from '../db/models'

export const categoryLabels: Record<IngredientCategory, string> = {
  dort: 'Dort',
  zakusek: 'Zákusek',
  cukrovi: 'Cukroví',
  jine: 'Jiné',
}

export const categoryColors: Record<IngredientCategory, string> = {
  dort: 'bg-pink-100 text-pink-800',
  zakusek: 'bg-violet-100 text-violet-800',
  cukrovi: 'bg-amber-100 text-amber-800',
  jine: 'bg-zinc-100 text-zinc-700',
}
