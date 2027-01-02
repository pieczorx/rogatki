import {chunkAt} from '../../shared/geo.ts'
import {Terrain} from '../../shared/worldgen.ts'
import {world} from '../world.ts'
import {Shape} from './kit.ts'
import {blendAt, blended, PAINTS, type Tone} from './paleta.ts'

/**
 * Podwórko w kolorze krainy. Modele mają trawnik z łąk, więc namiot na pustyni stał na zielonym kwadracie.
 * Tu trawnik dostaje barwę ziemi, na której budynek naprawdę stoi, a reszta modelu się nie zmienia.
 */

/** Zieleń, po którą się tu przychodzi: ktoś ją podlewa, więc zostaje zielona w każdej krainie */
const ZIELONE: ReadonlySet<string> = new Set(['park', 'skwer', 'dzialki', 'ogrodniczy', 'palmiarnia', 'stadion'])
/** Tu zielona zostaje sama murawa i klomby, a dokoła jest już ziemia z krainy */
const MURAWA: ReadonlySet<string> = new Set(['boiskowiejskie', 'minigolf', 'zuzel', 'palac', 'wersal', 'zamekbajkowy'])

/** Trawnik modelu leży najniżej; wyżej są klomby, boiska i trawa na dachu, którą zostawia się w spokoju */
const TRAWNIK = 0.0065
const NISKO = 0.07
/** Pory roku z `kit.ts`, przesunięte tak, jak leżą w czwartym bajcie */
const [ZWYKLY, TRAWA, CZYSTY] = [0, 2, 6].map(k => k * 32) as [number, number, number]

const jasnosc = ([r, g, b]: Tone): number => r * 0.3 + g * 0.6 + b * 0.1
/** Jasność zwykłego trawnika z modeli: ciemniejszy i jaśniejszy od niego zostają takie także na piasku */
const WZOR = 0.36

const gotowe = new WeakMap<Shape, Map<string, Shape>>()

/** Pole, na którym stoi budynek, a nie jezdnia ani zboże: uprawa pod domem znika */
function teren(x: number, y: number): Terrain {
  const kind = world.chunks.has(chunkAt(x, y)) ? world.kind(x, y) : Terrain.GRASS
  return kind === Terrain.BEACH || kind === Terrain.FOREST || kind === Terrain.HILL ? kind : Terrain.GRASS
}

/** Ten sam model z podwórkiem dobranym do miejsca; na łąkach oddaje to, co dostał. `x` i `y` to środek budynku. */
export function naPodlozu(shape: Shape, type: string, x: number, y: number): Shape {
  if (ZIELONE.has(type)) return shape
  const [tx, ty] = [Math.floor(x), Math.floor(y)]
  const m = blendAt(tx, ty)
  const t = Math.round(m.t * 4) / 4
  const kind = teren(tx, ty)
  if (!m.a && !t && kind !== Terrain.BEACH) return shape
  const key = `${m.a} ${t ? m.b : m.a} ${t} ${kind}`
  let znane = gotowe.get(shape)
  if (!znane) gotowe.set(shape, (znane = new Map()))
  let out = znane.get(key)
  if (!out) {
    const wyzej = MURAWA.has(type) ? TRAWNIK : NISKO
    const plaza = kind === Terrain.BEACH
    const {seasonal} = PAINTS[t > 0.5 ? m.b : m.a]!
    znane.set(key, (out = przemaluj(shape, blended({...m, t}, p => p.land[kind][0]), wyzej, !seasonal ? CZYSTY : plaza ? ZWYKLY : null)))
  }
  return out
}

/** Kopia z innym kolorem trawnika; `pora` zmienia też to, czy leży na nim śnieg. Położenia są wspólne z oryginałem. */
export function przemaluj(s: Shape, ton: Tone, wyzej: number, pora: number | null): Shape {
  const [color, fx] = [Float32Array.from(s.color), Uint8Array.from(s.fx)]
  for (let i = 0; i < fx.length; i += 4) {
    const v = (i / 4) * 3
    if (fx[i + 3]! >> 5 !== TRAWA >> 5 || s.position[v + 1]! > wyzej) continue
    const wlasna = jasnosc([color[v]!, color[v + 1]!, color[v + 2]!])
    const k = Math.min(1.12, Math.max(0.86, wlasna / WZOR))
    for (let n = 0; n < 3; n++) color[v + n] = Math.min(1, ton[n as 0 | 1 | 2] * k)
    if (pora !== null) fx[i + 3] = pora
  }
  return Object.assign(new Shape(), {position: s.position, normal: s.normal, color, fx})
}
