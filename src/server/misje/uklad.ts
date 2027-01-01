import {payLevel, RUN_SPEED} from '../../shared/balance.ts'
import {distance, type Point} from '../../shared/geo.ts'
import {type Misja, type MisjaKrok, type Postac, RODZINA_IDS} from '../../shared/misje.ts'
import {hash, type Random, sequence} from '../../shared/random.ts'
import type {Game} from '../game.ts'
import type {Player} from '../types.ts'
import {droga} from './droga.ts'
import {PEWNE, RODZAJ_IDS, RODZAJE} from './katalog.ts'
import {czyNie, nowicjusz, Okolica} from './okolica.ts'
import type {Krok, Szkic} from './rodzaj.ts'

/** Układanie propozycji: który rodzaj, gdzie, ile to drogi i ile za to dać */

/** Tyle prób na jedną propozycję; każda to kilka tanich pytań i parę krótkich dróg */
const PROBY = 8
/** Ile razy próbuje się tych rodzajów, które układają się wszędzie, gdy żaden inny nie wyszedł */
const PEWNE_PROBY = 3
/** Propozycja sama się dezaktualizuje, żeby na mapie coś się działo */
export const OFERTA_MS = 12 * 60_000
/** A taka, która zależy od pory, pogody albo ludzi obok, dużo szybciej */
const CHWILOWA_MS = 3 * 60_000
/** Całe chodzenie w jednej z pierwszych spraw, razem z dojściem do zleceniodawcy */
const BLISKO = 110
/** Ostatnie misje, których już się nie proponuje */
const ODPOCZYNEK = 14

const stoja = (p: Player): Postac[] =>
  p.misje.flatMap(m => [...(m.giver ? [m.giver] : []), ...(m.offer ? [] : m.steps.flatMap(k => (k.kto ? [k.kto] : [])))])

function waga(p: Player, kind: string, zajete: ReadonlySet<string>): number {
  const r = RODZAJE[kind]!
  if ((r.poziom ?? 1) > p.level || p.misje.some(m => m.kind === kind) || (nowicjusz(p) && !r.start)) return 0
  if (r.watek) {
    // Historia idzie po kolei i tylko jedna część naraz
    if ((p.watki[r.watek.id] ?? 0) !== r.watek.czesc - 1 || p.misje.some(m => m.watek?.id === r.watek!.id)) return 0
    if (zajete.has(r.rodzina)) return 0
    return r.watek.czesc > 1 ? 9 : 1.5
  }
  if (p.misjeLog.slice(-ODPOCZYNEK).includes(kind) || zajete.has(r.rodzina)) return 0
  return p.misjeLog.includes(kind) ? 0.6 : 2
}

/** Nowa propozycja dla gracza albo null, gdy tym razem nic nie pasuje. `tylko` wymusza rodzaj, do testów. */
export function uloz(g: Game, p: Player, tylko?: string): Misja | null {
  const los = sequence(hash(p.id, g.tick, g.world.gen.seed))
  const zajete = new Set<string>(p.misje.filter(m => m.offer).map(m => m.rodzina))
  if (zajete.size >= RODZINA_IDS.length) zajete.clear()
  const wagi = new Map((tylko ? [tylko] : RODZAJ_IDS).map(k => [k, tylko ? 1 : waga(p, k, zajete)]))
  for (let i = 0; i < PROBY; i++) {
    const kind = losuj(wagi, los())
    if (!kind) break
    const m = sprobuj(g, p, los, kind)
    if (m) return m
    if (!tylko) wagi.set(kind, 0)
  }
  if (tylko) return null
  // W głuszy i w małym przysiółku prawie nic się nie układa, a propozycje mają być zawsze trzy
  const od = Math.floor(los() * PEWNE.length)
  for (let i = 0; i < PEWNE.length * PEWNE_PROBY; i++) {
    const kind = PEWNE[(od + i) % PEWNE.length]!
    const m = p.misje.some(q => q.kind === kind) ? null : sprobuj(g, p, los, kind)
    if (m) return m
  }
  return null
}

function sprobuj(g: Game, p: Player, los: Random, kind: string): Misja | null {
  const r = RODZAJE[kind]!
  const o = new Okolica(g, p, los, stoja(p))
  try {
    return r.gdy?.(o) === false ? null : zmierz(g, p, kind, r.zrob(o))
  } catch (error) {
    if (!czyNie(error)) console.error('[misja]', kind, error)
    return null
  }
}

function losuj(wagi: ReadonlyMap<string, number>, roll: number): string | null {
  let left = 0
  for (const w of wagi.values()) left += w
  left *= roll
  for (const [kind, w] of wagi) {
    left -= w
    if (w > 0 && left < 0) return kind
  }
  return null
}

/** Miejsca, które trzeba odwiedzić w tym kroku, w rozsądnej kolejności */
function miejsca(k: MisjaKrok, od: Point): Point[] {
  if (k.co === 'sledz') return k.trasa!.map(([x, y]) => ({x, y})).slice(-1)
  if (!k.punkty) return k.at ? [k.at] : []
  if (k.kolejno) return k.punkty
  const left = [...k.punkty]
  const out: Point[] = []
  for (let at = od; left.length; at = out.at(-1)!) {
    left.sort((a, b) => distance(a.x, a.y, at.x, at.y) - distance(b.x, b.y, at.x, at.y))
    out.push(left.shift()!)
  }
  return out
}

/** Przechodzi całą misję po mapie. Jeśli gdzieś nie da się dojść, misji nie ma. */
function zmierz(g: Game, p: Player, kind: string, s: Szkic): Misja | null {
  const dojscie = droga(g, p, s.kto)
  if (!dojscie) return null
  let at: Point = s.kto
  let pola = 0
  let naCzas = false
  const steps: MisjaKrok[] = []
  for (const {naCzas: zapas, ...k} of s.kroki as Krok[]) {
    let odcinek = 0
    for (const q of miejsca(k, at)) {
      if (k.warunek === 'statek' || k.warunek === 'pociag') odcinek += distance(at.x, at.y, q.x, q.y)
      else {
        const way = droga(g, at, q, k.warunek === 'sucho' || k.warunek === 'auto')
        if (!way) return null
        odcinek += way.pola
        if (k.rywal && k.co === 'idz') k.trasa = way.trasa
      }
      at = q
    }
    pola += odcinek
    if (zapas !== undefined) {
      naCzas = true
      k.czas = Math.round((odcinek / RUN_SPEED) * zapas * 1000) + 4000
      // Rywal wpada na metę równo z końcem czasu
      if (k.rywal) k.tempo = odcinek / (k.czas / 1000)
    }
    steps.push(k)
  }
  if (nowicjusz(p) && pola + dojscie.pola > BLISKO) return null
  const wysilek = 15 + Math.min(pola, 220) * 0.65 + Math.min(dojscie.pola, 60) * 0.3 + s.trud * 18
  const r = RODZAJE[kind]!
  return {
    id: nowyId(g, p),
    kind,
    rodzina: r.rodzina,
    title: s.title,
    prosba: s.prosba,
    puenta: s.puenta,
    giver: s.kto,
    steps,
    step: 0,
    money: Math.round((wysilek * (naCzas ? 1.2 : 1) * (0.8 + payLevel(p.level) * 0.2)) / 10) * 10,
    xp: Math.round(8 + pola / 15 + s.trud * 3),
    droga: Math.round(pola),
    offer: true,
    until: g.time + (r.gdy ? CHWILOWA_MS : OFERTA_MS),
    ...(r.watek && {watek: r.watek})
  }
}

/** Numer wystarczy niepowtarzalny u jednego gracza, więc nie zużywamy numerów świata */
function nowyId(g: Game, p: Player): number {
  let id = Math.floor(g.time / 50) % 2 ** 30
  while (p.misje.some(m => m.id === id)) id++
  return id
}
