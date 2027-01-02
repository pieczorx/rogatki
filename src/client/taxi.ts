import {computed, reactive} from 'vue'
import type {Point} from '../shared/geo.ts'
import {say} from '../shared/i18n/tlumacz.ts'
import type {Wycena} from '../shared/taksowka.ts'
import {act, actions, openPanel, ui} from './state.ts'

/** Dokąd gracz chce pojechać. Nazwa jest tylko tutaj: serwer zna samo miejsce. */
export interface CelTaxi extends Point {
  nazwa: string
  znajomy?: number
}

export const taxi = reactive({
  cel: null as CelTaxi | null,
  wycena: null as Wycena | null,
  /** Dlaczego nikt tam nie pojedzie */
  powod: '',
  liczy: false
})

const DOPYTAJ_MS = 220
/** Po tylu pytaniach dyspozytorka się poddaje */
const NAJWYZEJ = 130
const sen = (ms: number): Promise<void> => new Promise(r => setTimeout(r, ms))
let nr = 0

/** Pyta o cenę. Nowy cel unieważnia poprzednie pytanie. */
export async function wycenDo(cel: CelTaxi): Promise<void> {
  const moje = ++nr
  Object.assign(taxi, {cel, wycena: null, powod: '', liczy: true})
  for (let i = 0; i < NAJWYZEJ; i++) {
    const r = await actions.act({t: 'taxi', x: Math.floor(cel.x), y: Math.floor(cel.y)})
    if (moje !== nr) return
    if (!r.ok) return void Object.assign(taxi, {powod: say(r.error), liczy: false})
    if (r.taxi) return void Object.assign(taxi, {wycena: r.taxi, liczy: false})
    await sen(DOPYTAJ_MS)
    if (moje !== nr) return
  }
  taxi.liczy = false
}

export function innyCel(): void {
  nr++
  Object.assign(taxi, {cel: null, wycena: null, powod: '', liczy: false})
}

/** Z mapy i z rozmowy: od razu z ceną */
export function taxiDo(cel: CelTaxi): void {
  openPanel({kind: 'taxi'})
  void wycenDo(cel)
}

export async function zamow(): Promise<void> {
  const {wycena, cel} = taxi
  if (!wycena || !cel) return
  if (await act({t: 'taxi-zamow', cena: wycena.cena})) openPanel(null)
  // Cena mogła się przedawnić, gdy gracz się zastanawiał
  else void wycenDo(cel)
}

export const odwolaj = (): void => void act({t: 'taxi-odwolaj'})
export const ruszamy = (): void => void act({t: 'taxi-rusz'})
export const wysiadam = (): void => void act({t: 'wysiadz-auto'})

/** Kurs, który właśnie trwa */
export const kurs = computed(() => ui.me?.taxi ?? null)
export const wTaxi = computed(() => kurs.value !== null && ui.me!.auto === kurs.value.auto)
/** Nazwa celu, a dla znajomego, który się tylko zabrał, nic */
export const nazwaKursu = (): string | null => {
  const k = kurs.value
  return k && taxi.cel && Math.floor(taxi.cel.x) === k.cel.x && Math.floor(taxi.cel.y) === k.cel.y ? taxi.cel.nazwa : null
}
