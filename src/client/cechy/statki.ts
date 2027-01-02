import {gotowy} from '../../shared/budowy.ts'
import {type StatekGroup, statekType, type StatekType} from '../../shared/catalog/statki.ts'
import {buildingType} from '../../shared/catalog/buildings.ts'
import {ITEMS} from '../../shared/catalog/rzeczy.ts'
import type {Point} from '../../shared/geo.ts'
import {tr} from '../../shared/i18n/tlumacz.ts'
import {farFrom, FUELS} from '../../shared/jazda.ts'
import type {Action, BuildingInfo, Effect} from '../../shared/protocol.ts'
import {
  armed,
  farFromHull,
  gangway,
  gangwayOf,
  HARBOUR,
  hullOf,
  isPort,
  isYard,
  naLadzie,
  refuelCost,
  rows,
  SALVO_MS,
  SALVO_REACH,
  SINK_MS,
  unsinkable
} from '../../shared/zegluga.ts'
import {audio, type LoopHandle, type LoopName, type SoundName} from '../audio/audio.ts'
import {pad} from '../input/pad.ts'
import type {Frame} from '../render/diorama.ts'
import {prowadzony, Statki as Flotylla} from '../render/statki.ts'
import {WATER_LEVEL} from '../render/water.ts'
import {act, acted, openPanel, type Prompt, serverNow, ster, ui, wOknie} from '../state.ts'
import {type Boat, world} from '../world.ts'
import {getOff} from '../wysiadka.ts'
import type {Cecha, Miejsce, NowaCecha} from './cecha.ts'
import {Sternik} from './sternik.ts'
import {tankowanie} from './tankowanie.ts'

const SOUNDS: Partial<Record<Action['t'], SoundName>> = {
  'kup-statek': 'zakup',
  'sprzedaj-statek': 'kasa',
  'napraw-statek': 'mlotek',
  'przewiez-statek': 'pieczatka',
  'wsiadz-statek': 'krok-deski',
  'zaladuj-statek': 'drzwi-zamknij',
  'rozladuj-statek': 'kasa'
}

/** Syrena klasy: im większy statek, tym niżej i dłużej */
const HORNS: Readonly<Record<StatekGroup, readonly [SoundName, number]>> = {
  drewno: ['gwizdek', 0.9],
  zagiel: ['dzwon', 1.3],
  motor: ['klakson', 0.8],
  jacht: ['trabka-elektryk', 0.75],
  praca: ['trabka-diesel', 0.9],
  pasazer: ['trabka-diesel', 0.62],
  wojenny: ['trabka-tir', 0.55],
  mem: ['gwizd-parowy', 0.5]
}

/** Tyle silników słychać naraz */
const ENGINES = 3
const engineOf = (t: StatekType): LoopName | null =>
  t.poduszka ? 'silnik-sportowy' : !t.fuel ? null : t.fuel !== 'benzyna' ? 'silnik-elektryczny' : t.length < 2 ? 'silnik' : t.id.startsWith('titan') ? 'para' : 'diesel'

/** Co mówią głośniki tonącego liniowca i po ilu sekundach */
const LAST_WORDS = [
  [1.5, 'Proszę zachować spokój. To tylko lód.'],
  [7, 'Orkiestra gra dalej.'],
  [13, 'Drzwi są zajęte. Zmieściłyby się dwie osoby.'],
  [19, 'To był zaszczyt grać dla państwa.']
] as const

/** Statki: ster, żagle, port, syreny i salwy na niby */
class Statki implements Cecha {
  readonly #place: Miejsce
  readonly #boats: Flotylla
  readonly #helm: Sternik
  readonly #engines = new Map<number, LoopHandle>()
  /** Dmuchawy poduszkowców: szum powietrza pod warkotem śmigieł */
  readonly #dmuchawy = new Map<number, LoopHandle>()
  #water: LoopHandle | null = null
  #pump: LoopHandle | null = null
  #aboard: number | null = null
  #zoom: number | null = null
  #bangAt = 0
  #leakAt = 0
  #salvoAt = 0
  #sinking: {id: number; from: number; said: number} | null = null

  constructor(place: Miejsce) {
    this.#place = place
    this.#boats = new Flotylla(place.scene, place.view.puffs)
    this.#helm = new Sternik(this.#boats, place.self, () => place.view.people.yawOf(ui.me?.id ?? -1))
    place.view.people.deck = (statek, player) => this.#boats.krokOf(statek, player) ?? this.#boats.spotOf(statek, player)
    place.view.flota.poklad = statek => this.#boats.matrixOf(statek)
    acted(a => {
      const name = SOUNDS[a.t]
      if (name) audio.play(name, {volume: 0.8})
    })
    // Żagiel ma swoje klawisze, bo suwaka nikt nie trafi myszą w trakcie zwrotu
    addEventListener('keydown', e => {
      if (e.repeat || !/^Digit\d$/.test(e.code) || !this.#sails || wOknie() || ui.chatOpen || e.target instanceof HTMLInputElement) return
      const n = Number(e.code.slice(5))
      if (n === 0) ster.auto = true
      else if (n <= 5) this.#hoist((n - 1) / 4)
    })
    pad.on('przycisk', button => {
      if (!this.#sails || wOknie() || ui.hud || (button !== 'l1' && button !== 'r1')) return
      this.#hoist(Math.round((ster.statek!.sail + (button === 'r1' ? 0.25 : -0.25)) * 4) / 4)
    })
  }

  /** Czy właśnie stoi się za sterem czegoś z żaglem */
  get #sails(): boolean {
    return ui.phase === 'gra' && !!ster.statek?.helm && !!this.#helm.type?.sail
  }

  #hoist(up: number): void {
    ster.auto = false
    void act({t: 'zagiel', up: Math.max(0, Math.min(1, up))})
  }

  move = (dt: number, move: Parameters<NonNullable<Cecha['move']>>[1], turned: number): boolean => {
    const taken = this.#helm.move(dt, move, turned)
    this.#boats.tick(dt)
    if (taken) this.#feel()
    return taken
  }

  seat = (): ReturnType<Sternik['seat']> => this.#helm.seat()

  // --- Podpowiedzi ---

  /** Nabrzeże przy burcie; budynki przegląda się tylko wtedy, gdy odświeżają się podpowiedzi */
  #quay(b: Boat): BuildingInfo | null {
    const type = statekType(b.info.type)
    const [c, s] = [Math.cos(b.angle), Math.sin(b.angle)]
    let best: BuildingInfo | null = null
    let near = HARBOUR - 0.1
    for (const o of world.buildings.values()) {
      // Z pływającej stacji bierze się samo paliwo, a ludzie i towar przechodzą przez jej pirs
      if (
        !(isPort(o.type) || (buildingType(o.type).naMorzu && buildingType(o.type).fuel)) ||
        !gotowy(o) ||
        Math.abs(o.x - b.x) > 14 ||
        Math.abs(o.y - b.y) > 14
      )
        continue
      for (const [u, v] of hullOf(type)) {
        const far = farFrom(buildingType(o.type), o, b.x + c * u - s * v, b.y + s * u + c * v)
        if (far < near) [best, near] = [o, far]
      }
    }
    return best
  }

  /** Czy trap sięga lądu, pomostu albo lodu; bez tego schodzi się prosto do wody */
  #dry(b: Boat, type: StatekType): boolean {
    for (const {x, y} of gangway(type, b)) if (!world.blocked(Math.floor(x), Math.floor(y)) && world.walkable(x, y)) return true
    return false
  }

  offers = (): Prompt[] => {
    const {me} = ui
    if (!me || me.riding !== null || me.auto !== null || ui.tool) return []
    const out: Prompt[] = []
    const add = (id: string, icon: string, text: string, run: () => void): void => void out.push({id, icon, text, run})
    if (me.statek === null) this.#ashore(add)
    else this.#onBoard(add)
    return out
  }

  #onBoard(add: (id: string, icon: string, text: string, run: () => void) => void): void {
    const b = this.#helm.boat
    const type = this.#helm.type
    if (!b || !type || !ster.statek || b.info.sunk !== undefined) return
    const slow = Math.abs(b.v) < 0.5
    if (this.#helm.steers) {
      const {fuel} = ster.statek
      const quay = slow ? this.#quay(b) : null
      if (type.fuel && ster.pump !== null) add('tankuj', 'gotowe', tr('Wystarczy'), () => void this.#fill(ster.pump!))
      else if (type.fuel && quay && (isPort(quay.type) || buildingType(quay.type).fuel === type.fuel) && fuel < 0.98)
        tankowanie(
          add,
          quay,
          fuel,
          part => refuelCost(type, part),
          FUELS[type.fuel].verb,
          () => void this.#fill(quay.id)
        )
      else if (type.fuel && slow && fuel < 0.2 && ui.me!.items[FUELS[type.fuel].can]) {
        const {can} = FUELS[type.fuel]
        add('tankuj', 'plus', tr('Dolej: {co}', {co: tr(ITEMS.get(can)!.name)}), () => void act({t: 'uzyj', item: can}))
      }
      if (quay && isPort(quay.type))
        add('statekport', 'towary', tr('Nabrzeże: ludzie i towar'), () => openPanel({kind: 'statek', id: b.info.id}))
      if (armed(type)) add('statekogien', 'armata', tr('Ognia! Na niby.'), () => this.#fire(this.#target(b)))
    }
    if (!slow || ster.pump !== null) return
    if (this.#dry(b, type)) add('statekwysiadz', 'wysiadz', tr('Zejdź z pokładu'), () => void getOff())
    else add('statekskok', 'wysiadz', tr('Skocz do wody'), () => void getOff())
  }

  #ashore(add: (id: string, icon: string, text: string, run: () => void) => void): void {
    const {x, y} = this.#place.self
    let best: Boat | null = null
    let near = Infinity
    for (const b of world.statki.values()) {
      if (b.info.hauled || b.info.sunk !== undefined || Math.abs(b.x - x) > 10 || Math.abs(b.y - y) > 10) continue
      const type = statekType(b.info.type)
      const far = farFromHull(type, b, x, y)
      if (far < near && far < gangwayOf(type)) [best, near] = [b, far]
    }
    if (best) {
      const {id, owner, name, ownerName} = best.info
      const get = (): void => void act({t: 'wsiadz-statek', statek: id})
      if (owner === ui.me!.id) {
        add(`statek${id}`, 'wsiadz', tr('Na pokład: {co}', {co: name}), get)
        add('statekpanel', 'kotwica', name, () => openPanel({kind: 'statek', id}))
      } else if (Math.abs(best.v) < 1) add(`statek${id}`, 'wsiadz', tr('Zabierz się: {kto}', {kto: ownerName}), get)
    }
    for (const b of world.buildings.values()) {
      if (!isYard(b.type) || !gotowy(b) || Math.abs(b.x - x) > 14 || Math.abs(b.y - y) > 14) continue
      if (farFrom(buildingType(b.type), b, x, y) > 2.6) continue
      add('kramstatki', 'kotwica', tr('Kup statek'), () => openPanel({kind: 'stocznia', id: b.id}))
      break
    }
  }

  async #fill(stand: number): Promise<void> {
    const stop = ster.pump !== null
    if (!(await act({t: 'tankuj', stand}))) return
    ster.pump = stop ? null : stand
  }

  select = (at: Point): boolean => {
    const own = this.#helm.steers ? this.#helm.boat : undefined
    let best: Boat | null = null
    for (const b of world.statki.values()) {
      if (b.info.hauled || b.info.sunk !== undefined || Math.abs(b.x - at.x) > 9 || Math.abs(b.y - at.y) > 9) continue
      if (farFromHull(statekType(b.info.type), b, at.x, at.y) < 0.25) best = b
    }
    // Kliknięcie obok własnego okrętu wskazuje cel
    if (own && best !== own && armed(statekType(own.info.type))) {
      this.#fire(at)
      return true
    }
    if (!best) return false
    openPanel({kind: 'statek', id: best.info.id})
    return true
  }

  // --- Salwa ---

  /** Najbliższy statek w zasięgu, a gdy nikogo nie ma, to woda na trawersie */
  #target(b: Boat): Point {
    let best: Point | null = null
    let near = SALVO_REACH + 6
    for (const o of world.statki.values()) {
      const far = Math.hypot(o.x - b.x, o.y - b.y)
      if (o === b || o.info.hauled || far > near) continue
      near = far
      // Obok, a nie w sam środek: to ma być plusk
      best = {x: o.x + Math.cos(o.angle + 1.5) * 1.6, y: o.y + Math.sin(o.angle + 1.5) * 1.6}
    }
    const side = b.angle + Math.PI / 2
    return best ?? {x: b.x + Math.cos(side) * SALVO_REACH, y: b.y + Math.sin(side) * SALVO_REACH}
  }

  #fire(at: Point): void {
    const now = performance.now()
    if (now < this.#salvoAt) return
    this.#salvoAt = now + SALVO_MS + 60
    void act({t: 'salwa', x: at.x, y: at.y})
  }

  /** Huk, ogień z luf i dym, a po chwili słupy wody. Kule są z mąki, więc nikomu nic się nie dzieje. */
  #salvo(e: Extract<Effect, {t: 'salwa'}>): void {
    const muzzles = this.#boats.aim(e.statek, e.tx, e.ty)
    const {puffs, stage} = this.#place.view
    const angle = Math.atan2(e.ty - e.y, e.tx - e.x)
    const [c, s] = [Math.cos(angle), Math.sin(angle)]
    const mine = ui.me?.statek === e.statek
    // Wieże muszą się najpierw obrócić, a potem strzelają jedna po drugiej
    for (const [i, m] of muzzles.entries()) {
      setTimeout(
        () => {
          audio.at('bum', m.x, m.z, {volume: 0.75, rate: 0.6 + i * 0.05})
          if (mine) {
            stage.shake(0.5)
            pad.wibruj(0.7, 0.4, 120)
          }
          for (let k = 0; k < 6; k++)
            puffs.add(m.x + c * k * 0.09, m.y, m.z + s * k * 0.09, {
              color: k < 2 ? '#ffd27a' : k % 2 ? '#f4f1ea' : '#d9d6cf',
              size: 0.09 + k * 0.015,
              grow: 3,
              life: 0.7 + k * 0.16,
              vx: c * (2.6 - k * 0.3),
              vz: s * (2.6 - k * 0.3),
              vy: 0.3
            })
        },
        380 + i * 170
      )
      setTimeout(
        () => {
          const [x, y] = [e.tx + (Math.random() - 0.5) * 1.8, e.ty + (Math.random() - 0.5) * 1.8]
          this.#boats.splash(x, y, 1.1)
          audio.at('plusk', x, y, {volume: 0.8, rate: 0.7})
        },
        1250 + i * 190
      )
    }
  }

  // --- Klatka ---

  /** To, co czuje sternik: uderzenie, plusk wiosła, lód pod dziobem */
  #feel(): void {
    const {hit, what, ice, stroke} = this.#helm.last
    const b = this.#helm.boat
    const type = this.#helm.type
    if (!b || !type || !this.#helm.steers) return
    const now = performance.now()
    if (stroke) audio.at('plusk', b.x, b.y, {volume: 0.16, rate: 1.5})
    if (ice) audio.at('lod', b.x, b.y, {volume: 0.6})
    if (what === 'lod' && hit > 0.4 && now > this.#bangAt) audio.at('lod', b.x, b.y, {volume: 0.7})
    if (hit < 0.8) return
    if (unsinkable(type) && hit > 0.9 && what === 'skala' && now > this.#leakAt) {
      this.#leakAt = now + 1500
      void act({t: 'przeciek'})
    }
    if (now < this.#bangAt) return
    this.#bangAt = now + 500
    const force = Math.min(1, hit / 6)
    audio.at('bum', b.x, b.y, {volume: 0.2 + force * 0.4, rate: 0.75})
    this.#place.view.stage.shake(0.2 + force * 0.8)
    pad.wibruj(0.3 + force * 0.6, 0.4, 120 + force * 180)
    const front = type.length / 2
    this.#boats.splash(b.x + Math.cos(b.angle) * front, b.y + Math.sin(b.angle) * front, 0.3 + force * 0.6)
  }

  update = (f: Frame): void => {
    this.#boats.update(f)
    const aboard = ui.me?.statek ?? null
    if (aboard !== this.#aboard) {
      const {stage} = this.#place.view
      const type = this.#helm.type
      // Liniowiec ma się zmieścić w kadrze, a po zejściu na ląd wraca to, co było
      if (aboard !== null && !type) return
      if (type && this.#zoom === null && !ui.me!.na) {
        this.#zoom = stage.distance
        stage.distance = Math.max(stage.distance, 11 + type.length * 2.7)
      } else if (aboard === null && this.#zoom !== null) {
        stage.distance = this.#zoom
        this.#zoom = null
      }
      this.#aboard = aboard
      audio.play('krok-deski', {volume: 0.7})
    }
    this.#engine(f)
    this.#pumping()
    this.#farewell()
  }

  #engine(f: Frame): void {
    const mine = ui.me?.statek ?? null
    const near: {b: Boat; name: LoopName; far: number}[] = []
    for (const b of world.statki.values()) {
      if (!prowadzony(b) || b.info.fuel <= 0 || b.info.hauled || b.info.sunk !== undefined) continue
      const name = engineOf(statekType(b.info.type))
      const far = b.info.id === mine ? 0 : Math.hypot(b.x - f.x, b.y - f.y)
      if (name && far < 32) near.push({b, name, far})
    }
    near.sort((m, n) => m.far - n.far).splice(ENGINES)
    for (const [id, loop] of this.#engines) {
      if (near.some(n => n.b.info.id === id)) continue
      loop.stop(500)
      this.#engines.delete(id)
      this.#dmuchawy.get(id)?.stop(1100)
      this.#dmuchawy.delete(id)
    }
    for (const {b, name} of near) {
      const type = statekType(b.info.type)
      const share = Math.min(1, Math.abs(b.v) / type.speed)
      let loop = this.#engines.get(b.info.id)
      if (!loop) this.#engines.set(b.info.id, (loop = audio.loop(name, {volume: 0, x: b.x, y: b.y})))
      // Im większy statek, tym niżej mruczy
      const loud = b.info.id === mine ? 0.22 + share * 0.26 : 0.14 + share * 0.2
      if (type.poduszka) {
        let szum = this.#dmuchawy.get(b.info.id)
        if (!szum) this.#dmuchawy.set(b.info.id, (szum = audio.loop('zamiec', {volume: 0, x: b.x, y: b.y})))
        // Dmuchawa szumi też na postoju, a śmigła dopiero pchają
        szum.set({volume: loud + 0.14, rate: 1.55 + share * 0.45, x: b.x, y: b.y})
        loop.set({volume: loud * (0.45 + share * 0.5), rate: (0.5 + share * 0.3) / (0.9 + type.length * 0.05), x: b.x, y: b.y})
        continue
      }
      loop.set({volume: loud, rate: (0.62 + share * 0.5) / (0.8 + type.length * 0.05), x: b.x, y: b.y})
    }
    const own = mine === null ? undefined : world.statki.get(mine)
    if (own && !this.#water) this.#water = audio.loop('woda', {volume: 0})
    else if (!own && this.#water) {
      this.#water.stop(500)
      this.#water = null
    }
    const suchy = own && naLadzie(world, statekType(own.info.type), own)
    if (own) this.#water!.set({volume: suchy ? 0 : 0.1 + Math.min(0.5, Math.abs(own.v) * 0.09), rate: 0.9 + Math.min(0.4, Math.abs(own.v) * 0.05)})
  }

  /** Wąż leży na pokładzie, dopóki serwer dolewa */
  #pumping(): void {
    const b = this.#helm.boat
    if (ster.pump !== null && (!b || b.info.fuel >= 1 || Math.abs(b.v) > 0.5 || !world.buildings.has(ster.pump))) ster.pump = null
    if (ster.pump !== null && !this.#pump) this.#pump = audio.loop('tankowanie', {volume: 0.5})
    else if (ster.pump === null && this.#pump) {
      this.#pump.stop(250)
      this.#pump = null
    }
  }

  // --- Tonięcie ---

  #farewell(): void {
    const s = this.#sinking
    if (!s) return
    const b = world.statki.get(s.id)
    const age = (serverNow() - s.from) / 1000
    const next = LAST_WORDS[s.said]
    if (!b || age * 1000 > SINK_MS) {
      this.#sinking = null
      ster.orkiestra = false
      return
    }
    if (Math.random() < 0.12) this.#boats.splash(b.x + (Math.random() - 0.5) * 5, b.y + (Math.random() - 0.5) * 5, 0.25)
    if (!next || age < next[0]) return
    s.said++
    this.#place.view.floats.add(b.x, WATER_LEVEL + 2.6, b.y, tr(next[1]), 'krzyk', {life: 4.4, rise: 0.12})
  }

  effect = (e: Effect): void => {
    if (e.t === 'syrena') {
      const b = world.statki.get(e.statek)
      if (!b) return
      const type = statekType(b.info.type)
      const [name, rate] = HORNS[type.group]
      audio.at(name, e.x, e.y, {
        volume: rows(type) ? 0.6 : name === 'dzwon' ? 1.4 : 0.9,
        rate: rate * (1.15 - Math.min(0.35, type.length * 0.025))
      })
    } else if (e.t === 'salwa') this.#salvo(e)
    else if (e.t === 'tonie') {
      audio.at('gwizd-parowy', e.x, e.y, {volume: 0.9, rate: 0.42})
      if (this.#boats.farOf(e.statek) > 40) return
      this.#place.view.stage.shake(1)
      this.#sinking = {id: e.statek, from: serverNow(), said: 0}
      ster.orkiestra = true
    }
  }
}

export const statki: NowaCecha = place => new Statki(place)
