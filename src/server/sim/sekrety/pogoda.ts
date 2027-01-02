import {stopTypeOf} from '../../../shared/catalog/przystanki.ts'
import {hourAt, weatherAt, YEAR_MS, yearAt} from '../../../shared/climate.ts'
import {weatherNow} from '../../../shared/events.ts'
import {countDirs, type Dir, dirsOf, distance, DX, DY, hasDir, opposite, tileKey} from '../../../shared/geo.ts'
import {msg} from '../../../shared/i18n/tlumacz.ts'
import {snowyIn, troubleAt} from '../../../shared/seasons.ts'
import {cofaSie, pelnia} from '../../../shared/sekrety/scenki.ts'
import {sekret} from '../../do/sekrety.ts'
import type {Game} from '../../game.ts'
import type {Player} from '../../types.ts'
import {peronyObok} from './ludzie.ts'
import {blisko, type Trwa, trwajace, wPoblizu, wystaw, zmien} from './scenki.ts'
import {wokol, wolne} from './zwierzeta.ts'

// Easter eggi pogody i pory dnia. Warunek liczy się z tego samego zegara, który maluje niebo na ekranie.

const S = 1000
const MIN = 60 * S

// --- Piorun w semafor ---

export const burza = (g: Game): boolean => weatherNow(g.time).storm > 0.5
/** Miga tylko obraz: sygnał, którego słuchają pociągi, zostaje prawdziwy */
export function semafor(g: Game, p: Player): Trwa | null {
  for (const id of g.world.signalGrid.near(p.x, p.y, 13)) {
    const s = g.world.signals.get(id)
    if (!s || s.strzalka || distance(s.x, s.y, p.x, p.y) > 12 || blisko(g, 'semafor-dyskoteka', s.x, s.y, 1)) continue
    return wystaw(g, {co: 'semafor-dyskoteka', x: s.x + 0.5, y: s.y + 0.5, ref: s.id, do: g.time + 62 * S, widac: {po: 1500, zasieg: 13}})
  }
  return null
}

// --- Bałwan ---

export const sniezno = (g: Game, p: Player): boolean =>
  yearAt(g.time).snow > 0.6 && snowyIn(g.world.biome(Math.floor(p.x), Math.floor(p.y)), g.time)
/** Stoi do roztopów, a potem jeszcze chwilę leży po nim marchewka */
const MARCHEWKA = 7 * MIN
export function balwan(g: Game, p: Player): Trwa | null {
  for (const q of wokol(g, p, 2, 7)) {
    if (!wolne(g, q.x, q.y) || !g.world.townNear(q.x, q.y, 12) || blisko(g, 'balwan-konduktor', q.x, q.y, 24)) continue
    const wiosna = (Math.floor(g.time / YEAR_MS) + 1) * YEAR_MS
    return wystaw(g, {
      co: 'balwan-konduktor',
      x: q.x + 0.5,
      y: q.y + 0.5,
      kat: Math.atan2(p.y - q.y - 0.5, p.x - q.x - 0.5),
      do: wiosna + MARCHEWKA,
      widac: {po: 6000, zasieg: 11}
    })
  }
  return null
}

// --- Tęcza ---

export function poDeszczu(g: Game): boolean {
  const [teraz, hour] = [weatherNow(g.time), hourAt(g.time)]
  if (hour < 7 || hour > 18.5 || teraz.rain > 0.15 || teraz.clouds > 0.75 || teraz.snowfall > 0.1) return false
  return weatherAt(g.time - 100 * S).rain > 0.3
}
export function tecza(g: Game, p: Player): Trwa | null {
  for (const q of wokol(g, p, 11, 18)) {
    if (!wolne(g, q.x, q.y) || blisko(g, 'koniec-teczy', q.x, q.y, 60)) continue
    return wystaw(g, {
      co: 'koniec-teczy',
      x: q.x + 0.5,
      y: q.y + 0.5,
      // Łuk odchodzi od garnka w tę samą stronę, z której przyszedł gracz, więc cały jest przed nim
      kat: Math.atan2(q.y - p.y, q.x - p.x) + Math.PI / 2 + (g.random() - 0.5) * 0.6,
      do: g.time + 3.5 * MIN,
      widac: {po: 0, zasieg: 2.4}
    })
  }
  return null
}
function stepTecza(g: Game): void {
  for (const t of trwajace(g, 'koniec-teczy')) {
    if (t.etap) continue
    for (const p of wPoblizu(g, t.x, t.y, 2.4)) {
      // Jedna złotówka dla pierwszej osoby. Następni oglądają garnek.
      g.earn(p, 1)
      g.toast(p, msg('Na końcu tęczy: {ile:zl}. Podatek już potrącony.', {ile: 1}), 'dobrze')
      zmien(g, t, {etap: 1})
      break
    }
  }
}

// --- Jajko na szynie ---

export const upal = (g: Game): boolean => troubleAt(g.time) === 'upal'
export function jajko(g: Game, p: Player): Trwa | null {
  const {world: w} = g
  for (const q of wokol(g, p, 2, 9, 150)) {
    const mask = w.rail(q.x, q.y)
    if (countDirs(mask) !== 2 || w.road(q.x, q.y) || w.bridge(q.x, q.y) || w.wiadukt(q.x, q.y)) continue
    const d = dirsOf(mask)[0]!
    if (!hasDir(mask, opposite(d)) || w.stationAt.has(tileKey(q.x, q.y))) continue
    const bok = ((d + 2) & 7) as Dir
    const l = Math.hypot(DX[bok], DY[bok])
    const [x, y] = [q.x + 0.5 + (DX[bok] / l) * 0.52, q.y + 0.5 + (DY[bok] / l) * 0.52]
    if (!g.canStand(x, y) || w.blocked(Math.floor(x), Math.floor(y))) continue
    return wystaw(g, {
      co: 'jajko-na-szynie',
      x,
      y,
      kat: Math.atan2(-DY[bok], -DX[bok]),
      do: g.time + 45 * S,
      widac: {po: 4000, zasieg: 11}
    })
  }
  return null
}

// --- Latarnik ---

export const mglisto = (g: Game): boolean => weatherNow(g.time).fog > 0.5
export function latarnik(g: Game, p: Player): Trwa | null {
  for (const q of wokol(g, p, 5, 8)) {
    const [x, y] = [q.x + 0.5, q.y + 0.5]
    const far = distance(x, y, p.x, p.y)
    const [dx, dy] = [(p.x - x) / far, (p.y - y) / far]
    const tor: [number, number][] = [
      [x, y],
      [p.x - dx * 1.5, p.y - dy * 1.5]
    ]
    const czysto = Array.from({length: 12}, (_, i) => i / 11).every(u => {
      const [sx, sy] = [x + (tor[1]![0] - x) * u, y + (tor[1]![1] - y) * u]
      return g.canStand(sx, sy) && !g.world.blocked(Math.floor(sx), Math.floor(sy)) && !g.world.rail(Math.floor(sx), Math.floor(sy))
    })
    if (!czysto) continue
    return wystaw(g, {
      co: 'latarnik-we-mgle',
      x: tor[1]![0],
      y: tor[1]![1],
      kat: Math.atan2(dy, dx),
      tor,
      do: g.time + 50 * S,
      widac: {po: 9000, zasieg: 11}
    })
  }
  return null
}

// --- 3:33 ---

function trzecia(g: Game): void {
  if (!cofaSie(hourAt(g.time))) return
  for (const {player: p} of g.sessions.values()) {
    for (const s of peronyObok(g, p.x, p.y, 8)) {
      if (!MAJA_ZEGAR.has(stopTypeOf(s).id)) continue
      sekret(g, p, 'trzecia-trzydziesci-trzy')
      break
    }
  }
}
/** Przystanki, których model ma tarczę zegara; pilnuje tego test */
export const MAJA_ZEGAR: ReadonlySet<string> = new Set([
  'rail-2',
  'rail-3',
  'rail-4',
  'rail-5',
  'rail-dlugi',
  'rail-stacyjka',
  'rail-wyspa',
  'rail-zegar',
  'rail-glowny',
  'tram-hala'
])

// --- Wilk ---

export const wyje = (g: Game): boolean => {
  const h = hourAt(g.time)
  return pelnia(g.time) && (h > 22 || h < 3)
}
export function wilk(g: Game, p: Player): Trwa | null {
  for (const q of wokol(g, p, 9, 14)) {
    if (!wolne(g, q.x, q.y) || g.world.townAt(q.x, q.y) || blisko(g, 'wilk-czy-york', q.x, q.y, 30)) continue
    return wystaw(g, {
      co: 'wilk-czy-york',
      x: q.x + 0.5,
      y: q.y + 0.5,
      kat: Math.atan2(p.y - q.y, p.x - q.x),
      do: g.time + 2 * MIN,
      widac: {po: 0, zasieg: 4}
    })
  }
  return null
}

// --- Parasol ---

export const wieje = (g: Game): boolean => {
  const w = weatherNow(g.time)
  return w.wind > 0.55 && w.snowfall < 0.2
}
const LOT = 6.5
export function parasol(g: Game, p: Player): Trwa | null {
  for (const q of wokol(g, p, 2, 6)) {
    if (!g.canStand(q.x + 0.5, q.y + 0.5) || g.world.blocked(q.x, q.y) || g.world.rail(q.x, q.y)) continue
    const kat = g.random() * Math.PI * 2
    const [x, y] = [q.x + 0.5 + Math.cos(kat) * LOT, q.y + 0.5 + Math.sin(kat) * LOT]
    if (!wolne(g, Math.floor(x), Math.floor(y)) || distance(x, y, p.x, p.y) > 12) continue
    return wystaw(g, {
      co: 'odlot-z-parasolem',
      x: q.x + 0.5,
      y: q.y + 0.5,
      kat,
      tor: [
        [q.x + 0.5, q.y + 0.5],
        [x, y]
      ],
      do: g.time + 17 * S,
      widac: {po: 4500, zasieg: 13}
    })
  }
  return null
}

/** Kto podszedł, ten zdradził sekret wszystkim: wilk maleje na każdym ekranie naraz */
function stepWilk(g: Game): void {
  for (const w of trwajace(g, 'wilk-czy-york')) if (!w.etap && !wPoblizu(g, w.x, w.y, 4).next().done) zmien(g, w, {etap: 1})
}

export function stepPogodaSekrety(g: Game): void {
  stepWilk(g)
  stepTecza(g)
  trzecia(g)
}
