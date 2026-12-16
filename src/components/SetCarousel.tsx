import { motion, MotionValue, useTransform } from 'framer-motion'
import { useEffect, useMemo, useState } from 'react'
import { byId, COLOR_HEX, eur, RARITY_HEX } from '../lib/data'
import { buildSets, CardSet } from '../lib/sets'
import { useSwipe } from '../lib/useSwipe'
import { useFit } from '../lib/useFit'
import { useVersion } from '../lib/useVersion'
import { Ambient } from './Ambient'
import { HoloCard } from './CardImage'
import { KineticTitle } from './Kinetic'

/** A set's symbol, drawn in any colour (rarity colours by default: mythic orange). */
export function SetSymbol({ set, color = RARITY_HEX.mythic, size = 22, title }: { set: CardSet; color?: string; size?: number; title?: string }) {
  if (!set.icon) return <span className="set-code" style={{ color }}>{set.code}</span>
  const [, , w, h] = set.icon.vb.split(' ').map(Number)
  return (
    <svg className="set-symbol" viewBox={set.icon.vb} width={(size * w) / h} height={size} role={title ? 'img' : undefined} aria-hidden={title ? undefined : true} aria-label={title}>
      <path d={set.icon.d} fill={color} />
    </svg>
  )
}

function Fan({ set, offset }: { set: CardSet; offset: MotionValue<number> }) {
  const spread = useTransform(offset, [-1, 0, 1], [0.35, 1, 0.35])
  // the most valuable card sits in the middle, the next two on either side
  const cards = set.top.length === 3 ? [set.top[1], set.top[0], set.top[2]] : set.top
  return (
    <div className="fan">
      {cards.map((e, i) => {
        const k = cards.length === 3 ? i - 1 : cards.length === 2 ? i * 2 - 1 : 0
        const rot = useTransform(spread, (s) => k * 11 * s)
        const x = useTransform(spread, (s) => `${k * 30 * s}%`)
        const y = useTransform(spread, (s) => `${Math.abs(k) * 7 * s}%`)
        return (
          <motion.div key={e.card + i} className="fan-card" style={{ rotate: rot, x, y, zIndex: k === 0 ? 3 : 1 }}
            initial={{ y: '40%', opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.15 + i * 0.08, type: 'spring', stiffness: 120, damping: 18 }}>
            <HoloCard card={byId[e.card]} printing={e.printing} size="normal" interactive={k === 0} eager />
          </motion.div>
        )
      })}
    </div>
  )
}

function Slide({ set, i, pos, onOpen }: { set: CardSet; i: number; pos: MotionValue<number>; onOpen: () => void }) {
  const offset = useTransform(pos, (p) => i - p)
  const x = useTransform(offset, (o) => `${o * 78}vw`)
  const scale = useTransform(offset, (o) => 1 - Math.min(Math.abs(o), 1.5) * 0.22)
  const opacity = useTransform(offset, (o) => 1 - Math.min(Math.abs(o), 1.6) * 0.55)
  const rotateY = useTransform(offset, (o) => o * -22)
  return (
    <motion.div className="deck-slide" style={{ x, scale, opacity, rotateY }}>
      <button className="deck-hit" onClick={onOpen} aria-label={`Open ${set.full}`}>
        <Fan set={set} offset={offset} />
      </button>
    </motion.div>
  )
}

/** Completion as one bar split by rarity: each rarity's owned cards in its own colour, the rest a faint track. */
function Completion({ set }: { set: CardSet }) {
  const R = ['mythic', 'rare', 'uncommon', 'common']
  return (
    <div className="set-progress" role="img" aria-label={`${set.unique} of ${set.total} cards`}>
      {R.filter((r) => set.rarity[r]).map((r) => (
        <motion.span key={r} className="set-progress-seg" style={{ background: RARITY_HEX[r] }}
          initial={{ width: 0 }} animate={{ width: `${(set.rarity[r] / set.total) * 100}%` }} transition={{ type: 'spring', stiffness: 90, damping: 20 }} />
      ))}
    </div>
  )
}

export function SetCarousel({ onOpen, start }: { onOpen: (s: CardSet, i: number) => void; start: number }) {
  const v = useVersion()
  const sets = useMemo(() => buildSets(), [v])
  const { pos, index, go, onPan, onPanEnd } = useSwipe(sets.length, Math.min(window.innerWidth, 520) * 0.7, Math.min(start, sets.length - 1))
  const set = sets[index]
  const fit = useFit(280, 0.52, 0.74)
  const [dir, setDir] = useState(1)
  const [prev, setPrev] = useState(index)
  useEffect(() => { setDir(index >= prev ? 1 : -1); setPrev(index) }, [index])
  const hero = byId[set.top[0]?.card || set.deck.main[0].card]
  const done = set.complete ? Math.round((set.unique / set.total) * 100) : null
  return (
    <motion.section className="screen decks-screen" onPan={onPan} onPanEnd={onPanEnd}>
      <Ambient card={hero} colors={set.deck.colors} />
      <header className="topbar">
        <span className="brand"><span className="set-icon r-mythic" /> Hobbit Vault</span>
        <span className="topbar-meta">{index + 1} of {sets.length} sets</span>
      </header>
      <div className="deck-stage" ref={fit.ref} style={fit.style}>
        {sets.map((s, i) => <Slide key={s.code} set={s} i={i} pos={pos} onOpen={() => (i === index ? onOpen(s, i) : go(i))} />)}
      </div>
      <div className="deck-caption">
        <motion.div key={set.code} className="set-badge" initial={{ scale: 0.6, rotate: -20, opacity: 0 }} animate={{ scale: 1, rotate: 0, opacity: 1 }} transition={{ type: 'spring', stiffness: 260, damping: 16 }}>
          <SetSymbol set={set} size={30} />
          <span>{set.code}</span>
        </motion.div>
        <KineticTitle text={set.short} className="deck-title set-title" dir={dir} />
        <p className="deck-sub">
          {set.complete ? `${set.unique} of ${set.total} cards` : `${set.unique} ${set.unique === 1 ? 'card' : 'cards'}`}, {set.copies} {set.copies === 1 ? 'copy' : 'copies'}
        </p>
        {set.complete && <Completion set={set} />}
        <div className="deck-facts">
          {done !== null && <span className="chip chip-engine">{done}% complete</span>}
          <span className="chip">about {eur(set.value)}</span>
          {set.foils > 0 && <span className="chip">{set.foils} {set.foils === 1 ? 'foil' : 'foils'}</span>}
          {(['mythic', 'rare'] as const).filter((r) => set.rarity[r]).map((r) => (
            <span key={r} className="chip"><SetSymbol set={set} color={RARITY_HEX[r]} size={14} />{set.rarity[r]} {r === 'mythic' ? 'mythic' : 'rare'}{set.rarity[r] === 1 ? '' : 's'}</span>
          ))}
        </div>
        <button className="cta" onClick={() => onOpen(set, index)} style={{ ['--glow' as any]: COLOR_HEX[set.deck.colors[0]] }}>Open set</button>
        <div className="dots" role="tablist">
          {sets.map((s, i) => (
            <button key={s.code} role="tab" aria-selected={i === index} aria-label={s.full} className={`dot ${i === index ? 'on' : ''}`} onClick={() => go(i)} />
          ))}
        </div>
      </div>
    </motion.section>
  )
}
