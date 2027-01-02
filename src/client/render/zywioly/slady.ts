import type {Mesh, Scene} from 'three'
import type {BuildingInfo, OzdobaInfo} from '../../../shared/protocol.ts'
import {ozdobaType} from '../../../shared/catalog/ozdoby.ts'
import type {Krater, StanZywiolow} from '../../../shared/zywioly.ts'
import {audio, type LoopHandle} from '../../audio/audio.ts'
import {world} from '../../world.ts'
import type {Frame} from '../diorama.ts'
import {Shape} from '../kit.ts'
import {lamps} from '../lamps.ts'
import {SMIGLO, smiglo} from '../models/ozdoby/ochrona.ts'
import {ozdobaModel} from '../models/ozdoby/index.ts'
import {findShape} from '../models/skarby.ts'
import {stick} from '../models/tools.ts'
import {pozaOf} from '../ozdoby.ts'
import type {Puffs} from '../puffs.ts'
import {type Dach, dach, Kopie, los, rekwizyt} from './kopie.ts'

/** To, co zostaje po żywiole: plandeki na dachach, zaspy i błoto na torach, kratery, a do tego kręcące się wentylatory */

const WIDAC = 55
const MOST = 40

/** Niebieska plandeka ułożona na tym właśnie dachu, z cegłami na wierzchu, żeby nie odleciała drugi raz */
function plandeka({size, nad}: Dach, id: number): Shape {
  const s = new Shape().look({season: 'czysty', gloss: 0.25})
  const N = 8
  const bok = size * 0.62
  const [ou, ov] = [(los(id) - 0.5) * size * 0.16, (los(id, 2) - 0.5) * size * 0.16]
  const punkt = (i: number, k: number): readonly [number, number, number] => {
    const [u, v] = [ou + (i / N - 0.5) * bok, ov + (k / N - 0.5) * bok]
    // Najwyższy punkt okolicy: płótno napina się nad kalenicą, zamiast pod nią wchodzić
    let h = 0
    for (const du of [-1, 0, 1]) for (const dv of [-1, 0, 1]) h = Math.max(h, nad(u + du * 0.12, v + dv * 0.12))
    return [u, h + 0.05 + los(i * 7 + k, id) * 0.03, v]
  }
  for (let i = 0; i < N; i++)
    for (let k = 0; k < N; k++)
      s.quad(
        punkt(i, k + 1),
        punkt(i + 1, k + 1),
        punkt(i + 1, k),
        punkt(i, k),
        i === 0 || k === 0 || i === N - 1 || k === N - 1 ? '#2f78c4' : '#3f8ddc'
      )
  for (const [i, k] of [
    [1, 1],
    [7, 1],
    [1, 7],
    [7, 7],
    [4, 3]
  ] as const)
    s.box(...punkt(i, k), 0.12, 0.06, 0.07, '#a5563f')
  return s
}
const zaspa = (): Shape => {
  const s = new Shape().look({season: 'czysty'})
  for (const [x, z, r] of [
    [0, 0, 0.34],
    [0.24, 0.12, 0.22],
    [-0.25, -0.08, 0.24],
    [0.05, -0.28, 0.2],
    [-0.1, 0.28, 0.21]
  ] as const)
    s.ico(x, 0.03, z, r, ['#ffffff', '#eef4fb', '#dce8f5'], {detail: 1, jag: 0.08, squash: 0.55, flat: 0.2, seed: x * 50})
  return s
}

const bloto = (): Shape => {
  const s = new Shape().look({season: 'czysty', gloss: 0.5})
  s.ico(0, 0.02, 0, 0.44, ['#6b5238', '#77603f', '#5d4730'], {detail: 1, jag: 0.16, squash: 0.14})
  stick(s, [-0.3, 0.06, 0.1], [0.28, 0.12, -0.16], 0.026, '#6f4a2c')
  stick(s, [0.02, 0.08, -0.02], [0.14, 0.24, 0.12], 0.014, '#6f4a2c')
  // Karp, który pomylił tory z rzeką
  s.ico(-0.08, 0.09, -0.16, 0.06, '#c9a24a', {squash: 0.7})
  return s
    .tri([-0.13, 0.09, -0.16], [-0.21, 0.13, -0.2], [-0.21, 0.06, -0.12], '#b58a35')
    .tri([-0.13, 0.09, -0.16], [-0.21, 0.06, -0.12], [-0.21, 0.13, -0.2], '#b58a35')
}

/** Zerwany drut: zwija się na podkładach i co chwilę strzela */
const drut = (): Shape =>
  new Shape().look({season: 'czysty', gloss: 0.6}).tube(
    Array.from({length: 22}, (_, i) => {
      const a = i * 0.72
      return [Math.cos(a) * (0.05 + i * 0.014), 0.05 + Math.max(0, i - 15) * 0.06, Math.sin(a) * (0.05 + i * 0.014)] as const
    }),
    0.012,
    '#b8743a',
    {sides: 4}
  )

function dziura(): Shape {
  const s = new Shape().look({season: 'czysty'})
  const N = 16
  const brzeg = (i: number, r: number, y: number): readonly [number, number, number] => {
    const a = ((i % N) / N) * Math.PI * 2
    const k = r * (0.9 + los(i % N, r * 10) * 0.22)
    return [Math.cos(a) * k, y, -Math.sin(a) * k]
  }
  for (let i = 0; i < N; i++) {
    // Środek jest ciemny, więc płaska tarcza z góry wygląda jak dno
    s.tri([0, 0.02, 0], brzeg(i, 0.5, 0.03), brzeg(i + 1, 0.5, 0.03), '#2a211b')
    s.quad(brzeg(i, 0.5, 0.03), brzeg(i, 0.72, 0.19), brzeg(i + 1, 0.72, 0.19), brzeg(i + 1, 0.5, 0.03), i % 2 ? '#4d3928' : '#57412e')
    s.quad(brzeg(i, 0.72, 0.19), brzeg(i, 1.08, 0.01), brzeg(i + 1, 1.08, 0.01), brzeg(i + 1, 0.72, 0.19), i % 2 ? '#7d5d40' : '#8a6848')
  }
  for (let i = 0; i < 9; i++) {
    const a = i * 2.4
    s.ico(Math.cos(a) * (1 + los(i) * 0.5), 0.04, Math.sin(a) * (1 + los(i) * 0.5), 0.05 + los(i, 2) * 0.07, '#6b5238', {jag: 0.2, seed: i})
  }
  return s
}

interface Wiatrak {
  o: OzdobaInfo
  x: number
  y: number
  z: number
  turn: number
  kat: number
  tempo: number
}

export class Slady {
  readonly #puffs: Puffs
  readonly #scene: Scene
  /** Po jednej na uszkodzony budynek, bo każda leży na innym dachu */
  readonly #plandeki = new Map<number, Mesh>()
  readonly #zaspy: Kopie
  readonly #bloto: Kopie
  readonly #druty: Kopie
  readonly #pacholki: Kopie
  readonly #dziury: Kopie
  readonly #kamienie: Kopie
  readonly #smigla: Kopie
  #domy: {b: BuildingInfo; gora: Dach}[] = []
  #wiatraki: Wiatrak[] = []
  #przeglad = 0
  #dym = 0
  #szum: LoopHandle | null = null

  constructor(scene: Scene, puffs: Puffs) {
    this.#scene = scene
    this.#puffs = puffs
    const kopie = (shape: Shape, most = MOST): Kopie => new Kopie(scene, shape, most, {cien: true})
    this.#zaspy = kopie(zaspa())
    this.#bloto = kopie(bloto())
    this.#druty = kopie(drut())
    this.#pacholki = kopie(ozdobaModel('pacholek').shape, 120)
    this.#dziury = kopie(dziura(), 8)
    this.#kamienie = kopie(findShape('meteoryt'), 8)
    this.#smigla = kopie(smiglo(), 24)
  }

  /** Budynki i wentylatory z okolicy: przegląda się je co dwie sekundy, bo jest ich na mapie kilka tysięcy */
  #przejrzyj(f: Frame): void {
    const blisko = (x: number, y: number): boolean => Math.abs(x - f.x) < WIDAC && Math.abs(y - f.y) < WIDAC
    this.#domy = [...world.buildings.values()]
      .filter(b => b.szkoda && blisko(b.x, b.y))
      .slice(0, MOST)
      .map(b => ({b, gora: dach(b)}))
    const stoja = new Set(this.#domy.map(d => d.b.id))
    for (const [id, mesh] of this.#plandeki) {
      if (stoja.has(id)) continue
      this.#scene.remove(mesh)
      mesh.geometry.dispose()
      this.#plandeki.delete(id)
    }
    for (const {b, gora} of this.#domy) {
      if (this.#plandeki.has(b.id)) continue
      const mesh = rekwizyt(this.#scene, plandeka(gora, b.id))
      mesh.position.set(gora.x, 0, gora.z)
      this.#plandeki.set(b.id, mesh)
    }
    const znane = new Map(this.#wiatraki.map(w => [w.o.id, w]))
    this.#wiatraki = []
    for (const o of world.ozdoby.values()) {
      if (o.type !== 'wentylator' || !blisko(o.x, o.y)) continue
      this.#wiatraki.push(znane.get(o.id) ?? {o, ...pozaOf(ozdobaType(o.type), o.x, o.y, o.turn), kat: los(o.id) * 6, tempo: 0})
    }
  }

  update(f: Frame, stan: StanZywiolow, tornado: {x: number; y: number} | null): void {
    if (f.now > this.#przeglad) {
      this.#przeglad = f.now + 2000
      this.#przejrzyj(f)
    }
    this.#dym += f.dt
    const dymi = this.#dym > 0.14
    if (dymi) this.#dym = 0
    this.#pacholki.zacznij()
    for (const {b, gora} of this.#domy) {
      // Naprawiony dom dostaje nowy wpis w świecie, a ten tutaj czeka jeszcze na przegląd
      const cala = !world.buildings.get(b.id)?.szkoda
      this.#plandeki.get(b.id)!.visible = !cala
      if (cala) continue
      const {x, y, z, size} = gora
      for (const m of [-1, 1])
        this.#pacholki.daj(x + m * size * 0.3, world.ground(x + m * size * 0.3, z + size * 0.5 + 0.1), z + size * 0.5 + 0.1, m, 1)
      if (dymi && b.szkoda!.przez === 'pozar' && Math.random() < 0.4)
        this.#puffs.add(x + (Math.random() - 0.5) * size * 0.5, y, z, {color: '#57545a', size: 0.14, grow: 3, life: 2.6, vy: 0.8})
    }
    this.#tory(stan, f, dymi)
    this.#pacholki.koniec()
    this.#kratery(stan.kratery, f, dymi)
    this.#wieje(f, tornado)
  }

  #tory(stan: StanZywiolow, f: Frame, dymi: boolean): void {
    for (const k of [this.#zaspy, this.#bloto, this.#druty]) k.zacznij()
    for (const p of stan.pola) {
      const [x, z] = [p.x + 0.5, p.y + 0.5]
      if (Math.abs(x - f.x) > WIDAC || Math.abs(z - f.y) > WIDAC) continue
      const h = world.ground(x, z) + 0.08
      const turn = los(p.id) * 6
      if (p.przez === 'lawina') this.#zaspy.daj(x, h, z, turn, 1)
      else if (p.co === 'tor') this.#bloto.daj(x, h, z, turn, 1)
      else if (p.co === 'siec') this.#druty.daj(x, h, z, turn, 1.3)
      this.#pacholki.daj(x + 0.42, world.ground(x + 0.42, z + 0.42), z + 0.42, turn, 1)
      this.#pacholki.daj(x - 0.42, world.ground(x - 0.42, z - 0.42), z - 0.42, turn, 1)
      if (!dymi || p.co === 'tor' || Math.random() > 0.35) continue
      this.#puffs.burst(x, h + (p.co === 'semafor' ? 0.7 : 0.2), z, 5, 1, ['#fff6c8', '#8fc4ff'], {
        kind: 'iskra',
        size: 0.05,
        vy: 1.4,
        fall: 5,
        life: 0.5
      })
      if (Math.hypot(x - f.x, z - f.y) < 10 && Math.random() < 0.3) audio.at('trakcja', x, z, {volume: 0.35})
    }
    for (const k of [this.#zaspy, this.#bloto, this.#druty]) k.koniec()
  }

  #kratery(kratery: readonly Krater[], f: Frame, dymi: boolean): void {
    this.#dziury.zacznij()
    this.#kamienie.zacznij()
    for (const k of kratery) {
      const h = world.ground(k.x, k.y)
      this.#dziury.daj(k.x, h + 0.01, k.y, los(k.id) * 6, 1)
      if (!k.kamien) continue
      const s = f.now / 1000
      this.#kamienie.daj(k.x, h + 0.06, k.y, s * 0.3, 1.25 + Math.sin(s * 2) * 0.03)
      lamps.flash({x: k.x, z: k.y, r: 3.4, color: '#ff8a3c', power: 1.1 + Math.sin(s * 2) * 0.25, own: true})
      if (dymi && Math.random() < 0.4) this.#puffs.add(k.x, h + 0.3, k.y, {color: '#cfc8c2', size: 0.12, grow: 3, life: 2, vy: 0.7})
    }
    this.#dziury.koniec()
    this.#kamienie.koniec()
  }

  /** Na co dzień śmigło tylko mruczy, a gdy idzie tornado, kręci się na trzecim biegu */
  #wieje(f: Frame, tornado: {x: number; y: number} | null): void {
    this.#smigla.zacznij()
    let blisko: Wiatrak | null = null
    for (const w of this.#wiatraki) {
      const far = tornado ? Math.hypot(tornado.x - w.x, tornado.y - w.z) : Infinity
      const pracuje = far < 30
      w.tempo += ((pracuje ? 24 : 0.7) - w.tempo) * (1 - Math.exp(-f.dt * 1.2))
      w.kat += w.tempo * f.dt
      const [s, c] = [Math.sin(w.turn), Math.cos(w.turn)]
      const [x, y, z] = [w.x + s * SMIGLO.z, w.y + SMIGLO.y, w.z + c * SMIGLO.z]
      this.#smigla.krec(x, y, z, w.turn, w.kat)
      if (!pracuje || !tornado) continue
      blisko = w
      // Strumień powietrza zawsze leci w stronę tornada, także wtedy, gdy ktoś postawił wentylator tyłem
      const [u, v] = [(tornado.x - w.x) / far, (tornado.y - w.z) / far]
      if (Math.random() < f.dt * 26)
        this.#puffs.add(
          x + u * 0.5 + (Math.random() - 0.5) * 0.7,
          y + (Math.random() - 0.5) * 0.7,
          z + v * 0.5 + (Math.random() - 0.5) * 0.7,
          {
            color: '#f4fafe',
            size: 0.09,
            grow: 3,
            life: 1.1,
            vx: u * 9,
            vz: v * 9,
            vy: 0.1,
            drift: 0
          }
        )
    }
    this.#smigla.koniec()
    if (blisko) {
      this.#szum ??= audio.loop('silnik-elektryczny', {volume: 0, rate: 1.3, x: blisko.x, y: blisko.z})
      this.#szum.set({volume: 0.5, x: blisko.x, y: blisko.z})
    } else if (this.#szum) {
      this.#szum.stop(900)
      this.#szum = null
    }
  }
}
