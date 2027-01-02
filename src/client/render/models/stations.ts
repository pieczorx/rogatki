import {Euler, Matrix4, Quaternion, Vector3} from 'three'
import {STOPS, type StopType} from '../../../shared/catalog/przystanki.ts'
import {hash, sequence} from '../../../shared/random.ts'
import {Shape} from '../kit.ts'
import {write} from './napisy.ts'
import {waskiPrzystanek, type Waski} from './przystanki-tram.ts'
import {AUTOBUS, naprzeciwko} from './stations-autobus.ts'
import {type Board, type Dial, PERON, type Spot, TOP, type Work} from './stations-czesci.ts'
import {kladka, KOLEJ, wyspaDrugi} from './stations-kolej.ts'
import {RAMPY_NOWE} from './stations-rampy-nowe.ts'
import {naprzeciwRampy, RAMPY} from './stations-rampy.ts'
import {TRAMWAJ} from './stations-tramwaj.ts'
import {NABRZEZE, WODA} from './stations-woda.ts'
import {decal} from './tools.ts'

/**
 * Model każdego rodzaju przystanku z katalogu. Tor albo jezdnia biegnie wzdłuż X przez z = 0, a peron leży po stronie +Z
 * i nie wychodzi poza swój obrys: `long` pól wzdłuż i `deep` w głąb. Pilnuje tego `tests/modele-przystankow.test.ts`.
 */

export type {Dial} from './stations-czesci.ts'

interface Station {
  shape: Shape
  boards: Board[]
  dials: Dial[]
  lamps: Spot[]
  /** Najwyższy punkt; nad nim wisi nazwa */
  high: number
}

/**
 * Druga strona: krawędź wyspy od drugiego toru albo słupek po drugiej stronie ulicy. `skos` to kładka nad torami, które na skos
 * leżą bliżej siebie.
 */
export type Czesc = Waski | 'naprzeciw' | 'skos'

const WSZYSTKIE: Record<string, (w: Work) => void> = {...KOLEJ, ...TRAMWAJ, ...AUTOBUS, ...WODA, ...RAMPY, ...RAMPY_NOWE}

function buduj(w: Work, kind: StopType, part?: Czesc): void {
  if (part === 'naprzeciw') {
    if (kind.uklad === 'wyspa') wyspaDrugi(w)
    else if (kind.rampa?.tylko) naprzeciwRampy(w, kind.long)
    // Co mieści się na chodniku, stoi po obu stronach ulicy takie samo
    else if (kind.layers[0] === 'bus' && kind.deep) naprzeciwko(w, kind.long)
    else WSZYSTKIE[kind.id]!(w)
  } else if (part === 'skos') kladka(w, Math.SQRT1_2)
  else if (part) waskiPrzystanek(w, kind.id, kind.long, part)
  else WSZYSTKIE[kind.id]!(w)
}

/** Na dworcu nikt nie gasi światła: te okna są zawsze wśród ostatnich, które świecą */
function awake(s: Shape): void {
  for (let i = 0; i < s.fx.length; i += 4) if (s.fx[i]! > 0 && s.fx[i]! < 128) s.fx[i + 3] = (s.fx[i + 3]! & 0xe0) | 31
}

const models = new Map<string, Station>()
export function stationModel(id: string, seed: number, part?: Czesc): Station {
  const kind = STOPS.get(id)!
  const v = hash(Math.trunc(seed), 41) % 4
  const key = `${id} ${v} ${part ?? ''}`
  let m = models.get(key)
  if (!m) {
    const naUlicy = part !== undefined && part !== 'naprzeciw' && part !== 'skos'
    const top = kind.layers[0] === 'woda' ? NABRZEZE : naUlicy || kind.layers[0] === 'bus' ? PERON : TOP
    const w: Work = {s: new Shape(), v, random: sequence(hash(v, id.length, 97)), top, boards: [], dials: [], lamps: []}
    buduj(w, kind, part)
    awake(w.s)
    let high = 0
    for (let i = 1; i < w.s.position.length; i += 3) high = Math.max(high, w.s.position[i]!)
    models.set(key, (m = {shape: w.s, boards: w.boards, dials: w.dials, lamps: w.lamps, high}))
  }
  return m
}

/** Peron z całym dobytkiem */
export const stationShape = (id: string, seed: number, part?: Czesc): Shape => stationModel(id, seed, part).shape

/** Tablice z prawdziwą nazwą stacji */
export function nameBoards(id: string, seed: number, name: string, part?: Czesc): Shape {
  const all = new Shape()
  const back = STOPS.get(id)!.layers[0] === 'rail' ? '#1d3a66' : '#23262e'
  const spin = new Quaternion()
  for (const b of stationModel(id, seed, part).boards) {
    const s = new Shape().look({season: 'odsniezany'})
    s.bevel(0, -b.h / 2, 0, b.w, b.h, 0.022, '#f4f1e8', {r: 0.008, bottom: true})
    for (const side of [0, 2] as const) {
      const z = side ? -0.011 : 0.011
      s.as({neon: 0.16}, q => decal(q, side, 0, 0, z, b.w - 0.022, b.h - 0.022, back, 0, 0.002))
      s.as({neon: 0.4}, q => write(q, side, 0, 0, z, name.toUpperCase(), b.h * 0.5, '#fbf8ee', {lift: 0.005, fit: b.w * 0.84, bold: 1.2}))
    }
    all.place(
      s,
      new Matrix4().compose(new Vector3(b.x, b.y, b.z), spin.setFromEuler(new Euler(0, b.turn ?? 0, b.tilt ?? 0)), new Vector3(1, 1, 1))
    )
  }
  return all
}
