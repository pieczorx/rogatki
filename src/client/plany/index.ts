import {planBuilding} from './budynki.ts'
import {planBridge, planRoad} from './drogi.ts'
import {planPassing, planSignal} from './kolej.ts'
import {planMyto} from './myto.ts'
import {planOzdoba} from './ozdoby.ts'
import type {Planners} from './plan.ts'
import {planStop} from './przystanek.ts'
import {planSiec} from './siec.ts'
import {planTasma} from './tasma.ts'
import {planWezel} from './wezly.ts'
import {planWiadukt} from './wiadukt.ts'
import {planParcel} from './ziemia.ts'

/** Podglądy narzędzi budowlanych, po jednym na rodzaj. Reszta siedzi jeszcze w build.ts. */
export const PLANNERS: Planners = {
  droga: planRoad,
  wezel: planWezel,
  myto: planMyto,
  most: planBridge,
  wiadukt: planWiadukt,
  dzialka: planParcel,
  budynek: planBuilding,
  stacja: planStop,
  semafor: planSignal,
  siec: planSiec,
  tasma: planTasma,
  mijanka: planPassing,
  ozdoba: planOzdoba
}
