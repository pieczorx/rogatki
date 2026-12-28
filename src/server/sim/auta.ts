import {OFF_ROAD, roadType} from '../../shared/drogi.ts'
import type {Point} from '../../shared/geo.ts'
import {autoType} from '../../shared/catalog/auta.ts'
import type {AutoDriver} from '../../shared/protocol.ts'
import type {Game} from '../game.ts'
import type {Auto, Player} from '../types.ts'

/** Najszybciej, jak to auto pojedzie w tym miejscu */
export function topSpeed(g: Game, a: Auto): number {
  const [x, y] = [Math.floor(a.x), Math.floor(a.y)]
  const {grip} = g.world.road(x, y) ? roadType(g.world.surface(x, y)) : OFF_ROAD
  return autoType(a.type).speed * grip
}

/** Położenie prowadzonego auta przysłane przez kierowcę */
export function steerAuto(_g: Game, _p: Player, _x: number, _y: number, _angle: number, _v: number): void {}

/** Co takt: auta bez gracza (policja, kurierzy) jadą dalej */
export function stepAutos(_g: Game, _dt: number): void {}

/** Wysyła auto bez gracza drogami z miejsca na miejsce; `done` odpala się po dojechaniu, a auto potem samo znika */
export function dispatchAuto(
  _g: Game,
  _type: string,
  _kind: NonNullable<AutoDriver>['kind'],
  _from: Point,
  _to: Point,
  _done: (a: Auto) => void
): Auto | null {
  return null
}
