import {type BufferGeometry, Mesh, type Sprite} from 'three'
import {watch} from 'vue'
import {gotowy} from '../../shared/budowy.ts'
import {buildingType} from '../../shared/catalog/buildings.ts'
import {isBoutique, ITEMS, perkOf, SHELVES} from '../../shared/catalog/rzeczy.ts'
import {clamp} from '../../shared/geo.ts'
import {loadOf, TRADERS} from '../../shared/handel.ts'
import {msg, tr} from '../../shared/i18n/tlumacz.ts'
import {isSalon} from '../../shared/jazda.ts'
import type {Action, BuildingInfo, Delivery, Effect} from '../../shared/protocol.ts'
import type {NowyDzwiek} from '../audio/nowe.ts'
import {audio, type SoundName} from '../audio/audio.ts'
import {WORLD} from '../render/kit.ts'
import {label} from '../render/labels.ts'
import {lamps} from '../render/lamps.ts'
import {hasShape, itemShape, parcelShape} from '../render/models/rzeczy.ts'
import {goalSpot} from '../doCelu.ts'
import {act, acted, openPanel, phone, type Prompt, ui} from '../state.ts'
import {world} from '../world.ts'
import type {NowaCecha} from './cecha.ts'
import {POKAZY} from './zabawki.ts'

/** Tak blisko drzwi pojawia się zaproszenie do środka */
const DOOR = 2.4
const PARCEL_REACH = 3.6
const TINTS = ['#e2453c', '#ffc83d', '#45a772', '#3f9fc7', '#ef8f9f', '#8c4fc0'] as const
const BUBBLES = ['#d8f3ff', '#f0dcff', '#dcffe9', '#fff1d6'] as const

const SOUNDS: Partial<Record<Action['t'], SoundName | NowyDzwiek>> = {
  kup: 'kasa',
  'kup-towar': 'kasa',
  'sprzedaj-towar': 'kasa',
  zamow: 'zakup',
  'do-skladu': 'zbierz',
  odbierz: 'prezent'
}

/** Salony też mają półki, ale własny panel */
export const isShop = (type: string): boolean =>
  ((SHELVES[type]?.length ?? 0) > 0 && !isSalon(buildingType(type))) || Object.hasOwn(TRADERS, type)

/** Tam, gdzie się przymierza, otwiera się butik; na targu i w sklepie z rzeczami zwykła lada */
const enter = ({id, type}: BuildingInfo): void =>
  openPanel({kind: isBoutique(type) && !Object.hasOwn(TRADERS, type) ? 'butik' : 'kram', id})

/** Odległość od najbliższej ściany, bo do galerii handlowej wchodzi się z każdej strony */
function farFrom(b: BuildingInfo, x: number, y: number): number {
  const {size} = buildingType(b.type)
  return Math.hypot(clamp(x, b.x, b.x + size) - x, clamp(y, b.y, b.y + size) - y)
}

/** Sklepy, targi i paczki pod drzwiami */
export const sklepy: NowaCecha = ({scene, view, self}) => {
  const {puffs, floats} = view
  /** Jedna geometria na rodzaj rzeczy, choćby chwaliło się nią pół miasta */
  const shapes = new Map<string, BufferGeometry>()
  const shapeOf = (id: string): BufferGeometry => {
    let g = shapes.get(id)
    if (!g) shapes.set(id, (g = (id === 'paczka' ? parcelShape() : itemShape(id)).build()))
    return g
  }
  const flaunted = new Map<number, {mesh: Mesh; item: string}>()
  const parcels = new Map<number, {mesh: Mesh; sign: Sprite}>()
  const place = (mesh: Mesh, x: number, y: number, h: number, turn: number, size: number): void => {
    mesh.position.set(x, h, y)
    mesh.rotation.y = turn
    mesh.scale.setScalar(size)
  }
  const added = (id: string): Mesh => {
    const mesh = new Mesh(shapeOf(id), WORLD)
    mesh.castShadow = true
    scene.add(mesh)
    return mesh
  }

  /** Dokąd patrzy postać: tam świeci latarka */
  const last = {x: 0, y: 0, angle: Math.PI / 2}
  const waiting = (): Delivery[] => phone.state?.deliveries.filter(d => d.state === 'czeka') ?? []

  watch(
    () => (ui.panel?.kind === 'kram' || ui.panel?.kind === 'butik') && ui.panel.id,
    id => {
      if (id !== false) audio.play('dzwonek-sklepu')
    }
  )
  acted(a => {
    const name = SOUNDS[a.t]
    if (name) audio.play(name)
  })

  function flaunt(t: number): void {
    for (const [id, f] of flaunted) {
      if (world.players.get(id)?.info.show === f.item) continue
      scene.remove(f.mesh)
      flaunted.delete(id)
    }
    const me = ui.me?.id
    for (const [id, w] of world.players) {
      const item = w.info.show
      if (!item || !hasShape(item)) continue
      let f = flaunted.get(id)
      if (!f) flaunted.set(id, (f = {mesh: added(item), item}))
      // W pociągu, w aucie i z własnych oczu krążąca korona tylko by przeszkadzała
      f.mesh.visible = w.info.riding === null && !(id === me && (view.people.inside > 0.5 || ui.me?.auto !== null || ui.me.statek !== null))
      const a = t * 1.1 + id
      place(
        f.mesh,
        w.x + Math.cos(a) * 0.44,
        w.y + Math.sin(a) * 0.44,
        world.ground(w.x, w.y) + 0.6 + Math.sin(t * 2.3 + id) * 0.05,
        -a * 1.6,
        0.34
      )
    }
  }

  function doorsteps(t: number): void {
    const list = waiting()
    for (const [id, p] of parcels) {
      if (list.some(d => d.id === id)) continue
      scene.remove(p.mesh, p.sign)
      p.sign.material.dispose()
      parcels.delete(id)
    }
    for (const d of list) {
      let p = parcels.get(d.id)
      if (!p) {
        // Napis widać przez ściany, bo drzwi bywają po drugiej stronie domu
        parcels.set(d.id, (p = {mesh: added('paczka'), sign: label(tr('Paczka'), 'krzyk')}))
        scene.add(p.sign)
      }
      // Z bliska podskakuje, jakby sama chciała się otworzyć
      const near = Math.max(0, 1 - Math.hypot(d.x - self.x, d.y - self.y) / 4)
      const h = world.ground(d.x, d.y)
      place(p.mesh, d.x, d.y, h + Math.abs(Math.sin(t * 5)) * 0.1 * near, d.id * 0.7, 1 + near * 0.1)
      p.sign.position.set(d.x, h + 0.95 + Math.sin(t * 3) * 0.05, d.y)
    }
  }

  function torch(turned: number): void {
    const dx = self.x - last.x
    const dy = self.y - last.y
    if (Math.hypot(dx, dy) > 0.02) Object.assign(last, {x: self.x, y: self.y, angle: Math.atan2(dy, dx)})
    const power = perkOf(ui.me?.items ?? {}, 'swiatlo')
    if (!power || ui.me?.riding != null || ui.me?.auto != null || ui.me?.statek != null) return
    const violet = ITEMS.get('latarka-uv')!.perk!.k === power
    const angle = ui.eyes ? -turned - Math.PI / 2 : last.angle
    lamps.flash({
      x: self.x,
      z: self.y,
      r: 6 + power * 4,
      color: violet ? '#b48aff' : '#fff2cf',
      power: 1.2 + power * 0.5,
      angle,
      cone: 0.55
    })
  }

  function used(e: Extract<Effect, {t: 'uzyto'}>): void {
    const h = world.ground(e.x, e.y)
    const {id} = ITEMS.get(e.item) ?? {id: ''}
    if (id === 'konfetti') {
      puffs.burst(e.x, h + 1, e.y, 46, 2.4, TINTS, {size: 0.09, grow: 1, vy: 4.8, fall: 5, life: 2})
      audio.at('oklaski', e.x, e.y, {volume: 0.7})
    } else if (id === 'banki') {
      puffs.burst(e.x, h + 0.7, e.y, 26, 0.7, BUBBLES, {size: 0.16, grow: 1.3, vy: 0.7, life: 3.4})
    } else if (id === 'fajerwerk') {
      for (let i = 0; i < 9; i++)
        setTimeout(() => puffs.add(e.x, h + 0.6 + i * 0.5, e.y, {color: '#ffd98a', size: 0.12, grow: 1.6, vy: 0.2, life: 0.5}), i * 45)
      setTimeout(() => {
        audio.at('fajerwerk', e.x, e.y)
        for (const tone of [TINTS.slice(0, 2), TINTS.slice(2, 4), TINTS.slice(4)])
          puffs.burst(e.x, h + 5.2, e.y, 26, 4.4, tone, {size: 0.13, grow: 0.8, vy: 2.6, fall: 4, life: 1.5})
      }, 440)
    } else if (id === 'gasnica') {
      puffs.burst(e.x, h + 0.4, e.y, 40, 4.2, ['#ffffff', '#eef4f8'], {size: 0.34, grow: 2.6, vy: 0.9, life: 1.5})
      audio.at('sniezka', e.x, e.y)
    } else {
      puffs.burst(e.x, h + 0.9, e.y, 9, 0.7, ['#fff3b0', '#ffc83d'], {size: 0.07, grow: 1, vy: 1.6, life: 0.8})
      if (e.player === ui.me?.id) audio.play('zbierz')
    }
  }

  return {
    offers() {
      const {me} = ui
      if (!me || ui.tool || me.riding !== null || me.auto !== null || me.statek !== null) return []
      const out: Prompt[] = []
      const {x, y} = self
      for (const d of waiting()) {
        if (Math.hypot(d.x - x, d.y - y) > PARCEL_REACH) continue
        out.push({id: `paczka${d.id}`, icon: 'prezent', text: tr('Odbierz paczkę'), run: () => void act({t: 'odbierz', id: d.id})})
        break
      }
      const shops: {b: BuildingInfo; far: number}[] = []
      let store: BuildingInfo | null = null
      let close = DOOR
      const loaded = loadOf(me.bag) > 0
      const wanted = goalSpot()
      for (const b of world.buildings.values()) {
        if (!gotowy(b)) continue
        const sells = isShop(b.type)
        const keeps = loaded && b.owner === me.id
        if (!sells && !keeps) continue
        const far = farFrom(b, x, y)
        // Kram i ciucholand stoją drzwi w drzwi, więc pierwszy jest ten, do którego prowadzi strzałka
        if (sells && far < DOOR) shops.push({b, far: b.type === wanted ? far - DOOR : far})
        if (keeps && far < close) [store, close] = [b, far]
      }
      shops.sort((a, c) => a.far - c.far)
      // Dwa takie same sklepy obok siebie to dwa przyciski z tym samym napisem, więc drugi musi być inny
      const other = shops.find(s => s.b.type !== shops[0]!.b.type)
      for (const {b} of [...shops.slice(0, 1), ...(other ? [other] : [])])
        out.push({
          // Cel gry nie może ustępować miejsca zdjęciu z zlotu parowozów
          id: b.type === wanted ? `cel:kram${b.id}` : `kram${b.id}`,
          icon: 'sklep',
          text: tr('Wejdź: {sklep}', {sklep: msg(buildingType(b.type).name)}),
          run: () => enter(b)
        })
      if (store) {
        const {id, type} = store
        // Z magazynu odjedzie na budowę, a przy zwykłym własnym domu trafia pod rękę
        const text = buildingType(type).magazyn ? tr('Odłóż towar do magazynu') : tr('Odłóż towar do składu')
        out.push({id: 'kram-sklad', icon: 'zbierz', text, run: () => void act({t: 'do-skladu', id})})
      }
      return out
    },

    update(f) {
      const t = f.now / 1000
      flaunt(t)
      doorsteps(t)
      torch(f.stage.turned)
    },

    effect(e) {
      if (e.t === 'uzyto' && !Object.hasOwn(POKAZY, e.item)) used(e)
      if (e.t !== 'kurier') return
      const h = world.ground(e.x, e.y)
      audio.at('pukanie', e.x, e.y)
      floats.add(e.x, h + 1.3, e.y, tr('PUK, PUK!'), 'krzyk', {life: 1.6, rise: 0.4})
      puffs.burst(e.x, h + 0.2, e.y, 12, 0.9, ['#d9c9a8', '#efe5cf'], {size: 0.16, vy: 0.8, life: 0.7})
    },

    /** Kliknięcie w paczkę albo w drzwi sklepu, przy którym się stoi, działa jak podpowiedź */
    select(at) {
      const d = waiting().find(p => Math.hypot(p.x - at.x, p.y - at.y) < 0.6)
      if (d && Math.hypot(d.x - self.x, d.y - self.y) <= PARCEL_REACH) {
        void act({t: 'odbierz', id: d.id})
        return true
      }
      if (ui.me?.riding != null || ui.me?.auto != null || ui.me?.statek != null) return false
      for (const b of world.buildings.values()) {
        if (!isShop(b.type) || !gotowy(b) || farFrom(b, at.x, at.y) > 0 || farFrom(b, self.x, self.y) > DOOR) continue
        enter(b)
        return true
      }
      return false
    }
  }
}
