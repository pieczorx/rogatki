import {
  type BufferGeometry,
  Color,
  DataTexture,
  DirectionalLight,
  HemisphereLight,
  Mesh,
  OrthographicCamera,
  Scene,
  Vector3,
  Vector4,
  WebGLRenderer
} from 'three'
import {env} from '../render/env.ts'
import {type Shape, WORLD} from '../render/kit.ts'

/**
 * Zdjęcia modeli do sklepu i katalogu. Przeglądarka pozwala na kilkanaście kontekstów WebGL naraz,
 * więc wszystkie rysuje jeden mały renderer, a panele dostają gotowe obrazki.
 */
export type Widok = 'bok' | 'skos' | 'dom'

export interface Zdjecie {
  klucz: string
  ksztalt: () => Shape
  widok: Widok
  /** Rozmiar w pikselach ekranu; bez szerokości obraz jest tak długi, jak wychodzi ze skali */
  w: number | null
  h: number
  /** Pikseli na jednostkę świata: wagony jednego składu muszą mieć tę samą skalę */
  skala?: number
  /** Długi pojazd wypełnia wysokość, a ogon wychodzi poza kadr */
  przytnij?: boolean
  /** Klatka ruchomego obrazka: trzyma ją ten, kto poprosił, a nie wspólna pamięć */
  klatka?: boolean
}

/** Jak zdjęcie zostało zrobione: z tego da się policzyć, gdzie na nim wypada dowolny punkt modelu */
export interface Rzut {
  kierunek: Vector3
  prawo: Vector3
  gora: Vector3
  /** Środek kadru i pikseli na jednostkę świata */
  cx: number
  cy: number
  skala: number
}
export const rzuty = new WeakMap<HTMLCanvasElement, Rzut>()

const MAKS = 1400
const MAKS_H = 512
const PAMIEC = 220
const pamiec = new Map<string, HTMLCanvasElement>()
const kolejka: {z: Zdjecie; gotowe: ((c: HTMLCanvasElement | null) => void)[]}[] = []
let klatka = 0

/** Skąd patrzy aparat */
const KIERUNKI: Record<Widok, Vector3> = {
  bok: new Vector3(0, 0.2, 1).normalize(),
  skos: new Vector3(0.62, 0.42, 1).normalize(),
  dom: new Vector3(0.75, 0.72, 1).normalize()
}

let studio: {renderer: WebGLRenderer; scene: Scene; camera: OrthographicCamera} | null | undefined

function otworz(): typeof studio {
  if (studio !== undefined) return studio
  try {
    const renderer = new WebGLRenderer({alpha: true, antialias: true, powerPreference: 'low-power'})
    renderer.setSize(MAKS, MAKS_H, false)
    renderer.setClearColor(0, 0)
    renderer.setScissorTest(true)
    const scene = new Scene()
    scene.add(new HemisphereLight('#ffffff', '#b9a98a', 2.1))
    const slonce = new DirectionalLight('#fff4dc', 2.4)
    slonce.position.set(-0.5, 1.6, 1.1)
    scene.add(slonce)
    studio = {renderer, scene, camera: new OrthographicCamera()}
  } catch {
    // Bez WebGL zostaje sama nazwa i paski
    studio = null
  }
  return studio
}

/** Dokładny obrys na ekranie: prostopadłościan zawyżałby go o ćwierć */
function obrys(g: BufferGeometry, prawo: Vector3, gora: Vector3): [number, number, number, number] {
  const p = g.getAttribute('position').array
  let [l, r, d, t] = [Infinity, -Infinity, Infinity, -Infinity]
  for (let i = 0; i < p.length; i += 3) {
    const x = p[i]! * prawo.x + p[i + 1]! * prawo.y + p[i + 2]! * prawo.z
    const y = p[i]! * gora.x + p[i + 1]! * gora.y + p[i + 2]! * gora.z
    if (x < l) l = x
    if (x > r) r = x
    if (y < d) d = y
    if (y > t) t = y
  }
  return [l, r, d, t]
}

const ciemno = new DataTexture(new Uint8Array([0, 0, 0, 255]), 1, 1)
ciemno.needsUpdate = true
/** Słoneczne lipcowe południe bez wiatru. Tekstura świateł gry należy do innego renderera, więc też ją podmieniamy. */
const LATO: {[K in keyof typeof env]: (typeof env)[K]['value']} = {
  night: 0,
  late: 0,
  brak: 0,
  time: 0,
  wind: new Vector3(0, 0, 0),
  bloom: 0,
  autumn: 0,
  bare: 0,
  snow: 0,
  ice: 0,
  wet: 0,
  skyTop: new Color('#8cc4ee'),
  skyLow: new Color('#dceaf0'),
  sun: new Vector3(-0.25, 0.8, 0.55),
  sunColor: new Color('#fff4dc'),
  glowMap: ciemno,
  glowRect: new Vector4(0, 0, 1, 0)
}

/** W sklepie zawsze świeci słońce, nawet gdy w grze jest noc i zamieć. Zmienne wracają na miejsce przed klatką gry. */
export function wSloncu(rysuj: () => void): void {
  const teraz = env as Record<string, {value: unknown}>
  const bylo = Object.entries(teraz).map(([k, v]) => [k, v.value] as const)
  for (const [k, v] of Object.entries(LATO)) teraz[k]!.value = v
  try {
    rysuj()
  } finally {
    for (const [k, v] of bylo) teraz[k]!.value = v
  }
}

function zrob(z: Zdjecie): HTMLCanvasElement | null {
  const s = otworz()
  if (!s) return null
  const shape = z.ksztalt()
  if (!shape.vertices) return null
  const geometry = shape.build()
  const kierunek = KIERUNKI[z.widok]
  const prawo = new Vector3(0, 1, 0).cross(kierunek).normalize()
  const gora = kierunek.clone().cross(prawo)
  const [l, r, d, t] = obrys(geometry, prawo, gora)
  const px = Math.min(2, devicePixelRatio || 1)
  const h = Math.min(MAKS_H, Math.round(z.h * px))
  let skala = z.skala ? z.skala * px : 0
  let w: number
  if (skala) {
    w = Math.min(MAKS, Math.max(1, Math.ceil((r - l) * skala)))
  } else {
    w = Math.min(MAKS, Math.round((z.w ?? z.h) * px))
    const wCalosci = (w * 0.96) / (r - l)
    const wWysokosci = (h * 0.94) / (t - d)
    skala = z.przytnij ? Math.min(wWysokosci, Math.max(wCalosci, wWysokosci * 0.72)) : Math.min(wCalosci, wWysokosci)
  }
  const pol = w / 2 / skala
  const polH = h / 2 / skala
  const zmiesci = (r - l) * skala <= w + 1
  // Przód jest po stronie +X, więc przy przycinaniu to on zostaje w kadrze
  const cx = zmiesci ? (l + r) / 2 : r - pol + (w * 0.03) / skala
  // Wagony i domy stoją na wspólnej kresce, a nie wiszą w środku kadru
  const cy = d + polH - (h * 0.03) / skala
  const {camera, scene, renderer} = s
  Object.assign(camera, {left: -pol, right: pol, top: polH, bottom: -polH, near: 0.1, far: 400})
  const srodek = prawo.clone().multiplyScalar(cx).addScaledVector(gora, cy)
  camera.position.copy(srodek).addScaledVector(kierunek, 200)
  camera.lookAt(srodek)
  camera.updateProjectionMatrix()
  const mesh = new Mesh(geometry, WORLD)
  scene.add(mesh)
  // three samo mnoży przez pixelRatio, a ten zostaje na 1, bo gęstość jest już w `w` i `h`
  renderer.setViewport(0, 0, w, h)
  renderer.setScissor(0, 0, w, h)
  wSloncu(() => renderer.render(scene, camera))
  scene.remove(mesh)
  geometry.dispose()
  const obraz = document.createElement('canvas')
  obraz.width = w
  obraz.height = h
  obraz.getContext('2d')?.drawImage(renderer.domElement, 0, MAKS_H - h, w, h, 0, 0, w, h)
  rzuty.set(obraz, {kierunek, prawo, gora, cx, cy, skala})
  return obraz
}

/** Kilka zdjęć na klatkę, żeby przewijanie sklepu nie zatrzymywało gry */
function pracuj(): void {
  klatka = 0
  const koniec = performance.now() + 7
  while (kolejka.length && performance.now() < koniec) {
    const {z, gotowe} = kolejka.shift()!
    let obraz: HTMLCanvasElement | null = null
    try {
      obraz = zrob(z)
    } catch (blad) {
      console.error('[model]', z.klucz, blad)
    }
    if (obraz && !z.klatka) {
      pamiec.set(z.klucz, obraz)
      if (pamiec.size > PAMIEC) pamiec.delete(pamiec.keys().next().value!)
    }
    for (const g of gotowe) g(obraz)
  }
  if (kolejka.length) klatka = requestAnimationFrame(pracuj)
}

export function zdjecie(z: Zdjecie): HTMLCanvasElement | Promise<HTMLCanvasElement | null> {
  const jest = pamiec.get(z.klucz)
  if (jest) {
    // Ostatnio używane idzie na koniec, więc wypada najpóźniej
    pamiec.delete(z.klucz)
    pamiec.set(z.klucz, jest)
    return jest
  }
  return new Promise(resolve => {
    const czeka = kolejka.find(j => j.z.klucz === z.klucz)
    if (czeka) czeka.gotowe.push(resolve)
    else kolejka.push({z, gotowe: [resolve]})
    klatka ||= requestAnimationFrame(pracuj)
  })
}
