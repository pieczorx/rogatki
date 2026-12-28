import {Color, type Scene} from 'three'
import {BIOME_IDS, type BiomeId, weatherIn, yearIn} from '../../shared/biomy.ts'
import type {Weather, Year} from '../../shared/climate.ts'
import {clamp} from '../../shared/geo.ts'
import {windAt} from '../../shared/wiatr.ts'
import {serverNow} from '../state.ts'
import {env} from './env.ts'
import {blendAt} from './paleta.ts'
import type {Stage} from './stage.ts'
import {freeze} from './water.ts'

/**
 * Klimat na miejscu: kamera stoi w jakiejś krainie, więc to ona decyduje o porze roku, pogodzie i kolorze powietrza.
 * Na granicy wszystko się miesza, dlatego wyjście z pustyni w śnieg trwa kilkanaście kroków.
 */
const mixYear = (a: Year, b: Year, t: number): Year => {
  const mix = (key: 'bloom' | 'autumn' | 'bare' | 'snow' | 'ice'): number => a[key] + (b[key] - a[key]) * t
  return {
    season: a.season,
    progress: a.progress,
    bloom: mix('bloom'),
    autumn: mix('autumn'),
    bare: mix('bare'),
    snow: mix('snow'),
    ice: mix('ice')
  }
}
const mixWeather = (a: Weather, b: Weather, t: number): Weather => {
  const mix = (key: Exclude<keyof Weather, 'kind'>): number => a[key] + (b[key] - a[key]) * t
  return {
    kind: a.kind,
    rain: mix('rain'),
    snowfall: mix('snowfall'),
    fog: mix('fog'),
    clouds: mix('clouds'),
    wind: mix('wind'),
    storm: mix('storm')
  }
}

export function yearHere(x: number, y: number, year: Year): Year {
  const {a, b, t} = blendAt(Math.floor(x), Math.floor(y))
  const own = yearIn(BIOME_IDS[a]!, year)
  return t > 0.01 ? mixYear(own, yearIn(BIOME_IDS[b]!, year), t) : own
}
export function weatherHere(x: number, y: number, weather: Weather): Weather {
  const {a, b, t} = blendAt(Math.floor(x), Math.floor(y))
  const own = weatherIn(BIOME_IDS[a]!, weather)
  return t > 0.01 ? mixWeather(own, weatherIn(BIOME_IDS[b]!, weather), t) : own
}

/** Barwa powietrza: horyzont i mgła, góra nieba, słońce; ostatnia liczba to siła */
type Air = readonly [low: Color, top: Color, sun: Color, much: number]
const air = (low: string, top: string, sun: string, much: number): Air => [new Color(low), new Color(top), new Color(sun), much]
const CLEAR = air('#cbe8f5', '#4a9fe0', '#fff0d9', 0)
const AIRS: Partial<Record<BiomeId, Air>> = {
  bagna: air('#c2cfa6', '#7fa694', '#f2efc8', 0.6),
  puszcza: air('#cfe6cf', '#4f9ccb', '#fff2cc', 0.4),
  wrzosowiska: air('#dcd3e8', '#7f9fd0', '#ffeede', 0.5),
  lawenda: air('#f0dcec', '#6a9fe0', '#ffe9c4', 0.55),
  step: air('#f4ecc8', '#58a6e0', '#fff0c4', 0.5),
  sawanna: air('#ffdf9e', '#62a8d8', '#ffe2a4', 0.65),
  pustynia: air('#f7d79a', '#6aaede', '#ffe6ae', 0.75),
  kanion: air('#f6c49a', '#5fa2dc', '#ffdcae', 0.65),
  tundra: air('#d6dfe4', '#7fb0d4', '#fff4e4', 0.5),
  tajga: air('#cfe0e6', '#6aa4cc', '#f8f4ea', 0.45),
  lodowiec: air('#d9effc', '#4f9fe8', '#f4faff', 0.6),
  dzungla: air('#c4e4b4', '#4fa8b4', '#fff0b8', 0.65),
  bambus: air('#d4ecc0', '#66b0c8', '#fff2c0', 0.55),
  sakura: air('#ffdfe8', '#86b8ec', '#fff0ec', 0.65),
  wulkan: air('#d08e74', '#6e6680', '#ffc49c', 0.8),
  solnisko: air('#fbe4e2', '#74b8f0', '#fff6ee', 0.6),
  tropiki: air('#c8f6f4', '#1f9fea', '#fff4cc', 0.7),
  jesienny: air('#ffd8a4', '#7fa4cc', '#ffdca0', 0.65)
}
const AIR: readonly Air[] = BIOME_IDS.map(id => AIRS[id] ?? CLEAR)
/** Piasek w powietrzu */
const SAND = new Color('#d8a35c')
const SANDY = (['pustynia', 'kanion', 'solnisko', 'wulkan'] as const).map(id => BIOME_IDS.indexOf(id))

const low = new Color()
const top = new Color()
const sun = new Color()
/** 1 = burza wyłączyła prąd w miejscowości pod kamerą */
export const gasnie = {value: 0}
let wet = 0
let hooked: Scene | null = null
let fresh = false

/** Ustawia scenie rok i pogodę krainy, nad którą wisi kamera. Raz na klatkę, przed `stage.update`. */
export function settle(stage: Stage, x: number, y: number, dt: number, year: Year, weather: Weather): void {
  freeze(year)
  stage.force.year = yearHere(x, y, year)
  stage.force.weather = weatherHere(x, y, weather)
  const {rain} = stage.force.weather
  wet += (rain - wet) * Math.min(1, dt * (rain > wet ? 0.25 : 0.04))
  fresh = true
  if (hooked === stage.scene) return
  hooked = stage.scene
  // Scena liczy światło od zera co klatkę, więc kolor powietrza dokłada się tuż przed rysowaniem
  hooked.onBeforeRender = () => {
    if (!fresh) return
    fresh = false
    tint(stage)
  }
}

function tint(stage: Stage): void {
  const {a, b, t} = blendAt(Math.floor(stage.focus.x), Math.floor(stage.focus.z))
  const [one, two] = [AIR[a]!, AIR[b]!]
  const much = one[3] + (two[3] - one[3]) * t
  const {fog, clouds} = stage.weather
  env.wet.value = wet
  const {angle} = windAt(serverNow())
  env.wind.value.set(Math.cos(angle), stage.weather.wind, Math.sin(angle))
  if (gasnie.value) {
    // Powyżej jedynki śpi każde okno, a plamy latarń znikają razem z nimi
    env.late.value = 1.6
    env.glowRect.value.w *= 0.1
  }
  // W nocy i pod chmurami rządzi granat i szarość, a nie kraina
  const day = (1 - env.night.value) * (1 - clamp(clouds - 0.4, 0, 1) * 0.5)
  low.copy(one[0]).lerp(two[0], t)
  const dust = (SANDY.includes(a) ? 1 - t : 0) * fog
  low.lerp(SAND, clamp(dust, 0, 0.85))
  top.copy(one[1]).lerp(two[1], t)
  sun.copy(one[2]).lerp(two[2], t)
  const k = much * Math.max(day, 0.12)
  env.skyLow.value.lerp(low, k)
  env.skyTop.value.lerp(top, k)
  env.sunColor.value.lerp(sun, k * 0.8)
  stage.sun.color.lerp(sun, k * 0.8)
  stage.scene.fog?.color.copy(env.skyLow.value)
}
