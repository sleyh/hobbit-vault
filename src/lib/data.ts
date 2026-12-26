import cardsRaw from '../data/cards.json'
import copiesRaw from '../data/copies.json'
import decksRaw from '../data/decks.json'
import sf from '../data/scryfall.json'
import guidesRaw from '../data/guides.json'

export type Color = 'W' | 'U' | 'B' | 'R' | 'G'
export type Printing = 'Normal' | 'Foil' | 'Surge Foil'
export interface Card {
  id: string; set: string; num: number; name: string; rarity: string; treatment: string; artist: string
  cost: string; types: string; pt: string; text: string; cmc: number; colors: Color[]
  adventure?: { name: string; cost: string; types: string; text: string }
}
export interface Copy { card: string; printing: Printing; qty: number; locations: Record<string, number> }
export interface Entry { card: string; printing: Printing; qty: number }
export interface Deck {
  id: string; name: string; short: string; colors: Color[]; built: boolean; sleeves: string
  main: Entry[]; spares: Entry[]; basics: Record<string, number>
  /** For a set view: the main set's code, so cards from its extras (Eternal, promos, tokens, Commander) can show their own code. */
  home?: string
}
interface SfImg { normal?: string; large?: string; png?: string; art?: string }
interface SfEntry { en?: SfImg; de?: SfImg; deName?: string; deType?: string; deText?: string; prices?: Record<string, string | null>; oracleName?: string; rarity?: string }

export const cards = cardsRaw as unknown as Card[]
export const byId: Record<string, Card> = Object.fromEntries(cards.map((c) => [c.id, c]))
export const copies = copiesRaw as unknown as Copy[]
export const decks = decksRaw as unknown as Deck[]
const scry = sf as unknown as Record<string, SfEntry>

export const LOCATION_LABEL: Record<string, string> = {
  'dwarves:main': 'Dwarves deck', 'dwarves:spares': 'Dwarves spares',
  'wolves:main': 'Wolves deck', 'wolves:spares': 'Wolves spares',
  'goblins:main': 'Goblins deck', 'goblins:spares': 'Goblins spares',
  'humans:main': 'Humans deck', 'humans:spares': 'Humans spares',
  'elves:main': 'Elves deck', 'elves:spares': 'Elves spares',
  'rabbits:main': 'Rabbits deck', 'rabbits:spares': 'Rabbits spares',
  'allies:main': 'Allies deck', 'allies:spares': 'Allies spares',
  'otters:main': 'Otters deck', 'otters:spares': 'Otters spares',
  missing: 'Missing cards', binder: 'Binder', bulk: 'Commons and uncommons box', blb: 'Bloomburrow box',
}
export const COLOR_HEX: Record<Color, string> = { W: '#efe3bd', U: '#4f9ed6', B: '#8f7aa3', R: '#e2563a', G: '#5fae63' }
export const RARITY_HEX: Record<string, string> = { common: '#cfc6b4', uncommon: '#a9c3d3', rare: '#e3b553', mythic: '#ef6a34', land: '#cfc6b4' }

/** German name when Scryfall has it, otherwise the English one. */
export const deName = (c: Card) => scry[c.id]?.deName || c.name
export const deText = (c: Card) => scry[c.id]?.deText
export const deType = (c: Card) => scry[c.id]?.deType

type Size = 'normal' | 'large' | 'art'
const api = (c: Card, size: Size, lang?: string) =>
  `https://api.scryfall.com/cards/${c.set.toLowerCase()}/${c.num}${lang ? '/' + lang : ''}?format=image&version=${size === 'art' ? 'art_crop' : size}`
/** Ordered image candidates: German print first, English as fallback. */
export function imageUrls(c: Card, size: Size = 'normal'): string[] {
  const s = scry[c.id]
  const out: string[] = []
  if (size !== 'art' && s?.de?.[size]) out.push(s.de[size]!)
  if (s?.en?.[size]) out.push(s.en[size]!)
  if (size !== 'art') out.push(api(c, size, 'de'))
  out.push(api(c, size))
  return [...new Set(out)]
}
export const price = (c: Card, p: Printing) => {
  const pr = scry[c.id]?.prices
  if (!pr) return null
  const v = p === 'Normal' ? pr.eur : pr.eur_foil
  return v ? parseFloat(v) : null
}

export const owned: Record<string, number> = {}
for (const cp of copies) owned[cp.card] = (owned[cp.card] || 0) + cp.qty

/* ---------- estimated values (Scryfall / Cardmarket trend prices) ---------- */
/** Price of this version, or of the other finish when Scryfall has none. */
export const value = (c: Card, p: Printing) => price(c, p) ?? price(c, p === 'Normal' ? 'Foil' : 'Normal') ?? 0
export const eur = (n: number) => '€' + n.toLocaleString('de-DE', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
export const deckValue = (d: Deck) => d.main.reduce((a, e) => a + e.qty * value(byId[e.card], e.printing), 0)

/** Every Hobbit (HOB) and Hobbit Eternal (HOC) card number with no copy in the collection. */
export interface Missing { id: string; set: string; num: number; name: string; deName?: string; rarity?: string; eur: number | null; img?: string; imgEn?: string; card?: Card; haveOther: boolean; inDecks?: string[] }
const inBinder = new Set(copies.filter((c) => c.locations.binder).map((c) => c.card))
const deckShort = (loc: string) => decks.find((d) => d.id === loc.split(':')[0])?.short || loc
const ownedNames = new Set(Object.keys(owned).map((id) => byId[id]?.name))
const num = (v?: string | null) => (v ? parseFloat(v) : null)
export const missing: Missing[] = Object.entries(scry)
  .filter(([id]) => /^(HOB|HOC)-\d+$/.test(id) && !inBinder.has(id))
  .map(([id, s]) => {
    const [set, n] = id.split('-')
    const card = byId[id]
    const opts = [num(s.prices?.eur), num(s.prices?.eur_foil)].filter((x): x is number => x !== null)
    return { id, set, num: +n, card, name: card?.name || s.oracleName || id, deName: s.deName, rarity: card?.rarity || s.rarity,
      eur: opts.length ? Math.min(...opts) : null, img: s.de?.normal || s.en?.normal, imgEn: s.en?.normal, haveOther: ownedNames.has(card?.name || s.oracleName || id),
      inDecks: owned[id] ? [...new Set(copies.filter((c) => c.card === id).flatMap((c) => Object.keys(c.locations)).filter((l) => l.endsWith(':main')).map(deckShort))] : undefined }
  })
  .sort((a, b) => a.set.localeCompare(b.set) || a.num - b.num)

/* ---------- moving copies between boxes and decks (saved on this device) ---------- */
export interface Move { card: string; printing: Printing; from: string; to: string; at: number }
const MOVES_KEY = 'hobbit-vault:moves'
const baseCopies: Copy[] = JSON.parse(JSON.stringify(copies))
const baseDecks: Deck[] = JSON.parse(JSON.stringify(decks))
let moves: Move[] = []
try { moves = JSON.parse(localStorage.getItem(MOVES_KEY) || '[]') } catch { moves = [] }
let version = 0
const listeners = new Set<() => void>()
export const subscribe = (fn: () => void) => { listeners.add(fn); return () => { listeners.delete(fn) } }
export const getVersion = () => version
export const getMoves = () => moves

function rebuild() {
  const next: Copy[] = JSON.parse(JSON.stringify(baseCopies))
  const kept: Move[] = []
  for (const m of moves) {
    const c = next.find((x) => x.card === m.card && x.printing === m.printing)
    if (!c || !c.locations[m.from]) continue   // export changed since: drop the stale move
    c.locations[m.from] -= 1
    if (!c.locations[m.from]) delete c.locations[m.from]
    c.locations[m.to] = (c.locations[m.to] || 0) + 1
    kept.push(m)
  }
  moves = kept
  copies.splice(0, copies.length, ...next)
  // built decks follow the copies that sit in their deck boxes
  decks.forEach((d, i) => {
    if (!d.built) { d.main = baseDecks[i].main; d.spares = baseDecks[i].spares; return }
    for (const part of ['main', 'spares'] as const) {
      const key = `${d.id}:${part}`
      d[part] = copies.filter((c) => c.locations[key]).map((c) => ({ card: c.card, printing: c.printing, qty: c.locations[key] }))
    }
  })
  try { localStorage.setItem(MOVES_KEY, JSON.stringify(moves)) } catch { /* private mode */ }
  version++
  listeners.forEach((f) => f())
}
export function moveCopy(card: string, printing: Printing, from: string, to: string) {
  if (from === to) return
  moves = [...moves, { card, printing, from, to, at: Date.now() }]
  rebuild()
}
export function undoMove() { moves = moves.slice(0, -1); rebuild() }
export function resetMoves() { moves = []; rebuild() }
if (moves.length) rebuild()
export const totalOwned = baseCopies.reduce((a, c) => a + c.qty, 0)

/** Where are the copies of this card (all versions)? */
export function whereIs(cardName: string) {
  const ids = cards.filter((c) => c.name === cardName).map((c) => c.id)
  return copies.filter((c) => ids.includes(c.card))
}
export const isFancy = (c: Card, p: Printing) => p !== 'Normal' || (c.set === 'HOB' && c.num > 188)
export const versionLabel = (c: Card, p: Printing) => {
  const t = { normal: '', basic: '', journey: 'Journey', scene: 'Scene', dragonhoard: 'Dragon hoard', bookcover: 'Book cover', borderless: 'Borderless', extended: 'Extended art' }[c.treatment] || ''
  const f = p === 'Normal' ? '' : p
  return [t, f].filter(Boolean).join(' · ') || 'Regular'
}
export const deckCount = (d: Deck, part: 'main' | 'spares') =>
  d[part].reduce((a, e) => a + e.qty, 0) + (part === 'main' ? Object.values(d.basics).reduce((a, b) => a + b, 0) : 0)
/** Signature cards for a deck's hero fan: highest rarity + fancy first. */
export function signature(d: Deck, n = 3) {
  const R: Record<string, number> = { mythic: 4, rare: 3, uncommon: 2, common: 1, land: 0 }
  return [...d.main]
    .filter((e) => !byId[e.card].types.includes('Land'))
    .sort((a, b) => (R[byId[b.card].rarity] - R[byId[a.card].rarity]) || (+isFancy(byId[b.card], b.printing) - +isFancy(byId[a.card], a.printing)) || byId[b.card].cmc - byId[a.card].cmc)
    .slice(0, n)
}
export const sortedForCode = (e: Entry) => `${byId[e.card].set}${String(byId[e.card].num).padStart(3, '0')}`

interface Guide { plan: string; main: Record<string, { role: string; play: string }>; spares: Record<string, string> }
const guides = guidesRaw as unknown as Record<string, Guide>
/** How this card is used in each deck that runs it (main deck or spare pile). */
export function deckRoles(c: Card) {
  const out: { deck: Deck; part: 'main' | 'spares'; role?: string; play?: string; swap?: string; plan: string; qty: number }[] = []
  for (const d of decks) {
    const g = guides[d.id]
    if (!g) continue
    for (const part of ['main', 'spares'] as const) {
      const qty = d[part].filter((e) => byId[e.card].name === c.name).reduce((a, e) => a + e.qty, 0)
      if (!qty) continue
      if (part === 'main' && g.main[c.name]) out.push({ deck: d, part, ...g.main[c.name], plan: g.plan, qty })
      if (part === 'spares' && g.spares[c.name]) out.push({ deck: d, part, swap: g.spares[c.name], plan: g.plan, qty })
    }
  }
  return out
}
