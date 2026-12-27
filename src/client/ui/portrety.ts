import {DirectionalLight, HemisphereLight, Mesh, MeshStandardMaterial, OrthographicCamera, Scene, Vector4, type WebGLRenderer} from 'three'
import type {Look} from '../../shared/characters.ts'
import {lookKey} from '../render/chars/figure.ts'
import {portrait} from '../render/chars/portrait.ts'

/**
 * Miniatury do szafy. Nie mają własnego renderera: robi je ten, który akurat pokazuje postać,
 * tuż przed swoją klatką, więc w kadrze nigdy ich nie widać.
 */
const BOK = 240
const WYSOKI = 300
const PAMIEC = 140
const TLO = '#cfe4ea'

interface Zlecenie {
  klucz: string
  look: Look
  glowa: boolean
  gotowe: ((c: HTMLCanvasElement) => void)[]
}

const pamiec = new Map<string, HTMLCanvasElement>()
const kolejka: Zlecenie[] = []

export function portret(look: Look, glowa: boolean): HTMLCanvasElement | Promise<HTMLCanvasElement> {
  // Na samej głowie nie widać ubrania, więc zmiana kurtki nie każe rysować wszystkich czapek od nowa
  const jaki = glowa ? {...look, outfit: 'brak' as const} : {...look}
  const klucz = `${glowa ? 'g' : 'c'}|${lookKey(jaki)}`
  const jest = pamiec.get(klucz)
  if (jest) {
    pamiec.delete(klucz)
    pamiec.set(klucz, jest)
    return jest
  }
  return new Promise(resolve => {
    const czeka = kolejka.find(z => z.klucz === klucz)
    if (czeka) czeka.gotowe.push(resolve)
    else kolejka.push({klucz, look: jaki, glowa, gotowe: [resolve]})
  })
}

/** Zakładka zniknęła, zanim jej miniatury zdążyły powstać */
export const zapomnij = (): void => void (kolejka.length = 0)

let atelier: {scene: Scene; camera: OrthographicCamera; material: MeshStandardMaterial} | null = null

function otworz(): NonNullable<typeof atelier> {
  if (atelier) return atelier
  const scene = new Scene()
  scene.add(new HemisphereLight('#ffffff', '#c3a98c', 2.2))
  const slonce = new DirectionalLight('#fff1d6', 2.3)
  slonce.position.set(-0.8, 1.5, 1.3)
  const boczne = new DirectionalLight('#bcd8ff', 0.7)
  boczne.position.set(1.4, 0.3, -0.4)
  scene.add(slonce, boczne)
  return (atelier = {
    scene,
    camera: new OrthographicCamera(-1, 1, 1, -1, 0.1, 10),
    material: new MeshStandardMaterial({vertexColors: true, roughness: 0.88, metalness: 0})
  })
}

const bylo = new Vector4()

function zrob(renderer: WebGLRenderer, {look, glowa}: Zlecenie): HTMLCanvasElement {
  const {scene, camera, material} = otworz()
  const geometry = portrait(look, glowa).build()
  geometry.computeBoundingBox()
  const {min, max} = geometry.boundingBox!
  const [w, h] = [BOK, glowa ? BOK : WYSOKI]
  // Rysujemy dwa razy większe i zmniejszamy, bo renderer z obróbką obrazu nie wygładza krawędzi na ekranie
  const plotno = renderer.domElement
  const k = Math.min(2, plotno.width / w, plotno.height / h)
  const pol = Math.max((max.x - min.x) / w, (max.y - min.y) / h) * 0.54
  Object.assign(camera, {left: -pol * w, right: pol * w, top: pol * h, bottom: -pol * h})
  const cx = (min.x + max.x) / 2
  // Stojące postacie mają wspólną podłogę, a głowy wiszą w środku
  const cy = glowa ? (min.y + max.y) / 2 : min.y + pol * h * 0.93
  camera.position.set(cx, cy + 0.6, 4)
  camera.lookAt(cx, cy, 0)
  camera.updateProjectionMatrix()

  const mesh = new Mesh(geometry, material)
  scene.add(mesh)
  const px = renderer.getPixelRatio()
  const {toneMapping} = renderer
  renderer.getViewport(bylo)
  renderer.toneMapping = 0
  renderer.setRenderTarget(null)
  renderer.setViewport(0, 0, (w * k) / px, (h * k) / px)
  renderer.setClearColor(TLO, 1)
  renderer.render(scene, camera)
  renderer.toneMapping = toneMapping
  renderer.setViewport(bylo)
  scene.remove(mesh)
  geometry.dispose()

  const obraz = document.createElement('canvas')
  obraz.width = w
  obraz.height = h
  const pedzel = obraz.getContext('2d')!
  pedzel.imageSmoothingQuality = 'high'
  pedzel.drawImage(plotno, 0, plotno.height - h * k, w * k, h * k, 0, 0, w, h)
  return obraz
}

/** Robi zaległe miniatury na tym rendererze; wołaj przed rysowaniem własnej klatki. `true`, gdy coś narysowało. */
export function wywolaj(renderer: WebGLRenderer, ms = 9): boolean {
  if (!kolejka.length) return false
  const koniec = performance.now() + ms
  while (kolejka.length && performance.now() < koniec) {
    const z = kolejka.shift()!
    const obraz = zrob(renderer, z)
    pamiec.set(z.klucz, obraz)
    if (pamiec.size > PAMIEC) pamiec.delete(pamiec.keys().next().value!)
    for (const g of z.gotowe) g(obraz)
  }
  return true
}
