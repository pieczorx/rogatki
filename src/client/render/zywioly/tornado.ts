import {Color, type Mesh, type Scene} from 'three'
import type {Point} from '../../../shared/geo.ts'
import {audio} from '../../audio/audio.ts'
import {world} from '../../world.ts'
import type {Frame} from '../diorama.ts'
import {Shape} from '../kit.ts'
import {ozdobaModel} from '../models/ozdoby/index.ts'
import {propShape} from '../models/props.ts'
import {stick} from '../models/tools.ts'
import type {Puffs} from '../puffs.ts'
import {Kopie, los, miedzy, rekwizyt} from './kopie.ts'

const WYS = 10
const PIETRA = 26
const TAU = Math.PI * 2

/** Jeden zwój leja: postrzępiony wieniec kłębów */
function zwoj(): Shape {
  const s = new Shape().look({season: 'czysty'})
  for (let i = 0; i < 11; i++) {
    const a = (i / 11) * TAU
    const k = 0.84 + los(i, 3) * 0.3
    s.ico(Math.cos(a) * k, (los(i, 5) - 0.5) * 0.16, Math.sin(a) * k, 0.4, ['#ffffff', '#e4e6ea', '#cfd3da'], {
      squash: 0.72,
      jag: 0.22,
      seed: i
    })
  }
  return s
}

function parasol(): Shape {
  const s = new Shape().look({season: 'czysty'})
  for (let i = 0; i < 8; i++) {
    const [a, b] = [(i / 8) * TAU, ((i + 1) / 8) * TAU]
    const c = i % 2 ? '#d8322a' : '#fff4dc'
    const p = [Math.cos(a) * 0.3, 0.3, -Math.sin(a) * 0.3] as const
    const q = [Math.cos(b) * 0.3, 0.3, -Math.sin(b) * 0.3] as const
    s.tri(p, q, [0, 0.44, 0], c).tri(q, p, [0, 0.42, 0], c)
  }
  stick(s, [0, 0, 0], [0, 0.44, 0], 0.012, '#6f4a2c')
  return stick(s, [0, 0, 0], [0.05, -0.02, 0], 0.012, '#6f4a2c')
}

/** Gacie ze sznura: w każdym tornadzie muszą być czyjeś gacie */
function gacie(): Shape {
  const s = new Shape().look({season: 'czysty'})
  s.box(0, 0.12, 0, 0.3, 0.1, 0.03, '#f6f7fb', {bottom: true})
  for (const m of [-1, 1]) s.box(m * 0.085, 0, 0, 0.12, 0.13, 0.03, '#f6f7fb', {bottom: true})
  for (const [x, y] of [
    [-0.09, 0.15],
    [0.02, 0.18],
    [0.1, 0.13],
    [-0.08, 0.05],
    [0.08, 0.06]
  ] as const)
    s.box(x, y, 0.017, 0.03, 0.03, 0.004, '#d8322a', {bottom: true})
  return s
}

const taboret = (): Shape => {
  const s = new Shape().look({season: 'czysty'})
  s.box(0, 0.2, 0, 0.22, 0.03, 0.22, '#a8753f', {bottom: true})
  for (const x of [-0.08, 0.08]) for (const z of [-0.08, 0.08]) s.box(x, 0, z, 0.03, 0.2, 0.03, '#6f4a2c', {bottom: true})
  return s
}

interface Lecacy {
  mesh: Mesh
  /** Na jakiej wysokości leja krąży i jak szybko */
  t: number
  tempo: number
  faza: number
  koziolkuje: number
}

const DOL = new Color('#c9b596')
const SRODEK = new Color('#a7adb8')
const GORA = new Color('#78818f')
const KURZ = ['#a89a84', '#8f826d', '#c2b59c'] as const

/** Lej od chmur do ziemi, a w środku wszystko, czego ludzie nie przywiązali */
export class Tornado {
  readonly #puffs: Puffs
  readonly #lej: Kopie
  readonly #lata: Lecacy[]
  readonly #kolor = new Color()
  /** Gdzie stoi na ekranie: nowy wentylator przesuwa drogę skokiem, a lej ma to zrobić płynnie */
  #at: Point | null = null
  #kurz = 0
  #muczy = 0

  constructor(scene: Scene, puffs: Puffs) {
    this.#puffs = puffs
    this.#lej = new Kopie(scene, zwoj(), PIETRA)
    const daj = (shape: Shape, t: number, tempo: number, faza: number, koziolkuje: number): Lecacy => ({
      mesh: rekwizyt(scene, shape),
      t,
      tempo,
      faza,
      koziolkuje
    })
    this.#lata = [
      daj(propShape('krowa', 1), 0.24, 1.3, 0, 0.5),
      daj(ozdobaModel('wiata').shape, 0.4, 1, 2.1, 0.35),
      daj(parasol(), 0.16, 2, 4, 1.6),
      daj(gacie(), 0.32, 1.7, 5.2, 2.4),
      daj(taboret(), 0.1, 2.5, 1.2, 2)
    ]
  }

  update(f: Frame, to: Point, sila: number): Point {
    const at = (this.#at ??= {...to})
    const ease = Math.hypot(at.x - to.x, at.y - to.y) > 20 ? 1 : 1 - Math.exp(-f.dt * 2.5)
    at.x += (to.x - at.x) * ease
    at.y += (to.y - at.y) * ease
    const h = world.ground(at.x, at.y)
    const s = f.now / 1000
    // Najpierw opuszcza się z chmur, a na końcu do nich wraca
    const od = (1 - sila) * 0.85
    this.#lej.zacznij()
    for (let i = 0; i < PIETRA; i++) {
      const t = miedzy(od, 1, i / (PIETRA - 1))
      const r = this.#promien(t)
      const [bx, bz] = this.#bok(t, s)
      // Lej tuż przed kamerą zasłoniłby cały ekran, więc te zwoje, które ją mijają, chudną do zera
      const {x, y, z} = f.stage.camera.position
      const wolne = Math.min(1, Math.max(0, (Math.hypot(at.x + bx - x, h + t * WYS - y, at.y + bz - z) - r - 5) / 5))
      if (wolne === 0) continue
      const c = t < 0.35 ? this.#kolor.lerpColors(DOL, SRODEK, t / 0.35) : this.#kolor.lerpColors(SRODEK, GORA, (t - 0.35) / 0.65)
      this.#lej.daj(at.x + bx, h + 0.12 + t * WYS, at.y + bz, -s * (7.5 - t * 5) - i * 0.8, r * wolne, 0.75 + t * 0.9, r * wolne, c)
    }
    this.#lej.koniec()
    for (const one of this.#lata) {
      const t = one.t + Math.sin(s * 0.6 + one.faza) * 0.06
      const [bx, bz] = this.#bok(t, s)
      const a = -s * one.tempo * 1.6 + one.faza
      const r = this.#promien(t) + 1.25
      one.mesh.visible = sila > 0.5
      one.mesh.scale.setScalar(1.6)
      one.mesh.position.set(at.x + bx + Math.cos(a) * r, h + 0.3 + t * WYS, at.y + bz + Math.sin(a) * r)
      one.mesh.rotation.set(Math.sin(s * one.koziolkuje) * 0.9, -a, s * one.koziolkuje)
    }
    this.#brud(f, at, h, sila)
    this.#muczy -= f.dt
    if (this.#muczy < 0 && sila > 0.5) {
      this.#muczy = 5 + Math.random() * 4
      audio.at('krowa', at.x, at.y, {rate: 0.9 + Math.random() * 0.4, volume: 0.9})
    }
    return at
  }

  #promien = (t: number): number => 0.28 + 0.5 * t + 2.5 * t ** 2.6
  #bok = (t: number, s: number): [number, number] => {
    const k = 0.15 + t * 0.9
    return [Math.sin(s * 1.5 - t * 4.2) * k * 0.7, Math.cos(s * 1.15 - t * 3.6) * k * 0.7]
  }

  #brud(f: Frame, at: Point, h: number, sila: number): void {
    this.#kurz += f.dt * 46 * sila
    for (; this.#kurz > 1; this.#kurz--) {
      const a = Math.random() * TAU
      const r = 0.3 + Math.random() * 1.1
      const lisc = Math.random() < 0.28
      this.#puffs.add(at.x + Math.cos(a) * r, h + 0.1 + Math.random() * 0.3, at.y + Math.sin(a) * r, {
        kind: lisc ? 'lisc' : 'klab',
        color: lisc ? (Math.random() < 0.5 ? '#6d8f3a' : '#a8753f') : KURZ[Math.floor(Math.random() * 3)]!,
        size: lisc ? 0.16 : 0.2 + Math.random() * 0.16,
        grow: 2.2,
        life: lisc ? 1.8 : 0.9,
        // W poprzek promienia: kurz kręci się razem z lejem, zamiast się rozlatywać
        vx: Math.sin(a) * 3.4 - Math.cos(a) * 1.1,
        vz: -Math.cos(a) * 3.4 - Math.sin(a) * 1.1,
        vy: 1.4 + Math.random() * 2.2,
        drift: 0.05
      })
    }
  }

  schowaj(): void {
    if (!this.#at) return
    this.#at = null
    this.#lej.schowaj()
    for (const one of this.#lata) one.mesh.visible = false
  }
}
