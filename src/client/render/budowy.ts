import {CanvasTexture, LinearFilter, Matrix4, Mesh, Quaternion, type Scene, type Sprite, SRGBColorSpace, Vector3} from 'three'
import {jedzie, materialyNa} from '../../shared/budowy.ts'
import {buildingType} from '../../shared/catalog/buildings.ts'
import {DX, DY, SIDES} from '../../shared/geo.ts'
import {tr} from '../../shared/i18n/tlumacz.ts'
import {stoiNaSkos} from '../../shared/naSkosie.ts'
import {cellsOf} from '../../shared/obrys.ts'
import type {BuildingInfo} from '../../shared/protocol.ts'
import {hash} from '../../shared/random.ts'
import {type Budowa, postepBudowy} from '../../shared/surowce.ts'
import {sztuk, zegarem} from '../ui/dostawy.ts'
import {world} from '../world.ts'
import {Ciezarowki} from './budowa/ciezarowki.ts'
import {type Dzialka, golyMur, type Miejsce, type Plac, postaw, stopienOf} from './budowa/plac.ts'
import {type Bryla, przygotuj} from './budowa/przekroj.ts'
import {Siatka} from './budowa/siatka.ts'
import {BARK, hak, lina, MASZT, maszt, murarz, reka, wysiegnik} from './budowa/sprzet.ts'
import type {Cue} from './crossings.ts'
import type {Frame} from './diorama.ts'
import type {Floats} from './floats.ts'
import {WORLD} from './kit.ts'
import {Kopie} from './kopie.ts'
import {label, sizeLabel} from './labels.ts'
import {lamps} from './lamps.ts'
import type {Puffs} from './puffs.ts'
import {naPodlozu} from './podloza.ts'
import {poseOf} from './town.ts'

/** Dalej niż tyle pól od środka uwagi placu już nie widać */
const WIDAC = 80
const ZNIKA = 92
/** Ekipę i kurz widać tylko z bliska */
const BLISKO = 34
const SLYCHAC = 13
/** Tabliczek z czasem jest najwyżej tyle, i tylko nad tym, przy czym się stoi */
const TABLICE = 4
const TABLICA_OD = 15
/** Po otwarciu gotowy budynek stoi tu jeszcze chwilę, zanim miasto narysuje go na stałe */
const PO_OTWARCIU = 2600

interface Stoi {
  id: number
  b: BuildingInfo
  /** Po niej poznaje się nową budowę na tym samym miejscu */
  budowa: Budowa
  d: Dzialka
  top: number
  /** Środek działki i poziom podłogi */
  x: number
  y: number
  z: number
  nr: number
  mesh: Mesh | null
  /** O ile obrócony jest cały plac; zero wszędzie poza domem stojącym na skos */
  kat: number
  plac: Plac | null
  far: number
  otwarta: number | null
}

/** Punkt placu po obrocie, licząc od środka działki */
const obroc = ({kat}: {kat: number}, x: number, z: number): {x: number; z: number} =>
  kat ? {x: x * Math.cos(kat) + z * Math.sin(kat), z: z * Math.cos(kat) - x * Math.sin(kat)} : {x, z}

const KURZ = ['#d9cdb6', '#cbbda4', '#e6dcc8']
const W_GORE = {kind: 'lisc', size: 0.13, vy: 2.6, fall: 2.4, life: 1.9} as const
const ISKRY = {kind: 'iskra', size: 0.045, vy: 1.1, fall: 4, life: 0.5} as const
const KONFETTI = ['#ffd23f', '#e2352a', '#3f9fc7', '#4fae4a', '#f7f5ee']
const OKRZYKI = [tr('Fajrant!'), tr('Gotowe!'), tr('Stoi i się nie buja!'), tr('Odebrane!'), tr('Równo jak od linijki!')]

const [OX, OY] = [new Vector3(1, 0, 0), new Vector3(0, 1, 0)]

/** Tabliczka nad placem: ile jeszcze i pasek postępu */
class Tablica {
  readonly sprite: Sprite
  readonly #canvas = document.createElement('canvas')
  readonly #texture = new CanvasTexture(this.#canvas)
  #widac = ''

  constructor(scene: Scene) {
    this.sprite = label('', 'cena')
    this.#canvas.width = 300
    this.#canvas.height = 132
    this.#texture.colorSpace = SRGBColorSpace
    this.#texture.minFilter = LinearFilter
    this.sprite.material.map = this.#texture
    this.sprite.userData = {...this.sprite.userData, ratio: 300 / 132, rows: 1.5}
    scene.add(this.sprite)
  }

  pokaz(ile: string, postep: number): void {
    const co = `${ile}|${Math.round(postep * 60)}`
    if (co === this.#widac) return
    this.#widac = co
    const c = this.#canvas.getContext('2d')!
    c.clearRect(0, 0, 300, 132)
    c.fillStyle = '#8a5a10'
    c.fillRect(8, 8, 284, 116)
    c.fillStyle = '#f0d49c'
    c.fillRect(14, 14, 272, 104)
    c.fillStyle = '#1b2338'
    c.font = '780 60px "Sofia Sans Extra Condensed Variable", "Arial Narrow", sans-serif'
    c.textAlign = 'center'
    c.textBaseline = 'middle'
    c.fillText(ile, 150, 49, 250)
    c.fillRect(26, 78, 248, 30)
    c.fillStyle = '#fbf8ee'
    c.fillRect(30, 82, 240, 22)
    c.fillStyle = '#ffb81f'
    c.fillRect(30, 82, 240 * postep, 22)
    this.#texture.needsUpdate = true
  }
}

/** Wszystkie place budowy w okolicy: rosnące mury, ekipa, żuraw, światła i ciężarówki z materiałem */
export class Budowy {
  readonly #scene: Scene
  readonly #floats: Floats
  readonly #puffs: Puffs
  readonly #cue: Cue
  readonly #place = new Map<number, Stoi>()
  readonly #siatka = new Siatka()
  readonly #ciala: Kopie
  readonly #rece: Kopie
  readonly #maszty: Kopie
  readonly #ramiona: Kopie
  readonly #liny: Kopie
  readonly #haki: Kopie
  readonly #ciezarowki: Ciezarowki
  readonly #tablice: Tablica[] = []
  readonly #m = new Matrix4()
  readonly #n = new Matrix4()
  readonly #q = new Quaternion()
  readonly #at = new Vector3()
  readonly #size = new Vector3(1, 1, 1)
  #przeglad = 0
  #stuk = 0

  constructor(scene: Scene, floats: Floats, puffs: Puffs, cue: Cue) {
    this.#scene = scene
    this.#floats = floats
    this.#puffs = puffs
    this.#cue = cue
    this.#ciala = new Kopie(scene, murarz().build(), 16)
    this.#rece = new Kopie(scene, reka().build(), 16)
    this.#maszty = new Kopie(scene, maszt().build(), 16)
    this.#ramiona = new Kopie(scene, wysiegnik().build(), 4)
    this.#liny = new Kopie(scene, lina().build(), 4)
    this.#haki = new Kopie(scene, hak().build(), 4)
    this.#ciezarowki = new Ciezarowki(scene)
    this.#ciezarowki.zrzut = ({x, y, z, d}) => {
      puffs.burst(x, y + 0.25, z, 6, 0.5, KURZ, {size: 0.12, vy: 0.5, life: 0.7})
      floats.add(x, y + 0.9, z, sztuk(d.goods, d.n), 'krzyk', {life: 1.8, rise: 0.5, size: 0.7})
      cue('ladunek', x, z)
    }
    world.on('building', () => (this.#przeglad = 0))
    world.on('building-gone', b => {
      const s = this.#place.get(b.id)
      if (!s) return
      puffs.burst(s.x, s.y + 0.3, s.z, 14, 1.1, KURZ, {size: 0.24, vy: 0.9, life: 1.1})
      this.#zabierz(s)
    })
  }

  /** Ile placów właśnie stoi na scenie */
  get ile(): number {
    return this.#place.size
  }

  #zabierz(s: Stoi): void {
    if (s.mesh) {
      this.#scene.remove(s.mesh)
      s.mesh.geometry.dispose()
    }
    lamps.drop(`budowa${s.id}`)
    this.#place.delete(s.id)
  }

  /** Wszystko, co o tym placu wiadomo raz na zawsze: model, grunt i strona, od której jest brama */
  #zaloz(b: BuildingInfo, budowa: Budowa): Stoi {
    const type = buildingType(b.type)
    const pose = poseOf(b)
    // Plac domu stojącego na skos liczy się jak każdy inny, a obraca się dopiero gotowy, razem z płotem i ludźmi
    const kat = stoiNaSkos(b.turn) ? pose.turn : 0
    const obrot = pose.turn - kat
    const [sin, cos] = [Math.round(Math.sin(obrot)), Math.round(Math.cos(obrot))]
    const nowy = przygotuj(naPodlozu(pose.shape, b.type, pose.x, pose.z), obrot)
    const stary: Bryla | null = budowa.z === undefined ? null : przygotuj(poseOf({...b, type: budowa.z}).shape, obrot)
    const {x, y, z} = pose
    const d: Dzialka = {
      type,
      pola: cellsOf(type, kat ? 0 : b.turn),
      nowy,
      stary,
      grunt: (u, v) => {
        const q = obroc({kat}, u, v)
        return world.ground(x + q.x, z + q.z) - y
      },
      low: pose.low - y,
      wolne: (u, v) => kat !== 0 || !world.occupied(b.x + u, b.y + v),
      brama: SIDES.find(k => DX[k] === sin && DY[k] === cos) ?? 4,
      seed: hash(b.x, b.y, 13),
      towary: materialyNa(type, budowa.z === undefined ? undefined : buildingType(budowa.z)).map(([goods]) => goods)
    }
    const top = Math.max(nowy.top, stary?.top ?? 0)
    return {id: b.id, b, budowa, d, top, x, y, z, kat, nr: -1, mesh: null, plac: null, far: 0, otwarta: null}
  }

  /** Które budynki w okolicy są w budowie, a które właśnie przestały */
  #przejrzyj(f: Frame): void {
    for (const b of world.buildings.values()) {
      const s = this.#place.get(b.id)
      if (!b.budowa) {
        if (s && s.otwarta === null) this.#otworz(s, b, f)
        continue
      }
      if (s && s.budowa.od === b.budowa.od && s.b.type === b.type) continue
      if (Math.hypot(b.x - f.x, b.y - f.y) > WIDAC) continue
      if (s) this.#zabierz(s)
      this.#place.set(b.id, this.#zaloz(b, b.budowa))
    }
    for (const s of this.#place.values()) if (!world.buildings.has(s.id) || Math.hypot(s.x - f.x, s.z - f.y) > ZNIKA) this.#zabierz(s)
  }

  #otworz(s: Stoi, b: BuildingInfo, f: Frame): void {
    s.otwarta = f.now
    lamps.drop(`budowa${s.id}`)
    // Przerwana przebudowa: nie ma czego świętować, a stoi znowu to, co przedtem
    if (b.type !== s.b.type) {
      const {d} = this.#zaloz(b, {od: 0, do: 0, dostawy: []})
      Object.assign(s, {b, d, top: d.nowy.top, nr: -1})
      return
    }
    s.nr = -1
    if (s.far > BLISKO) return
    const {size} = s.d.type
    for (const [u, v] of [
      [-1, -1],
      [1, -1],
      [1, 1],
      [-1, 1]
    ] as const)
      this.#puffs.burst(s.x + (u * size) / 2, s.y + 0.4, s.z + (v * size) / 2, 9, 0.9, KONFETTI, W_GORE)
    this.#floats.say(s.x, s.y + Math.min(s.top, 5) + 0.7, s.z, OKRZYKI[s.d.seed % OKRZYKI.length]!, 2.6)
    this.#cue('odbior', s.x, s.z)
  }

  /** Skleja plac od nowa, gdy przybyło pół piętra */
  #sklej(s: Stoi, postep: number, near: boolean): void {
    const stopien = s.otwarta === null ? stopienOf(postep, s.top, s.d.stary !== null) : {nr: 1002, faza: 'gotowe' as const, h: s.top}
    const pierwszy = s.mesh === null
    s.nr = stopien.nr
    s.plac = postaw(s.d, stopien, this.#siatka.czysc())
    const geometry = this.#siatka.build()
    if (s.mesh) {
      s.mesh.geometry.dispose()
      s.mesh.geometry = geometry
    } else {
      s.mesh = new Mesh(geometry, WORLD)
      s.mesh.castShadow = s.mesh.receiveShadow = true
      s.mesh.position.set(s.x, s.y, s.z)
      s.mesh.rotation.y = s.kat
      s.mesh.updateMatrixWorld()
      s.mesh.matrixAutoUpdate = false
      this.#scene.add(s.mesh)
    }
    const r = s.d.type.size + 1.3
    lamps.put(
      `budowa${s.id}`,
      s.plac.lampy.map(l => {
        const q = obroc(s, l.x, l.z)
        return {x: s.x + q.x, y: s.y + l.y, z: s.z + q.z, r, color: '#ffe0a6', power: 1.1, halo: 0.34, own: true}
      })
    )
    if (pierwszy || !near || s.otwarta !== null) return
    // Każda nowa warstwa trochę kurzy
    const half = s.d.type.size / 2
    for (let i = 0; i < 3 + s.d.type.size * 2; i++) {
      const [u, v] = [Math.random() * 2 - 1, Math.random() < 0.5 ? -1 : 1]
      const [x, z] = Math.random() < 0.5 ? [u * half, v * half] : [v * half, u * half]
      this.#puffs.add(s.x + x, s.y + s.plac.y + 0.05, s.z + z, {color: KURZ[i % 3]!, size: 0.1, vy: 0.25, life: 1, grow: 2.2})
    }
  }

  update(f: Frame): void {
    if (f.now > this.#przeglad) {
      this.#przeglad = f.now + 400
      this.#przejrzyj(f)
    }
    if (!this.#place.size) {
      this.#pusto()
      return
    }
    // Najwyżej jeden plac na klatkę, zaczynając od najbliższego: trzydzieści budów naraz nie zatnie obrazu
    let teraz: Stoi | null = null
    const blisko: Stoi[] = []
    for (const s of this.#place.values()) {
      s.far = Math.hypot(s.x - f.x, s.z - f.y)
      if (s.otwarta !== null && f.now - s.otwarta > PO_OTWARCIU) {
        this.#zabierz(s)
        continue
      }
      const nr = s.otwarta === null ? stopienOf(postepBudowy(s.budowa, f.time), s.top, s.d.stary !== null).nr : 1002
      if (nr !== s.nr && (!teraz || s.far < teraz.far)) teraz = s
      if (s.otwarta !== null || !s.plac) continue
      if (s.far < BLISKO) {
        blisko.push(s)
        this.#ludzie(s, s.plac, f.time)
      }
      if (s.plac.zuraw) this.#zuraw(s, s.plac, f.time)
      if (s.far < BLISKO * 1.6 && s.budowa.dostawy.some(jedzie))
        this.#ciezarowki.plac(s.id, {x: s.b.x, y: s.b.y, size: s.d.type.size}, s.budowa.dostawy, f.time)
    }
    if (teraz) this.#sklej(teraz, postepBudowy(teraz.budowa, f.time), teraz.far < BLISKO)
    blisko.sort((a, b) => a.far - b.far)
    this.#tabliczki(blisko, f)
    this.#dzwieki(blisko, f)
    this.#flush()
  }

  #flush(): void {
    for (const k of [this.#ciala, this.#rece, this.#maszty, this.#ramiona, this.#liny, this.#haki]) k.flush()
    this.#ciezarowki.flush()
  }

  #czysto = false
  #pusto(): void {
    if (this.#czysto) return
    this.#flush()
    for (const t of this.#tablice) t.sprite.visible = false
    this.#czysto = true
  }

  #ludzie(s: Stoi, plac: Plac, time: number): void {
    this.#czysto = false
    for (const [i, [a, b]] of plac.ekipa.entries()) {
      const faza = ((s.d.seed + i * 37) % 100) / 100
      // Pięć sekund stuka, chwilę idzie, stuka w drugim miejscu i wraca
      const t = (time / 1000 + faza * 14) % 14
      const idzie = (t > 5.4 && t < 7) || t > 12.4
      const k = t < 5.4 ? 0 : t < 7 ? (t - 5.4) / 1.6 : t < 12.4 ? 1 : 1 - (t - 12.4) / 1.6
      const tu: Miejsce = k < 0.5 ? a : b
      const {x, z} = obroc(s, a.x + (b.x - a.x) * k, a.z + (b.z - a.z) * k)
      const y = a.y + (b.y - a.y) * k + (idzie ? Math.abs(Math.sin(time / 90)) * 0.015 : 0)
      const przod = t > 12 ? -1 : 1
      const ku = idzie ? Math.atan2((b.x - a.x) * przod, (b.z - a.z) * przod) : tu.ku
      this.#q.setFromAxisAngle(OY, ku + s.kat)
      this.#m.compose(this.#at.set(s.x + x, s.y + y, s.z + z), this.#q, this.#size.set(1, 1, 1))
      this.#ciala.add(this.#m)
      // Młotek długo idzie w górę, a spada w jednej chwili
      const u = (time / 620 + faza * 7) % 1
      const zamach = idzie ? 0.1 : 0.55 + 1.7 * (u < 0.72 ? u / 0.72 : 1 - (u - 0.72) / 0.28)
      this.#n.makeRotationAxis(OX, -zamach).setPosition(BARK.x, BARK.y, BARK.z)
      this.#rece.add(this.#n.premultiply(this.#m))
    }
  }

  #zuraw(s: Stoi, {zuraw, y}: Plac, time: number): void {
    const {x, z, h, ramie} = zuraw!
    this.#czysto = false
    const n = Math.ceil(h / MASZT)
    const stopa = obroc(s, x, z)
    const [px, pz] = [s.x + stopa.x, s.z + stopa.z]
    this.#q.identity()
    for (let i = 0; i < n; i++) this.#maszty.add(this.#m.compose(this.#at.set(px, s.y + i * MASZT, pz), this.#q, this.#size.set(1, 1, 1)))
    const top = s.y + n * MASZT
    // Od palety do budynku i z powrotem: obraca się tylko nad własnym placem
    const t = time / 1000 / 9 + s.d.seed
    const kat = Math.atan2(x, z) + s.kat + Math.sin(t) * 0.75
    this.#q.setFromAxisAngle(OY, kat - Math.PI / 2 + Math.PI)
    this.#ramiona.add(this.#m.compose(this.#at.set(px, top, pz), this.#q, this.#size.setScalar(ramie)))
    const [dx, dz] = [Math.cos(kat + Math.PI / 2), -Math.sin(kat + Math.PI / 2)]
    const wozek = ramie * (0.62 + 0.28 * Math.sin(t * 0.7))
    // Hak zjeżdża najniżej do miejsca, w którym właśnie się muruje
    const luz = Math.max(0.35, top - s.y - y - 0.35)
    const dl = 0.25 + (luz - 0.25) * (0.5 + 0.5 * Math.sin(t * 2.3))
    const [hx, hz] = [px + dx * wozek, pz + dz * wozek]
    this.#q.identity()
    this.#liny.add(this.#m.compose(this.#at.set(hx, top + 0.03 * ramie, hz), this.#q, this.#size.set(1, dl, 1)))
    this.#q.setFromAxisAngle(OY, kat)
    this.#haki.add(this.#m.compose(this.#at.set(hx, top + 0.03 * ramie - dl, hz), this.#q, this.#size.set(1, 1, 1)))
  }

  #tabliczki(blisko: readonly Stoi[], f: Frame): void {
    const pokazane = blisko.filter(s => s.far < TABLICA_OD).slice(0, TABLICE)
    while (this.#tablice.length < pokazane.length) this.#tablice.push(new Tablica(this.#scene))
    for (const [i, t] of this.#tablice.entries()) {
      const s = pokazane[i]
      t.sprite.visible = s !== undefined
      if (!s) continue
      t.pokaz(zegarem(s.budowa.do - f.time), postepBudowy(s.budowa, f.time))
      sizeLabel(t.sprite, Math.min(1.5, f.grow) * 1.1)
      const nad = Math.min(4.5, Math.max(s.plac!.y, s.d.stary ? s.top : 0.35))
      t.sprite.position.set(s.x, s.y + nad + 0.85, s.z)
    }
  }

  /** Stuka tylko najbliższa budowa, i to nierówno, jak prawdziwa */
  #dzwieki(blisko: readonly Stoi[], f: Frame): void {
    const s = blisko[0]
    if (!s || s.far > SLYCHAC || f.now < this.#stuk) return
    this.#stuk = f.now + 420 + Math.random() * (Math.random() < 0.25 ? 2600 : 500)
    this.#cue('mlotek', s.x, s.z)
    const mur = golyMur(s.d.type)
    // Przy betonie i stali co jakiś czas ktoś spawa
    if (!s.d.type.materials?.stal || Math.random() > 0.3 || !s.plac?.ekipa.length || mur[0] <= 0) return
    const [m] = s.plac.ekipa[Math.floor(Math.random() * s.plac.ekipa.length)]!
    const q = obroc(s, m.x, m.z)
    this.#puffs.burst(s.x + q.x, s.y + m.y + 0.12, s.z + q.z, 7, 0.8, ['#fff3c4', '#ffb84a'], ISKRY)
  }
}
