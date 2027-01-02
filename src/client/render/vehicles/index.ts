import type {Body, Goods, Vehicle} from '../../../shared/catalog/types.ts'
import {przegrodyNaCzlonie} from '../../../shared/wagony.ts'
import {pelnoWCzlonie, sectionSeats} from '../../../shared/zapelnienie.ts'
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
import {Bryla, still} from './bryla.ts'
import {ciezarowka, ladunekCiezarowki} from './ciezarowki.ts'
import {coach, doubleDeck} from './coaches.ts'
import {boxWagon, flatWagon, openWagon, tankWagon} from './freight.ts'
import {joke} from './jokes.ts'
import {ladunek, miernikiOf, przegrodki, rurka, wMiejscach, zastygly} from './ladunki.ts'
import {type Paint, type Part, repaint} from './livery.ts'
import {boxLoco, hoodLoco} from './locos.ts'
import {fast, kibel, modern} from './multiple.ts'
import {cableCar, handcar, tinyCar} from './small.ts'
import {steam} from './steam.ts'
import {festive, ghost} from './swieta.ts'
import {PROJEKTY} from './towar/index.ts'
import {boxTram, deckTram, lowTram, oldTram} from './trams.ts'
import {WAGONY} from './wagony.ts'
import {chair} from './parts.ts'
import {seating} from './podrozni.ts'

export {podparcie} from './ciezarowki.ts'

/**
 * Towar na członie `i`, a w wagonie mieszanym w jego przegrodzie `k`; ile go widać, mówi dopiero zapełnienie (RUCH.sztuka
 * i następne)
 */
export function vehicleLoad(v: Vehicle, goods: Goods, i = 0, k = 0): Bryla {
  if (v.class === 'ciezarowka') return ladunekCiezarowki(v, goods, i)
  const projekt = PROJEKTY[v.id]
  if (!projekt) return ladunek(v, goods, k)
  const s = new Bryla().look({season: 'czysty'})
  projekt.towar?.(s)
  if (projekt.loze) wMiejscach(s, goods, projekt.loze)
  return s
}
/** Cały wagon zapełniony w `fill` (0..1) i zastygły: do obrazków, sklepu i testów. Kilka towarów dzieli się przegrodami po kolei. */
export function cargoLoad(v: Vehicle, goods: Goods | readonly Goods[], fill: number, i = 0): Bryla {
  const lista = typeof goods === 'string' ? [goods] : goods
  const out = new Bryla()
  for (const k of przegrodyNaCzlonie(v, i)) out.dolacz(zastygly(vehicleLoad(v, lista[k % lista.length]!, i, k), fill))
  return out
}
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
  szczudla,
  skrzyniowa: ciezarowka,
  wywrotka: ciezarowka,
  plandeka: ciezarowka,
  'cysterna-drogowa': ciezarowka,
  klonicowa: ciezarowka,
  kontenerowa: ciezarowka,
  betoniarka: ciezarowka,
  taczka: ciezarowka
}

/**
 * Kształt członu `i`, licząc od czoła pociągu. Środek członu w początku układu, koła stoją na y = 0,
 * oś X biegnie wzdłuż pojazdu, a +X to kierunek jazdy.
 */
export function vehicleSection(v: Vehicle, i: number, paint?: Paint): Bryla {
  const {look} = v
  const c = repaint(look.colors, paint)
  const part: Part = {v, look, c, i, n: look.sections, h: look.length / 2, cabFront: i === 0, cabRear: i === look.sections - 1}
  const s = (PROJEKTY[v.id]?.model ?? WAGONY[v.id] ?? BUILDERS[look.body])(part)
  if (v.class === 'towarowy' && !PROJEKTY[v.id]) {
    for (const m of miernikiOf(v)) rurka(s, m)
    przegrodki(s, v, look.body === 'weglarka' ? c.accent : '#a8703d')
  }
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

/** Do czego pojazd zrobiono, to wiezie na obrazku */
const WIEZIE: Readonly<Record<string, Goods>> = {
  'towarowy-koleba': 'ruda',
  'towarowy-klonice': 'drewno',
  'towarowy-akwarium': 'bursztyn',
  'towarowy-silos': 'zboze',
  'towarowy-igloo': 'lod',
  'towarowy-zwoje': 'stal',
  'towarowy-maszyny': 'maszyny',
  'towarowy-pietrowy': 'kawa',
  'towarowy-kurier': 'meble',
  'towarowy-sejf': 'bizuteria',
  'zuk-a11': 'dynie',
  'star-28': 'cegly',
  'zil-130': 'deski',
  taczka: 'cegly',
  'jelcz-315': 'cegly',
  kamaz: 'wegiel',
  tatra: 'ruda',
  'scania-klonice': 'drewno',
  'volvo-kontener': 'herbata',
  'pociag-drogowy': 'ruda',
  betoniarka: 'cegly',
  'star-cysterna': 'pierogi'
}
/** Mieszany jedzie na obrazku z każdą przegrodą inną: od razu widać, po co są */
const PO_TROCHU: readonly Goods[] = ['wegiel', 'deski', 'ruda', 'zboze', 'cegly', 'dynie', 'bursztyn', 'miod']
const COKOLWIEK: readonly Goods[] = ['wegiel', 'drewno', 'ruda', 'zboze', 'stal', 'pierogi']
/** Od towaru, do którego go zrobiono, a dalej wszystkiego po trochu */
const mieszanka = (v: Vehicle, pierwszy: Goods): Goods[] => {
  const od = v.id.length % PO_TROCHU.length
  return [pierwszy, ...[...PO_TROCHU.slice(od), ...PO_TROCHU.slice(0, od)].filter(g => g !== pierwszy)]
}

/** Cały pojazd, a wagon i ciężarówka z towarem: puste to nuda. Reszta jedzie z pasażerami, jak w `vehicleWhole`. */
export function pojazdZTowarem(v: Vehicle, paint?: Paint): Shape {
  const s = vehicleWhole(v, paint)
  if (v.class !== 'towarowy' && v.class !== 'ciezarowka') return s
  const towar =
    v.wozi ??
    WIEZIE[v.id] ??
    (v.id.includes('zboz')
      ? 'zboze'
      : v.id.includes('pierog')
        ? 'pierogi'
        : v.id.includes('mebl')
          ? 'meble'
          : COKOLWIEK[v.id.length % COKOLWIEK.length]!)
  for (let i = 0; i < v.look.sections; i++)
    still(
      s,
      cargoLoad(v, v.przegrody ? mieszanka(v, towar) : towar, pelnoWCzlonie(v, 0.86, i), i),
      ((v.look.sections - 1) / 2 - i) * v.look.length,
      0,
      0
    )
  return s
}
