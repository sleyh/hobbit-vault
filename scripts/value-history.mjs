// Adds today's estimated collection value to public/value.json (one entry per day, the last run of a day wins).
// Value = every copy in copies.json at its Scryfall/Cardmarket trend price (the other finish when one is missing),
// the same rule the app uses. Run after fetch-scryfall.mjs.
import fs from 'node:fs'
const read = (p, d) => { try { return JSON.parse(fs.readFileSync(p, 'utf8')) } catch { return d } }
const scry = read('src/data/scryfall.json', {})
const copies = read('src/data/copies.json', [])
const decks = read('src/data/decks.json', [])
const num = (v) => (v ? parseFloat(v) : null)
const value = (id, printing) => {
  const p = scry[id]?.prices || {}
  const n = num(p.eur), f = num(p.eur_foil)
  return (printing === 'Normal' ? n ?? f : f ?? n) ?? 0
}
const round = (x) => Math.round(x * 100) / 100
let total = 0, cards = 0
for (const c of copies) { total += c.qty * value(c.card, c.printing); cards += c.qty }
const deckValues = Object.fromEntries(decks.map((d) => [d.short, round(d.main.reduce((a, e) => a + e.qty * value(e.card, e.printing), 0))]))
const day = process.argv[2] || new Date().toISOString().slice(0, 10)
const out = read('public/value.json', { history: [] })
out.history = out.history.filter((h) => h.d !== day)
out.history.push({ d: day, eur: round(total), cards })
out.history.sort((a, b) => a.d.localeCompare(b.d))
out.history = out.history.slice(-400)
Object.assign(out, { updated: day, eur: round(total), cards, decks: deckValues })
fs.writeFileSync('public/value.json', JSON.stringify(out))
console.log(day, round(total), cards)
