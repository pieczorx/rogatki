import {razeError} from '../../shared/drogi.ts'
import type {Point} from '../../shared/geo.ts'
import {planujSiec, planujZdjecie} from '../../shared/siec.ts'
import {type Game, refuse} from '../game.ts'
import {drutyZmienione} from '../sim/autobusy.ts'
import type {Player} from '../types.ts'
import {wolno} from '../zgody.ts'
import {type Doer, needNear, needTool, tiles} from './wejscie.ts'

/** Druty nad jezdnią. Ulice są wspólne, więc wieszać wolno nad każdą, a zdjąć tylko swoje albo znad własnej drogi. */

export function powiesSiec(g: Game, p: Player, path: readonly Point[]): void {
  needTool(p, 'trolejbus')
  const w = g.world
  const plan = planujSiec(w, path)
  if (!plan.pola.length) refuse('Druty wiesza się nad jezdnią, która ich jeszcze nie ma')
  needNear(p, path[0]!.x, path[0]!.y)
  g.charge(p, plan.cena)
  for (const q of plan.pola) w.setSiec(q.x, q.y, p.id)
  drutyZmienione(g)
  g.sendTiles(plan.pola)
  g.bump(p, 'siec', plan.pola.length)
  g.experience(p, plan.pola.length * 0.2)
}

export function zdejmijSiec(g: Game, p: Player, path: readonly Point[]): void {
  const w = g.world
  const moje = path.filter(q => w.siec(q.x, q.y) && (wolno(g, p, w.siecOwner(q.x, q.y)) || razeError(w, p.id, q.x, q.y) === null))
  if (!moje.length) refuse(path.some(q => w.siec(q.x, q.y)) ? 'To nie twoje druty' : 'Tu nie ma drutów trolejbusowych')
  needNear(p, moje[0]!.x, moje[0]!.y)
  // Zwrot dostaje ten, kto za druty zapłacił, choćby zdejmował je znajomy
  const czyje = new Map<number, Point[]>()
  for (const q of moje) {
    const id = w.siecOwner(q.x, q.y)
    czyje.set(id, [...(czyje.get(id) ?? []), q])
  }
  const zdjete: Point[] = []
  for (const [id, list] of czyje) {
    const plan = planujZdjecie(w, list)
    for (const q of plan.pola) w.setSiec(q.x, q.y, 0)
    zdjete.push(...plan.pola)
    const owner = w.players.get(id)
    if (owner) g.earn(owner, plan.cena)
  }
  drutyZmienione(g)
  g.sendTiles(zdjete)
}

export const doSiec: Doer = (g, p, a) => {
  if (a.t === 'siec') powiesSiec(g, p, tiles(a.tiles))
  else if (a.t === 'zdejmij-siec') zdejmijSiec(g, p, tiles(a.tiles))
  else return undefined
  return {ok: true}
}
