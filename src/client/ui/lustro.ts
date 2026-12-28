import {
  Color,
  DataTexture,
  DirectionalLight,
  HemisphereLight,
  Mesh,
  PCFShadowMap,
  PerspectiveCamera,
  Scene,
  Vector3,
  Vector4,
  WebGLRenderer
} from 'three'
import type {Look} from '../../shared/characters.ts'
import {Actor, BODY, type Doing} from '../render/chars/actor.ts'
import {Cast} from '../render/chars/cast.ts'
import type {Trick} from '../render/chars/moves.ts'
import {env} from '../render/env.ts'
import {Shape, WORLD} from '../render/kit.ts'
import {wywolaj} from './portrety.ts'

const {atan2, cos, exp, max, min, PI, sin} = Math

const ciemno = new DataTexture(new Uint8Array([0, 0, 0, 255]), 1, 1)
ciemno.needsUpdate = true
/** W lustrze zawsze jest pogodne południe. Mapa lamp należy do renderera gry, więc też musi zniknąć. */
const POLUDNIE: Partial<Record<keyof typeof env, unknown>> = {
  night: 0,
  late: 0,
  brak: 0,
  snow: 0,
  ice: 0,
  wet: 0,
  bloom: 0,
  autumn: 0,
  bare: 0,
  skyTop: new Color('#8cc4ee'),
  skyLow: new Color('#dceaf0'),
  sun: new Vector3(-0.4, 0.75, 0.6),
  sunColor: new Color('#fff4dc'),
  glowMap: ciemno,
  glowRect: new Vector4(0, 0, 1, 0)
}

/** Podgląd postaci w panelu gry: figurka na peronowej podstawce, którą można kręcić */
export class Lustro {
  readonly #renderer: WebGLRenderer
  readonly #scene = new Scene()
  readonly #camera = new PerspectiveCamera(24, 1, 0.1, 20)
  readonly #cast = new Cast(this.#scene)
  readonly #actor: Actor
  readonly #doing: Doing = {x: 0, y: 0, z: 0, speed: 0, yaw: 0, scale: 1 / BODY}
  readonly #sun = new DirectionalLight('#fff1d6', 2.7)
  readonly #box: HTMLElement
  #width = 0
  #height = 0
  #turn = 0
  #held = false
  #idle = 0
  #last = performance.now()

  constructor(canvas: HTMLCanvasElement, look: Look) {
    this.#renderer = new WebGLRenderer({canvas, alpha: true, antialias: true, powerPreference: 'low-power'})
    this.#renderer.shadowMap.enabled = true
    this.#renderer.shadowMap.type = PCFShadowMap
    this.#box = canvas.parentElement!
    this.#actor = new Actor(look, 7)
    this.#sun.position.set(-0.8, 1.7, 1.4)
    this.#sun.castShadow = true
    this.#sun.shadow.mapSize.setScalar(1024)
    this.#sun.shadow.normalBias = 0.012
    Object.assign(this.#sun.shadow.camera, {left: -0.7, right: 0.7, top: 0.8, bottom: -0.7, near: 0.1, far: 5})
    this.#scene.add(new HemisphereLight('#ffffff', '#b9a98a', 2), this.#sun, this.#stand())
    this.#renderer.setAnimationLoop(this.#draw)
  }

  #stand(): Mesh {
    const ring = Array.from({length: 8}, (_, i): [number, number] => [
      cos((i / 8) * -PI * 2 + PI / 8) * 0.33,
      sin((i / 8) * -PI * 2 + PI / 8) * 0.33
    ])
    const s = new Shape().look({season: 'czysty'})
    s.prism(ring, -0.12, 0.07, '#9c7b57').prism(ring, -0.05, 0.05, '#c9c2b4', {top: '#ddd6c8'})
    const mesh = new Mesh(s.build(), WORLD)
    mesh.receiveShadow = true
    return mesh
  }

  dress(look: Look, trick: Trick): void {
    this.#actor.dress(look)
    this.#actor.trick(trick)
    this.#idle = 0
  }

  grab(on: boolean): void {
    this.#held = on
    this.#idle = 0
  }

  turn(by: number): void {
    this.#turn += by
    this.#idle = 0
  }

  #fit(): void {
    const {clientWidth: w, clientHeight: h} = this.#box
    if (!w || !h || (w === this.#width && h === this.#height)) return
    this.#width = w
    this.#height = h
    this.#renderer.setPixelRatio(min(2, devicePixelRatio || 1))
    this.#renderer.setSize(w, h, false)
    this.#camera.aspect = w / h
    const far = 1.95 * max(1, 0.72 / this.#camera.aspect)
    this.#camera.position.set(0.28 * far, 0.37 + 0.13 * far, 0.94 * far)
    this.#camera.lookAt(0, 0.35, 0)
    this.#camera.updateProjectionMatrix()
  }

  readonly #draw = (): void => {
    const now = performance.now()
    const dt = min(0.05, (now - this.#last) / 1000)
    this.#last = now
    this.#fit()
    wywolaj(this.#renderer)
    // Na leżącym telefonie nie ma miejsca na lustro, ale miniatury dalej ktoś musi robić
    if (!this.#width) return
    this.#idle += dt
    if (!this.#held && this.#idle > 2.6) this.#turn -= atan2(sin(this.#turn), cos(this.#turn)) * (1 - exp(-dt * 2.4))
    const d = this.#doing
    d.yaw = 0.2 + this.#turn
    if (this.#held) this.#actor.yaw = d.yaw
    this.#cast.begin()
    this.#actor.update(dt, d)
    this.#actor.draw(this.#cast, d)
    this.#cast.end(dt)

    // Gra rysuje w tym samym czasie swoją noc i śnieg, więc po klatce oddajemy jej wszystko, jak było
    const all = env as Record<string, {value: unknown}>
    const before = Object.keys(POLUDNIE).map(k => [k, all[k]!.value] as const)
    for (const [k, v] of Object.entries(POLUDNIE)) all[k]!.value = v
    this.#renderer.setClearColor(0, 0)
    this.#renderer.render(this.#scene, this.#camera)
    for (const [k, v] of before) all[k]!.value = v
  }

  dispose(): void {
    this.#renderer.setAnimationLoop(null)
    this.#cast.dispose()
    this.#scene.traverse(o => (o as Partial<Mesh>).geometry?.dispose())
    this.#renderer.dispose()
    // Bez tego przeglądarka trzyma kontekst, a ma ich tylko kilkanaście
    this.#renderer.forceContextLoss()
  }
}
