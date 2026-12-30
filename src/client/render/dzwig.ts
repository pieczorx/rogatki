import {Group, Mesh, type Scene, Vector3} from 'three'
import {world} from '../world.ts'
import {type Shape, WORLD} from './kit.ts'
import {type Lamp, lamps} from './lamps.ts'
import {BOOM_AT, craneBoom, craneHook, craneRope, craneTruck, craneTurret, TURRET_AT} from './models/dzwig.ts'
import type {Puffs} from './puffs.ts'
import type {Trains} from './trains.ts'
import {type CraneShift, craneShift} from './wrak.ts'

/** Tak daleko od osi toru staje dźwig i tak wysoko nad gruntem trzyma koniec wysięgnika */
const BESIDE = 1.55
const TIP = 3.1

interface Rig {
  root: Group
  truck: Mesh
  turret: Mesh
  boom: Mesh
  rope: Mesh
  hook: Mesh
  /** Gdzie pracuje; liczone raz, bo wagony na haku się ruszają */
  at: {x: number; z: number; angle: number}
  /** Ile nad ziemią leży wrak: na wiadukt wysięgnik musi sięgnąć wyżej */
  nad: number
  tip: Vector3
  last: number
  dust: number
  seen: boolean
  lamp: Lamp
}

const solid = (s: Shape): Mesh => {
  const mesh = new Mesh(s.build(), WORLD)
  mesh.castShadow = mesh.receiveShadow = true
  return mesh
}

/** Dźwigi sprzątające po kraksach. Każdy wrak dostaje swój, a liczy się tylko czas z serwera, więc każdy widzi to samo. */
export class Cranes {
  readonly #scene: Scene
  readonly #puffs: Puffs
  readonly #rigs = new Map<number, Rig>()
  readonly #spare: Rig[] = []
  /** Pracujące teraz, do dźwięku */
  readonly busy = new Map<number, {x: number; y: number}>()

  constructor(scene: Scene, puffs: Puffs) {
    this.#scene = scene
    this.#puffs = puffs
  }

  update(dt: number, time: number, trains: Trains): void {
    for (const r of this.#rigs.values()) r.seen = false
    for (const {id, until, sections} of trains.wrecks()) {
      const shift = craneShift(until - time, sections.length)
      if (!shift) continue
      let rig = this.#rigs.get(id)
      if (!rig) {
        const mid = sections[Math.floor(sections.length / 2)]!
        rig = this.#start(id, mid.x, mid.z, mid.angle - mid.lying.yaw)
        const nad = mid.y - world.ground(rig.at.x, rig.at.z)
        rig.nad = nad > 0.6 ? nad : 0
      }
      rig.seen = true
      this.#work(rig, shift, sections[shift.hook]!, dt, time)
    }
    for (const [id, r] of this.#rigs) {
      if (r.seen) continue
      r.root.visible = false
      this.#rigs.delete(id)
      this.busy.delete(id)
      this.#spare.push(r)
    }
  }

  #start(id: number, x: number, z: number, angle: number): Rig {
    const rig = this.#spare.pop() ?? this.#make()
    // Po tej stronie toru, po której jest twardy, płaski grunt
    const spot = (side: number): {x: number; z: number; angle: number} => ({
      x: x - Math.sin(angle) * BESIDE * side,
      z: z + Math.cos(angle) * BESIDE * side,
      angle
    })
    const flat = (p: {x: number; z: number}): boolean => {
      const h = world.ground(p.x, p.z)
      return h >= 0 && h < 0.9 && !world.occupied(Math.floor(p.x), Math.floor(p.z)) && !world.rail(Math.floor(p.x), Math.floor(p.z))
    }
    rig.at = flat(spot(1)) || !flat(spot(-1)) ? spot(1) : spot(-1)
    rig.root.visible = true
    rig.last = 0
    rig.tip.set(Infinity, 0, 0)
    this.#rigs.set(id, rig)
    this.busy.set(id, {x: rig.at.x, y: rig.at.z})
    return rig
  }

  #make(): Rig {
    const root = new Group()
    const [truck, turret, boom, rope, hook] = [craneTruck, craneTurret, craneBoom, craneRope, craneHook].map(make => solid(make())) as [
      Mesh,
      Mesh,
      Mesh,
      Mesh,
      Mesh
    ]
    boom.rotation.order = 'YXZ'
    root.add(truck, turret, boom, rope, hook)
    this.#scene.add(root)
    return {
      root,
      truck,
      turret,
      boom,
      rope,
      hook,
      at: {x: 0, z: 0, angle: 0},
      nad: 0,
      tip: new Vector3(),
      last: 0,
      dust: 0,
      seen: true,
      lamp: {x: 0, z: 0, r: 3, color: '#ff9a1f', power: 1}
    }
  }

  #work(r: Rig, shift: CraneShift, load: {x: number; y: number; z: number; size: number}, dt: number, time: number): void {
    const {angle} = r.at
    const [c, q] = [Math.cos(angle), Math.sin(angle)]
    const drive = -12 * (1 - shift.here) ** 2 + 14 * shift.gone ** 2
    const [x, z] = [r.at.x + c * drive, r.at.z + q * drive]
    const y = Math.max(0, world.ground(x, z))
    const rolling = shift.here < 1 || shift.gone > 0
    r.truck.position.set(x, y + (rolling ? Math.abs(Math.sin(time / 90)) * 0.012 : 0), z)
    r.truck.rotation.y = -angle
    const [px, pz] = [x + c * TURRET_AT, z + q * TURRET_AT]
    // W drodze wysięgnik leży nad kabiną, a przy pracy wisi nad kolejnym wagonem
    const [tx, ty, tz] = rolling ? [px + c * 1.15, y + 0.86, pz + q * 1.15] : [load.x, y + TIP + r.nad, load.z]
    if (r.tip.x === Infinity) r.tip.set(tx, ty, tz)
    const ease = rolling && shift.gone === 0 ? 1 : 1 - Math.exp(-dt * 5)
    r.tip.x += (tx - r.tip.x) * ease
    r.tip.y += (ty - r.tip.y) * ease
    r.tip.z += (tz - r.tip.z) * ease
    const [dx, dy, dz] = [r.tip.x - px, r.tip.y - y - BOOM_AT, r.tip.z - pz]
    const flat = Math.hypot(dx, dz)
    const turn = -Math.atan2(dz, dx)
    r.turret.position.set(px, y, pz)
    r.turret.rotation.y = turn
    r.boom.position.set(px, y + BOOM_AT, pz)
    r.boom.rotation.set(0, turn, Math.atan2(dy, flat))
    r.boom.scale.x = Math.hypot(flat, dy)
    const low = rolling || load.size < 0.5 ? r.tip.y - 0.3 : Math.min(r.tip.y - 0.2, load.y + 0.78)
    r.rope.position.copy(r.tip)
    r.rope.scale.y += (r.tip.y - low - r.rope.scale.y) * (1 - Math.exp(-dt * 9))
    r.hook.position.set(r.tip.x, r.tip.y - r.rope.scale.y, r.tip.z)
    r.hook.rotation.y = turn
    if (shift.hook !== r.last || shift.gone > 0) {
      // Wagon zniknął z haka: zostaje po nim obłok
      if (r.last >= 0) this.#puffs.burst(r.tip.x, r.tip.y - 1, r.tip.z, 9, 0.9, ['#ffffff', '#eef4fa'], {size: 0.2, vy: 0.5, life: 0.7})
      r.last = shift.gone > 0 ? -1 : shift.hook
    }
    r.dust += rolling ? dt * 9 : 0
    if (r.dust >= 1) {
      r.dust = 0
      this.#puffs.add(x - c * 0.8, y + 0.08, z - q * 0.8, {color: '#d9c9a8', size: 0.13, grow: 2.6, life: 0.8, vy: 0.4})
    }
    // Kogut obraca się tak samo u wszystkich
    r.lamp.x = x + c * 0.8
    r.lamp.z = z + q * 0.8
    r.lamp.power = 0.4 + 1.3 * Math.max(0, Math.sin(time / 130))
    lamps.flash(r.lamp)
  }
}
