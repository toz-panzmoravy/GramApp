import type { Unit } from './models'
import { db, nowIso } from './index'
import suroviny from '../seed/suroviny.json'

type SeedRow = {
  nazev: string
  url?: string
  poznamka?: string
  baleni?: string
  cena_baleni_kc?: number
}

type SeedShape = Record<string, Record<string, SeedRow>>

function parsePackage(input?: string): { size: number; unit: Unit } | null {
  if (!input) return null
  // examples: "1 kg", "250 ml", "10 ks", "24 g (3x8 g)"
  const m = input.replace(',', '.').match(/(\d+(?:\.\d+)?)\s*(kg|g|ml|l|ks)/i)
  if (!m) return null
  const size = Number(m[1])
  const unit = m[2].toLowerCase() as Unit
  if (!Number.isFinite(size) || size <= 0) return null
  return { size, unit }
}

function pickBaseNameAndManufacturer(fullName: string): { baseName: string; manufacturer?: string } {
  const raw = fullName.trim()

  const patterns: Array<{
    re: RegExp
    label: string
    buildName?: (s: string, label: string) => string
  }> = [
    {
      re: /\bmléko\b/i,
      label: 'Mléko',
      buildName: (s) => {
        const parts: string[] = ['Mléko']
        if (/\bplnotučn[éeíý]\b/i.test(s)) parts.push('plnotučné')
        else if (/\bpolotučn[éeíý]\b/i.test(s)) parts.push('polotučné')
        else if (/\bnízkotučn[éeíý]\b/i.test(s)) parts.push('nízkotučné')
        const pct = s.match(/(\d+(?:[.,]\d+)?)\s*%/i)?.[1]
        if (pct) parts.push(`${pct.replace(',', '.')}%`)
        return parts.join(' ')
      },
    },
    { re: /\bsmetana\b/i, label: 'Smetana' },
    { re: /\bmáslo\b/i, label: 'Máslo' },
    { re: /\bmascarpone\b/i, label: 'Mascarpone' },
    { re: /\bvejce\b/i, label: 'Vejce' },
    { re: /\bmouka\b/i, label: 'Mouka' },
    {
      re: /\bcukr\b/i,
      label: 'Cukr',
      buildName: (s) => {
        const parts: string[] = ['Cukr']
        if (/\bmoučk[ay]\b/i.test(s)) parts.push('moučka')
        else if (/\bkrystal\b/i.test(s)) parts.push('krystal')
        else if (/\bkrupic[ea]\b/i.test(s)) parts.push('krupice')
        else if (/\btřtinov[ýy]\b/i.test(s)) parts.push('třtinový')
        return parts.join(' ')
      },
    },
    { re: /\bkypřic[ií]\s+prášek\b/i, label: 'Kypřicí prášek' },
    { re: /\bvanilkov[ýy]\s+cukr\b/i, label: 'Vanilkový cukr' },
  ]

  let idx = -1
  for (const p of patterns) {
    const m = raw.match(p.re)
    if (!m?.index && m?.index !== 0) continue
    idx = m.index
    // manufacturer = everything before keyword
    const manufacturer = raw.slice(0, idx).trim().replace(/[-–—]+$/, '').trim() || undefined
    const baseName = p.buildName ? p.buildName(raw, p.label) : p.label
    return { baseName, manufacturer }
  }

  // Fallback: manufacturer = first word (or first 2 if dotted brand), base = remaining first meaningful word(s)
  const parts = raw.split(/\s+/).filter(Boolean)
  if (parts.length <= 1) return { baseName: raw }
  const manufacturer = parts[0]
  const rest = parts.slice(1).join(' ')
  return { baseName: rest || raw, manufacturer }
}

function buildNote(row: SeedRow) {
  const parts: string[] = []
  if (row.url) parts.push(row.url)
  if (row.poznamka) parts.push(row.poznamka)
  parts.push(`Původní název: ${row.nazev}`)
  return parts.join(' · ')
}

function computeBetterSeedNameFromNote(note?: string): string | null {
  if (!note) return null
  const m = note.match(/Původní název:\s*(.+)$/i)
  if (!m?.[1]) return null
  const full = m[1].trim()
  const { baseName } = pickBaseNameAndManufacturer(full)
  return baseName
}

export async function seedDefaultIngredientsIfEmpty() {
  const hasAny = await db.ingredients.limit(1).count()
  if (hasAny > 0) return { seeded: false as const, reason: 'already_has_data' as const }

  const data = suroviny as unknown as SeedShape
  const rows: SeedRow[] = []
  for (const group of Object.values(data)) {
    for (const r of Object.values(group)) rows.push(r)
  }

  const ts = nowIso()
  await db.transaction('rw', db.ingredients, db.priceHistory, async () => {
    for (const r of rows) {
      const pkg = parsePackage(r.baleni) ?? { size: 1000, unit: 'g' as Unit }
      const { baseName, manufacturer } = pickBaseNameAndManufacturer(r.nazev)
      const price = typeof r.cena_baleni_kc === 'number' ? r.cena_baleni_kc : 0

      const ingredientId = await db.ingredients.add({
        name: baseName,
        manufacturer: manufacturer,
        unit: pkg.unit,
        packageSize: pkg.size,
        packageUnit: pkg.unit,
        currentPrice: price,
        note: buildNote(r),
        createdAt: ts,
        updatedAt: ts,
      })

      if (price > 0) {
        await db.priceHistory.add({
          ingredientId,
          price,
          packageSize: pkg.size,
          packageUnit: pkg.unit,
          recordedAt: ts,
          shop: undefined,
        })
      }
    }
  })

  return { seeded: true as const, count: rows.length }
}

export async function upgradeSeededIngredientNamesIfSafe() {
  const items = await db.ingredients.toArray()
  const candidates = items.filter((i) =>
    i.createdAt === i.updatedAt &&
    (i.name === 'Cukr' || i.name === 'Mléko') &&
    typeof i.note === 'string' &&
    i.note.includes('Původní název:'),
  )
  if (candidates.length === 0) return { upgraded: 0 }

  let upgraded = 0
  await db.transaction('rw', db.ingredients, async () => {
    for (const it of candidates) {
      if (!it.id) continue
      const next = computeBetterSeedNameFromNote(it.note)
      if (!next) continue
      if (next !== it.name) {
        await db.ingredients.update(it.id, { name: next })
        upgraded++
      }
    }
  })
  return { upgraded }
}

