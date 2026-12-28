import {Color, DirectionalLight, Fog, HemisphereLight, PCFShadowMap, PerspectiveCamera, type Scene, Vector3, WebGLRenderer} from 'three'
import {env} from '../../../client/render/env.ts'
import type {Vec} from '../../../client/render/kit.ts'
import {type Lamp, lamps} from '../../../client/render/lamps.ts'
import {grade, Post} from '../../../client/render/post.ts'

/** Światło i kolory jednej pory dnia. Wszystkie liczby się mieszają, więc dzień przechodzi w noc płynnie. */
export interface Nastroj {
  /** Skąd świeci słońce albo księżyc: azymut (0 = południe, 90 = wschód) i wysokość w stopniach */
  azymut: number
  wysokosc: number
  slonce: string
  moc: number
  /** Światło rozproszone z góry i odbite od ziemi */
  niebo: string
  ziemia: string
  tlo: number
  /** Kolory kopuły nieba; dolny jest też kolorem mgły */
  gora: string
  dol: string
  tarcza: string
  /** 0 = dzień, 1 = noc: zapala okna i latarnie */
  noc: number
  ekspozycja: number
  nasycenie: number
  kontrast: number
  winieta: number
  blask: number
}

/** Ranek, w którym jeszcze nikt nie utknął */
export const RANEK: Nastroj = {
  azymut: 62,
  wysokosc: 30,
  slonce: '#ffe2b8',
  moc: 3.9,
  niebo: '#dfeaff',
  ziemia: '#b9a98e',
  tlo: 1.9,
  gora: '#6fb4ea',
  dol: '#fdeed6',
  tarcza: '#fff0c4',
  noc: 0,
  ekspozycja: 1.06,
  nasycenie: 1.05,
  kontrast: 0.1,
  winieta: 0.1,
  blask: 0.24
}
export const DZIEN: Nastroj = {
  ...RANEK,
  azymut: 38,
  wysokosc: 44,
  slonce: '#fff0d9',
  moc: 3.8,
  niebo: '#d6e8ff',
  ziemia: '#b0ab90',
  tlo: 2,
  gora: '#4fa5e6',
  dol: '#d6eef8'
}
export const ZLOTA: Nastroj = {
  ...RANEK,
  azymut: -58,
  wysokosc: 17,
  slonce: '#ffb877',
  moc: 3.9,
  niebo: '#e8d3e6',
  ziemia: '#b596a4',
  tlo: 2,
  gora: '#6d8fd0',
  dol: '#ffcf9c',
  tarcza: '#ffb46a',
  noc: 0.06,
  ekspozycja: 1.08,
  winieta: 0.16,
  blask: 0.34
}
export const NOC: Nastroj = {
  ...RANEK,
  azymut: -36,
  wysokosc: 40,
  slonce: '#86a8ff',
  moc: 1.7,
  niebo: '#5b8df2',
  ziemia: '#3f62b4',
  tlo: 2.3,
  gora: '#0f1d52',
  dol: '#2a4694',
  tarcza: '#dfe8ff',
  noc: 1,
  ekspozycja: 1.2,
  nasycenie: 1.08,
  kontrast: 0.14,
  winieta: 0.28,
  blask: 0.78
}

const LICZBY = [
  'azymut',
  'wysokosc',
  'moc',
  'tlo',
  'noc',
  'ekspozycja',
  'nasycenie',
  'kontrast',
  'winieta',
  'blask'
] as const satisfies readonly (keyof Nastroj)[]
const BARWY = ['slonce', 'niebo', 'ziemia', 'gora', 'dol', 'tarcza'] as const satisfies readonly (keyof Nastroj)[]
const [jeden, drugi] = [new Color(), new Color()]

export function mieszaj(a: Nastroj, b: Nastroj, t: number): Nastroj {
  if (t <= 0) return a
  if (t >= 1) return b
  const out = {...a}
  for (const k of LICZBY) out[k] = a[k] + (b[k] - a[k]) * t
  for (const k of BARWY) out[k] = `#${jeden.set(a[k]).lerp(drugi.set(b[k]), t).getHexString()}`
  return out
}

/** Skąd patrzy kamera i co ma być ostre */
export interface Ujecie {
  oko: Vec
  cel: Vec
  /** Pionowy kąt widzenia przy proporcjach plakatu */
  kat: number
  /** Odległość ostrości; bez niej ostry jest `cel` */
  ostrosc?: number
  /** Siła rozmycia 0-1 i zasięg ostrości przed celem i za nim */
  rozmycie?: number
  przed?: number
  za?: number
  mgla?: readonly [number, number]
  /** Środek i promień tego, co ma mieć cień */
  cien: readonly [number, number, number, number]
}

/** Pogoda sceny. Bez niej jest sucho, ciepło i z prądem. */
export interface Aura {
  snieg?: number
  /** Kierunek i siła wiatru: gnie drzewa i niesie dym */
  wiatr?: readonly [number, number, number]
  /** Bez prądu gasną okna i latarnie */
  brak?: boolean
}
const WIATR = [0.8, 0.6, 0.3] as const

/** Proporcje, w jakich powstały plakaty: poziomy i pionowy */
export const POZIOM = 1600 / 1000
export const PION = 780 / 1688
/** Od tego kształtu ekranu w dół obowiązuje kadr pionowy; ta sama liczba jest w `media` przy plakatach */
export const jestPion = (szer: number, wys: number): boolean => szer / wys < 0.8

const STOPIEN = Math.PI / 180
const patrz = new Vector3()

/** Plan zdjęciowy: jeden renderer, jedno słońce i jedna obróbka obrazu na wszystkie sceny strony */
export class Plan {
  readonly renderer: WebGLRenderer
  readonly camera = new PerspectiveCamera(30, 1, 0.3, 400)
  readonly #slonce = new DirectionalLight('#fff', 3)
  readonly #niebo = new HemisphereLight('#fff', '#fff', 1.5)
  readonly #mgla = new Fog('#fff', 30, 90)
  readonly #post: Post

  constructor(canvas: OffscreenCanvas | HTMLCanvasElement, cienie: number) {
    // Programowy WebGL rysuje klatkę na sekundę, więc wtedy lepiej zostawić plakat
    this.renderer = new WebGLRenderer({canvas, antialias: false, powerPreference: 'high-performance', failIfMajorPerformanceCaveat: true})
    this.renderer.shadowMap.enabled = true
    this.renderer.shadowMap.type = PCFShadowMap
    const {shadow} = this.#slonce
    this.#slonce.castShadow = true
    shadow.mapSize.setScalar(cienie)
    shadow.radius = 2.2
    shadow.bias = -0.0004
    shadow.normalBias = 0.025
    this.#post = new Post(this.renderer)
  }

  rozmiar(szer: number, wys: number): void {
    this.renderer.setPixelRatio(1)
    // Nieparzyste wymiary: przy parzystych cieniowanie zakamarków trafia między piksele głębi i zostawia poziome smugi
    this.renderer.setSize(szer | 1, wys | 1, false)
    this.camera.aspect = szer / wys
    this.#post.resize()
  }

  /** Kadr przycina się tak samo jak plakat z `object-fit: cover`, więc podmiana jednego na drugie nie skacze */
  #kadruj(u: Ujecie): void {
    const {camera: c} = this
    const plakat = jestPion(c.aspect, 1) ? PION : POZIOM
    const pol = Math.tan((u.kat * STOPIEN) / 2)
    c.fov = (2 * Math.atan(c.aspect > plakat ? (pol * plakat) / c.aspect : pol)) / STOPIEN
    c.position.set(...u.oko)
    c.lookAt(patrz.set(...u.cel))
    const daleko = Math.hypot(u.oko[0] - u.cel[0], u.oko[1] - u.cel[1], u.oko[2] - u.cel[2])
    c.near = Math.max(0.08, daleko * 0.05)
    c.far = Math.max(140, daleko * 6)
    c.updateProjectionMatrix()
    c.updateMatrixWorld()
    grade.focus = u.ostrosc ?? daleko
    grade.near = u.przed ?? daleko * 0.6
    grade.far = u.za ?? daleko * 1.1 + 3
    grade.blur = u.rozmycie ?? 0.5
    const [blisko, dalej] = u.mgla ?? [daleko + 22, daleko + 80]
    this.#mgla.near = blisko
    this.#mgla.far = dalej
  }

  #oswietl(n: Nastroj, [x, y, z, r]: Ujecie['cien']): void {
    const [a, w] = [n.azymut * STOPIEN, n.wysokosc * STOPIEN]
    const kierunek = env.sun.value.set(Math.sin(a) * Math.cos(w), Math.sin(w), Math.cos(a) * Math.cos(w))
    const s = this.#slonce
    const kamera = s.shadow.camera
    if (kamera.right !== r) {
      Object.assign(kamera, {left: -r, right: r, top: r, bottom: -r, near: 1, far: r * 2 + 60})
      kamera.updateProjectionMatrix()
    }
    // Cień przesuwa się o całe piksele swojej mapy, bo inaczej jego brzegi pełzną za kamerą
    const krok = (r * 2) / s.shadow.mapSize.x
    const [cos, sin] = [Math.cos(a), Math.sin(a)]
    const wBok = Math.round((x * cos - z * sin) / krok) * krok
    const wGlab = Math.round((x * sin + z * cos) / krok) * krok
    s.target.position.set(wBok * cos + wGlab * sin, y, wGlab * cos - wBok * sin)
    s.position.copy(s.target.position).addScaledVector(kierunek, r + 30)
    s.color.set(n.slonce)
    s.intensity = n.moc
    this.#niebo.color.set(n.niebo)
    this.#niebo.groundColor.set(n.ziemia)
    this.#niebo.intensity = n.tlo
    env.night.value = n.noc
    env.skyTop.value.set(n.gora)
    env.skyLow.value.set(n.dol)
    env.sunColor.value.copy(s.color)
    this.#mgla.color.set(n.dol)
    Object.assign(grade, {
      exposure: n.ekspozycja,
      saturation: n.nasycenie,
      contrast: n.kontrast,
      vignette: n.winieta,
      bloom: n.blask,
      flash: 0
    })
  }

  rysuj(scene: Scene, u: Ujecie, n: Nastroj, swiatla: readonly Lamp[], czas: number, aura: Aura = {}): void {
    env.time.value = czas % 1000
    const [wx, wz, sila] = aura.wiatr ?? WIATR
    env.wind.value.set(wx, sila, wz)
    env.snow.value = aura.snieg ?? 0
    env.brak.value = aura.brak ? 1 : 0
    this.#kadruj(u)
    this.#oswietl(n, u.cien)
    // Wspólne światło przechodzi ze sceny do sceny, więc mapa cieni jest jedna
    scene.add(this.#slonce, this.#slonce.target, this.#niebo, lamps.halos)
    scene.fog = this.#mgla
    for (const l of swiatla) lamps.flash(l)
    lamps.render(this.renderer, u.cien[0], u.cien[2])
    this.#post.render(scene, this.camera)
  }
}
