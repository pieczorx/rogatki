import type {Body, Vehicle} from '../../../shared/catalog/types.ts'
import {Shape} from '../kit.ts'
import {coach, doubleDeck} from './coaches.ts'
import {boxWagon, flatWagon, openWagon, tankWagon} from './freight.ts'
import {joke} from './jokes.ts'
import {type Paint, type Part, repaint} from './livery.ts'
import {boxLoco, hoodLoco} from './locos.ts'
import {fast, kibel, modern} from './multiple.ts'
import {cableCar, handcar, tinyCar} from './small.ts'
import {steam} from './steam.ts'
import {boxTram, deckTram, lowTram, oldTram} from './trams.ts'

export {cargoLoad} from './freight.ts'

const BUILDERS: Readonly<Record<Body, (p: Part) => Shape>> = {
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
  'tramwaj-linowy': cableCar
}

/**
 * Kształt każdego członu, od czoła pociągu. Środek członu w początku układu, koła stoją na y = 0,
 * oś X biegnie wzdłuż pojazdu, a +X to kierunek jazdy.
 */
export function vehicleSections(v: Vehicle, paint?: Paint): Shape[] {
  const {look} = v
  const c = repaint(look.colors, paint)
  return Array.from({length: look.sections}, (_, i) => {
    const part: Part = {v, look, c, i, n: look.sections, h: look.length / 2, cabFront: i === 0, cabRear: i === look.sections - 1}
    const s = BUILDERS[look.body](part)
    joke(s, part)
    return s
  })
}

/** Cały pojazd w linii prostej, środkiem w początku układu; do obrazków w sklepie */
export function vehicleWhole(v: Vehicle, paint?: Paint): Shape {
  const out = new Shape()
  const sections = vehicleSections(v, paint)
  for (const [i, s] of sections.entries()) out.add(s, ((sections.length - 1) / 2 - i) * v.look.length)
  return out
}
