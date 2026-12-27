import {
  ACESFilmicToneMapping,
  Color,
  DirectionalLight,
  Fog,
  HemisphereLight,
  PCFShadowMap,
  PerspectiveCamera,
  PointLight,
  Raycaster,
  Scene,
  Vector2,
  Vector3,
  WebGLRenderer
} from 'three'
import {clamp, smooth} from '../../shared/geo.ts'
import {night} from './kit.ts'
import {waterTime} from './terrain.ts'

/** Doba trwa 16 minut, a noc mija dwa razy szybciej niż dzień */
const DAY_MS = 16 * 60 * 1000

export const hourAt = (time: number): number => {
  const t = (time % DAY_MS) / DAY_MS
  // 5:00-21:00 zajmuje trzy czwarte doby
  return t < 0.75 ? 5 + (t / 0.75) * 16 : (21 + ((t - 0.75) / 0.25) * 8) % 24
}

const mix = (a: string, b: string, t: number): Color => new Color(a).lerp(new Color(b), t)

export class Stage {
  readonly scene = new Scene()
  readonly camera = new PerspectiveCamera(30, 1, 0.5, 400)
  readonly renderer: WebGLRenderer
  readonly sun = new DirectionalLight('#fff', 2.6)
  readonly sky = new HemisphereLight('#fff', '#fff', 1.2)
  /** Nocą: latarka postaci albo reflektor prowadzonego pociągu */
  readonly lamp = new PointLight('#ffd08a', 0, 11, 1.5)
  readonly #fog = new Fog('#bfe3f2', 60, 110)
  /** Punkt, na który patrzy kamera */
  readonly focus = new Vector3()
  readonly #goal = new Vector3()
  yaw = Math.PI * 0.25
  #yaw = this.yaw
  distance = 25
  #distance = 60
  tilt = 0.86
  #shake = 0
  /** Przesunięcie środka obrazu, gdy część ekranu zasłania panel; -1..1 */
  shift = {x: 0, y: 0}
  high: boolean
  readonly #ray = new Raycaster()

  constructor(canvas: HTMLCanvasElement, high: boolean) {
    this.renderer = new WebGLRenderer({canvas, antialias: true, powerPreference: 'high-performance'})
    this.renderer.toneMapping = ACESFilmicToneMapping
    this.renderer.toneMappingExposure = 1.08
    this.renderer.shadowMap.enabled = true
    this.renderer.shadowMap.type = PCFShadowMap
    this.scene.fog = this.#fog
    this.scene.background = this.#fog.color
    this.sun.castShadow = true
    this.sun.shadow.bias = -0.0006
    this.sun.shadow.normalBias = 0.03
    this.scene.add(this.sun, this.sun.target, this.sky, this.lamp)
    this.high = high
    this.setQuality(high)
  }

  setQuality(high: boolean): void {
    this.high = high
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, high ? 2 : 1.25))
    this.sun.shadow.mapSize.setScalar(high ? 2048 : 1024)
    this.sun.shadow.map?.dispose()
    this.sun.shadow.map = null
    this.resize()
  }

  resize(): void {
    const {innerWidth: w, innerHeight: h} = window
    this.renderer.setSize(w, h, false)
    this.camera.aspect = w / h
    // Na wąskim telefonie szerszy kąt, żeby po bokach też było coś widać
    this.camera.fov = clamp(30 * Math.sqrt(Math.max(1, 1.15 / this.camera.aspect)), 30, 44)
    this.camera.updateProjectionMatrix()
  }

  /** Obrót, który widać w tej klatce: dogania zadany */
  get turned(): number {
    return this.#yaw
  }

  follow(x: number, y: number, z: number, jump = false): void {
    this.#goal.set(x, y, z)
    if (jump || this.focus.distanceTo(this.#goal) > 60) this.focus.copy(this.#goal)
  }

  rotate(by: number): void {
    this.yaw += by
  }

  zoom(by: number): void {
    this.distance = clamp(this.distance * by, 11, 74)
  }

  shake(force: number): void {
    this.#shake = Math.max(this.#shake, force)
  }

  update(dt: number, time: number): number {
    const ease = 1 - Math.exp(-dt * 7)
    this.focus.lerp(this.#goal, 1 - Math.exp(-dt * 9))
    this.#yaw += (this.yaw - this.#yaw) * ease
    this.#distance += (this.distance - this.#distance) * ease
    this.#shake *= Math.exp(-dt * 6)

    // Z daleka patrzymy bardziej z góry, bo wtedy liczy się mapa, a nie widok
    const tilt = this.tilt + smooth(34, 74, this.#distance) * 0.2
    const flat = Math.cos(tilt) * this.#distance
    const jolt = (): number => (Math.random() - 0.5) * this.#shake
    this.camera.position.set(
      this.focus.x + Math.sin(this.#yaw) * flat + jolt(),
      this.focus.y + Math.sin(tilt) * this.#distance + jolt(),
      this.focus.z + Math.cos(this.#yaw) * flat + jolt()
    )
    this.camera.lookAt(this.focus)
    const {innerWidth: w, innerHeight: h} = window
    if (this.shift.x || this.shift.y) this.camera.setViewOffset(w, h, (this.shift.x * w) / 2, (this.shift.y * h) / 2, w, h)
    else this.camera.clearViewOffset()

    this.#fog.near = this.#distance + 26
    this.#fog.far = this.#distance + 62
    waterTime.value = (time / 1000) % 1000
    return this.#light(hourAt(time))
  }

  #light(hour: number): number {
    const dark = Math.max(smooth(19, 21.5, hour), 1 - smooth(4.5, 6.8, hour))
    const golden = Math.max(smooth(16.5, 19, hour) * (1 - smooth(20, 21.5, hour)), smooth(4.5, 6, hour) * (1 - smooth(7, 9, hour)))
    night.value = dark
    // Słońce wędruje, ale nigdy nie świeci zza kamery prosto w plecy świata, więc bryły zawsze mają cień
    const a = ((hour - 13) / 16) * 2.1 + 0.7
    const height = dark > 0.5 ? 0.95 : 0.55 + 0.6 * (1 - golden)
    const span = this.high ? Math.min(46, 18 + this.#distance * 0.62) : 26
    const step = (span * 2) / this.sun.shadow.mapSize.x
    // Cień skacze o cały piksel mapy cieni, inaczej krawędzie migotałyby przy każdym kroku
    const tx = Math.round(this.focus.x / step) * step
    const tz = Math.round(this.focus.z / step) * step
    this.sun.target.position.set(tx, 0, tz)
    this.sun.position.set(tx + Math.sin(a) * 50, height * 60, tz + Math.cos(a) * 50)
    const cam = this.sun.shadow.camera
    if (cam.right !== span) {
      cam.left = cam.bottom = -span
      cam.right = cam.top = span
      cam.near = 1
      cam.far = 170
      cam.updateProjectionMatrix()
    }
    this.sun.color = mix('#fff3dc', '#ffb070', golden).lerp(new Color('#8fa8e8'), dark)
    this.sun.intensity = 2.7 - golden * 0.4 - dark * 1.3
    this.lamp.intensity = dark * 15
    this.sky.color = mix('#dff0ff', '#ffd9c0', golden * 0.7).lerp(new Color('#7f93dc'), dark)
    this.sky.groundColor = mix('#a8a37c', '#a08070', golden).lerp(new Color('#4b5590'), dark)
    this.sky.intensity = 1.55 + dark * 0.05
    this.#fog.color.copy(mix('#c4e6f3', '#f6cfae', golden).lerp(new Color('#232c55'), dark))
    return hour
  }

  render(): void {
    this.renderer.render(this.scene, this.camera)
  }

  /** Punkt gruntu pod wskaźnikiem; `ground` podaje wysokość terenu */
  pick(px: number, py: number, ground: (x: number, y: number) => number): {x: number; y: number} | null {
    const at = new Vector2((px / window.innerWidth) * 2 - 1, 1 - (py / window.innerHeight) * 2)
    this.#ray.setFromCamera(at, this.camera)
    const {origin, direction} = this.#ray.ray
    if (direction.y > -0.05) return null
    let level = 0
    let x = 0
    let y = 0
    // Teren jest prawie płaski, więc kilka poprawek wysokości trafia dokładniej niż test wszystkich trójkątów
    for (let i = 0; i < 5; i++) {
      const t = (level - origin.y) / direction.y
      x = origin.x + direction.x * t
      y = origin.z + direction.z * t
      level = ground(x, y)
    }
    return {x, y}
  }

  /** Położenie punktu świata na ekranie w pikselach albo null, gdy jest za kamerą */
  toScreen(x: number, y: number, z: number): {x: number; y: number} | null {
    const p = new Vector3(x, y, z).project(this.camera)
    if (p.z > 1) return null
    return {x: ((p.x + 1) / 2) * window.innerWidth, y: ((1 - p.y) / 2) * window.innerHeight}
  }
}
