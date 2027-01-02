import {stopTypeOf, STOPS} from '../../shared/catalog/przystanki.ts'
import {roadType} from '../../shared/drogi.ts'
import {countDirs, type Dir, dirsOf, DX, DY, opposite, type Point} from '../../shared/geo.ts'
import {tr} from '../../shared/i18n/tlumacz.ts'
import {jestDokad, nabrzezeZa, portPrzy} from '../../shared/konce.ts'
import {czytaj, plaster} from '../../shared/pasy.ts'
import {dojazdDo, polaPrzystanku, type Stojacy} from '../../shared/przystanki.ts'
import {szerokaRura} from '../../shared/tunele.ts'
import type {Zmiana} from '../../shared/ukladanie.ts'
import {isWater} from '../../shared/worldgen.ts'
import {lookOf} from '../render/models/nawierzchnie.ts'
import {type BuildPlan, ui} from '../state.ts'
import {world} from '../world.ts'
import {poZmianach} from './wezly.ts'

/** Co gracz powinien wiedzieć o końcu drogi, zanim ją zbuduje: czy wjedzie stąd na prom i czemu stanie tu zapora „KONIEC” */

type Say = NonNullable<BuildPlan['say']>
export interface OKoncu {
  say: Say
  /** Pola, na które trzeba spojrzeć */
  uwagi?: Point[]
}

/** Najtańsza przystań, z której auta wjadą na prom: najlepiej taka, którą wolno już postawić */
function zRampa(): string {
  const level = ui.me?.level ?? 1
  const jakie = [...STOPS.values()].filter(s => s.layers.includes('woda') && s.auta)
  const type = jakie.find(s => (s.level ?? 1) <= level) ?? jakie.toSorted((a, b) => (a.level ?? 1) - (b.level ?? 1))[0]!
  return tr(type.name)
}

/** Czy to przystań dla ludzi: towarowa i ta na palach z autami nie mają nic wspólnego */
const dlaLudzi = (s: Stojacy): boolean => {
  const kind = stopTypeOf(s)
  return s.layer === 'woda' && !kind.auta && !kind.rampa?.tylko && !kind.morski
}

/** Auta nie wjadą, i co postawić zamiast tego */
export const bezAut = (): string => tr('Auta tu nie wjadą. Na prom zabiera je przystań z rampą, na przykład „{nazwa}”.', {nazwa: zRampa()})

/** Zdanie o autach przy stawianiu przystani. Gdy pod nią podchodzi już droga, robi się z niego ostrzeżenie. */
export function autaNaPrzystani(at: Stojacy): (Say & {dojazd?: Point}) | null {
  if (at.layer !== 'woda') return null
  const dojazd = dojazdDo(at)
  const jestDroga = world.road(dojazd.x, dojazd.y) !== 0 && !roadType(world.surface(dojazd.x, dojazd.y)).foot
  if (dlaLudzi(at)) return {text: bezAut(), good: !jestDroga}
  if (!stopTypeOf(at).auta) return null
  return jestDroga ? null : {text: tr('Drogę dla aut doprowadź do zaznaczonego pola.'), good: true, dojazd}
}

/** Droga wskazana prosto w port: zamiast „coś tu stoi” mówi, dokąd ją doprowadzić albo czemu to na nic */
export function wPorcie(to: Point): OKoncu | null {
  const s = world.stationOn(to.x, to.y)
  if (s?.layer !== 'woda') return null
  if (stopTypeOf(s).auta)
    return {say: {text: tr('Skończ drogę na zaznaczonym polu, tuż przed nabrzeżem.'), good: false}, uwagi: [dojazdDo(s)]}
  return dlaLudzi(s) ? {say: {text: bezAut(), good: false}, uwagi: polaPrzystanku(s).slice(0, 1)} : null
}

/** Koniec trasy na tym polu po tych zmianach; null, gdy nie ma o czym mówić */
export function oKoncu(to: Point, zmiany: readonly Zmiana[], pieszo: boolean): OKoncu | null {
  if (pieszo) return null
  const a = poZmianach(zmiany)
  const mask = a.road(to.x, to.y)
  const q = czytaj(a.pasy(to.x, to.y)) ? plaster(a, to.x, to.y) : null
  const d = q ? (q.slepy.przod ? q.dir : q.slepy.tyl ? opposite(q.dir) : null) : countDirs(mask) === 1 ? opposite(dirsOf(mask)[0]!) : null
  if (d === null) return null
  const pola = q ? plasterPola(q) : [to]
  for (const {x, y} of pola) {
    const co = nabrzezeZa(world, x, y, d)
    if (co === 'rampa') return {say: {text: tr('Stąd auta wjadą na prom.'), good: true}}
  }
  const port = pola.map(p => portPrzy(world, p)).find(s => s !== undefined)
  if (port && dlaLudzi(port)) return {say: {text: bezAut(), good: false}, uwagi: [to]}
  if (port && stopTypeOf(port).auta)
    return {say: {text: tr('Na prom wjeżdża się środkiem nabrzeża, z zaznaczonego pola.'), good: false}, uwagi: [dojazdDo(port)]}
  if (jestDokad(world, pola, d)) return null
  const [nx, ny] = [to.x + DX[d], to.y + DY[d]]
  const woda = isWater(world.kind(nx, ny)) && !world.bridge(nx, ny)
  const polna = lookOf(roadType(a.surface(to.x, to.y)).id).soft === true
  // Wąska droga w szczerym polu po prostu się kończy. Zapora staje dopiero przed wodą i na końcu szerokiej.
  if (!q && (!woda || polna)) return null
  // W tunelu drogę zamyka sama skała
  if (szerokaRura({kind: (x, y) => world.kind(x, y), pasy: (x, y) => a.pasy(x, y)}, to.x, to.y)) return null
  return {say: {text: tr('Dalej nie ma drogi, więc stanie tu zapora „KONIEC”. Zniknie, gdy pociągniesz ją dalej.'), good: true}}
}

function plasterPola({x, y, dir, przekroj}: NonNullable<ReturnType<typeof plaster>>): Point[] {
  const r = ((dir + 2) % 8) as Dir
  return Array.from({length: przekroj.wide}, (_, i) => ({x: x + DX[r] * i, y: y + DY[r] * i}))
}
