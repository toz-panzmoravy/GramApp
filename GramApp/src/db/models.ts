export type MassUnit = 'g' | 'kg'
export type VolumeUnit = 'ml' | 'l'
export type PieceUnit = 'ks'
export type Unit = MassUnit | VolumeUnit | PieceUnit

export type IngredientCategory = 'dort' | 'zakusek' | 'cukrovi' | 'jine'

export type Ingredient = {
  id?: number
  name: string
  manufacturer?: string
  unit: Unit
  packageSize: number
  packageUnit: Unit
  currentPrice: number
  note?: string
  createdAt: string
  updatedAt: string
}

export type PriceHistory = {
  id?: number
  ingredientId: number
  price: number
  packageSize: number
  packageUnit: Unit
  shop?: string
  recordedAt: string
}

export type Recipe = {
  id?: number
  name: string
  category: IngredientCategory
  note?: string
  servings?: number
  createdAt: string
  updatedAt: string
}

export type RecipeIngredient = {
  id?: number
  recipeId: number
  ingredientId: number
  amount: number
  unit: Unit
}

export type UnitFamily = 'mass' | 'volume' | 'piece'

export function unitFamily(unit: Unit): UnitFamily {
  if (unit === 'ks') return 'piece'
  if (unit === 'g' || unit === 'kg') return 'mass'
  return 'volume'
}

export function toBaseAmount(amount: number, unit: Unit): { amount: number; baseUnit: Unit } {
  if (unit === 'kg') return { amount: amount * 1000, baseUnit: 'g' }
  if (unit === 'l') return { amount: amount * 1000, baseUnit: 'ml' }
  return { amount, baseUnit: unit }
}

export function formatCurrencyCzk(value: number): string {
  return new Intl.NumberFormat('cs-CZ', { style: 'currency', currency: 'CZK' }).format(value)
}

export function safeRound(value: number, digits = 2): number {
  const p = 10 ** digits
  return Math.round((value + Number.EPSILON) * p) / p
}

export function calcUnitPriceCzk(params: { packageSize: number; packageUnit: Unit; price: number }) {
  const { amount: baseSize, baseUnit } = toBaseAmount(params.packageSize, params.packageUnit)
  if (baseSize <= 0) return { unitPrice: 0, baseUnit }
  return { unitPrice: params.price / baseSize, baseUnit }
}

export function calcRecipeRowCostCzk(params: {
  ingredientPrice: number
  ingredientPackageSize: number
  ingredientPackageUnit: Unit
  amount: number
  unit: Unit
}): number | null {
  const { amount: baseSize, baseUnit: pkgBaseUnit } = toBaseAmount(
    params.ingredientPackageSize,
    params.ingredientPackageUnit,
  )
  const { amount: baseAmount, baseUnit: usedBaseUnit } = toBaseAmount(params.amount, params.unit)

  if (unitFamily(pkgBaseUnit) !== unitFamily(usedBaseUnit)) return null
  if (baseSize <= 0) return null

  const unitPrice = params.ingredientPrice / baseSize
  return unitPrice * baseAmount
}

