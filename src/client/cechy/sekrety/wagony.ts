import type {Baked} from '../../render/vehicles/bryla.ts'
import {RUCH, RUCH_SCALE} from '../../render/vehicles/bryla.ts'

/** Miejsca na gotowym modelu członu, do których easter eggi coś doczepiają: nos, dach i koła. Liczy się je raz na model. */

const {max, abs} = Math

interface Czolo {
  /** Nos: dokąd sięga przód na wysokości uśmiechu */
  x: number
  y: number
  /** Parowóz ma buzię na dymnicy, więc większą */
  skala: number
  /** Dach nad środkiem członu */
  dach: number
}
const czola = new WeakMap<Baked, Czolo>()

export function czolo(model: Baked): Czolo {
  let c = czola.get(model)
  if (c) return c
  const p = model.full.getAttribute('position').array
  let [x, belka, wneka, dymnica, dach] = [0, 0, 0, 0, 0]
  for (let i = 0; i < p.length; i += 3) {
    const [px, py, pz] = [p[i]!, p[i + 1]!, abs(p[i + 2]!)]
    if (py > 0.2 && py < 0.34 && pz < 0.1) x = max(x, px)
    if (pz < 0.1) {
      if (py > 0.1 && py < 0.2) belka = max(belka, px)
      if (py > 0.22 && py < 0.28) wneka = max(wneka, px)
      if (py > 0.38 && py < 0.5) dymnica = max(dymnica, px)
    }
    if (pz < 0.05 && abs(px) < 0.2) dach = max(dach, py)
  }
  // W parowozie nad belką ze zderzakami jest pusto aż do dymnicy, i to na niej widać uśmiech najlepiej
  const para = belka - wneka > 0.06
  c = {x: para ? dymnica : x, y: para ? 0.44 : 0.265, skala: para ? 1.15 : 1, dach: dach || model.top}
  czola.set(model, c)
  return c
}

interface Os {
  x: number
  r: number
}
const osie = new WeakMap<Baked, readonly Os[]>()

/** Osie z modelu: każda ma w swoich wierzchołkach zapisany środek obrotu i promień */
export function osieOf(model: Baked): readonly Os[] {
  let o = osie.get(model)
  if (o) return o
  const ruch = model.full.getAttribute('ruch').array
  const znane = new Map<string, Os>()
  for (let i = 0; i < ruch.length; i += 4) {
    if (ruch[i + 3] !== RUCH.kolo) continue
    const klucz = `${ruch[i]},${ruch[i + 1]}`
    if (!znane.has(klucz)) znane.set(klucz, {x: ruch[i]! / RUCH_SCALE, r: ruch[i + 1]! / RUCH_SCALE})
  }
  o = [...znane.values()]
  osie.set(model, o)
  return o
}
