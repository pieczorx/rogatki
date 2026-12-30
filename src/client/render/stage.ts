import {
  ACESFilmicToneMapping,
  Color,
  Fog,
  type Frustum,
  HemisphereLight,
  type Material,
  type Mesh,
  type Object3D,
  PCFShadowMap,
  PerspectiveCamera,
  Quaternion,
  Raycaster,
  Scene,
  Vector2,
  Vector3,
  type Vector4,
  WebGLRenderer,
  type WebGLRenderTarget
} from 'three'
import {SunLight} from 'three/addons/lights/SunLight.js'
import {darkAt, hourAt, type Weather, weatherAt, type Year, yearAt} from '../../shared/climate.ts'
import {clamp, smooth} from '../../shared/geo.ts'
import {hash} from '../../shared/random.ts'
import {grain} from './batch.ts'
import {env} from './env.ts'
import {lamps} from './lamps.ts'
import {KadrCienia} from './plat.ts'
import {grade, Post} from './post.ts'
import {cienia, zapowiedziane} from './shadery.ts'
import {Sky} from './sky.ts'

export {hourAt}

const WHITE = new Color('#fff')
const mix = (a: string, b: string, t: number): Color => new Color(a).lerp(new Color(b), t)

/** Oczy postaci albo maszynisty: miejsce i kierunek patrzenia. yaw jak w kamerze z góry, pitch w górę dodatni. */
export interface Eyes {
  x: number
  y: number
  z: number
  yaw: number
  pitch: number
  /** Przechył głowy, np. na łuku */
  roll?: number
  /** O ile stopni szerzej niż zwykle, np. w biegu */
  wide?: number
}

/** Warstwa Three.js dla napisów i dymków: rysują się po obróbce obrazu, więc są ostre i czytelne także nocą i we mgle */
export const LABELS = 1

/** Kąt widzenia pieszo. Szerszy pomniejszał wszystko, co stoi parę kroków dalej, i dom wyglądał jak pudełko. */
const PIESZO = 60

export class Stage {
  readonly scene = new Scene()
  readonly camera = new PerspectiveCamera(30, 1, 0.5, 600)
  readonly renderer: WebGLRenderer
  readonly sun = new SunLight('#fff', 3)
  readonly sky = new HemisphereLight('#fff', '#fff', 1.2)
  readonly dome: Sky
  readonly #fog = new Fog('#bfe3f2', 60, 110)
  readonly #post: Post
  /** Punkt, na który patrzy kamera */
  readonly focus = new Vector3()
  readonly #goal = new Vector3()
  yaw = Math.PI * 0.25
  #yaw = this.yaw
  distance = 16
  #distance = 60
  tilt = 0.8
  /** Wysokość terenu, żeby kamera wspięła się nad górę, zamiast wjechać w skałę */
  relief: ((x: number, y: number) => number) | null = null
  /** Odkłada na tę klatkę to, czego w kadrze nie widać; null = nie widać świata, tylko napisy */
  kadr: ((camera: PerspectiveCamera | null) => void) | null = null
  #climb = 0
  #odd = false
  #shake = 0
  /** Przesunięcie środka obrazu, gdy część ekranu zasłania panel; -1..1 */
  shift = {x: 0, y: 0}
  high: boolean
  /** Widok z oczu; null = kamera z góry. Przejście między nimi jest płynne. */
  eyes: Eyes | null = null
  #inside = 0
  readonly #lastEyes = {x: 0, y: 0, z: 0, yaw: 0, pitch: 0, roll: 0, wide: 0}
  #wide = 0
  /** Jak bardzo jesteśmy pod ziemią, 0-1: w tunelu gaśnie niebo, a wylot zostaje jasny */
  cave = 0
  #cave = 0
  /** Rozmycie tła i pierwszego planu jak na zdjęciu makiety, 0-1 */
  blur = 0.75
  /** Do makiety i trybu zdjęć: podmienia porę dnia, roku albo pogodę */
  readonly force: {hour?: number; year?: Year; weather?: Weather} = {}
  year: Year = yearAt(0)
  weather: Weather = weatherAt(0)
  /** Błyskawica w tej klatce, 0-1 */
  flash = 0
  /** Napisy nad światem; tryb zdjęć je chowa */
  labels = true
  readonly #ray = new Raycaster()

  constructor(canvas: HTMLCanvasElement, high: boolean) {
    this.renderer = new WebGLRenderer({canvas, antialias: !high, powerPreference: 'high-performance'})
    this.renderer.toneMapping = ACESFilmicToneMapping
    this.renderer.shadowMap.enabled = true
    this.renderer.shadowMap.type = PCFShadowMap
    this.renderer.info.autoReset = false
    // Pytanie o dziennik czeka na koniec kompilacji, a gracz i tak go nie przeczyta
    this.renderer.debug.checkShaderErrors = import.meta.env.DEV
    this.scene.fog = this.#fog
    // Siatki mapy żyją tylko w karcie graficznej, więc po jej resecie najprościej wejść od nowa
    canvas.addEventListener('webglcontextrestored', () => location.reload())
    this.dome = new Sky(this.scene)
    this.sun.castShadow = true
    this.sun.shadow.bias = -0.0004
    this.sun.shadow.normalBias = 0.025
    const {shadow} = this.sun
    const fit = shadow.updateMatrices.bind(shadow)
    const kadry = [new KadrCienia(), new KadrCienia()] as const
    shadow.updateMatrices = (light, camera) => {
      fit(light, camera && this.#shaded())
      // Głębokości, między którymi cieniuje każda z map; three trzyma je dla shadera
      const {_cascadeData: czesci} = shadow as unknown as {_cascadeData: Vector4[]}
      for (const [i, k] of kadry.entries()) k.ustaw(mapy(i), this.camera, czesci[i]!.x, czesci[i]!.y)
    }
    const mapy = shadow.getFrustum.bind(shadow) as (i: number) => Frustum
    shadow.getFrustum = (i = 0) => kadry[i]!
    // Shader cienia zależy od świateł z ostatniego rysowania, a ostatnie są napisy: bez nich powstałby drugi komplet, już w trakcie gry
    this.sun.layers.enable(LABELS)
    this.sky.layers.enable(LABELS)
    this.scene.add(this.sun, this.sky, lamps.halos)
    this.#post = new Post(this.renderer)
    this.high = high
    this.setQuality(high)
  }

  /** Ile gęstości obrazu oddaliśmy za płynność: 0 = nic */
  #thrift = 0

  /** Najpierw rzadsze piksele, bo to widać najmniej. Zwraca false, gdy nie ma już z czego oddawać. */
  relax(): boolean {
    if (!this.high || this.#thrift > 2) return false
    this.#thrift++
    this.setQuality(true)
    return true
  }

  #size = {w: 1, h: 1}
  readonly #shade = new PerspectiveCamera()

  /**
   * Cień dzieli mapę na dwie części według odległości od kamery. Z góry połowa tej odległości to samo powietrze,
   * więc bez przycięcia jedna część rysowałaby miasto na darmo, a druga miałaby grubsze piksele.
   */
  #shaded(): PerspectiveCamera {
    const {camera} = this
    if (this.#inside > 0.02) return camera
    const s = this.#shade
    s.copy(camera, false)
    const half = (camera.fov * Math.PI) / 360
    const tilt = Math.asin(clamp(-camera.getWorldDirection(new Vector3()).y, 0.05, 1))
    // Głębokość gruntu na dolnym i na górnym brzegu ekranu, z zapasem na wieżowce
    const depth = (y: number, a: number): number => (Math.max(1, camera.position.y - y) / Math.sin(Math.max(0.12, a))) * Math.cos(half)
    s.near = Math.max(camera.near, depth(6, Math.min(Math.PI / 2, tilt + half)))
    s.far = Math.min(this.#distance + 40, Math.max(s.near + 4, depth(-0.6, tilt - half)))
    s.updateProjectionMatrix()
    s.matrixWorld.copy(camera.matrixWorld)
    return s
  }

  /** Shadery zależą od tego, dokąd się rysuje, więc każda jakość ma swoje */
  #rozgrzana: boolean | null = null
  #gotowy = false

  /**
   * Zamawia shadery i mówi, czy karta skończyła. Kompiluje je sama w tle, a klatka narysowana za wcześnie stałaby
   * razem z całą stroną, aż będzie gotowy ostatni. `wzorce` to rzeczy, które dopiero wejdą na scenę.
   */
  gotowy(wzorce = zapowiedziane()): boolean {
    if (this.#rozgrzana === null) this.#rozgrzej(wzorce)
    return (this.#gotowy ||= (this.renderer.info.programs as unknown as {isReady(): boolean}[]).every(p => p.isReady()))
  }

  #rozgrzej(wzorce: Mesh[]): void {
    const {renderer, scene, high} = this
    this.#rozgrzana = high
    for (const w of wzorce) scene.add(w)
    const main = high ? this.#post.main : null
    this.#zamow(main, o => (o.layers.mask === 1 ? (o as Mesh).material : null))
    const {fog} = scene
    const {toneMapping} = renderer
    // Cień powstaje bez mgły, a napisy prosto na ekranie i we własnych kolorach
    scene.fog = null
    this.#zamow(this.#post.main, cienia)
    scene.fog = fog
    renderer.toneMapping = 0
    this.#zamow(null, o => (o.layers.mask === 1 ? null : (o as Mesh).material))
    renderer.toneMapping = toneMapping
    if (high) this.#post.rozgrzej()
    renderer.setRenderTarget(null)
    for (const w of wzorce) scene.remove(w)
  }

  #zamow(dokad: WebGLRenderTarget | null, czym: (o: Object3D) => Material | Material[] | null): void {
    const swoje: [Mesh, Material | Material[]][] = []
    this.scene.traverse(o => {
      if ('material' in o) swoje.push([o as Mesh, (o as Mesh).material])
    })
    const nowe = swoje.map(([o]) => czym(o))
    for (const [i, [o]] of swoje.entries()) o.material = nowe[i] as Material
    this.renderer.setRenderTarget(dokad)
    this.renderer.compile(this.scene, this.camera)
    for (const [o, material] of swoje) o.material = material
  }
  setQuality(high: boolean): void {
    this.high = high
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, high ? [2, 1.5, 1.15, 0.85][this.#thrift]! : 1.25))
    this.sun.shadow.mapSize.setScalar(high ? 3072 : 1024)
    this.sun.shadow.radius = high ? 2.2 : 1.4
    this.sun.shadow.map?.dispose()
    this.sun.shadow.map = null
    this.resize()
  }

  resize(): void {
    // Obok świata bywa pasek reklam i wtedy płótno jest węższe od okna
    const w = window.innerWidth - (parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--reklama')) || 0)
    const h = window.innerHeight
    this.#size = {w, h}
    this.renderer.setSize(w, h, false)
    this.camera.aspect = w / h
    this.#post.resize()
  }

  /** Obrót, który widać w tej klatce: dogania zadany */
  get turned(): number {
    return this.eyes ? this.eyes.yaw : this.#yaw
  }

  /** 0 = widok z góry, 1 = widok z oczu, pomiędzy trwa przelot kamery */
  get inside(): number {
    return this.#inside
  }

  follow(x: number, y: number, z: number, jump = false): void {
    this.#goal.set(x, y, z)
    if (jump || this.focus.distanceTo(this.#goal) > 60) this.focus.copy(this.#goal)
  }

  rotate(by: number): void {
    this.yaw += by
  }

  zoom(by: number): void {
    this.distance = clamp(this.distance * by, 5, 74)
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
    this.#aim(dt)
    env.time.value = (time / 1000) % 1000
    this.year = this.force.year ?? yearAt(time)
    this.weather = this.force.weather ?? weatherAt(time)
    const hour = this.force.hour ?? hourAt(time)
    this.#light(hour, dt, time)
    this.dome.update(this.camera)
    return hour
  }

  /** O ile trzeba unieść kamerę, żeby zbocze jej nie połknęło i nie zasłoniło postaci */
  #over(tilt: number): number {
    if (!this.relief || this.#inside > 0.98) return 0
    const sin = Math.sin(this.#yaw)
    const cos = Math.cos(this.#yaw)
    const reach = Math.cos(tilt) * this.#distance
    let need = tilt
    for (let i = 1; i <= 10; i++) {
      const out = 1 + (reach * i) / 10
      const rise = this.relief(this.focus.x + sin * out, this.focus.z + cos * out) + 0.7 - this.focus.y
      need = Math.max(need, Math.atan2(rise, out))
    }
    return Math.min(need, 1.4) - tilt
  }

  #aim(dt: number): void {
    const {camera} = this
    // Z daleka patrzymy bardziej z góry, bo wtedy liczy się mapa, a z bliska niżej, żeby widać było twarze
    const calm = this.tilt + smooth(34, 74, this.#distance) * 0.25 - (1 - smooth(6, 18, this.#distance)) * 0.36
    this.#climb += (this.#over(calm) - this.#climb) * (1 - Math.exp(-dt * 4))
    const tilt = calm + this.#climb
    const flat = Math.cos(tilt) * this.#distance
    const jolt = (): number => (Math.random() - 0.5) * this.#shake
    camera.position.set(
      this.focus.x + Math.sin(this.#yaw) * flat + jolt(),
      this.focus.y + Math.sin(tilt) * this.#distance + jolt(),
      this.focus.z + Math.cos(this.#yaw) * flat + jolt()
    )
    camera.lookAt(this.focus)

    this.#inside = clamp(this.#inside + (this.eyes ? dt : -dt) * 1.9, 0, 1)
    if (this.eyes) Object.assign(this.#lastEyes, {roll: 0, wide: 0}, this.eyes)
    this.#wide += (this.#lastEyes.wide - this.#wide) * Math.min(1, dt * 5)
    this.#cave += ((this.eyes ? this.cave : 0) - this.#cave) * Math.min(1, dt * 2.5)
    const t = smooth(0, 1, this.#inside)
    if (t > 0) {
      const e = this.#lastEyes
      const from = camera.quaternion.clone()
      camera.position.lerp(new Vector3(e.x + jolt() * 0.1, e.y + jolt() * 0.1, e.z + jolt() * 0.1), t)
      camera.rotation.set(e.pitch, e.yaw, e.roll, 'YXZ')
      const to = new Quaternion().setFromEuler(camera.rotation)
      camera.quaternion.slerpQuaternions(from, to, t)
    }

    // Na wąskim telefonie szerszy kąt, żeby po bokach też było coś widać
    const narrow = Math.sqrt(Math.max(1, 1.15 / camera.aspect))
    const out = clamp(30 * narrow, 30, 44)
    camera.fov = out + (clamp(PIESZO * narrow, PIESZO, 78) + this.#wide - out) * t
    camera.near = t > 0 ? 0.04 : Math.max(0.3, this.#distance * 0.3)
    const {w, h} = this.#size
    if ((this.shift.x || this.shift.y) && t < 1) {
      camera.setViewOffset(w, h, (this.shift.x * w * (1 - t)) / 2, (this.shift.y * h * (1 - t)) / 2, w, h)
    } else {
      camera.clearViewOffset()
    }
    camera.updateProjectionMatrix()
    this.sun.shadow.camera.far = this.#distance * (1 - t) + 40

    const {fog} = this.weather
    this.#fog.near = (this.#distance + 26) * (1 - t) * (1 - fog * 0.4) + t * (22 - fog * 20)
    this.#fog.far = (this.#distance + 62) * (1 - t) * (1 - fog * 0.25) + t * (240 - fog * 205)
    grade.focus = this.#distance * (1 - t) + 6 * t
    grade.near = this.#distance * 0.62
    grade.far = this.#distance * 0.95 + 4
    grade.blur = this.blur * (1 - t) * (1 - smooth(26, 50, this.#distance) * 0.6)
  }

  #light(hour: number, dt: number, time: number): void {
    const dark = darkAt(hour)
    const golden = Math.max(smooth(16, 19, hour) * (1 - smooth(20, 21.5, hour)), smooth(4.5, 6, hour) * (1 - smooth(7, 9.5, hour)))
    const {weather, year} = this
    const grey = smooth(0.35, 1, weather.clouds)
    env.night.value = Math.max(dark, weather.storm * 0.45, weather.fog * 0.15)
    env.late.value = smooth(22, 27.5, hour < 12 ? hour + 24 : hour)
    env.bloom.value = year.bloom
    env.autumn.value = year.autumn
    env.bare.value = year.bare
    env.snow.value = Math.max(year.snow, 0)
    env.ice.value = year.ice
    env.wet.value += (weather.rain - env.wet.value) * Math.min(1, dt * (weather.rain > env.wet.value ? 0.25 : 0.04))
    if (this.force.weather) env.wet.value = weather.rain
    const drift = time / 90_000
    env.wind.value.set(Math.cos(drift), weather.wind, Math.sin(drift))

    // Słońce idzie łukiem ze wschodu na zachód, a w nocy tą samą drogą idzie księżyc
    const day = clamp((hour - 5) / 16, 0, 1)
    const moon = dark > 0.5
    const nightHour = ((hour + 24 - 21) % 24) / 8
    const way = moon ? nightHour : day
    const winter = year.snow
    const height = moon ? 0.8 : 0.24 + Math.sin(day * Math.PI) * (0.78 - winter * 0.26)
    const a = -1.9 + way * 3.4
    env.sun.value.set(Math.sin(a) * Math.cos(height), Math.sin(height), Math.cos(a) * Math.cos(height)).normalize()
    this.sun.position.copy(env.sun.value)

    // Błyskawice wynikają z zegara, więc wszyscy widzą tę samą
    const slot = Math.floor(time / 700)
    const strike = weather.storm > 0.5 && hash(slot, 5, 9) % 11 === 0
    this.flash = strike ? Math.max(0, 1 - (time - slot * 700) / 260) * (0.6 + 0.4 * Math.sin(time / 18)) : 0

    this.sun.color = mix('#fff0d9', '#ffc08c', golden).lerp(new Color('#86a8ff'), dark)
    this.sun.intensity = (3.7 - golden * 0.6) * (1 - dark) * (1 - grey * 0.66) + dark * 1.35 * (1 - grey * 0.5) + this.flash * 5
    this.sun.intensity *= 1 - weather.fog * 0.35
    this.sun.shadow.intensity = 1 - Math.max(grey * 0.45, weather.fog * 0.6)
    this.sky.color = mix('#d6e8ff', '#e8d3e6', golden * 0.7)
      .lerp(new Color('#c3cdd8'), grey * 0.8)
      .lerp(new Color('#5b8df2'), dark)
    this.sky.groundColor = mix('#b0ab90', '#b596a4', golden)
      .lerp(new Color('#c8d4e4'), winter * 0.6)
      .lerp(new Color('#3f62b4'), dark)
    this.sky.intensity = ((2.05 + grey * 0.7 + golden * 0.35) * (1 - dark) + dark * 1.75) * (1 - this.#cave * 0.82)

    const top = mix('#4a9fe0', '#6d8fd0', golden)
      .lerp(new Color('#8fa0b0'), grey * 0.85)
      .lerp(new Color('#12225c'), dark)
    const low = mix('#cbe8f5', '#ffc48a', golden)
      .lerp(new Color('#bcc7cf'), grey * 0.8)
      .lerp(new Color('#2a4694'), dark)
    // We mgle nie widać nieba, tylko to samo mleko, co między domami
    top.lerp(low, weather.fog * 0.9)
    env.skyTop.value.copy(top)
    env.skyLow.value.copy(low)
    env.sunColor.value.copy(this.sun.color)
    this.#fog.color.copy(low)
    this.dome.clouds.value = weather.clouds
    this.dome.disc.value = mix('#fff0c4', '#ffb46a', golden).lerp(new Color('#dfe8ff'), dark)

    grade.exposure = 1.06 + dark * 0.16 + this.#cave * 0.25
    grade.saturation = 1.03 - grey * 0.09 + dark * 0.05
    grade.contrast = 0.08 + dark * 0.06
    grade.vignette = 0.2 + dark * 0.12
    grade.bloom = 0.22 + dark * 0.56 + weather.fog * 0.15
    grade.flash = this.flash * 0.5
    grade.shadowTint.set('#eef0ff').lerp(new Color('#dfe4ff'), golden)
    grade.lightTint.copy(WHITE).lerp(new Color('#fff3e0'), golden * 0.35)
  }

  render(): void {
    const {renderer, scene, camera} = this
    renderer.info.reset()
    const pixel = (2 * Math.tan((camera.fov * Math.PI) / 360)) / renderer.domElement.height
    grain.view = pixel * (this.high ? 1.6 : 5)
    grain.shadow = 6 / this.sun.shadow.mapSize.x
    lamps.render(renderer, this.focus.x, this.focus.z)
    camera.layers.set(0)
    if (this.#rozgrzana !== this.high) this.#rozgrzej(zapowiedziane())
    camera.updateMatrixWorld()
    this.kadr?.(camera)
    if (this.high) this.#post.render(scene, camera)
    else {
      // Cienie to na telefonie ponad połowa pracy, a opóźnionych o jedną klatkę nie da się zauważyć
      renderer.shadowMap.autoUpdate = this.#odd = !this.#odd
      renderer.render(scene, camera)
      renderer.shadowMap.autoUpdate = true
    }
    if (!this.labels) return
    // Napisy na wierzch, bez czyszczenia i bez drugiego liczenia cieni i położeń
    this.kadr?.(null)
    scene.matrixWorldAutoUpdate = false
    renderer.autoClear = false
    renderer.shadowMap.autoUpdate = false
    renderer.setRenderTarget(null)
    renderer.clearDepth()
    camera.layers.set(LABELS)
    const tone = renderer.toneMapping
    renderer.toneMapping = 0
    renderer.render(scene, camera)
    renderer.toneMapping = tone
    scene.matrixWorldAutoUpdate = true
    camera.layers.set(0)
    renderer.shadowMap.autoUpdate = true
    renderer.autoClear = true
  }

  /** Punkt gruntu pod wskaźnikiem; `ground` podaje wysokość terenu */
  pick(px: number, py: number, ground: (x: number, y: number) => number): {x: number; y: number} | null {
    const at = new Vector2((px / this.#size.w) * 2 - 1, 1 - (py / this.#size.h) * 2)
    this.#ray.setFromCamera(at, this.camera)
    const {origin, direction} = this.#ray.ray
    if (direction.y > -0.05) return null
    // Marsz po promieniu, bo zbocze zasłania to, co za nim: liczy się pierwsze trafienie, a nie wysokość u celu
    const above = (t: number): number => origin.y + direction.y * t - ground(origin.x + direction.x * t, origin.z + direction.z * t)
    let near = Math.max(0, (origin.y - 12) / -direction.y)
    const end = (origin.y + 1.5) / -direction.y
    let far = near
    for (let up = above(far); far < end && up > 0; up = above(far)) {
      near = far
      // Tuż nad ziemią drobniej, bo pomost ma pół pola szerokości i długi krok by go przeskoczył
      far += up < 0.7 ? 0.12 : 0.45
    }
    for (let i = 0; i < 9; i++) {
      const middle = (near + far) / 2
      if (above(middle) > 0) near = middle
      else far = middle
    }
    const x = origin.x + direction.x * far
    const y = origin.z + direction.z * far
    return {x, y}
  }

  /** Położenie punktu świata na ekranie w pikselach albo null, gdy jest za kamerą */
  toScreen(x: number, y: number, z: number): {x: number; y: number} | null {
    const p = new Vector3(x, y, z).project(this.camera)
    if (p.z > 1) return null
    return {x: ((p.x + 1) / 2) * this.#size.w, y: ((1 - p.y) / 2) * this.#size.h}
  }
}
