import {
  CanvasTexture,
  CircleGeometry,
  Group,
  InstancedMesh,
  Matrix4,
  Mesh,
  MeshBasicMaterial,
  MeshLambertMaterial,
  PlaneGeometry,
  Quaternion,
  type Scene,
  type Sprite,
  SRGBColorSpace,
  type Texture,
  Vector3
} from 'three'
import {DX, DY} from '../../shared/geo.ts'
import {ANIMAL_IDS, FUR_COUNT, GLASSES, HATS, type Look, OUTFITS} from '../../shared/characters.ts'
import {pick, sequence} from '../../shared/random.ts'
import {composeAnimal} from '../art/compose.ts'
import type {Face} from '../art/types.ts'
import {ui} from '../state.ts'
import {type Walker, world} from '../world.ts'
import {label, setLabel} from './labels.ts'
import {levelOf} from './tracks.ts'

const PERSON = 1.02
/** Rysunek postaci razem z miejscem na czapkę */
const BOX = {x: 0, y: -130, w: 400, h: 610}
const TEXTURE_H = 288

async function svgImage(svg: string, w: number, h: number, viewBox: string): Promise<HTMLImageElement> {
  const image = new Image()
  image.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="${viewBox}">${svg}</svg>`)}`
  await image.decode()
  return image
}

/** Wycinanka: rysunek z grubą białą krawędzią, jakby ktoś wyciął go nożyczkami z kartonu */
function cutout(ctx: CanvasRenderingContext2D, image: HTMLImageElement, x: number, y: number, w: number, h: number): void {
  const r = h / 58
  const white = document.createElement('canvas')
  white.width = Math.ceil(w)
  white.height = Math.ceil(h)
  const c = white.getContext('2d')!
  c.drawImage(image, 0, 0, w, h)
  c.globalCompositeOperation = 'source-in'
  c.fillStyle = '#fffdf6'
  c.fillRect(0, 0, w, h)
  for (let i = 0; i < 12; i++) ctx.drawImage(white, x + Math.cos((i / 12) * Math.PI * 2) * r, y + Math.sin((i / 12) * Math.PI * 2) * r)
  ctx.drawImage(image, x, y, w, h)
}

const looks = new Map<string, Promise<Texture>>()

function portrait(look: Look, face: Face = 'idle'): Promise<Texture> {
  const key = `${look.animal}${look.fur}${look.hat}${look.glasses}${look.outfit}${face}`
  let made = looks.get(key)
  if (!made) {
    made = (async () => {
      const h = TEXTURE_H
      const w = Math.round((h * BOX.w) / BOX.h)
      const canvas = document.createElement('canvas')
      canvas.width = w
      canvas.height = h
      const image = await svgImage(composeAnimal(look, face), w * 0.94, h * 0.94, `${BOX.x} ${BOX.y} ${BOX.w} ${BOX.h}`)
      cutout(canvas.getContext('2d')!, image, w * 0.03, h * 0.03, w * 0.94, h * 0.94)
      const texture = new CanvasTexture(canvas)
      texture.colorSpace = SRGBColorSpace
      texture.anisotropy = 4
      return texture
    })()
    looks.set(key, made)
  }
  return made
}

const CARD = new PlaneGeometry((PERSON * BOX.w) / BOX.h, PERSON).translate(0, PERSON / 2 - 0.02, 0)
const BLOB = new CircleGeometry(0.24, 14).rotateX(-Math.PI / 2)
const BLOB_MATERIAL = new MeshBasicMaterial({color: '#1c2440', transparent: true, opacity: 0.22, depthWrite: false})

interface Figure {
  root: Group
  card: Mesh<PlaneGeometry, MeshLambertMaterial>
  name: Sprite
  look: string
  /** Faza kroku i strona, w którą patrzy */
  phase: number
  flip: number
  still: number
}

const MAX_FIGURES = 140
const MAX_CROWD = 480

/** Gracze i ludzie na peronach */
export class People {
  readonly #scene: Scene
  readonly #figures = new Map<number, Figure>()
  #crowd: InstancedMesh | null = null
  #crowdAt = 0
  /** Własna postać rusza się od razu, więc nie czeka na sieć */
  readonly self = {x: 0, y: 0, moving: false, run: false}
  /** Miejsce w pociągu dla pasażera, licząc od czoła; podaje je ten, kto rysuje pociągi */
  ride: (train: number, behind: number) => {x: number; y: number; z: number; angle: number; roof: number} | null = () => null

  constructor(scene: Scene) {
    this.#scene = scene
    world.on('player-gone', id => this.#remove(id))
    void this.#makeCrowd()
  }

  #remove(id: number): void {
    const f = this.#figures.get(id)
    if (!f) return
    this.#scene.remove(f.root)
    f.card.material.dispose()
    this.#figures.delete(id)
  }

  #figure(w: Walker): Figure {
    let f = this.#figures.get(w.info.id)
    const look = JSON.stringify(w.info.look)
    if (!f) {
      const card = new Mesh(CARD, new MeshLambertMaterial({transparent: true, alphaTest: 0.35, visible: false}))
      card.castShadow = true
      const root = new Group()
      const blob = new Mesh(BLOB, BLOB_MATERIAL)
      blob.position.y = 0.03
      const name = label(w.info.name, 'gracz')
      name.position.y = PERSON + 0.26
      root.add(blob, card, name)
      this.#scene.add(root)
      f = {root, card, name, look: '', phase: 0, flip: 1, still: 0}
      this.#figures.set(w.info.id, f)
    }
    if (f.look !== look) {
      f.look = look
      const {material} = f.card
      void portrait(w.info.look).then(texture => {
        material.map = texture
        material.visible = true
        material.needsUpdate = true
      })
    }
    setLabel(f.name, w.info.name, 'gracz')
    return f
  }

  update(dt: number, yaw: number, focusX: number, focusY: number, grow: number): void {
    const me = ui.me?.id
    const near = [...world.players.values()]
      .map(w => ({w, far: Math.hypot(w.x - focusX, w.y - focusY)}))
      .sort((a, b) => a.far - b.far)
      .slice(0, MAX_FIGURES)
    const shown = new Set<number>()
    const seats = new Map<number, number>()
    near.forEach(({w}, i) => {
      if (w.info.riding !== null) {
        const seat = seats.get(w.info.riding) ?? 0
        seats.set(w.info.riding, seat + 1)
        const spot = seat < 6 ? this.ride(w.info.riding, 0.42 + seat * 0.38) : null
        if (!spot) return
        shown.add(w.info.id)
        this.#sit(this.#figure(w), spot, yaw, dt, grow, i < 40)
        w.x = w.tx = spot.x
        w.y = w.ty = spot.y
        return
      }
      shown.add(w.info.id)
      const mine = w.info.id === me
      let moving = mine ? this.self.moving : false
      const px = w.x
      const py = w.y
      if (mine) {
        w.x = this.self.x
        w.y = this.self.y
      } else {
        const ease = 1 - Math.exp(-dt * 11)
        w.x += (w.tx - w.x) * ease
        w.y += (w.ty - w.y) * ease
        moving = Math.hypot(w.tx - w.x, w.ty - w.y) > 0.03
      }
      const f = this.#figure(w)
      // Krok w bok ekranu obraca wycinankę
      const side = (w.x - px) * Math.cos(yaw) - (w.y - py) * Math.sin(yaw)
      if (Math.abs(side) > dt * 0.6) f.flip = Math.sign(side)
      const run = mine ? this.self.run : w.run
      f.still = moving ? 0 : f.still + dt
      if (moving) f.phase += dt * (run ? 15 : 10.5)
      else f.phase += (Math.round(f.phase / Math.PI) * Math.PI - f.phase) * Math.min(1, dt * 12)
      const hop = Math.abs(Math.sin(f.phase))
      f.root.position.set(w.x, world.ground(w.x, w.y), w.y)
      f.card.position.y = hop * (run ? 0.15 : 0.1)
      f.card.rotation.set(0, yaw, 0)
      f.card.rotateZ(Math.sin(f.phase) * (run ? 0.17 : 0.11))
      const breath = 1 + Math.sin(performance.now() / 620 + w.info.id) * 0.012
      f.card.scale.set(f.card.scale.x + (f.flip - f.card.scale.x) * Math.min(1, dt * 14) || 0.01, breath - hop * 0.03, 1)
      f.name.visible = i < 40
      f.name.scale.setScalar(1)
      const {ratio} = f.name.userData as {ratio: number}
      f.name.scale.set(0.34 * grow * ratio, 0.34 * grow, 1)
    })
    for (const id of this.#figures.keys()) if (!shown.has(id)) this.#remove(id)
    this.#placeCrowd(dt, yaw, focusX, focusY)
  }

  /** Jak ludzik w kolejce z klocków: jedzie w dziurze w dachu i widać go do pasa */
  #sit(
    f: Figure,
    spot: {x: number; y: number; z: number; angle: number; roof: number},
    yaw: number,
    dt: number,
    grow: number,
    named: boolean
  ): void {
    f.phase += dt * 6
    const open = spot.roof < 0.55
    f.root.position.set(spot.x, spot.z + (open ? 0.16 : spot.roof - 0.42), spot.y)
    f.card.position.y = Math.abs(Math.sin(f.phase)) * 0.03
    f.card.rotation.set(0, yaw, 0)
    f.card.rotateZ(Math.sin(f.phase * 0.7) * 0.05)
    const side = Math.cos(spot.angle) * Math.cos(yaw) - Math.sin(spot.angle) * Math.sin(yaw)
    if (Math.abs(side) > 0.1) f.flip = Math.sign(side)
    f.card.scale.set(f.card.scale.x + (f.flip * 0.8 - f.card.scale.x) * Math.min(1, dt * 14) || 0.01, 0.8, 1)
    f.name.visible = named
    const {ratio} = f.name.userData as {ratio: number}
    f.name.scale.set(0.34 * grow * ratio, 0.34 * grow, 1)
  }

  // --- Tłum na peronach ---

  async #makeCrowd(): Promise<void> {
    const random = sequence(77)
    const kinds = 10
    const h = 192
    const w = Math.round((h * BOX.w) / BOX.h)
    const canvas = document.createElement('canvas')
    canvas.width = w * kinds
    canvas.height = h
    const ctx = canvas.getContext('2d')!
    for (let i = 0; i < kinds; i++) {
      const look: Look = {
        animal: ANIMAL_IDS[i % ANIMAL_IDS.length]!,
        fur: Math.floor(random() * FUR_COUNT),
        hat: pick(Object.keys(HATS), random) as Look['hat'],
        glasses: random() < 0.6 ? 'brak' : (pick(Object.keys(GLASSES), random) as Look['glasses']),
        outfit: pick(Object.keys(OUTFITS), random) as Look['outfit']
      }
      const image = await svgImage(
        composeAnimal(look, i % 4 === 0 ? 'sad' : 'idle'),
        w * 0.92,
        h * 0.92,
        `${BOX.x} ${BOX.y} ${BOX.w} ${BOX.h}`
      )
      cutout(ctx, image, w * i + w * 0.04, h * 0.04, w * 0.92, h * 0.92)
    }
    const texture = new CanvasTexture(canvas)
    texture.colorSpace = SRGBColorSpace
    const material = new MeshLambertMaterial({map: texture, transparent: true, alphaTest: 0.35})
    material.onBeforeCompile = shader => {
      // Każda kopia bierze inny rysunek z paska, wybrany numerem egzemplarza
      shader.vertexShader = shader.vertexShader.replace(
        '#include <uv_vertex>',
        `#include <uv_vertex>\nvMapUv = vec2((vMapUv.x + mod(float(gl_InstanceID) * 7.0 + floor(instanceMatrix[3].x) * 3.0, ${kinds}.0)) / ${kinds}.0, vMapUv.y);`
      )
    }
    const s = 0.62
    const mesh = new InstancedMesh(new PlaneGeometry((s * BOX.w) / BOX.h, s).translate(0, s / 2, 0), material, MAX_CROWD)
    mesh.frustumCulled = false
    mesh.castShadow = true
    mesh.count = 0
    this.#crowd = mesh
    this.#scene.add(mesh)
  }

  /** Na peronie stoi tylu ludzi, ilu czeka, ale najwyżej tylu, ilu się zmieści */
  #placeCrowd(dt: number, yaw: number, focusX: number, focusY: number): void {
    const mesh = this.#crowd
    if (!mesh) return
    this.#crowdAt += dt
    const matrix = new Matrix4()
    const spot = new Vector3()
    const turn = new Quaternion().setFromAxisAngle(new Vector3(0, 1, 0), yaw)
    const size = new Vector3(1, 1, 1)
    let n = 0
    for (const s of world.stations.values()) {
      if (Math.hypot(s.x - focusX, s.y - focusY) > 60) continue
      let count = 0
      for (const [, many] of s.waiting) count += many
      const shown = Math.min(count, 6 + s.level * 8, MAX_CROWD - n)
      const reach = s.level === 1 ? 0.4 : 0.4 + Math.min(1, s.level * 0.25)
      const level = levelOf(s.x, s.y) + 0.17
      const ax = DX[s.axis]
      const ay = DY[s.axis]
      const al = Math.hypot(ax, ay)
      const bx = DX[s.side]
      const by = DY[s.side]
      const bl = Math.hypot(bx, by)
      for (let i = 0; i < shown; i++) {
        const u = (((i * 0.618) % 1) * 2 - 1) * reach
        const v = 0.44 + ((i * 0.381) % 1) * 0.3
        // Co jakiś czas ktoś podskakuje, żeby zobaczyć, czy już jedzie
        const hop = Math.max(0, Math.sin(this.#crowdAt * 2.4 + i * 2.1 + s.id) - 0.86) * 0.7
        spot.set(s.x + 0.5 + (ax / al) * u + (bx / bl) * v, level + hop, s.y + 0.5 + (ay / al) * u + (by / bl) * v)
        mesh.setMatrixAt(n++, matrix.compose(spot, turn, size))
      }
    }
    mesh.count = n
    mesh.instanceMatrix.needsUpdate = true
  }
}
