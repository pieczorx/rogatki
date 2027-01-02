import {carMask, roadType, wlasciciel} from './drogi.ts'
import {bit, type Dir, DX, DY, hasDir, isDiagonal, opposite, type Point, turn} from './geo.ts'
import {type Msg, msg} from './i18n/tlumacz.ts'
import {kierunekPlacu, MYTO, obrotPlacu, plac, type PlacMyta, srodekPlacu, toMyto, zPlacu} from './myto.ts'
import {MYTO_ODSTEP} from './oplaty.ts'
import {czytaj, type Przekroj, zapisz} from './pasy.ts'
import {Arkusz, type PlanWezla, planujWezel, type UkladView, type Zmiana} from './ukladanie.ts'
import {placNa, polaWezla, przekrojWezla, typWezla, type Wezel} from './wezly.ts'
import {isBuildable} from './worldgen.ts'

// Bramki stawia się jednym kliknięciem w prosty kawałek własnej drogi. Gdzie dokładnie staną i co się wtedy zmieni, liczy ten
// plik, tak samo dla podglądu i dla serwera.

const NIE_TA_DROGA = 'Bramki stoją na autostradzie albo na ekspresówce'
const KRZYWA = 'Tu droga skręca albo się krzyżuje. Bramki chcą {n} pól prostej.'
const CUDZA = 'Bramki stawia ten, do kogo należy droga'
const WODA = 'Bramki stoją na lądzie, nie na moście ani w tunelu'
const TORY = 'Tędy biegną tory, a pociąg za bramki nie zapłaci'

/** O tyle pól wzdłuż drogi bramki same się dosuwają, żeby ominąć zakręt albo dom */
const DOSUN = [0, 1, -1, 2, -2, 3, -3] as const

interface Prosta {
  p: Przekroj
  dir: Dir
  kol: number
}
/** Prosta droga na tym polu: jej przekrój, kierunek i która to kolumna od lewej */
function prosta(v: UkladView, {x, y}: Point): Prosta | null {
  const z = czytaj(v.pasy(x, y))
  const mask = carMask(v, x, y)
  if (!z) {
    const dir = ([2, 4] as const).find(d => mask && !(mask & ~(bit(d) | bit(opposite(d)))))
    return dir === undefined ? null : {p: przekrojWezla(0)!, dir, kol: 0}
  }
  if (z.rola !== 'prosta' || isDiagonal(z.dir) || v.road(x, y) & ~(bit(z.dir) | bit(opposite(z.dir)))) return null
  return {p: z.przekroj, dir: z.dir, kol: z.kol}
}

/** Pola dawnej drogi pod placem: plaster po plastrze, w każdym od lewej */
function podPlacem(pl: PlacMyta, w: Wezel): Point[][] {
  const p = przekrojWezla(w.przekroj)!
  return Array.from({length: pl.long}, (_, i) =>
    Array.from({length: p.wide}, (_, kol) => {
      const q = zPlacu(pl, w, i + 0.5 - pl.long / 2, kol + 0.5 - p.wide / 2)
      return {x: Math.floor(q.x), y: Math.floor(q.y)}
    })
  )
}

const zly = (error: Msg, zle: Point[]): PlanWezla => ({error, zle, zmiany: [], pola: [], cost: 0, dojazdy: 0})

/** Co stoi na przeszkodzie na samej drodze; resztę, czyli domy i cudzą ziemię obok, sprawdza już zwykły węzeł */
function przeszkoda(v: UkladView, pl: PlacMyta, w: Wezel, {p, dir}: Prosta, me: number): PlanWezla | null {
  const plastry = podPlacem(pl, w)
  const zle = (bad: (q: Point, kol: number) => boolean): Point[] => plastry.flatMap(list => list.filter((q, kol) => bad(q, kol)))
  const krzywe = zle((q, kol) => {
    const k = prosta(v, q)
    return !k || k.p !== p || k.kol !== kol || (p.id ? k.dir !== dir : (k.dir & 3) !== (dir & 3)) || v.surface(q.x, q.y) !== w.kind
  })
  if (krzywe.length) return zly(msg(KRZYWA, {n: pl.long}), krzywe)
  for (const [bad, error] of [
    [zle(q => wlasciciel(v, q.x, q.y) !== me), CUDZA],
    [zle(q => !isBuildable(v.kind(q.x, q.y))), WODA],
    [zle(q => (v.rail(q.x, q.y) | v.tram(q.x, q.y)) !== 0), TORY]
  ] as const)
    if (bad.length) return zly(error, bad)
  const tu = srodekPlacu(pl, w)
  for (const inne of v.spis.all.values()) {
    if (!toMyto(inne)) continue
    const tam = srodekPlacu(placNa(inne), inne)
    if (Math.hypot(tam.x - tu.x, tam.y - tu.y) < MYTO_ODSTEP)
      return zly(msg('Za blisko następnych bramek. Między jednymi a drugimi ma być {n} pól.', {n: MYTO_ODSTEP}), [])
  }
  return null
}

/** Bramki, które staną po kliknięciu w to pole. Gdy się nie da, węzła może nie być, a powód jest w planie. */
export function planujMyto(v: UkladView, at: Point, me: number): {wezel: Wezel | null; plan: PlanWezla} {
  const kind = v.surface(at.x, at.y)
  if (!v.road(at.x, at.y) || !typWezla(MYTO)!.roads.includes(roadType(kind).key)) return {wezel: null, plan: zly(NIE_TA_DROGA, [at])}
  const tu = prosta(v, at)
  if (!tu) return {wezel: null, plan: zly(msg(KRZYWA, {n: 7}), [at])}
  const {p, dir, kol} = tu
  const pl = plac(p)
  const r = turn(dir, 2)
  const wszerz = p.wide / 2 - 0.5 - kol
  let pierwszy: {wezel: Wezel; plan: PlanWezla} | null = null
  for (const by of DOSUN) {
    const [cx, cy] = [at.x + 0.5 + DX[dir] * by + DX[r] * wszerz, at.y + 0.5 + DY[dir] * by + DY[r] * wszerz]
    const [w, h] = DX[dir] ? [pl.long, pl.wide] : [pl.wide, pl.long]
    const wezel: Wezel = {id: 0, type: MYTO, x: cx - w / 2, y: cy - h / 2, turn: obrotPlacu(dir), n: 0, przekroj: p.id, kind, owner: me}
    const plan = przeszkoda(v, pl, wezel, tu, me) ?? planujWezel(v, wezel, me)
    if (!plan.error) return {wezel, plan}
    pierwszy ??= {wezel, plan}
  }
  return pierwszy!
}

/** Po rozbiórce zostaje droga, taka sama jak przed budową bramek */
export function zerwijMyto(v: UkladView, w: Wezel): Zmiana[] {
  const a = new Arkusz(v)
  const pl = placNa(w)
  const p = przekrojWezla(w.przekroj)!
  const dir = kierunekPlacu(w)
  const plastry = podPlacem(pl, w)
  const wyloty = ([
    [plastry.at(-1)!, dir],
    [plastry[0]!, opposite(dir)]
  ] as const).flatMap(([list, d]) => list.filter(q => hasDir(v.road(q.x, q.y), d)).map(({x, y}) => ({x, y, d})))
  for (const q of polaWezla(w)) a.zdejmij(q.x, q.y)
  for (const [i, list] of plastry.entries())
    for (const [kol, q] of list.entries()) {
      const road = (i ? bit(opposite(dir)) : 0) | (i < plastry.length - 1 ? bit(dir) : 0)
      a.set(q.x, q.y, {road, pasy: p.id ? zapisz({rola: 'prosta', przekroj: p, dir, kol}) : 0, surface: w.kind})
    }
  for (const q of wyloty) a.lacz(q.x, q.y, q.d)
  return a.zmiany()
}
