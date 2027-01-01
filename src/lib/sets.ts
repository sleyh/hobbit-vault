import { byId, Card, Color, copies, Deck, Entry, Printing, value } from './data'
import sf from '../data/scryfall.json'
import { SET_SVG } from './setIcons'

const scry = sf as unknown as Record<string, { oracleName?: string; rarity?: string }>
/** Display name, the set's full name, and whether the app knows the whole set (so it can list what's missing). */
const META: Record<string, { short: string; full: string; complete?: boolean }> = {
  HOB: { short: 'The Hobbit', full: 'The Hobbit', complete: true },
  HOC: { short: 'Hobbit Eternal', full: 'The Hobbit Eternal', complete: true },
  LTR: { short: 'Lord of the Rings', full: 'The Lord of the Rings: Tales of Middle-earth' },
  LTC: { short: 'LotR Commander', full: 'Tales of Middle-earth Commander' },
  BLB: { short: 'Bloomburrow', full: 'Bloomburrow' },
  SOS: { short: 'Strixhaven', full: 'Secrets of Strixhaven' },
  FRA: { short: 'Reality Fracture', full: 'Reality Fracture' },
  TMT: { short: 'Turtles', full: 'Teenage Mutant Ninja Turtles' },
  TMC: { short: 'Turtles Eternal', full: 'Teenage Mutant Ninja Turtles Eternal' },
  SPG: { short: 'Special Guests', full: 'Special Guests' },
  ECL: { short: 'Lorwyn Eclipsed', full: 'Lorwyn Eclipsed' },
  SOA: { short: 'Mystical Archive', full: 'Secrets of Strixhaven Mystical Archive' },
  PSOS: { short: 'Strixhaven Promos', full: 'Secrets of Strixhaven Promos' },
  PLTR: { short: 'LotR Promos', full: 'Tales of Middle-earth Promos' },
  PZA: { short: 'Turtles Source Material', full: 'Teenage Mutant Ninja Turtles Source Material' },
  TRK: { short: 'Star Trek', full: 'Star Trek' },
  TRC: { short: 'Star Trek Commander', full: 'Star Trek Commander' },
  SDS: { short: 'Star Trek Stardates', full: 'Star Trek Stardates' },
  TTRK: { short: 'Star Trek Tokens', full: 'Star Trek Tokens' },
  THOB: { short: 'Hobbit Tokens', full: 'The Hobbit Tokens' },
  TLA: { short: 'Avatar', full: 'Avatar: The Last Airbender' },
  TLE: { short: 'Avatar Eternal', full: 'Avatar: The Last Airbender Eternal' },
}
const ORDER = ['HOB', 'LTR', 'BLB', 'TLA']
/** Extras, Eternal cards, promos, tokens and Commander cards count towards their main set. */
const PARENT: Record<string, string> = {
  HOC: 'HOB', THOB: 'HOB', TMC: 'TMT', PZA: 'TMT', TTMT: 'TMT', SOA: 'SOS', PSOS: 'SOS', TLE: 'TLA', LTC: 'LTR', PLTR: 'LTR', TRC: 'TRK', TTRK: 'TRK', SDS: 'TRK',
}
export const homeSet = (code: string) => PARENT[code] || code
const BEST: Printing[] = ['Surge Foil', 'Foil', 'Normal']

export interface CardSet {
  code: string; short: string; full: string; complete: boolean
  /** A deck-shaped view, so the deck viewer can show it: main = owned cards, spares = cards not owned yet. */
  deck: Deck
  unique: number; copies: number; total: number; value: number; foils: number
  rarity: Record<string, number>; top: Entry[]; icon?: { vb: string; d: string }
}

/** A stand-in card for a set number the collection doesn't have yet (name, rarity and images come from Scryfall). */
function stub(id: string): Card {
  if (byId[id]) return byId[id]
  const [set, n] = id.split('-')
  const s = scry[id] || {}
  const c: Card = { id, set, num: +n, name: s.oracleName || id, rarity: s.rarity || 'common', treatment: 'normal', artist: '', cost: '', types: '', pt: '', text: '', cmc: 0, colors: [] }
  byId[id] = c
  return c
}
export const isOwned = (id: string) => copies.some((c) => c.card === id && c.qty > 0)

export function buildSets(): CardSet[] {
  const by: Record<string, Record<string, { qty: number; printing: Printing; value: number; foils: number }>> = {}
  for (const cp of copies) {
    const c = byId[cp.card]
    if (!c || !cp.qty) continue
    const s = (by[homeSet(c.set)] ||= {})
    const e = (s[c.id] ||= { qty: 0, printing: cp.printing, value: 0, foils: 0 })
    e.qty += cp.qty
    e.value += cp.qty * value(c, cp.printing)
    if (cp.printing !== 'Normal') e.foils += cp.qty
    if (BEST.indexOf(cp.printing) < BEST.indexOf(e.printing)) e.printing = cp.printing
  }
  const codes = Object.keys(by).sort((a, b) => (ORDER.indexOf(a) + 1 || 99) - (ORDER.indexOf(b) + 1 || 99) || Object.keys(by[b]).length - Object.keys(by[a]).length)
  return codes.map((code) => {
    const m = META[code] || { short: code, full: code }
    const own = by[code]
    const members = [code, ...Object.keys(PARENT).filter((k) => PARENT[k] === code)]
    const rank = (id: string) => members.indexOf(byId[id]?.set ?? id.split('-')[0])
    const ids = Object.keys(own).sort((a, b) => rank(a) - rank(b) || byId[a].num - byId[b].num)
    const main: Entry[] = ids.map((id) => ({ card: id, printing: own[id].printing, qty: own[id].qty }))
    const done = members.filter((k) => META[k]?.complete)
    const all = Object.keys(scry).filter((id) => done.includes(id.split('-')[0])).sort((a, b) => done.indexOf(a.split('-')[0]) - done.indexOf(b.split('-')[0]) || +a.split('-')[1] - +b.split('-')[1])
    const spares: Entry[] = m.complete ? all.filter((id) => !own[id]).map((id) => ({ card: stub(id), printing: 'Normal' as Printing, qty: 0 })).map((e) => ({ ...e, card: e.card.id })) : []
    const rarity: Record<string, number> = {}
    for (const id of ids) rarity[byId[id].rarity] = (rarity[byId[id].rarity] || 0) + 1
    const top = [...main].filter((e) => !byId[e.card].types.includes('Land')).sort((a, b) => value(byId[b.card], b.printing) - value(byId[a.card], a.printing)).slice(0, 3)
    // the set's ambient colours: the two colours that turn up most among its best cards
    const tally: Record<string, number> = {}
    for (const e of main.slice().sort((a, b) => value(byId[b.card], b.printing) - value(byId[a.card], a.printing)).slice(0, 24)) for (const k of byId[e.card].colors) tally[k] = (tally[k] || 0) + 1
    const colors = (Object.keys(tally).sort((a, b) => tally[b] - tally[a]).slice(0, 2) as Color[])
    while (colors.length < 2) colors.push((['W', 'U'] as Color[])[colors.length])
    const deck: Deck = { id: 'set-' + code.toLowerCase(), name: m.full, short: m.short, colors, built: true, sleeves: '', main, spares, basics: {}, home: code }
    return {
      code, short: m.short, full: m.full, complete: !!m.complete, deck,
      unique: ids.length, copies: main.reduce((a, e) => a + e.qty, 0), total: m.complete ? all.length + ids.filter((id) => !done.includes(byId[id].set)).length : ids.length,
      value: ids.reduce((a, id) => a + own[id].value, 0), foils: ids.reduce((a, id) => a + own[id].foils, 0),
      rarity, top, icon: SET_SVG[code],
    }
  })
}
