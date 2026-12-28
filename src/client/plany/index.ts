import {planBridge, planRoad} from './drogi.ts'
import {planPassing, planSignal} from './kolej.ts'
import type {Planners} from './plan.ts'
import {planParcel} from './ziemia.ts'

/** Podglądy narzędzi budowlanych, po jednym na rodzaj. Reszta siedzi jeszcze w build.ts. */
export const PLANNERS: Planners = {
  droga: planRoad,
  most: planBridge,
  dzialka: planParcel,
  semafor: planSignal,
  mijanka: planPassing
}
