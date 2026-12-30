import {DX, DY, type Point, SIDES} from '../../shared/geo.ts'
import {tr} from '../../shared/i18n/tlumacz.ts'
import {jezdnia} from '../../shared/pasy.ts'
import {MAX_TILES} from '../../shared/rail.ts'
import {planujSiec, planujZdjecie, wzdluzUlicy} from '../../shared/siec.ts'
import type {Draft} from '../render/overlay.ts'
import {world} from '../world.ts'
import {EMPTY, type Idea, type PlanContext, type Planner} from './plan.ts'

const RED = '#ff4b3e'
const YELLOW = '#ffe14a'
const FAR = tr('Za daleko, trzeba podejść bliżej')
const square = (p: Point, color: string): Draft => ({cursor: {x: p.x, y: p.y, size: 1, color}})

/** Palcem łatwiej trafić obok jezdni niż w nią */
export function chwycUlice(p: Point): Point | null {
  const jest = (q: Point): boolean => jezdnia(world, q.x, q.y) !== 0 || world.mapa.na(q.x, q.y).length > 0
  if (jest(p)) return p
  return SIDES.map(d => ({x: p.x + DX[d], y: p.y + DY[d]})).find(jest) ?? null
}

const trasa = (from: Point, to: Point): Point[] | null => (jezdnia(world, to.x, to.y) ? wzdluzUlicy(world, from, to) : [to])

export const planSiec: Planner<'siec'> = (_tool, {start, hover, near, fail}) => {
  const to = chwycUlice(hover)
  if (!to) return fail(square(hover, RED), tr('Druty trolejbusu wiszą nad jezdnią'))
  if (!near(to)) return fail(square(to, RED), FAR)
  if (!start) return {draft: square(to, YELLOW), plan: EMPTY, actions: null, next: to}
  const from = chwycUlice(start) ?? start
  const path = trasa(from, to)
  if (!path) return fail(square(to, RED), tr('Te ulice się nie łączą'))
  if (path.length > MAX_TILES) return fail({path: {tiles: path, bad: true}}, tr('Za długi odcinek naraz'))
  const {pola, cena} = planujSiec(world, path)
  if (!pola.length) return fail({path: {tiles: path, bad: false}}, tr('Tu druty już wiszą'))
  return {
    draft: {
      path: {tiles: path, bad: false},
      text: {x: to.x, y: to.y, text: tr('{n} {n|pole|pola|pól} · {cena:zl}', {n: path.length, cena}), bad: false}
    },
    plan: {...EMPTY, cost: cena, length: path.length, started: true},
    actions: [{t: 'siec', tiles: path.map(p => [p.x, p.y])}],
    next: to
  }
}

/** Burzenie zaczyna od drutów, a dopiero pod nimi od samej drogi */
export function razeSiec(from: Point, to: Point, fail: PlanContext['fail']): Idea {
  const path = (trasa(from, to) ?? [from]).filter(p => world.siec(p.x, p.y)).slice(0, MAX_TILES)
  if (!path.length) return fail(square(to, RED), tr('Tu nie ma drutów trolejbusowych'))
  const {pola, cena} = planujZdjecie(world, path)
  return {
    draft: {tiles: {at: pola, color: RED}, text: {x: to.x, y: to.y, text: tr('Druty · zwrot {ile:zl}', {ile: cena}), bad: false}},
    plan: {...EMPTY, length: path.length, started: true},
    actions: [{t: 'zdejmij-siec', tiles: path.map(p => [p.x, p.y])}]
  }
}
