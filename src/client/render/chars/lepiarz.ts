import {BufferAttribute, BufferGeometry, Sphere, Vector3} from 'three'
import type {Look} from '../../../shared/characters.ts'
import type {Model} from './cast.ts'
import {build, type Odlew} from './figure.ts'

/** Siatka w drodze między wątkami: tablice przechodzą bez kopiowania */
interface Paczuszka {
  atrybuty: [name: string, array: Float32Array | Int8Array | Uint8Array, size: number, normalized: boolean][]
  kula: [x: number, y: number, z: number, r: number]
  triangles: number
}
export interface Zamowienie {
  key: string
  look: Look
}
export interface Dostawa {
  key: string
  odlew: Omit<Odlew, 'model' | 'lite'> & Record<'model' | 'lite', Paczuszka>
}

const zapakuj = ({geometry, triangles}: Model): Paczuszka => {
  const {center, radius} = geometry.boundingSphere!
  return {
    atrybuty: (Object.entries(geometry.attributes) as [string, BufferAttribute][]).map(([name, a]) => [
      name,
      a.array as Uint8Array,
      a.itemSize,
      a.normalized
    ]),
    kula: [center.x, center.y, center.z, radius],
    triangles
  }
}

export const rozpakuj = ({atrybuty, kula: [x, y, z, r], triangles}: Paczuszka): Model => {
  const geometry = new BufferGeometry()
  for (const [name, array, size, normalized] of atrybuty) geometry.setAttribute(name, new BufferAttribute(array, size, normalized))
  geometry.boundingSphere = new Sphere(new Vector3(x, y, z), r)
  return {geometry, triangles}
}

export function ulep({key, look}: Zamowienie): Dostawa {
  const {model, lite, ...reszta} = build(look)
  return {key, odlew: {...reszta, model: zapakuj(model), lite: zapakuj(lite)}}
}

// Ten sam plik jest wątkiem i opisem rozmowy z nim
if (typeof document === 'undefined' && typeof self !== 'undefined') {
  self.onmessage = ({data}: MessageEvent<Zamowienie>) => {
    const dostawa = ulep(data)
    const {model, lite} = dostawa.odlew
    ;(self as unknown as Worker).postMessage(
      dostawa,
      [model, lite].flatMap(p => p.atrybuty.map(([, array]) => array.buffer as ArrayBuffer))
    )
  }
}
