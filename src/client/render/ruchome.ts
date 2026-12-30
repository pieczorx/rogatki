import {Box3, BufferAttribute, BufferGeometry, Mesh, MeshDepthMaterial, Sphere, Vector3} from 'three'
import {hash} from '../../shared/random.ts'
import {type NaRaty, PIECE, PORCJA} from './batch.ts'
import {env} from './env.ts'
import {worldMaterial} from './kit.ts'
import type {Part} from './models/index.ts'
import {zapowiedz} from './shadery.ts'

/** Koło młyńskie, śmigło albo karuzela w miejscu, w którym stoi w świecie; `turn` to obrót całej części wokół pionu */
export interface Ruchoma {
  part: Part
  x: number
  y: number
  z: number
  turn: number
}

/**
 * Kąt wynika z zegara świata, więc liczy go karta: kręci się każdy wierzchołek osobno, wokół swojej piasty. Dzięki temu
 * wszystkie śmigła okolicy są jedną siatką, a w wielkim mieście jest ich ponad tysiąc.
 */
const KRECI = /* glsl */ `
attribute vec3 piasta;
attribute vec4 obrot;
vec3 zakrecony(vec3 p, float czas) {
  float a = obrot.z + czas * obrot.w * 0.006283185307;
  vec3 os = dot(obrot.xy, obrot.xy) < 0.5 ? vec3(0.0, 1.0, 0.0) : vec3(obrot.x, 0.0, obrot.y);
  return p * cos(a) + cross(os, p) * sin(a) + os * dot(os, p) * (1.0 - cos(a));
}
`

/** Świeci i gaśnie razem z domem, na którym stoi */
export const RUCHOME = worldMaterial()
RUCHOME.defines = {...RUCHOME.defines, SIEC: ''}
const swiat = RUCHOME.onBeforeCompile
RUCHOME.onBeforeCompile = (shader, renderer) => {
  swiat.call(RUCHOME, shader, renderer)
  shader.vertexShader = shader.vertexShader
    .replace('#include <common>', `#include <common>\n${KRECI}`)
    .replace('#include <beginnormal_vertex>', '#include <beginnormal_vertex>\nobjectNormal = zakrecony(objectNormal, uTime);')
    .replace('#include <begin_vertex>', '#include <begin_vertex>\ntransformed = zakrecony(transformed, uTime) + piasta;')
}
RUCHOME.customProgramCacheKey = () => 'swiat3d-ruchome'

const CIEN = new MeshDepthMaterial()
CIEN.onBeforeCompile = shader => {
  shader.uniforms.uTime = env.time
  shader.vertexShader = shader.vertexShader
    .replace('#include <common>', `#include <common>\nuniform float uTime;\n${KRECI}`)
    .replace('#include <begin_vertex>', '#include <begin_vertex>\ntransformed = zakrecony(transformed, uTime) + piasta;')
}
CIEN.customProgramCacheKey = () => 'cien-ruchomych'
zapowiedz('ruchome', RUCHOME, 'sztuka', CIEN)

/** Jedna siatka na każdą ćwiartkę kawałka mapy, tak jak domy */
export function* ruchome(list: readonly Ruchoma[]): NaRaty<Mesh[]> {
  const groups = Map.groupBy(list, r => `${Math.floor(r.x / PIECE)},${Math.floor(r.z / PIECE)}`)
  const out: Mesh[] = []
  for (const group of groups.values()) out.push(yield* siatka(group))
  return out
}

function* siatka(list: readonly Ruchoma[]): NaRaty<Mesh> {
  const n = list.reduce((sum, {part}) => sum + part.shape.vertices, 0)
  const position = new Float32Array(n * 3)
  const normal = new Int8Array(n * 3)
  const color = new Uint8Array(n * 3)
  const fx = new Uint8Array(n * 4)
  const piasta = new Float32Array(n * 3)
  const obrot = new Float32Array(n * 4)
  const box = new Box3()
  let v = 0
  let porcja = 0
  for (const {part, x, y, z, turn} of list) {
    const {position: p, normal: m, color: c, fx: f, vertices} = part.shape
    // Każdy wierzchołek ma tu dwa razy więcej liczb niż w zwykłej siatce
    if ((porcja += vertices * 2) > PORCJA) {
      porcja = 0
      yield
    }
    const [cos, sin] = [Math.cos(turn), Math.sin(turn)]
    const os = part.axis === 'y' ? [0, 0] : part.axis === 'x' ? [cos, -sin] : [sin, cos]
    const start = (hash(Math.round(x * 8), Math.round(z * 8), 3) % 628) / 100
    fx.set(f, v * 4)
    let far = 0
    for (let i = 0; i < vertices * 3; i += 3, v++) {
      const at = v * 3
      position[at] = p[i]! * cos + p[i + 2]! * sin
      position[at + 1] = p[i + 1]!
      position[at + 2] = p[i + 2]! * cos - p[i]! * sin
      normal[at] = Math.round((m[i]! * cos + m[i + 2]! * sin) * 127)
      normal[at + 1] = Math.round(m[i + 1]! * 127)
      normal[at + 2] = Math.round((m[i + 2]! * cos - m[i]! * sin) * 127)
      for (let k = 0; k < 3; k++) color[at + k] = Math.max(0, Math.min(255, Math.round(c[i + k]! * 255)))
      piasta.set([x, y, z], at)
      obrot.set([os[0]!, os[1]!, start, part.spins], v * 4)
      far = Math.max(far, Math.hypot(p[i]!, p[i + 1]!, p[i + 2]!))
    }
    // Dokądkolwiek się obróci, nie sięgnie dalej
    box.expandByPoint(new Vector3(x - far, y - far, z - far)).expandByPoint(new Vector3(x + far, y + far, z + far))
  }
  const g = new BufferGeometry()
  g.setAttribute('position', new BufferAttribute(position, 3))
  g.setAttribute('normal', new BufferAttribute(normal, 3, true))
  g.setAttribute('color', new BufferAttribute(color, 3, true))
  g.setAttribute('fx', new BufferAttribute(fx, 4, true))
  g.setAttribute('piasta', new BufferAttribute(piasta, 3))
  g.setAttribute('obrot', new BufferAttribute(obrot, 4))
  g.boundingBox = box
  g.boundingSphere = box.getBoundingSphere(new Sphere())
  const mesh = new Mesh(g, RUCHOME)
  mesh.customDepthMaterial = CIEN
  mesh.castShadow = mesh.receiveShadow = true
  mesh.matrixAutoUpdate = false
  return mesh
}
