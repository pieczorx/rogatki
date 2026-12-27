import {CanvasTexture, LinearFilter, Sprite, SpriteMaterial, SRGBColorSpace} from 'three'

export type LabelStyle = 'tablica' | 'gracz' | 'miasto' | 'zarobek' | 'krzyk' | 'strata'

const FONT = '"Sofia Sans Extra Condensed Variable", "Arial Narrow", sans-serif'
const SCALE = 3

interface Look {
  size: number
  weight: number
  color: string
  back: string | null
  frame?: string
  outline?: string
  /** Wysokość napisu w polach */
  tall: number
}

const LOOKS: Record<LabelStyle, Look> = {
  tablica: {size: 26, weight: 700, color: '#f7f5ee', back: '#14284b', frame: '#f7f5ee', tall: 0.52},
  miasto: {size: 34, weight: 800, color: '#f7f5ee', back: '#1f8f5f', frame: '#f7f5ee', tall: 0.8},
  gracz: {size: 24, weight: 700, color: '#f7f5ee', back: null, outline: '#14284b', tall: 0.36},
  zarobek: {size: 34, weight: 800, color: '#f6c915', back: null, outline: '#14284b', tall: 0.7},
  strata: {size: 34, weight: 800, color: '#ff6a5e', back: null, outline: '#3a0f14', tall: 0.7},
  krzyk: {size: 30, weight: 800, color: '#14284b', back: '#ffffff', frame: '#14284b', tall: 0.66}
}

const textures = new Map<string, {texture: CanvasTexture; ratio: number; used: number}>()

function draw(text: string, style: LabelStyle): {texture: CanvasTexture; ratio: number; used: number} {
  const key = `${style}|${text}`
  let made = textures.get(key)
  if (made) {
    made.used = performance.now()
    return made
  }
  const look = LOOKS[style]
  const canvas = document.createElement('canvas')
  const ctx = canvas.getContext('2d')!
  const font = `${look.weight} ${look.size * SCALE}px ${FONT}`
  ctx.font = font
  const pad = (look.back ? 9 : 5) * SCALE
  const w = Math.ceil(ctx.measureText(text).width) + pad * 2
  const h = Math.ceil(look.size * 1.02 * SCALE) + pad * (look.back ? 1 : 1.4)
  canvas.width = w
  canvas.height = h
  ctx.font = font
  ctx.textBaseline = 'middle'
  ctx.textAlign = 'center'
  if (look.back) {
    ctx.fillStyle = look.back
    ctx.beginPath()
    ctx.roundRect(0, 0, w, h, 4 * SCALE)
    ctx.fill()
    ctx.strokeStyle = look.frame!
    ctx.lineWidth = 1.4 * SCALE
    ctx.beginPath()
    ctx.roundRect(2.6 * SCALE, 2.6 * SCALE, w - 5.2 * SCALE, h - 5.2 * SCALE, 2.4 * SCALE)
    ctx.stroke()
  }
  if (look.outline) {
    ctx.strokeStyle = look.outline
    ctx.lineWidth = 6 * SCALE
    ctx.lineJoin = 'round'
    ctx.strokeText(text, w / 2, h / 2 + SCALE)
  }
  ctx.fillStyle = look.color
  ctx.fillText(text, w / 2, h / 2 + SCALE)
  const texture = new CanvasTexture(canvas)
  texture.colorSpace = SRGBColorSpace
  texture.minFilter = LinearFilter
  texture.generateMipmaps = false
  made = {texture, ratio: w / h, used: performance.now()}
  textures.set(key, made)
  if (textures.size > 260) forget()
  return made
}

/** Najdawniej używane napisy znikają, bo kwoty zarobku nie powtarzają się w nieskończoność */
function forget(): void {
  const old = [...textures].sort((a, b) => a[1].used - b[1].used).slice(0, 90)
  const now = performance.now()
  for (const [key, t] of old) {
    if (now - t.used < 20_000) continue
    t.texture.dispose()
    textures.delete(key)
  }
}

/** Napis zawsze przodem do kamery */
export function label(text: string, style: LabelStyle): Sprite {
  const sprite = new Sprite(
    new SpriteMaterial({
      transparent: true,
      depthTest: style !== 'zarobek' && style !== 'strata' && style !== 'krzyk',
      depthWrite: false,
      fog: false
    })
  )
  // Warstwa napisów rysuje się po obróbce obrazu, więc litery są zawsze ostre
  sprite.layers.set(1)
  sprite.renderOrder = style === 'krzyk' || style === 'zarobek' || style === 'strata' ? 7 : 5
  setLabel(sprite, text, style)
  return sprite
}

export function setLabel(sprite: Sprite, text: string, style: LabelStyle): void {
  if (sprite.userData.text === text && sprite.userData.style === style) {
    draw(text, style)
    return
  }
  const {texture, ratio} = draw(text, style)
  sprite.material.map = texture
  sprite.material.needsUpdate = true
  sprite.userData = {text, style, ratio}
  const {tall} = LOOKS[style]
  sprite.scale.set(tall * ratio, tall, 1)
}

/** Napisy rosną, gdy kamera się oddala, żeby nazwy miast dało się czytać także z góry */
export function sizeLabel(sprite: Sprite, grow: number): void {
  const {style, ratio} = sprite.userData as {style: LabelStyle; ratio: number}
  const tall = LOOKS[style].tall * grow
  sprite.scale.set(tall * ratio, tall, 1)
}
