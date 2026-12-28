import {
  type BufferGeometry,
  DirectionalLight,
  Group,
  HemisphereLight,
  Mesh,
  PCFShadowMap,
  PerspectiveCamera,
  Scene,
  WebGLRenderer
} from 'three'
import {Shape, WORLD} from '../render/kit.ts'
import {wSloncu} from './model.ts'

const {cos, max, min, PI, sin, tan} = Math
/** Model zawsze ma na obrotnicy promień 1, więc deskorolka jest tak samo czytelna jak autobus */
const TARCZA = 1.1
const KAT = 22
/** O ile kamera patrzy z góry, w radianach */
const Z_GORY = 0.3
const spokojnie = matchMedia('(prefers-reduced-motion: reduce)')

/** Model na obrotnicy w panelu: sam się kręci, a złapany słucha ręki */
export class Podglad {
  readonly #renderer: WebGLRenderer
  readonly #scene = new Scene()
  readonly #camera = new PerspectiveCamera(KAT, 1, 0.1, 40)
  readonly #plyta = new Group()
  readonly #box: HTMLElement
  #model: Mesh<BufferGeometry> | null = null
  #high = 1
  #width = 0
  #height = 0
  #held = false
  #idle = 9
  #last = performance.now()

  constructor(canvas: HTMLCanvasElement) {
    this.#renderer = new WebGLRenderer({canvas, alpha: true, antialias: true, powerPreference: 'low-power'})
    this.#renderer.shadowMap.enabled = true
    this.#renderer.shadowMap.type = PCFShadowMap
    this.#renderer.setClearColor(0, 0)
    this.#box = canvas.parentElement!
    const sun = new DirectionalLight('#fff1d6', 2.6)
    sun.position.set(-2, 4.4, 3)
    sun.castShadow = true
    sun.shadow.mapSize.setScalar(1024)
    sun.shadow.normalBias = 0.02
    Object.assign(sun.shadow.camera, {left: -1.7, right: 1.7, top: 1.9, bottom: -1.7, near: 0.1, far: 12})
    const ring = Array.from({length: 16}, (_, i): [number, number] => [cos((i / 16) * -PI * 2) * TARCZA, sin((i / 16) * -PI * 2) * TARCZA])
    const s = new Shape().look({season: 'czysty'})
    s.prism(ring, -0.16, 0.09, '#9c7b57').prism(ring, -0.07, 0.07, '#c9c2b4', {top: '#ddd6c8'})
    const plyta = new Mesh(s.build(), WORLD)
    plyta.receiveShadow = true
    this.#plyta.rotation.y = -0.6
    this.#plyta.add(plyta)
    this.#scene.add(new HemisphereLight('#ffffff', '#b9a98a', 2), sun, this.#plyta)
    this.#renderer.setAnimationLoop(this.#draw)
  }

  show(shape: Shape): void {
    if (this.#model) {
      this.#plyta.remove(this.#model)
      this.#model.geometry.dispose()
    }
    const geometry = shape.build()
    geometry.computeBoundingBox()
    const {min: a, max: b} = geometry.boundingBox!
    const k = 2 / Math.hypot(b.x - a.x, b.z - a.z)
    this.#model = new Mesh(geometry, WORLD)
    this.#model.castShadow = this.#model.receiveShadow = true
    this.#model.scale.setScalar(k)
    this.#model.position.set((-(a.x + b.x) / 2) * k, -a.y * k, (-(a.z + b.z) / 2) * k)
    this.#plyta.add(this.#model)
    this.#high = (b.y - a.y) * k
    this.#width = 0
  }

  grab(on: boolean): void {
    this.#held = on
    this.#idle = 0
  }

  turn(by: number): void {
    this.#plyta.rotation.y += by
  }

  #fit(): void {
    const {clientWidth: w, clientHeight: h} = this.#box
    if (!w || !h || (w === this.#width && h === this.#height)) return
    this.#width = w
    this.#height = h
    this.#renderer.setPixelRatio(min(2, devicePixelRatio || 1))
    this.#renderer.setSize(w, h, false)
    this.#camera.aspect = w / h
    const half = tan((KAT * PI) / 360)
    const tall = (this.#high * cos(Z_GORY) + 2 * TARCZA * sin(Z_GORY)) / 2
    const far = max(tall / half, TARCZA / (half * this.#camera.aspect)) * 1.04 + 0.6
    const middle = this.#high * 0.46
    this.#camera.position.set(0, middle + sin(Z_GORY) * far, cos(Z_GORY) * far)
    this.#camera.lookAt(0, middle, 0)
    this.#camera.updateProjectionMatrix()
  }

  readonly #draw = (): void => {
    const now = performance.now()
    const dt = min(0.05, (now - this.#last) / 1000)
    this.#last = now
    this.#fit()
    if (!this.#width) return
    this.#idle += dt
    if (!this.#held && this.#idle > 1.5 && !spokojnie.matches) this.#plyta.rotation.y += dt * 0.45
    wSloncu(() => this.#renderer.render(this.#scene, this.#camera))
  }

  dispose(): void {
    this.#renderer.setAnimationLoop(null)
    this.#scene.traverse(o => (o as Partial<Mesh>).geometry?.dispose())
    this.#renderer.dispose()
    // Bez tego przeglądarka trzyma kontekst, a ma ich tylko kilkanaście
    this.#renderer.forceContextLoss()
  }
}
