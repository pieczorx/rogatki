import {BufferAttribute, BufferGeometry, Mesh, MeshLambertMaterial, MeshStandardMaterial} from 'three'
import {CHUNK} from '../../shared/geo.ts'
import {hash} from '../../shared/random.ts'
import {isWater, Terrain} from '../../shared/worldgen.ts'
import type {ClientChunk} from '../world.ts'
import {env} from './env.ts'
import {dress, rgb} from './kit.ts'

export const WATER_LEVEL = -0.22

const GROUND: Record<Terrain, readonly string[]> = {
  [Terrain.OCEAN]: ['#1d5c86'],
  [Terrain.SEA]: ['#c9b27a'],
  [Terrain.LAKE]: ['#a99a68'],
  [Terrain.RIVER]: ['#a08d60'],
  [Terrain.BEACH]: ['#f1dc9f', '#edd592'],
  [Terrain.GRASS]: ['#93c24f', '#8abb49', '#98c653'],
  [Terrain.FIELD]: ['#b99a55', '#b18f4c'],
  [Terrain.FOREST]: ['#6a9c44', '#62943f'],
  [Terrain.HILL]: ['#a3b85a', '#9aac53', '#b0b062'],
  [Terrain.MOUNTAIN]: ['#94899a', '#8a8093', '#9d92a1'],
  [Terrain.PEAK]: ['#f3f4fb', '#e6e9f5']
}
const CLIFF = '#7d7386'
const BANK = '#a9b552'

/** Dwa trójkąty na pole, każdy z własną normalną i kolorem: dzięki temu stoki wyglądają jak wycięte z kartonu */
export function groundGeometry(c: ClientChunk): BufferGeometry {
  const n = CHUNK * CHUNK * 6
  const position = new Float32Array(n * 3)
  const normal = new Int8Array(n * 3)
  const color = new Uint8Array(n * 3)
  const fx = new Uint8Array(n * 4)
  const at = (x: number, y: number): number => c.height[y * (CHUNK + 1) + x]!
  let k = 0
  const x0 = c.cx * CHUNK
  const z0 = c.cy * CHUNK
  const tri = (
    ax: number,
    ah: number,
    az: number,
    bx: number,
    bh: number,
    bz: number,
    cx: number,
    ch: number,
    cz: number,
    paint: string,
    tint: number,
    wet: boolean
  ): void => {
    const ux = bx - ax
    const uy = bh - ah
    const uz = bz - az
    const vx = cx - ax
    const vy = ch - ah
    const vz = cz - az
    const nx = uy * vz - uz * vy
    const ny = uz * vx - ux * vz
    const nz = ux * vy - uy * vx
    const l = Math.hypot(nx, ny, nz)
    // Strome ściany są z gołej skały, choćby na górze rosła trawa
    // Brzeg wystający z wody jest już łąką: dzięki temu linię brzegu rysuje woda, a nie kratka pól
    const dry = wet && (ah + bh + ch) / 3 > WATER_LEVEL - 0.1
    const [r, g, b] = rgb(ny / l < 0.62 ? CLIFF : dry ? BANK : paint)
    const p = [ax, ah, az, bx, bh, bz, cx, ch, cz]
    for (let i = 0; i < 9; i += 3, k += 3) {
      fx[(k / 3) * 4 + 3] = ny / l < 0.62 || wet ? 0 : 64
      position[k] = p[i]!
      position[k + 1] = p[i + 1]!
      position[k + 2] = p[i + 2]!
      normal[k] = (nx / l) * 127
      normal[k + 1] = (ny / l) * 127
      normal[k + 2] = (nz / l) * 127
      color[k] = Math.min(255, r * tint * 255)
      color[k + 1] = Math.min(255, g * tint * 255)
      color[k + 2] = Math.min(255, b * tint * 255)
    }
  }
  for (let y = 0; y < CHUNK; y++) {
    for (let x = 0; x < CHUNK; x++) {
      const kind = c.kind[y * CHUNK + x] as Terrain
      const h = hash(x0 + x, z0 + y, 31)
      const paints = GROUND[kind]
      const paint = paints[h % paints.length]!
      const wet = kind === Terrain.RIVER || kind === Terrain.LAKE
      const tint = 0.97 + ((h >> 8) % 100) / 1600
      const a = at(x, y)
      const b = at(x + 1, y)
      const d = at(x, y + 1)
      const e = at(x + 1, y + 1)
      // Przekątna łączy narożniki bliższe wysokością, więc grzbiety nie robią się ząbkowane
      if (Math.abs(a - e) <= Math.abs(b - d)) {
        tri(x, a, y, x, d, y + 1, x + 1, e, y + 1, paint, tint, wet)
        tri(x, a, y, x + 1, e, y + 1, x + 1, b, y, paint, tint * 1.012, wet)
      } else {
        tri(x, a, y, x, d, y + 1, x + 1, b, y, paint, tint, wet)
        tri(x + 1, b, y, x, d, y + 1, x + 1, e, y + 1, paint, tint * 1.012, wet)
      }
    }
  }
  const g = new BufferGeometry()
  g.setAttribute('position', new BufferAttribute(position, 3))
  g.setAttribute('normal', new BufferAttribute(normal, 3, true))
  g.setAttribute('color', new BufferAttribute(color, 3, true))
  g.setAttribute('fx', new BufferAttribute(fx, 4, true))
  g.computeBoundingSphere()
  return g
}

export const GROUND_MATERIAL = dress(new MeshStandardMaterial({vertexColors: true, roughness: 0.95}))

const WATER: Partial<Record<Terrain, string>> = {
  [Terrain.OCEAN]: '#1f6a9c',
  [Terrain.SEA]: '#2f8bba',
  [Terrain.LAKE]: '#3c9dc6',
  [Terrain.RIVER]: '#55aed0'
}

/** Tafla wody: kolor zależy od głębokości, a fale i piana to wzór liczony w shaderze */
export const WATER_MATERIAL = new MeshLambertMaterial({vertexColors: true, transparent: true, opacity: 0.9})
WATER_MATERIAL.onBeforeCompile = shader => {
  shader.uniforms.waterTime = env.time
  shader.vertexShader = shader.vertexShader
    .replace('#include <common>', '#include <common>\nattribute float shore;\nvarying float vShore;\nvarying vec2 vWave;')
    .replace('#include <begin_vertex>', '#include <begin_vertex>\nvShore = shore;\nvWave = (modelMatrix * vec4(position, 1.0)).xz;')
  shader.fragmentShader = shader.fragmentShader
    .replace('#include <common>', '#include <common>\nuniform float waterTime;\nvarying float vShore;\nvarying vec2 vWave;')
    .replace(
      '#include <color_fragment>',
      `#include <color_fragment>
      float t = waterTime;
      float a = sin(vWave.x * 1.7 + t * 0.9 + sin(vWave.y * 0.9 - t * 0.5) * 1.6);
      float b = sin(vWave.y * 2.3 - t * 0.7 + sin(vWave.x * 1.1 + t * 0.4) * 1.4);
      float glint = smoothstep(0.93, 0.99, a * b);
      float foam = smoothstep(0.74, 0.86, vShore + sin(t * 1.3 + vWave.x * 2.0 + vWave.y * 2.6) * 0.07);
      diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.93, 0.98, 1.0), max(glint * 0.55, foam * 0.7));`
    )
}

/** Null, gdy w kawałku nie ma wody. Tafla zachodzi na brzeg, a przecina ją sam teren. */
export function waterGeometry(c: ClientChunk): BufferGeometry | null {
  const position: number[] = []
  const color: number[] = []
  const shore: number[] = []
  const wet = (x: number, y: number): boolean => x >= 0 && y >= 0 && x < CHUNK && y < CHUNK && isWater(c.kind[y * CHUNK + x] as Terrain)
  const depth = (x: number, y: number): number => {
    const h = c.height[y * (CHUNK + 1) + x]!
    // Piana tylko tam, gdzie dno naprawdę wychodzi na brzeg
    return Math.max(0, Math.min(1, 1 + (h - WATER_LEVEL) * 4))
  }
  for (let y = 0; y < CHUNK; y++) {
    for (let x = 0; x < CHUNK; x++) {
      const kind = c.kind[y * CHUNK + x] as Terrain
      let tint = WATER[kind]
      if (!tint) {
        // Pole na brzegu: woda sięga pod nie, bo linia brzegu biegnie skosem przez narożniki
        const near = [
          [-1, 0],
          [1, 0],
          [0, -1],
          [0, 1],
          [-1, -1],
          [1, 1],
          [-1, 1],
          [1, -1]
        ].find(([dx, dy]) => wet(x + dx!, y + dy!))
        const low = Math.min(
          c.height[y * (CHUNK + 1) + x]!,
          c.height[y * (CHUNK + 1) + x + 1]!,
          c.height[(y + 1) * (CHUNK + 1) + x]!,
          c.height[(y + 1) * (CHUNK + 1) + x + 1]!
        )
        if (!near && low >= WATER_LEVEL) continue
        tint = near ? WATER[c.kind[(y + near[1]!) * CHUNK + x + near[0]!] as Terrain]! : WATER[Terrain.LAKE]!
      }
      const [r, g, b] = rgb(tint)
      for (const [dx, dy] of [
        [0, 0],
        [0, 1],
        [1, 1],
        [0, 0],
        [1, 1],
        [1, 0]
      ] as const) {
        position.push(x + dx, 0, y + dy)
        color.push(r, g, b)
        shore.push(depth(x + dx, y + dy))
      }
    }
  }
  if (!position.length) return null
  const g = new BufferGeometry()
  g.setAttribute('position', new BufferAttribute(new Float32Array(position), 3))
  g.setAttribute('color', new BufferAttribute(new Float32Array(color), 3))
  g.setAttribute('shore', new BufferAttribute(new Float32Array(shore), 1))
  const normal = new Int8Array(position.length)
  for (let i = 1; i < normal.length; i += 3) normal[i] = 127
  g.setAttribute('normal', new BufferAttribute(normal, 3, true))
  g.computeBoundingSphere()
  return g
}

export function terrainMeshes(c: ClientChunk): Mesh[] {
  const ground = new Mesh(groundGeometry(c), GROUND_MATERIAL)
  ground.receiveShadow = true
  ground.castShadow = c.height.some(h => h > 0.4)
  const out: Mesh[] = [ground]
  const water = waterGeometry(c)
  if (water) {
    const mesh = new Mesh(water, WATER_MATERIAL)
    mesh.position.y = WATER_LEVEL
    mesh.renderOrder = 1
    out.push(mesh)
  }
  for (const m of out) {
    m.position.x = c.cx * CHUNK
    m.position.z = c.cy * CHUNK
  }
  return out
}
