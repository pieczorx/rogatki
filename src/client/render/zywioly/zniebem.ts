import {AdditiveBlending, Color, Mesh, MeshBasicMaterial, type Scene} from 'three'
import {type Point, tileKey} from '../../../shared/geo.ts'
import {METEORYT_MS, ochronaNad, type ZywiolTeraz} from '../../../shared/zywioly.ts'
import {audio} from '../../audio/audio.ts'
import {world} from '../../world.ts'
import type {Frame} from '../diorama.ts'
import {Shape, type Vec} from '../kit.ts'
import {lamps} from '../lamps.ts'
import {findShape} from '../models/skarby.ts'
import type {Puffs} from '../puffs.ts'
import {budynekNa, dach, Kopie, lagodnie, miedzy, rekwizyt} from './kopie.ts'

/** To, co spada z góry: grad, pioruny i meteoryt */

const KULEK = 460
/** Tyle pól wokół środka ekranu widać grad; dalej i tak to tylko kropki */
const WIDAC = 13

interface Kulka {
  x: number
  y: number
  z: number
  vx: number
  vy: number
  vz: number
  size: number
  /** Ile razy już się odbiła */
  razy: number
  ziemia: number
}

export class Grad {
  readonly #kulki: Kopie
  readonly #puffs: Puffs
  readonly #lista: Kulka[] = []
  /** Wysokość dachu nad każdym zabudowanym polem; liczona co kilka sekund, a nie dla każdej kulki */
  #dachy = new Map<number, number>()
  #dachyAt = 0
  #strzal = 0

  constructor(scene: Scene, puffs: Puffs) {
    this.#puffs = puffs
    this.#kulki = new Kopie(
      scene,
      new Shape().look({season: 'czysty', gloss: 0.7}).ico(0, 0, 0, 1, ['#ffffff', '#eaf3fb', '#d6e6f4'], {jag: 0.1}),
      KULEK
    )
  }

  update(f: Frame, z: ZywiolTeraz, r: number, sila: number): void {
    if (f.now > this.#dachyAt) {
      this.#dachyAt = f.now + 4000
      this.#dachy = new Map()
      for (const b of world.buildings.values()) {
        if (Math.abs(b.x - f.x) > WIDAC + 4 || Math.abs(b.y - f.y) > WIDAC + 4 || b.budowa) continue
        const {nad, size} = dach(b)
        for (let i = 0; i < size; i++)
          for (let k = 0; k < size; k++) this.#dachy.set(tileKey(b.x + i, b.y + k), nad(i + 0.5 - size / 2, k + 0.5 - size / 2))
      }
    }
    for (let i = 0; i < 14 && this.#lista.length < KULEK * sila; i++) this.#nowa(f, z, r)
    const dt = Math.min(f.dt, 0.05)
    this.#kulki.zacznij()
    for (let i = this.#lista.length - 1; i >= 0; i--) {
      const k = this.#lista[i]!
      k.vy -= 16 * dt
      k.x += k.vx * dt
      k.y += k.vy * dt
      k.z += k.vz * dt
      if (k.y < k.ziemia + k.size && k.vy < 0) {
        // Skacze po dachu jak piłeczka, a z krawędzi spada na chodnik
        k.y = k.ziemia + k.size
        k.vy *= -0.42
        k.vx = k.vx * 0.5 + (Math.random() - 0.5) * 2.2
        k.vz = k.vz * 0.5 + (Math.random() - 0.5) * 2.2
        k.razy++
      }
      if (k.razy) k.ziemia = this.#podloga(k.x, k.z, k.y)
      if (k.razy > 4) k.size -= dt * 0.08
      if (k.size < 0.012) {
        const last = this.#lista.pop()!
        if (last !== k) this.#lista[i] = last
        continue
      }
      this.#kulki.daj(k.x, k.y, k.z, k.x * 3, k.size)
    }
    this.#kulki.koniec()
    this.#armatki(f, z, sila)
  }

  #podloga(x: number, z: number, y: number): number {
    const naDachu = this.#dachy.get(tileKey(Math.floor(x), Math.floor(z)))
    return naDachu !== undefined && y > naDachu - 0.3 ? naDachu : world.ground(x, z)
  }

  #nowa(f: Frame, z: ZywiolTeraz, r: number): void {
    const a = Math.random() * Math.PI * 2
    const far = Math.sqrt(Math.random()) * WIDAC
    const [x, y] = [f.x + Math.cos(a) * far, f.y + Math.sin(a) * far]
    if (Math.hypot(x - z.x, y - z.y) > r) return
    // Nad armatką w chmurze jest dziura i widać ją na ziemi
    if (ochronaNad(z, x, y)?.type === 'armatka') return
    const h = world.ground(x, y)
    this.#lista.push({
      x,
      y: h + 9 + Math.random() * 5,
      z: y,
      vx: 0.6,
      vy: -9,
      vz: 0.3,
      size: 0.06 + Math.random() * 0.07,
      razy: 0,
      ziemia: this.#podloga(x, y, 99)
    })
  }

  #armatki(f: Frame, z: ZywiolTeraz, sila: number): void {
    this.#strzal -= f.dt
    if (this.#strzal > 0 || sila < 0.2) return
    this.#strzal = 1.3
    for (const o of z.oslony) {
      if (o.type !== 'armatka' || Math.hypot(o.x - f.x, o.y - f.y) > 30) continue
      const h = world.ground(o.x, o.y) + 1.1
      // Pierścień powietrza, jak z bardzo dużej fajki wodnej do baniek
      for (let i = 0; i < 12; i++) {
        const a = (i / 12) * Math.PI * 2
        this.#puffs.add(o.x + Math.cos(a) * 0.2, h, o.y + Math.sin(a) * 0.2, {
          color: '#f6fbff',
          size: 0.13,
          grow: 2.6,
          life: 1.3,
          vx: Math.cos(a) * 1.1,
          vz: Math.sin(a) * 1.1,
          vy: 8,
          fall: 2,
          drift: 0
        })
      }
      audio.at('fajerwerk', o.x, o.y, {rate: 0.7, volume: 0.5})
    }
  }

  schowaj(): void {
    if (!this.#lista.length) return
    this.#lista.length = 0
    this.#kulki.schowaj()
  }
}

const BLYSK_MS = 520

/** Piorun, który w coś trafia. Błyska raz i gaśnie łagodnie, bo migotanie szkodzi oczom. */
export class Pioruny {
  readonly #scene: Scene
  readonly #puffs: Puffs
  readonly #lista: {mesh: Mesh; material: MeshBasicMaterial; od: number; x: number; z: number}[] = []
  #nastepny = 0

  constructor(scene: Scene, puffs: Puffs) {
    this.#scene = scene
    this.#puffs = puffs
  }

  /** W co trafił: `h` to wysokość tego miejsca nad zerem */
  uderz(x: number, h: number, z: number, wPiorunochron: boolean): void {
    const s = new Shape()
    const ramie = (from: Vec, to: Vec, r: number, glebiej: number): void => {
      const n = 9
      const points: Vec[] = [from]
      for (let i = 1; i <= n; i++) {
        const t = i / n
        const wild = i < n ? 1.5 * (1 - t * 0.6) : 0
        const p: Vec = [
          miedzy(from[0], to[0], t) + (Math.random() - 0.5) * wild * 2,
          miedzy(from[1], to[1], t) + (Math.random() - 0.5) * 0.6,
          miedzy(from[2], to[2], t) + (Math.random() - 0.5) * wild * 2
        ]
        points.push(p)
        if (glebiej && i > 2 && i < n - 1 && Math.random() < 0.45)
          ramie(p, [p[0] + (Math.random() - 0.5) * 7, p[1] * 0.55, p[2] + (Math.random() - 0.5) * 7], r * 0.4, 0)
      }
      s.tube(points, r, '#ffffff', {sides: 3, r2: r * 0.4, caps: false})
    }
    ramie([x + (Math.random() - 0.5) * 7, h + 22, z + (Math.random() - 0.5) * 7], [x, h, z], 0.1, 1)
    const material = new MeshBasicMaterial({
      color: new Color(3, 3.2, 4.4),
      fog: false,
      transparent: true,
      blending: AdditiveBlending,
      depthWrite: false
    })
    const mesh = new Mesh(s.build(), material)
    mesh.frustumCulled = false
    this.#scene.add(mesh)
    this.#lista.push({mesh, material, od: performance.now(), x, z})
    audio.at('grzmot', x, z, {rate: 0.95 + Math.random() * 0.2})
    this.#puffs.burst(x, h, z, wPiorunochron ? 34 : 22, 2.6, ['#fff6c8', '#ffe27a', '#bcd6ff'], {
      kind: 'iskra',
      size: 0.07,
      vy: 3,
      fall: 7,
      life: 0.8
    })
    if (!wPiorunochron) this.#puffs.burst(x, h, z, 9, 0.5, ['#3b3839', '#6a676a'], {size: 0.2, grow: 2.6, vy: 1.2, life: 1.6})
  }

  update(f: Frame, z: ZywiolTeraz | null, r: number): void {
    const now = performance.now()
    for (let i = this.#lista.length - 1; i >= 0; i--) {
      const one = this.#lista[i]!
      const t = (now - one.od) / BLYSK_MS
      if (t >= 1) {
        this.#scene.remove(one.mesh)
        one.mesh.geometry.dispose()
        one.material.dispose()
        this.#lista.splice(i, 1)
        continue
      }
      one.material.opacity = (1 - t) ** 1.6
      lamps.flash({x: one.x, z: one.z, r: 9, color: '#c9dcff', power: 2.4 * (1 - t), own: true})
    }
    if (!z || f.now < this.#nastepny) return
    this.#nastepny = f.now + 3500 + Math.random() * 4000
    // Między prawdziwymi trafieniami biją w łąkę albo w piorunochron, jeśli jakiś tu stoi
    const pret = z.oslony[Math.floor(Math.random() * z.oslony.length)]
    if (pret && Math.hypot(pret.x - z.x, pret.y - z.y) < r + 6) return this.uderz(pret.x, world.ground(pret.x, pret.y) + 1.5, pret.y, true)
    const a = Math.random() * 6.283
    const [x, y] = [z.x + Math.cos(a) * r * 0.8, z.y + Math.sin(a) * r * 0.8]
    if (!budynekNa(x, y)) this.uderz(x, world.ground(x, y), y, false)
  }
}

const LOT_MS = 5200
const ZIEMIA = ['#7d5d40', '#5f4630', '#9a7a58'] as const

/** Meteoryt leci z ogonem przez pół nieba, odbija się od dachu i robi dziurę w łące */
export class Meteoryt {
  readonly #kamien: Mesh
  readonly #puffs: Puffs
  #dt = 0
  #swist = 0

  constructor(scene: Scene, puffs: Puffs) {
    this.#kamien = rekwizyt(scene, findShape('meteoryt'))
    this.#puffs = puffs
  }

  update(f: Frame, z: ZywiolTeraz): void {
    const od = f.time - z.start
    const {dach: uderza, krater} = METEORYT_MS
    const lata = od > uderza - LOT_MS && od < krater
    this.#kamien.visible = lata
    if (!lata) return
    const pole = z.pole ?? z
    const dom = ochronaNad(z, z.x, z.y) ? undefined : budynekNa(z.x, z.y)
    // Z obserwatorium leci od razu w pole, a bez niego zahacza o dach
    const koniec = dom ? uderza : krater
    const cel = dom ? {x: z.x, y: dach(dom).y, z: z.y} : {x: pole.x, y: world.ground(pole.x, pole.y), z: pole.y}
    const k = this.#kamien
    if (od < koniec) {
      const t = (od - uderza + LOT_MS) / (koniec - uderza + LOT_MS)
      k.position.set(
        miedzy(cel.x - Math.cos(z.kat) * 30, cel.x, t),
        miedzy(cel.y + 30, cel.y, t),
        miedzy(cel.z - Math.sin(z.kat) * 30, cel.z, t)
      )
      if (f.now > this.#swist) {
        this.#swist = f.now + 20_000
        audio.at('fajerwerk', cel.x, cel.z, {rate: 0.45, volume: 1})
      }
    } else {
      const t = (od - uderza) / (krater - uderza)
      k.position.set(
        miedzy(cel.x, pole.x, t),
        miedzy(cel.y, world.ground(pole.x, pole.y), t) + Math.sin(t * Math.PI) * 2.4,
        miedzy(cel.z, pole.y, t)
      )
    }
    k.scale.setScalar(2.4)
    k.rotation.set(f.now / 130, f.now / 210, 0)
    const {x, y, z: zz} = k.position
    lamps.flash({x, z: zz, r: 7, color: '#ffae5a', power: 2, own: true})
    this.#dt += f.dt
    for (; this.#dt > 0.012; this.#dt -= 0.012) {
      this.#puffs.add(x + (Math.random() - 0.5) * 0.3, y, zz + (Math.random() - 0.5) * 0.3, {
        kind: Math.random() < 0.5 ? 'iskra' : 'klab',
        color: ['#ffd75e', '#ff8226', '#5d5558'][Math.floor(Math.random() * 3)]!,
        size: 0.24 + Math.random() * 0.16,
        grow: 1.8,
        life: 1.1,
        vy: 0.6,
        vx: -Math.cos(z.kat) * 1.5,
        vz: -Math.sin(z.kat) * 1.5,
        drift: 0.1
      })
    }
  }

  /** Uderzenie w ziemię: fontanna ziemi i jeden zdziwiony kret */
  lup(at: Point): void {
    const h = world.ground(at.x, at.y)
    this.#puffs.burst(at.x, h + 0.1, at.y, 44, 3.2, ZIEMIA, {size: 0.16, grow: 1.1, vy: 5.5, fall: 9, life: 1.5})
    this.#puffs.burst(at.x, h + 0.1, at.y, 16, 2, ['#cbbba6', '#e2d6c4'], {size: 0.34, grow: 3.2, vy: 1.2, life: 2.2})
    this.#puffs.burst(at.x, h + 0.2, at.y, 24, 3.4, ['#ffd75e', '#ff8226'], {kind: 'iskra', size: 0.08, vy: 4, fall: 7, life: 1.1})
  }

  schowaj(): void {
    this.#kamien.visible = false
  }
}

/** Siła zjawiska w sekundzie `s` z `ms`: wchodzi i schodzi łagodnie */
export const silaZjawiska = (s: number, ms: number, wejscie = 5, zejscie = 6): number =>
  lagodnie(0, wejscie, s) * (1 - lagodnie(ms / 1000 - zejscie, ms / 1000, s))
