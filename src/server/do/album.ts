import {
  couldLive,
  isAnimal,
  PAGES,
  type PageId,
  pageStamps,
  PHOTO_RANGE,
  PHOTO_REWARD,
  type PhotoScene,
  type StampId,
  stampOf,
  STAMPS,
  stampsHere
} from '../../shared/album.ts'
import {czynny, gotowy} from '../../shared/budowy.ts'
import {chunkAt, distance} from '../../shared/geo.ts'
import {msg} from '../../shared/i18n/tlumacz.ts'
import {headTile} from '../../shared/motion.ts'
import {type Game, refuse} from '../game.ts'
import {zdjecieSekretu} from '../sim/sekrety-swiat.ts'
import type {Player} from '../types.ts'
import {advanceOrders} from './orders.ts'

function sceneAround(g: Game, p: Player): PhotoScene {
  const w = g.world
  const near = (x: number, y: number): boolean => distance(p.x, p.y, x + 0.5, y + 0.5) <= PHOTO_RANGE + 1
  const trains: {x: number; y: number; v: number; cars: PhotoScene['trains'][number]['cars']}[] = []
  for (const t of w.trains.values()) {
    const head = headTile(t.motion)
    if (near(head.x, head.y)) trains.push({...head, v: t.motion.v, cars: t.cars})
  }
  const buildings = new Set<string>()
  for (const id of w.buildingGrid.near(p.x, p.y, PHOTO_RANGE)) {
    const b = w.buildings.get(id)!
    if (gotowy(b) && near(b.x, b.y)) buildings.add(czynny(b).id)
  }
  let station = 0
  for (const id of w.stationGrid.near(p.x, p.y, PHOTO_RANGE)) {
    const s = w.stations.get(id)!
    if (near(s.x, s.y)) station = Math.max(station, s.level)
  }
  const crossing = [...w.crossingGrid.near(p.x, p.y, PHOTO_RANGE)].some(key => {
    const c = w.crossings.get(key)!
    return c.category !== 'W' && near(c.x, c.y)
  })
  const stuck = [...w.obstacles.values()].filter(o => near(o.x, o.y))
  return {
    view: w,
    trains,
    buildings,
    station,
    crossing,
    driver: stuck.some(o => o.kind === 'auto'),
    cow: stuck.some(o => o.kind === 'krowa'),
    event: g.event
  }
}

/** Stempel za zdjęcie. Zwraca stronę, jeśli to zdjęcie ją zapełniło. */
export function photograph(g: Game, p: Player, stamp: StampId): PageId | undefined {
  if (!Object.hasOwn(STAMPS, stamp)) refuse('Tego w albumie nie ma')
  if (p.album.includes(stamp)) refuse('To zdjęcie już jest w albumie')
  if (!g.ready(p, 'zdjecie', 900)) refuse('Klisza się przewija')
  const seen = stampsHere(sceneAround(g, p), p.x, p.y, g.time).includes(stamp)
  if (!seen && !(isAnimal(stamp) && couldLive(stamp, g.world, p.x, p.y, g.time))) refuse('Nie zdążyło się załapać na zdjęcie')
  g.earn(p, PHOTO_REWARD, 'misje')
  g.experience(p, 4, 'przygody')
  g.bump(p, 'zdjecia')
  if (stampOf(stamp).page === 'wydarzenia' && stamp !== 'utknal') g.bump(p, 'sensacje')
  advanceOrders(g, p, o => o.kind === 'zdjecia')
  zdjecieSekretu(g, p)
  return paste(g, p, stamp)
}

/** Wkleja stempel, którego jeszcze nie ma, i płaci za pełną stronę */
export function paste(g: Game, p: Player, stamp: StampId): PageId | undefined {
  if (p.album.includes(stamp)) return undefined
  p.album.push(stamp)
  g.tell(p, {album: p.album})
  g.world.touch('gracz', p)
  const {page} = stampOf(stamp)
  if (p.pages.includes(page) || !pageStamps(page).every(id => p.album.includes(id))) return undefined
  p.pages.push(page)
  g.tell(p, {pages: p.pages})
  g.earn(p, PAGES[page].reward, 'misje')
  g.experience(p, 40, 'przygody')
  g.out.chunk(chunkAt(p.x, p.y), 'efekt', {t: 'brawo', player: p.id, text: msg('Pełna strona: {strona}!', {strona: msg(PAGES[page].name)})})
  return page
}
