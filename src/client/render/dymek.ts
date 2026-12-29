import {
  type Camera,
  CanvasTexture,
  LinearFilter,
  type PerspectiveCamera,
  type Scene,
  Sprite,
  SpriteMaterial,
  SRGBColorSpace,
  type WebGLRenderer
} from 'three'

/**
 * Dymek z całym zdaniem nad czymś w świecie. Na ekranie ma zawsze tę samą wielkość, więc zdanie da się przeczytać z bliska
 * i z daleka. Krótkie okrzyki rysuje labels.ts.
 */
const FONT = '"Sofia Sans Extra Condensed Variable", "Arial Narrow", sans-serif'
/** Punkty płótna na piksel ekranu */
const S = 2
const LITERY = 19
const WIERSZ = 20
const SZEROKO = 250
const OGON = 9
const CIEN = 6

/** Dzieli zdanie na wiersze podobnej długości, nie szersze niż `SZEROKO`, żeby na końcu nie zostało samotne słowo */
function wiersze(ctx: CanvasRenderingContext2D, text: string): string[] {
  const wide = ctx.measureText(text).width
  const most = Math.min(SZEROKO * S, (wide / Math.ceil(wide / (SZEROKO * S))) * 1.15)
  const out: string[] = []
  let line = ''
  for (const word of text.split(' ')) {
    const next = line ? `${line} ${word}` : word
    if (line && ctx.measureText(next).width > most) {
      out.push(line)
      line = word
    } else line = next
  }
  return [...out, line]
}

function rysuj(text: string): {texture: CanvasTexture; w: number; h: number} {
  const canvas = document.createElement('canvas')
  const ctx = canvas.getContext('2d')!
  const font = `700 ${LITERY * S}px ${FONT}`
  ctx.font = font
  const lines = wiersze(ctx, text)
  const w = Math.ceil(Math.max(...lines.map(l => ctx.measureText(l).width)) / S) + 24
  const h = lines.length * WIERSZ + 13
  canvas.width = (w + CIEN * 2) * S
  canvas.height = (h + OGON + CIEN * 2) * S
  ctx.scale(S, S)
  ctx.translate(CIEN, CIEN)
  ctx.shadowColor = 'rgba(15, 22, 40, 0.45)'
  ctx.shadowBlur = 4 * S
  ctx.fillStyle = '#fffdf6'
  ctx.beginPath()
  ctx.roundRect(0, 0, w, h, 8)
  ctx.moveTo(w / 2 - 8, h - 1)
  ctx.lineTo(w / 2, h + OGON)
  ctx.lineTo(w / 2 + 8, h - 1)
  ctx.fill()
  ctx.shadowColor = 'transparent'
  ctx.font = `700 ${LITERY}px ${FONT}`
  ctx.fillStyle = '#23304a'
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  lines.forEach((l, i) => ctx.fillText(l, w / 2, 7 + (i + 0.5) * WIERSZ))
  const texture = new CanvasTexture(canvas)
  texture.colorSpace = SRGBColorSpace
  texture.minFilter = LinearFilter
  texture.generateMipmaps = false
  return {texture, w: w + CIEN * 2, h: h + OGON + CIEN * 2}
}

export class Dymek {
  /** Klatka, w której był ostatnio potrzebny */
  kiedy = 0
  readonly #scene: Scene
  readonly #sprite = new Sprite(new SpriteMaterial({transparent: true, depthTest: false, depthWrite: false, fog: false}))
  #text = ''
  #w = 1
  #h = 1

  constructor(scene: Scene) {
    this.#scene = scene
    const s = this.#sprite
    // Ostrze ogonka, a nie środek, wskazuje pojazd
    s.center.set(0.5, 0)
    s.layers.set(1)
    s.renderOrder = 6
    // Wielkość zna dopiero rysowanie, więc three nie wie, czy dymek wystaje z ekranu
    s.frustumCulled = false
    s.onBeforeRender = ((renderer: WebGLRenderer, _s: unknown, camera: Camera) =>
      this.#wymierz(renderer, camera)) as Sprite['onBeforeRender']
    scene.add(s)
  }

  pokaz(text: string, x: number, y: number, z: number, now: number): void {
    this.kiedy = now
    this.#sprite.position.set(x, y, z)
    if (text === this.#text) return
    this.#text = text
    const {material} = this.#sprite
    material.map?.dispose()
    const {texture, w, h} = rysuj(text)
    material.map = texture
    material.needsUpdate = true
    this.#w = w
    this.#h = h
  }

  /** Jak daleko jest kamera, wiadomo dopiero przy rysowaniu */
  #wymierz(renderer: WebGLRenderer, camera: Camera): void {
    const m = this.#sprite.matrixWorld.elements
    const c = camera.matrixWorld.elements
    const far = Math.hypot(m[12]! - c[12]!, m[13]! - c[13]!, m[14]! - c[14]!)
    const pixel = (2 * far * Math.tan(((camera as PerspectiveCamera).fov * Math.PI) / 360)) / renderer.domElement.clientHeight
    m[0] = this.#w * pixel
    m[5] = this.#h * pixel
  }

  usun(): void {
    this.#scene.remove(this.#sprite)
    this.#sprite.material.map?.dispose()
    this.#sprite.material.dispose()
  }
}
