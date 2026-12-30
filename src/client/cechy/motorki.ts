import {GEARS, type GearId} from '../../shared/characters.ts'
import {audio, type LoopHandle, type LoopName} from '../audio/audio.ts'
import {ui} from '../state.ts'
import {type Walker, world} from '../world.ts'
import {revs} from './silniki.ts'

/** Jak brzmi pojazd osobisty: pętla, obroty na postoju i na pełnym gazie, głośność */
interface Brzmienie {
  petla: LoopName
  od: number
  do: number
  glosnosc: number
}

/** Wszystko, co ma silnik. Reszta (rower, rolki, koń na kółkach) jedzie po cichu. */
export const MOTORKI: Partial<Record<GearId, Brzmienie>> = {
  // Duży widlak: nisko i głośno, a na pełnym gazie warczy, zamiast wyć
  motocykl: {petla: 'silnik-sportowy', od: 0.52, do: 1.05, glosnosc: 0.62},
  // Pięćdziesiątka udaje komara, od tego ma nazwę
  komarek: {petla: 'silnik', od: 1.25, do: 2.1, glosnosc: 0.4},
  wespa: {petla: 'silnik', od: 1, do: 1.75, glosnosc: 0.42},
  quad: {petla: 'silnik', od: 0.8, do: 1.5, glosnosc: 0.52},
  'skuter-sniezny': {petla: 'silnik', od: 1.1, do: 1.9, glosnosc: 0.52},
  sanki: {petla: 'silnik', od: 1.2, do: 1.8, glosnosc: 0.4},
  traktorek: {petla: 'diesel', od: 0.9, do: 1.3, glosnosc: 0.42},
  hulajnoga: {petla: 'silnik-elektryczny', od: 0.9, do: 1.5, glosnosc: 0.3},
  'hulajnoga-pro': {petla: 'silnik-elektryczny', od: 1, do: 1.8, glosnosc: 0.36},
  segway: {petla: 'silnik-elektryczny', od: 0.8, do: 1.3, glosnosc: 0.3}
}

/** Bieg na tym, na czym się jedzie: tyle pól na sekundę to pełny gaz */
const NAJSZYBCIEJ = 4.4
/** Tyle cudzych motorków słychać obok własnego */
const OBOK = 3
const SLYCHAC = 26

/** Obroty i głośność przy tej części pełnego gazu */
export function brzmi(b: Brzmienie, share: number): {rate: number; volume: number} {
  // Biegi jak w aucie, tylko rozłożone między obroty tego silnika
  const [least, most] = [0.6, 1.65]
  const k = b.petla === 'silnik-elektryczny' || b.petla === 'diesel' ? share : (revs(share, false) - least) / (most - least)
  return {rate: b.od + (b.do - b.od) * k, volume: b.glosnosc * (0.5 + share * 0.5)}
}

/** Silniki pod siedzeniem: własny i te, które przejeżdżają obok */
export class Motorki {
  readonly #graja = new Map<number, {gear: GearId; loop: LoopHandle; x: number; y: number; v: number}>()

  update(dt: number, x: number, y: number, self: {x: number; y: number}): void {
    const me = ui.me?.id
    const jada: {id: number; gear: GearId; x: number; y: number; far: number}[] = []
    const dodaj = (id: number, gear: GearId | null | undefined, at: {x: number; y: number}, own: boolean): void => {
      if (!gear || !MOTORKI[gear]) return
      const far = own ? 0 : Math.hypot(at.x - x, at.y - y)
      if (far < SLYCHAC) jada.push({id, gear, x: at.x, y: at.y, far})
    }
    const mam = ui.me
    if (me !== undefined && mam && mam.riding === null && mam.auto === null && mam.statek === null) dodaj(me, mam.gear, self, true)
    for (const w of world.players.values()) if (w.info.id !== me && naNogach(w)) dodaj(w.info.id, w.info.gear, w, false)
    const slychac = jada.sort((a, b) => a.far - b.far).slice(0, OBOK + 1)
    for (const j of slychac) {
      const b = MOTORKI[j.gear]!
      let m = this.#graja.get(j.id)
      if (m && m.gear !== j.gear) {
        m.loop.stop(200)
        m = undefined
      }
      if (!m) {
        m = {gear: j.gear, loop: audio.loop(b.petla, {volume: 0, x: j.x, y: j.y}), x: j.x, y: j.y, v: 0}
        this.#graja.set(j.id, m)
      }
      if (dt > 0) {
        // Przeniesienie w inne miejsce to nie jazda, a kroki z sieci przychodzą skokami, więc obroty idą za prędkością powoli
        const v = Math.min(NAJSZYBCIEJ * 1.5, Math.hypot(j.x - m.x, j.y - m.y) / dt)
        m.v += (v - m.v) * (1 - Math.exp(-dt * 6))
      }
      m.x = j.x
      m.y = j.y
      const share = Math.min(1, m.v / (NAJSZYBCIEJ * (GEARS[j.gear].speed / GEARS.motocykl.speed)))
      const {rate, volume} = brzmi(b, share)
      // Cudze ciszej, tak samo jak cudze auta
      m.loop.set({rate, volume: volume * (j.id === me ? 1 : 0.7), x: j.x, y: j.y})
    }
    for (const [id, m] of this.#graja) {
      if (slychac.some(j => j.id === id)) continue
      m.loop.stop(300)
      this.#graja.delete(id)
    }
  }
}

/** Kto wsiadł do pociągu, auta albo na statek, ten swój motorek ma w kieszeni */
const naNogach = ({info}: Walker): boolean => info.riding === null && info.auto == null && info.statek == null
