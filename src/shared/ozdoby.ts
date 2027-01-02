import {buildingType} from './catalog/buildings.ts'
import type {OzdobaType} from './catalog/ozdoby.ts'
import {cleanName} from './characters.ts'
import {type Dir, dirsOf, DX, DY, SKOSY, UX, UY} from './geo.ts'
import {WIECEJ_OZDOB} from './moj-bilet.ts'
import type {Przody} from './naSkosie.ts'
import {cellsOf} from './obrys.ts'
import {drogaPod, roadType} from './drogi.ts'
import {czytaj, odOsiDrogi} from './pasy.ts'
import {straightAxis} from './rail.ts'
import {isBuildable, isWater, type Terrain} from './worldgen.ts'
import {opens} from './zwodzone.ts'
import {moze, plotAt, type Standing, type Zgody} from './ziemia.ts'

/** Na tyle części dzieli się bok pola: drobiazg staje dokładnie w jednej z nich */
export const SNAP = 8
export const snap = (v: number): number => Math.round(v * SNAP) / SNAP
/** Tyle rzeczy mieści się na jednej działce, razem z cudzymi z chodnika */
export const PLOT_TRINKETS = 64
export const trinketLimit = (level: number, bilet = false): number => Math.round((60 + 20 * level) * (bilet ? WIECEJ_OZDOB : 1))
/** Z tej odległości scena ustawia wszystkie własne lampki naraz */
export const SCENE_REACH = 6
/** Pół jezdni z odrobiną zapasu na lusterka */
const LANE = 0.29

/** Obrót 0-7 na kąt modelu: 0 patrzy na południe, dalej zgodnie z zegarem */
export const angleOfTurn = (turn: number): number => (-turn * Math.PI) / 4

/** To, co reguły drobiazgów muszą wiedzieć o świecie. Serwer i klient podają to ze swoich danych. */
export interface OzdobaView extends Zgody {
  kind(x: number, y: number): Terrain
  rail(x: number, y: number): number
  tram(x: number, y: number): number
  road(x: number, y: number): number
  surface(x: number, y: number): number
  blocked(x: number, y: number): boolean
  /** Przody domów stojących na skos */
  readonly przody?: Przody
  bridge(x: number, y: number): {owner: number; type?: {id: string}} | undefined
  parcel(plot: number): {owner: number} | undefined
  buildingsOn(plot: number): Iterable<Standing>
  spis?: {nad(x: number, y: number): number}
  pasy?(x: number, y: number): number
  tasma?(x: number, y: number): object | undefined
  wiadukt?(x: number, y: number): object | undefined
  /** Przystanek, do którego należy to pole jezdni albo toru */
  stationOn?(x: number, y: number): object | undefined
}

/** Czy punkt leży na pasie, po którym jeżdżą auta. Na ścieżce dla pieszych nie ma pasów. */
export function onLane(view: Pick<OzdobaView, 'road' | 'surface' | 'pasy'>, x: number, y: number): boolean {
  const pole = drogaPod(view, x, y)
  if (!pole) return false
  const {x: tx, y: ty} = pole
  const mask = view.road(tx, ty)
  if (roadType(view.surface(tx, ty)).foot) return false
  const z = czytaj(view.pasy?.(tx, ty) ?? 0)
  if (z) {
    // Na szerokiej drodze jezdnia zajmuje całe pola, a wolny zostaje najwyżej skrawek przy krawężniku
    const far = odOsiDrogi(z, x - tx - 0.5, y - ty - 0.5)
    return far === null || !('przekroj' in z) || Math.abs(far) < z.przekroj.half
  }
  const [u, v] = [x - tx - 0.5, y - ty - 0.5]
  if (mask & SKOSY)
    return dirsOf(mask).some(d => {
      const along = Math.max(0, u * UX[d]! + v * UY[d]!)
      return Math.hypot(u - UX[d]! * along, v - UY[d]! * along) < LANE
    })
  if (Math.abs(u) < LANE && Math.abs(v) < LANE) return true
  return dirsOf(mask).some(d => (DX[d] ? Math.abs(v) < LANE && u * DX[d] > 0 : Math.abs(u) < LANE && v * DY[d] > 0))
}

/** Pół tramwaju z odrobiną zapasu na wychylonych z okna */
const SKRAJNIA = 0.27

/** Czy punkt leży na szynach tramwaju. W deptaku nie ma pasów, a tramwaj jedzie tamtędy tak samo. */
export function onTram(view: Pick<OzdobaView, 'tram'>, x: number, y: number): boolean {
  const [tx, ty] = [Math.floor(x), Math.floor(y)]
  const [u, v] = [x - tx - 0.5, y - ty - 0.5]
  return dirsOf(view.tram(tx, ty)).some(d => {
    const along = Math.max(0, (u * DX[d] + v * DY[d]) / (DX[d] * DX[d] + DY[d] * DY[d]))
    return Math.hypot(u - DX[d] * along, v - DY[d] * along) < SKRAJNIA
  })
}

/** W którą stronę biegnie tor albo wąska ulica, w poprzek której stanie brama; null, gdy nie ma tu prostego przejazdu */
export function osPrzejazdu(view: OzdobaView, nad: 'tor' | 'droga', tx: number, ty: number): Dir | null {
  const road = view.road(tx, ty)
  const szyny = view.rail(tx, ty) || view.tram(tx, ty)
  if (view.wiadukt?.(tx, ty)) return null
  if (nad === 'tor') return road ? null : straightAxis(szyny)
  return szyny || roadType(view.surface(tx, ty)).foot || view.pasy?.(tx, ty) ? null : straightAxis(road)
}

/** Brama staje w poprzek przejazdu i na jego środku. `turn` bez podanego obrotu niczego nie pilnuje. */
export function krzywaBrama(view: OzdobaView, type: OzdobaType, x: number, y: number, turn?: number): boolean {
  const [tx, ty] = [Math.floor(x), Math.floor(y)]
  const os = type.nad ? osPrzejazdu(view, type.nad, tx, ty) : null
  if (os === null) return true
  const bok = (x - tx - 0.5) * UY[os]! - (y - ty - 0.5) * UX[os]!
  return Math.abs(bok) > 0.07 || (turn !== undefined && turn % 4 !== os % 4)
}

/** Budynek, którego ściana stoi na tym polu */
export function wallOn(view: Pick<OzdobaView, 'buildingsOn'>, tx: number, ty: number): Standing | null {
  for (const b of view.buildingsOn(plotAt(tx, ty)))
    if (cellsOf(buildingType(b.type), b.turn).some(c => c.solid && b.x + c.x === tx && b.y + c.y === ty)) return b
  return null
}

/** Dlaczego tu tego nie postawisz; null, gdy wolno. O pieniądzach, odległości i sąsiednich drobiazgach mówi kto inny. */
export function placeError(view: OzdobaView, me: number, type: OzdobaType, x: number, y: number): string | null {
  const [tx, ty] = [Math.floor(x), Math.floor(y)]
  const mine = (px: number, py: number): boolean => moze(view, me, view.parcel(plotAt(px, py))?.owner)
  if (type.mount) return wallOn(view, tx, ty) && mine(tx, ty) ? null : 'To się wiesza na własnym budynku'
  const kind = view.kind(tx, ty)
  const road = view.road(tx, ty)
  /** Przy ulicy i torze gmina pozwala stawiać temu, kto ma działkę obok */
  const poboczem = (): string | null => {
    const owner = view.parcel(plotAt(tx, ty))?.owner
    if (owner && !moze(view, me, owner)) return 'Ta ulica leży na cudzej ziemi'
    if (!owner && ![-1, 0, 1].some(dx => [-1, 0, 1].some(dy => mine(tx + dx, ty + dy)))) return 'Przy ulicy tylko obok własnej działki'
    return null
  }
  if (type.nad) {
    if (isWater(kind)) return 'Utonie. Spróbuj na brzegu albo na swoim moście.'
    if ((view.spis?.nad(tx, ty) ?? Infinity) < Infinity) return 'Nad głową wisi jezdnia'
    if (view.stationOn?.(tx, ty)) return 'Na przystanku brama tylko by przeszkadzała'
    if (krzywaBrama(view, type, x, y))
      return type.nad === 'tor' ? 'Ta brama staje w poprzek prostego toru' : 'Ta brama staje w poprzek prostej, wąskiej ulicy'
    return poboczem()
  }
  if (view.rail(tx, ty) || (road ? onTram(view, x, y) : view.tram(tx, ty))) return TRACK_ERROR
  if (isWater(kind)) {
    const bridge = view.bridge(tx, ty)
    if (!bridge || !moze(view, me, bridge.owner)) return 'Utonie. Spróbuj na brzegu albo na swoim moście.'
    if (opens(bridge.type?.id ?? '')) return 'Ten most się podnosi. Wszystko z niego zjedzie.'
    return onLane(view, x, y) ? LANE_ERROR : null
  }
  if (!isBuildable(kind)) return 'Za stromo, zaraz by się stoczyło'
  if ((view.spis?.nad(tx, ty) ?? Infinity) < Infinity) return 'Nad głową wisi jezdnia'
  if (!road && view.tasma?.(tx, ty)) return 'Tędy biegnie taśma. Najpierw ją zdejmij.'
  if (view.przody?.sciana(x, y)) return 'Coś tu stoi'
  if (!road) return view.blocked(tx, ty) ? 'Coś tu stoi' : !mine(tx, ty) ? 'To nie twoja działka' : onLane(view, x, y) ? LANE_ERROR : null
  return poboczem() ?? (onLane(view, x, y) ? LANE_ERROR : null)
}
const LANE_ERROR = 'Na jezdni długo by nie postało'
const TRACK_ERROR = 'Tędy jeździ pociąg. Zabrałby to ze sobą.'
/** Czy odmowa mówi tylko tyle, że w tym punkcie coś jeździ */
export const przejezdne = (error: string): boolean => error === LANE_ERROR || error === TRACK_ERROR

/** Na własnej ziemi wolno ruszyć także to, co zostało po poprzednim właścicielu */
export const onOwnLand = (view: Pick<OzdobaView, 'parcel'>, me: number, x: number, y: number): boolean =>
  view.parcel(plotAt(Math.floor(x), Math.floor(y)))?.owner === me

/**
 * Czy wolno zabrać drobiazg z tego miejsca: swój zawsze, a cudzy z własnej ziemi albo z ziemi kogoś, kto na to pozwala.
 * Baneru za prawdziwe pieniądze gość nie rusza.
 */
export const mayTake = (
  view: Pick<OzdobaView, 'parcel' | 'zgoda'>,
  me: number,
  o: {owner: number; x: number; y: number},
  type: OzdobaType
): boolean =>
  o.owner === me ||
  onOwnLand(view, me, o.x, o.y) ||
  (!type.image && moze(view, me, view.parcel(plotAt(Math.floor(o.x), Math.floor(o.y)))?.owner))

export interface Spot {
  x: number
  y: number
}

/** Czy dwie rzeczy wchodzą sobie w drogę. Lampka przy lampce może stać, byle nie dokładnie w tym samym miejscu. */
export function clash(a: OzdobaType, at: Spot, b: OzdobaType, there: Spot): boolean {
  if (!!a.mount !== !!b.mount) return false
  const far = Math.hypot(at.x - there.x, at.y - there.y)
  return far < Math.max(0.5 / SNAP, (a.solid ?? 0) && (b.solid ?? 0) ? a.solid! + b.solid! : 0)
}

/** Napis na tablicę: bez znaków sterujących i nie dłuższy, niż się zmieści. O brzydkie słowa pyta serwer w `said`. */
export const cleanText = (value: unknown, type: OzdobaType): string => cleanName(value, '', type.text ?? 0)
