import type {Body, Vehicle} from '../../../shared/catalog/types.ts'
import {sectionSeats} from '../../../shared/zapelnienie.ts'
import {Shape} from '../kit.ts'
import {
  akwarium,
  autokar,
  busik,
  camello,
  jeepney,
  kanciasty,
  lodowiec,
  malowany,
  niski,
  ogorek,
  pietrus,
  szczudla,
  szkolny
} from './autobusy.ts'
import {type Bryla, still} from './bryla.ts'
import {coach, doubleDeck} from './coaches.ts'
import {boxWagon, flatWagon, openWagon, tankWagon} from './freight.ts'
import {joke} from './jokes.ts'
import {type Paint, type Part, repaint} from './livery.ts'
import {boxLoco, hoodLoco} from './locos.ts'
import {fast, kibel, modern} from './multiple.ts'
import {cableCar, handcar, tinyCar} from './small.ts'
import {steam} from './steam.ts'
import {festive, ghost} from './swieta.ts'
import {boxTram, deckTram, lowTram, oldTram} from './trams.ts'
import {chair} from './parts.ts'
import {seating} from './podrozni.ts'

export {cargoLoad, goodsOf} from './freight.ts'

const BUILDERS: Readonly<Record<Body, (p: Part) => Bryla>> = {
  drezyna: handcar,
  parowoz: steam,
  skrzynia: boxLoco,
  maska: hoodLoco,
  kibel,
  'zespol-nowy': modern,
  szynobus: p => (p.v.id === 'maluch' ? tinyCar(p) : modern(p)),
  szybki: fast,
  wagon: coach,
  'wagon-pietrowy': doubleDeck,
  weglarka: openWagon,
  kryty: boxWagon,
  platforma: flatWagon,
  cysterna: tankWagon,
  'tramwaj-stary': oldTram,
  'tramwaj-kanciasty': boxTram,
  'tramwaj-niski': lowTram,
  'tramwaj-pietrowy': deckTram,
  'tramwaj-linowy': cableCar,
  ogorek,
  'autobus-kanciasty': kanciasty,
  'autobus-niski': niski,
  autokar,
  pietrus,
  szkolny,
  busik,
  jeepney,
  malowany,
  akwarium,
  camello,
  lodowiec,
  szczudla
}

/**
 * Kształt członu `i`, licząc od czoła pociągu. Środek członu w początku układu, koła stoją na y = 0,
 * oś X biegnie wzdłuż pojazdu, a +X to kierunek jazdy.
 */
export function vehicleSection(v: Vehicle, i: number, paint?: Paint): Bryla {
  const {look} = v
  const c = repaint(look.colors, paint)
  const part: Part = {v, look, c, i, n: look.sections, h: look.length / 2, cabFront: i === 0, cabRear: i === look.sections - 1}
  const s = BUILDERS[look.body](part)
  joke(s, part)
  if (v.id === 'swiateczny') festive(s, part)
  if (v.id === 'widmo') ghost(s, part)
  const {seats, chairs} = seating(s.openings, s.open, sectionSeats([{type: v.id}])[i]!)
  s.seats = seats
  // Puste fotele za szybą: po nich widać, że nikt nie jedzie
  s.drobne(() => chairs.forEach(o => chair(s, o, c.accent)))
  return s
}

export const vehicleSections = (v: Vehicle, paint?: Paint): Bryla[] =>
  Array.from({length: v.look.sections}, (_, i) => vehicleSection(v, i, paint))

/**
 * Cały pojazd w linii prostej, środkiem w początku układu; do obrazków. `crowd` to zapełnienie, w sklepie wesoło duże.
 * Drezyna stoi pusta: na obrazku nikt nie pompuje, a pasażerowie zasłanialiby wahacz.
 */
export function vehicleWhole(v: Vehicle, paint?: Paint, crowd = v.look.body === 'drezyna' ? 0 : 0.72): Shape {
  const out = new Shape()
  const sections = vehicleSections(v, paint)
  const last = sections.length - 1
  for (const [i, s] of sections.entries()) still(out, s, (last / 2 - i) * v.look.length, i ? 0 : 1, i === last ? 2 : 0, crowd)
  return out
}
