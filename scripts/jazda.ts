/**
 * Ile razy auto wypada z drogi: node scripts/jazda.ts [--surowo] [--pad]
 * Ten sam kierowca na klawiaturze (wciska i puszcza strzałki, spóźnia się jak człowiek i prawie nie zdejmuje nogi z gazu)
 * jedzie sześcioma trasami: ciasną ulicą między domami, skosem, rondem, autostradą i zjazdem z niej. Domyślnie ma ograniczniki
 * i wspomaganie skręcania, a z `--surowo` samą fizykę; `--pad` to gałka zamiast strzałek. Liczy się środek auta za krawężnikiem. Opis fizyki: docs/DROGI.md.
 */
import {autoType} from '../src/shared/catalog/auta.ts'
import {clamp, type Point, tileKey} from '../src/shared/geo.ts'
import {type DriveView, type Pedals, type Rig, roll, zwrotnosc} from '../src/shared/jazda.ts'
import {naLinii, type Odcinek, rzut} from '../src/shared/pasy.ts'
import type {PlytaWezla} from '../src/shared/wezly.ts'
import {nawierzchnia, ulice, type Ulice} from '../tests/ulice.ts'

const FPS = 60
export interface Trasa {
  nazwa: string
  od: Point
  kat: number
  do: Point
  /** Ciasno: po obu stronach stoją domy */
  domy?: boolean
}

/** Od pierwszego pasa do pola `cel`, najkrócej jak się da */
function droga(m: Ulice, t: Trasa): number[][] {
  const {mapa} = m.g.world
  const start = mapa
    .na(t.od.x, t.od.y)
    .flatMap(p => p.odcinki)
    .filter(o => Math.cos(o.linia.p[3]! - t.kat) > 0.9 && Math.cos(o.linia.p.at(-1)! - t.kat) > 0.9)
    // Prawy pas: najdalszy od osi
    .toSorted((a, b) => bokOd(t, b) - bokOd(t, a))[0]!
  const skad = new Map<Odcinek, Odcinek | null>([[start, null]])
  const koszt = new Map([[start, start.linia.long]])
  const czeka = new Set([start])
  while (czeka.size) {
    const o = [...czeka].toSorted((a, b) => koszt.get(a)! - koszt.get(b)!)[0]!
    czeka.delete(o)
    const [x, y] = [o.linia.p.at(-4)!, o.linia.p.at(-3)!]
    if (Math.hypot(x - t.do.x - 0.5, y - t.do.y - 0.5) < 0.9) {
      const out: Odcinek[] = []
      for (let q: Odcinek | null = o; q; q = skad.get(q) ?? null) out.unshift(q)
      return out.flatMap(q => Array.from({length: Math.ceil(q.linia.long / 0.1)}, (_, i) => i * 0.1).map(s => punkt(q, s)))
    }
    for (const q of mapa.dalej(o)) {
      const ile = koszt.get(o)! + q.linia.long
      if (ile >= (koszt.get(q) ?? Infinity)) continue
      koszt.set(q, ile)
      skad.set(q, o)
      czeka.add(q)
    }
  }
  throw new Error(`Nie ma drogi: ${t.nazwa}`)
}
const punkt = (o: Odcinek, s: number): number[] => {
  const q = naLinii(o.linia, s, {x: 0, y: 0, z: 0, angle: 0})
  return [q.x, q.y, q.angle, q.z]
}
const bokOd = (t: Trasa, o: Odcinek): number =>
  (o.linia.p[1]! - t.od.y) * Math.cos(t.kat) - (o.linia.p[0]! - t.od.x) * Math.sin(t.kat)

/** O ile środek auta wystaje za krawężnik; ujemne na jezdni */
export function zaKraweznikiem(m: Ulice, r: Rig, szeroko: number): number {
  let best = 0.6
  for (const dx of [-0.4, 0, 0.4])
    for (const dy of [-0.4, 0, 0.4])
      for (const p of m.g.world.mapa.na(Math.floor(r.x + dx), Math.floor(r.y + dy)))
        for (const o of p.rodzaj === 'wezel' ? (p as PlytaWezla).pasy : p.odcinki) {
          const hit = rzut(o.linia, r.x, r.y, r.z ?? 0, 0.4)
          // Pas na rondzie i łącznicy jest szerszy niż na ulicy
          if (hit) best = Math.min(best, Math.abs(hit.bok) - (p.rodzaj === 'wezel' ? Math.max(szeroko, 0.24) : szeroko))
        }
  return best
}

export interface Wynik {
  /** Ile razy środek auta znalazł się za krawężnikiem */
  wypadl: number
  /** Ile razy było tak przy prędkości, przy której potrąca się ludzi */
  groznie: number
  /** Ile razy trzeba było stawiać auto z powrotem na trasie */
  zgubiony: number
  uderzyl: number
  sekundy: number
  tempo: number
}

/** Ten sam świat bez mapy pasów: zostaje sama fizyka */
const golySwiat = ({g: {world: w}}: Ulice): DriveView => ({
  kind: (x, y) => w.kind(x, y),
  road: (x, y) => w.road(x, y),
  blocked: (x, y) => w.blocked(x, y),
  surface: (x, y) => w.surface(x, y),
  bridgeInfo: (x, y) => w.bridgeInfo(x, y),
  pasy: (x, y) => w.pasy(x, y),
  spis: w.spis,
  townAt: () => null
})

const skret = (from: number, to: number): number => Math.atan2(Math.sin(to - from), Math.cos(to - from))

/** Prędkość, z jaką nieuważny kierowca wchodzi w zakręt */
const ZAKRET = 3.2

export function przejedz(m: Ulice, t: Trasa, auto: string, surowo: boolean, ziarno: number, pad = false, slad?: (r: Rig, p: Pedals, off: number) => void): Wynik {
  const linia = droga(m, t)
  const type = autoType(auto)
  const w = m.g.world
  const view: DriveView = surowo ? golySwiat(m) : w
  const [a] = linia
  const r: Rig = {x: a![0]!, y: a![1]!, angle: a![2]!, v: 0, side: 0, wheel: 0, z: a![3]!}
  const out: Wynik = {wypadl: 0, groznie: 0, zgubiony: 0, uderzyl: 0, sekundy: 0, tempo: 0}
  const szeroko = (czysta(m, t) ? 0.345 : 0.152) + 0.02
  let [i, klawisz, pusci, decyzja, obok, grozi, stoi, droga_, cicho] = [0, 0, 0, 0, false, false, 0, 0, 0]
  const oko: number[] = []
  const limit = FPS * 240
  let n = 0
  for (; n < limit && i < linia.length - 8; n++) {
    while (i < linia.length - 1 && Math.hypot(linia[i + 1]![0]! - r.x, linia[i + 1]![1]! - r.y) <= Math.hypot(linia[i]![0]! - r.x, linia[i]![1]! - r.y))
      i++
    const at = (d: number): number[] => linia[Math.min(linia.length - 1, i + Math.round(d * 10))]!
    const cel = at(0.45 + Math.max(0, r.v) * 0.22)
    const off = skret(r.angle, Math.atan2(cel[1]! - r.y, cel[0]! - r.x))
    // Oko widzi to, co było jedną dziesiątą sekundy temu, a palec stuka w strzałkę na tyle, ile wydaje się trzeba
    oko.push(off)
    const widzi = oko.length > 6 ? oko.shift()! : 0
    if (n >= decyzja) {
      const los = 0.75 + (((n * 31 + ziarno * 17) % 50) / 50) * 0.5
      const ile = Math.abs(widzi) > 0.07 ? Math.round(FPS * clamp((Math.abs(widzi) / zwrotnosc(Math.max(1, r.v))) * los + 0.03, 0.05, 0.3)) : 0
      klawisz = ile ? Math.sign(widzi) : 0
      pusci = n + ile
      // Kto dalej nie trafia w zakręt, ten po prostu trzyma dalej
      decyzja = n + Math.max(5, ile + (Math.abs(widzi) > 0.6 ? 0 : 5))
    }
    // W zakręcie strzałkę się trzyma, aż maska prawie patrzy tam, dokąd się jedzie
    if (Math.abs(widzi) > 0.4) [klawisz, pusci, decyzja] = [Math.sign(widzi), n + 2, n + 4]
    if (n >= pusci) klawisz = 0
    // Gałkę wychyla się tym mocniej, im bardziej nie w tę stronę patrzy maska, ale ręka trochę lata
    if (pad) klawisz = Math.abs(widzi) < 0.03 ? 0 : clamp(widzi * 1.8 + Math.sin(n * 0.11 + ziarno) * 0.08, -1, 1)
    const widac = Math.max(...[0.4, 0.8, 1.2, 1.2 + r.v * 0.12].map(d => Math.abs(skret(r.angle, at(d)[2]!))))
    const p: Pedals = {gas: 1, brake: 0, wheel: klawisz, hand: false, ...(!surowo && {pomoc: true})}
    if (widac > 0.6 && r.v > ZAKRET) Object.assign(p, {gas: 0, brake: 1})
    const {hit} = roll(r, p, type, view, 1 / FPS, false, {front: 0.3, back: -0.3, half: 0.14})
    slad?.(r, p, off)
    droga_ += Math.abs(r.v) / FPS
    if (hit > 1 && n > cicho) {
      out.uderzyl++
      cicho = n + 30
    }
    const za = zaKraweznikiem(m, r, szeroko)
    if (za > 0 && !obok) out.wypadl++
    obok = za > (obok ? -0.05 : 0)
    if (za > 0 && r.v >= 3 && !grozi) out.groznie++
    grozi = za > (grozi ? -0.05 : 0) && (grozi || r.v >= 3)
    stoi = Math.abs(r.v) < 0.15 ? stoi + 1 : 0
    if (stoi > FPS * 1.5 || Math.hypot(linia[i]![0]! - r.x, linia[i]![1]! - r.y) > 1.3) {
      out.zgubiony++
      const q = linia[Math.min(linia.length - 1, i + 6)]!
      Object.assign(r, {x: q[0], y: q[1], angle: q[2], z: q[3], v: 0, side: 0, wheel: 0})
      stoi = 0
      obok = grozi = false
    }
  }
  out.sekundy = n / FPS
  out.tempo = droga_ / out.sekundy
  return out
}
const czysta = (m: Ulice, t: Trasa): boolean => m.g.world.pasy(t.od.x, t.od.y) !== 0

/** Wszystkie trasy na jednej łące */
export function plansza(): {m: Ulice; trasy: Trasa[]} {
  const m = ulice(110)
  const w = m.g.world
  w.townAt = () => null
  const lamana = (...p: [number, number][]): void => {
    for (let i = 1; i < p.length; i++) m.ulica({x: p[i - 1]![0], y: p[i - 1]![1]}, {x: p[i]![0], y: p[i]![1]})
  }
  // Ciasna: zakręty co kilka pól i boczne uliczki
  lamana([0, 0], [8, 0], [8, 5], [14, 5], [14, 0], [22, 0], [22, 7], [14, 7], [14, 11], [24, 11])
  lamana([8, 5], [8, 9])
  lamana([4, 0], [4, 6])
  lamana([18, 0], [18, -5])
  // Skos z widełkami po drodze
  lamana([0, 20], [6, 20], [14, 28], [20, 28], [26, 22], [32, 22])
  lamana([10, 24], [6, 28])
  // Rondo: dojazd i dwa wyloty
  m.g.put(m.p, 41, 11)
  m.g.do(m.p, {t: 'wezel', type: 'rondo', x: 40, y: 10, turn: 0, n: 0, przekroj: 0, kind: nawierzchnia('asfalt')})
  lamana([28, 11], [39, 11])
  lamana([43, 11], [54, 11])
  lamana([41, 13], [41, 24])
  // Autostrada z łukiem i skosem
  const szosa = (path: [number, number][]): void => {
    for (let i = 0; i < path.length - 1; i += 40) {
      const part = path.slice(i, i + 41)
      const mid = part[part.length >> 1]!
      m.g.put(m.p, mid[0], mid[1])
      m.g.do(m.p, {t: 'droga', path: part, kind: nawierzchnia('autostrada'), przekroj: 5})
    }
  }
  const sciezka: [number, number][] = [[0, 50]]
  const idz = (dx: number, dy: number, n: number): void => {
    for (let k = 0; k < n; k++) sciezka.push([sciezka.at(-1)![0] + dx, sciezka.at(-1)![1] + dy])
  }
  idz(1, 0, 24)
  idz(1, 1, 8)
  idz(1, 0, 14)
  idz(0, 1, 16)
  idz(-1, 0, 20)
  szosa(sciezka)
  // Zjazd: diament na autostradzie
  m.g.put(m.p, 77, 44)
  m.g.do(m.p, {t: 'wezel', type: 'diament', x: 70, y: 40, turn: 0, n: 0, przekroj: 0, kind: nawierzchnia('autostrada')})
  const wezel = [...w.spis.all.values()].find(q => q.type === 'diament')!
  const port = w.spis.plyta(wezel).porty!.find(q => q.d === 6)
  const y = port!.y
  szosa(Array.from({length: 18}, (_, k): [number, number] => [52 + k, y]))
  const dol = w.spis.plyta(wezel).porty!.find(q => q.d === 4)!
  lamana([dol.x, dol.y + 1], [dol.x, dol.y + 9])
  const E = 0
  const trasy: Trasa[] = [
    {nazwa: 'ciasna ulica', od: {x: 1, y: 0}, kat: E, do: {x: 23, y: 11}, domy: true},
    {nazwa: 'skos', od: {x: 1, y: 20}, kat: E, do: {x: 31, y: 22}},
    {nazwa: 'rondo prosto', od: {x: 29, y: 11}, kat: E, do: {x: 53, y: 11}},
    {nazwa: 'rondo w lewo i dół', od: {x: 29, y: 11}, kat: E, do: {x: 41, y: 23}},
    {nazwa: 'autostrada', od: {x: 1, y: 50}, kat: E, do: {x: 30, y: 73}},
    {nazwa: 'zjazd', od: {x: 54, y}, kat: E, do: {x: dol.x, y: dol.y + 8}}
  ]
  const ciasno = new Set<number>()
  for (let px = -3; px < 28; px++)
    for (let py = -6; py < 14; py++) if (!w.road(px, py)) ciasno.add(tileKey(px, py))
  w.blocked = (px, py) => ciasno.has(tileKey(px, py))
  return {m, trasy}
}

/** Wolne, zwykłe, szybkie i bardzo szybkie */
export const AUTA = ['maluch', 'golf', 'teslunia-3', 'lambo'] as const

if (import.meta.main) {
  const [surowo, pad] = ['--surowo', '--pad'].map(f => process.argv.includes(f)) as [boolean, boolean]
  const {m, trasy} = plansza()
  console.log(`Auta: ${AUTA.join(', ')}; ${surowo ? 'sama fizyka' : 'ograniczniki i wspomaganie'}, ${pad ? 'pad' : 'klawiatura'}`)
  console.table(
    trasy.map(t => {
      const wyniki = AUTA.flatMap(a => [1, 2, 3].map(z => przejedz(m, t, a, surowo, z, pad)))
      const suma = (k: keyof Wynik): number => wyniki.reduce((s, q) => s + q[k], 0)
      return {
        trasa: t.nazwa,
        przejazdy: wyniki.length,
        wypadl: suma('wypadl'),
        'przy 47+ km/h': suma('groznie'),
        uderzyl: suma('uderzyl'),
        zgubiony: suma('zgubiony'),
        'tempo km/h': Math.round(clamp((suma('tempo') / wyniki.length) * (110 / 7), 0, 999)),
        's/przejazd': Math.round((suma('sekundy') / wyniki.length) * 10) / 10
      }
    })
  )
}
