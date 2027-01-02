import {czynny, gotowy} from '../shared/budowy.ts'
import {say, tr} from '../shared/i18n/tlumacz.ts'
import {Vector3} from 'three'
import {ANIMAL_STAMPS, couldLive, isAnimal, PHOTO_RANGE, type PhotoScene, type StampId, STAMPS, stampsHere} from '../shared/album.ts'
import {perkOf, traitOf} from '../shared/catalog/rzeczy.ts'
import {GIFT_REACH, REACH, SLOW, SLOW_MS, THROW_MS, THROW_RANGE} from '../shared/balance.ts'
import {type GearId, gearPace, GEARS, type GestureId} from '../shared/characters.ts'
import type {BiomeId} from '../shared/biomy.ts'
import {yearAt} from '../shared/climate.ts'
import {ghostAt, PIGEON_HEAR} from '../shared/events.ts'
import {landPace} from '../shared/dzialanie.ts'
import {FIND_REACH, findOf, type FindSpot} from '../shared/finds.ts'
import {waterNear} from '../shared/fish.ts'
import {paceAt} from '../shared/jazda.ts'
import {isWater} from '../shared/worldgen.ts'
import {planksAt} from '../shared/pomosty.ts'
import type {Effect} from '../shared/protocol.ts'
import {frozenIn, snowyIn} from '../shared/seasons.ts'
import {jest} from '../shared/sekrety/daty.ts'
import {krok, ochronaOf} from '../shared/skutki.ts'
import {GOALS} from '../shared/goals.ts'
import {audio, type LoopHandle, type SoundName} from './audio/audio.ts'
import {pad} from './input/pad.ts'
import {idZdjecia, sensacja} from './kolejnosc.ts'
import {bag, castRod, joinable, keepPicture, myRace, nextId, party, play, pressRod, reelIn, stepRod} from './party.ts'
import type {Diorama, Frame} from './render/diorama.ts'
import type {People} from './render/people.ts'
import {Shows} from './render/shows.ts'
import {act, openPanel, type Prompt, serverNow, toast, ui, wheel} from './state.ts'
import {przestan, rejs, rzucMewie} from './zajecia.ts'
import {type Walker, world} from './world.ts'

const CHEERS = ['#d8322a', '#f7f5ee', '#f6c915', '#1f8f5f', '#3f9fc7'] as const
const SHOT = {w: 360, h: 270}

/** Jeż na zdjęciu krowy byłby kropką, więc każde zwierzę ma własne zbliżenie */
const CLOSE_UP: Record<(typeof ANIMAL_STAMPS)[number], number> = {
  bocian: 2,
  sarna: 2.4,
  zajac: 1.5,
  lis: 1.7,
  dzik: 1.9,
  kaczka: 1.4,
  krowa: 2.5,
  jez: 1.1
}

/** Środek kadru i to, ile pól ma się w nim zmieścić od góry do dołu */
interface Subject {
  x: number
  y: number
  size: number
}
/** Po błysku zabawkowym aparatem gracz jeszcze przez chwilę ma go w ręku */
const APARAT_MS = 90_000
const VOICES: Record<string, SoundName> = {bocian: 'bocian', kaczka: 'kaczka', dzik: 'dzik', krowa: 'krowa'}

/**
 * Zabawy poza koleją od strony obrazu: podpowiedzi, rzuty, zdjęcia, wędka i wydarzenia.
 * Czego gracz chce, wie `game.ts`; tutaj jest tylko to, co z tego wynika.
 */
export class Fun {
  readonly #view: Diorama
  readonly #self: People['self']
  readonly #shows: Shows
  /** Dokąd postać szła ostatnio: tam leci śnieżka, gdy nie ma w kogo */
  #heading = Math.PI / 2
  #last = {x: 0, y: 0}
  /** Znalezisko, które ktoś kliknął z daleka: podnosi się samo po dojściu */
  #wanted: FindSpot | null = null
  #thrownAt = 0
  #shotAt = 0
  #lookAt = 0
  #stamps: StampId[] = []
  #aparatDo = 0
  #voiceAt = 0
  #reel: LoopHandle | null = null

  constructor(view: Diorama, self: People['self']) {
    this.#view = view
    this.#self = self
    this.#shows = new Shows(view.stage.scene, view.puffs, view.floats, (name, x, y) => audio.at(name, x, y))
    play.gesture = id => this.gesture(id)
    play.throwIt = () => this.throwIt()
    play.photo = stamp => void this.photo(stamp)
    play.widok = na => this.#shoot(na ?? null)
    play.sound = name => {
      if (name === 'zarzut') {
        audio.play('wedka-rzut')
        audio.play(party.rod?.ice ? 'lod' : 'plusk', {delay: 420, volume: 0.7})
      } else if (name === 'branie') {
        audio.play('branie')
        pad.wzor('stukot')
      } else if (name === 'zlowiona') {
        audio.play('ryba')
        pad.wzor('wygrana')
      } else {
        audio.play('plusk', {volume: 0.8})
        pad.wzor('blad')
      }
    }
  }

  // --- Dla gry ---

  /** Trwa łowienie albo karmienie mew: ważne są tylko podpowiedzi stąd */
  get busy(): boolean {
    return party.rod !== null || rejs.karmi !== null
  }

  /** Mnożnik prędkości chodzenia: hulajnoga przyspiesza, pomidor w twarz zwalnia */
  get pace(): number {
    const {me} = ui
    const gear = me?.gear
    const fit = me ? landPace(me.items, me.buffs, serverNow()) : 1
    const ride = gear ? gearPace(gear, paceAt(world, this.#self.x, this.#self.y)) : 1
    return ride * (performance.now() < party.slowUntil ? SLOW : 1) * fit * this.#krok(ride)
  }

  /** Śnieg, błoto i mróz; ta sama liczba co na serwerze */
  #krok(ride: number): number {
    const look = ui.me && world.players.get(ui.me.id)?.info.look
    return look ? krok(this.#biome(), serverNow(), ui.me!.gear, ochronaOf(look), ui.me!.level, ride, perkOf(ui.me!.items, 'slota')) : 1
  }

  update(f: Frame): void {
    const {x, y} = this.#self
    const dx = x - this.#last.x
    const dy = y - this.#last.y
    if (Math.hypot(dx, dy) > 0.02) {
      this.#heading = Math.atan2(dy, dx)
      this.#last = {x, y}
    }
    stepRod(f.dt)
    this.#hum()
    const {gear} = ui.me ?? {}
    // Sanki i skuter stają, gdy kończy się śnieg; serwer powie to samo sekundę później
    if (gear && !this.#fits(gear) && this.#self.moving && f.now - this.#lookAt > 900) void act({t: 'pojazd', gear: null})
    if (f.now - this.#lookAt > 450) {
      this.#lookAt = f.now
      this.#stamps = this.#seen()
    }
    if (this.#wanted && Math.hypot(this.#wanted.x + 0.5 - x, this.#wanted.y + 0.5 - y) < this.#arm()) {
      const spot = this.#wanted
      this.#wanted = null
      void this.#pick(spot)
    }
    if (f.now > this.#voiceAt) this.#voices(f.now)
    this.#shows.update(f)
  }

  /** Kliknięcie w świat; true, gdy to było kliknięcie w coś stąd */
  tap(at: {x: number; y: number}): boolean {
    if (party.rod) {
      pressRod()
      return true
    }
    if (rejs.karmi !== null) {
      void rzucMewie()
      return true
    }
    this.#wanted = null
    if (ui.me?.riding != null || ui.me?.auto != null || ui.me?.statek != null) return false
    const spot = this.#view.finds.near(at.x, at.y, 1)
    if (spot) {
      if (Math.hypot(spot.x + 0.5 - this.#self.x, spot.y + 0.5 - this.#self.y) < this.#arm()) {
        void this.#pick(spot)
        return true
      }
      this.#wanted = spot
      return false
    }
    const other = this.#other(at.x, at.y, 0.9)
    if (!other || Math.hypot(other.x - this.#self.x, other.y - this.#self.y) > THROW_RANGE) return false
    if (this.#ammo()) this.throwIt(other)
    else this.gesture('macha')
    return true
  }

  effect(e: Effect): void {
    const me = ui.me?.id
    const {floats, puffs, stage} = this.#view
    const now = performance.now()
    if (e.t === 'uzyto' && e.item === 'aparat' && e.player === me) this.#aparatDo = now + APARAT_MS
    if (e.t === 'rzut' && e.what !== 'woda') {
      const target = e.hit === null ? null : this.#where(e.hit)
      this.#shows.toss(e.what, {x: e.x, y: e.y}, () => target?.() ?? {x: e.tx, y: e.ty}, target !== null, now)
      const {what} = e
      if (e.hit === null || e.hit !== me) return
      const far = Math.hypot(e.tx - e.x, e.ty - e.y)
      setTimeout(
        () => {
          party.slowUntil = performance.now() + SLOW_MS
          party.splat = {id: nextId(), what}
          stage.shake(0.5)
          pad.wzor('stukot')
          // Śnieg za kołnierzem kończy się przeziębieniem
          if (what === 'sniezka' && Math.random() < 0.35) audio.play('kichniecie', {delay: 1500})
        },
        620 + far * 62
      )
    } else if (e.t === 'prezent') {
      const from = this.#where(e.player)
      const to = this.#where(e.to)
      if (from && to) this.#shows.toss('prezent', from(), to, true, now)
    } else if (e.t === 'brawo') {
      const at = this.#where(e.player)?.()
      if (!at) return
      const h = world.ground(at.x, at.y)
      floats.add(at.x, h + 1.3, at.y, say(e.text), 'zarobek', {size: 1.2, life: 3, rise: 1.2})
      puffs.burst(at.x, h + 0.9, at.y, 30, 2, CHEERS, {size: 0.12, grow: 1, vy: 4.4, fall: 6, life: 1.7})
      if (e.player === me) pad.wzor('wygrana')
    }
  }

  // --- Podpowiedzi ---

  offers(): Prompt[] {
    const {me} = ui
    if (!me || ui.phase !== 'gra' || ui.tool) return []
    const out: Prompt[] = []
    const add = (id: string, icon: string, text: string, run: () => void): void => void out.push({id, icon, text, run})
    const {rod} = party
    if (rod) {
      if (rod.state === 'bierze') add('wedka', 'wedka', tr('Zacinaj!'), pressRod)
      else if (rod.state === 'hol') add('wedka', 'wedka', tr('Ciągnij!'), pressRod)
      else if (rod.state === 'wynik') add('wedka', 'wedka', tr('Jeszcze raz'), pressRod)
      else add('wedka', 'wedka', tr('Czekaj na branie'), pressRod)
      if (rod.state !== 'hol') add('zwin', 'zamknij', tr('Zwiń wędkę'), reelIn)
      return out
    }
    if (rejs.karmi !== null) {
      add('mewy', 'mewa', tr('Rzuć bułkę!'), () => void rzucMewie())
      add('mewy-koniec', 'zamknij', tr('Wystarczy'), przestan)
      return out
    }
    const {x, y} = this.#self
    const photo = this.#stamps[0]
    if (me.riding !== null || me.auto !== null || me.statek !== null) {
      // Kierowca patrzy na drogę, a nie w obiektyw
      if (photo && !((wheel.auto?.speed ?? 0) > 0.5))
        add(`zdjecie:${photo}`, 'aparat', tr('Zdjęcie: {co}', {co: tr(STAMPS[photo].name)}), () => void this.photo(photo))
      return out
    }
    const time = serverNow()
    const race = joinable()
    if (race && Math.hypot(race.from.x + 0.5 - x, race.from.y + 0.5 - y) < 16)
      add('wyscig', 'meta', tr('Ścigaj się: {dokad}', {dokad: race.to.name}), () => void act({t: 'dolacz', race: race.id}))
    const spot = this.#view.finds.near(x, y, this.#arm())
    if (spot) add(`zbierz${spot.x},${spot.y}`, 'zbierz', tr('Podnieś: {co}', {co: tr(findOf(spot.find).name)}), () => void this.#pick(spot))
    const {event} = party
    if (
      event?.kind === 'golebie' &&
      event.left &&
      time >= event.from &&
      Math.hypot(event.x + 0.5 - x, event.y + 0.5 - y) < PIGEON_HEAR - 0.5
    )
      add('golebie', 'krzyk', tr('Przepędź gołębie krzykiem: jeszcze {n}', {n: event.left}), () => void act({t: 'krzyknij'}))
    if (photo)
      add(idZdjecia(photo, this.#poluje()), 'aparat', tr('Zdjęcie: {co}', {co: tr(STAMPS[photo].name)}), () => void this.photo(photo))
    const other = this.#other(x, y, GIFT_REACH - 0.4)
    if (other)
      add(`prezent${other.info.id}`, 'prezent', tr('Prezent: {kto}', {kto: other.info.name}), () =>
        openPanel({kind: 'prezent', player: other.info.id})
      )
    const decked = (tx: number, ty: number): boolean => planksAt(world, tx + 0.5, ty + 0.5)
    const water = this.#self.moving || world.swims(x, y) ? null : waterNear((tx, ty) => world.kind(tx, ty), x, y, decked)
    if (water) {
      const ice = frozenIn(this.#biome(), time) && water.water !== 'morze'
      const poRybe = GOALS[me.goal]?.stat === 'ryby' || me.orders.some(o => o.kind === 'ryby' && o.done < o.need)
      add(poRybe ? 'cel:lowisko' : 'lowisko', 'wedka', ice ? tr('Wykuj przerębel') : tr('Zarzuć wędkę'), () => void castRod(ice))
    }
    for (const s of world.stations.values()) {
      if (Math.hypot(s.x + 0.5 - x, s.y + 0.5 - y) > REACH + 0.6) continue
      add(GOALS[me.goal]?.id === 'zlecenie' ? 'cel:zlecenia' : 'zlecenia', 'zlecenia', tr('Tablica zleceń'), () =>
        openPanel({kind: 'zlecenia', station: s.id})
      )
      break
    }
    return out
  }

  /** Zdjęć chce cel albo zlecenie, albo gracz ma aparat w ręku */
  #poluje(): boolean {
    return (
      GOALS[ui.me?.goal ?? -1]?.stat === 'zdjecia' ||
      bag().orders.some(o => o.kind === 'zdjecia' && o.done < o.need) ||
      performance.now() < this.#aparatDo
    )
  }

  // --- Czynności ---

  gesture(id: GestureId): void {
    party.wheel = false
    void act({t: 'gest', gesture: id})
  }

  /** Bez celu leci w najbliższą osobę, a gdy nikogo nie ma, tam, gdzie patrzy postać */
  throwIt(at?: {x: number; y: number}): void {
    if (!ui.me || ui.me.riding !== null || ui.me.auto !== null || ui.me.statek !== null || party.rod) return
    if (!this.#ammo()) {
      toast(tr('Nie ma czym. Pomidory dopiero wschodzą.'))
      return
    }
    const now = performance.now()
    if (now - this.#thrownAt < THROW_MS) return
    this.#thrownAt = now
    const {x, y} = this.#self
    const angle = ui.eyes ? -this.#view.stage.turned - Math.PI / 2 : this.#heading
    const target = at ?? this.#other(x, y, THROW_RANGE - 1) ?? {x: x + Math.cos(angle) * 6, y: y + Math.sin(angle) * 6}
    void act({t: 'rzuc', x: target.x, y: target.y})
  }

  /** Wsiada na ostatni pojazd albo z niego schodzi */
  toggleGear(id?: GearId): void {
    const {gear, gears} = bag()
    const next = id ?? gears.findLast(g => this.#fits(g))
    if (gear && (!id || id === gear)) void act({t: 'pojazd', gear: null})
    else if (next) void act({t: 'pojazd', gear: next})
    else openPanel({kind: 'garaz'})
  }

  async photo(id: StampId | undefined = this.#stamps[0]): Promise<void> {
    const now = performance.now()
    if (now - this.#shotAt < 1000) return
    if (!id) {
      toast(tr('Nic nowego do albumu. Podejdź do czegoś ciekawego.'))
      return
    }
    this.#shotAt = now
    const picture = this.#shoot(this.#subject(id))
    audio.play('aparat')
    keepPicture(id, picture)
    const result = await act({t: 'zdjecie', stamp: id})
    if (!result) {
      keepPicture(id, null)
      return
    }
    this.#stamps = this.#stamps.filter(s => s !== id)
    party.photo = {id: nextId(), stamp: id, picture, page: result.page !== undefined}
    audio.play('pieczatka', {delay: 900})
    pad.wzor('moneta')
  }

  /** Prawdziwe zdjęcie: ta sama kamera co na ekranie, tylko bez napisów i z obiektywem wydłużonym na to, co ma być widać */
  #shoot(at: Subject | null): string {
    const {stage} = this.#view
    const {labels, camera, renderer} = stage
    const from = renderer.domElement
    const before = camera.view?.enabled ? {...camera.view} : null
    let part = 0.72
    if (at) {
      const w = before?.fullWidth ?? from.width
      const h = before?.fullHeight ?? from.height
      const spot = new Vector3(at.x, world.ground(at.x, at.y) + at.size * 0.16, at.y)
      const tall = 2 * spot.distanceTo(camera.position) * Math.tan((camera.fov * Math.PI) / 360)
      const k = Math.min(0.8, at.size / tall)
      spot.project(camera)
      if (spot.z < 1 && Math.abs(spot.x) < 1.1 && Math.abs(spot.y) < 1.1) {
        const x = ((spot.x + 1 - k) / 2) * w + (before?.offsetX ?? 0)
        const y = ((1 - spot.y - k) / 2) * h + (before?.offsetY ?? 0)
        camera.setViewOffset(w, h, x, y, w * k, h * k)
        part = 1
      }
    }
    stage.labels = false
    stage.render()
    const canvas = document.createElement('canvas')
    canvas.width = SHOT.w
    canvas.height = SHOT.h
    const k = Math.min(from.width / SHOT.w, from.height / SHOT.h) * part
    const w = SHOT.w * k
    const h = SHOT.h * k
    canvas.getContext('2d')!.drawImage(from, (from.width - w) / 2, (from.height - h) / 2, w, h, 0, 0, SHOT.w, SHOT.h)
    stage.labels = labels
    if (before) camera.setViewOffset(before.fullWidth, before.fullHeight, before.offsetX, before.offsetY, before.width, before.height)
    else camera.clearViewOffset()
    return canvas.toDataURL('image/jpeg', 0.72)
  }

  /** Co ma się znaleźć na środku zdjęcia; null to zwykły widok, na przykład na zachód słońca */
  #subject(id: StampId): Subject | null {
    const {x, y} = this.#self
    const time = serverNow()
    if (isAnimal(id)) {
      const one = this.#nearest(this.#view.wildlife.near(x, y, PHOTO_RANGE).filter(a => a.kind === id))
      if (one) return {x: one.x, y: one.y, size: CLOSE_UP[id]}
    }
    const scene = this.#scene()
    const middle = (o: {x: number; y: number}, size: number): Subject => ({x: o.x + 0.5, y: o.y + 0.5, size})
    if (id === 'widmo' && scene.event) return {...ghostAt(scene.event, time), size: 9}
    if (id === 'utknal' || id === 'krowa') {
      const one = this.#nearest(world.obstacles.values())
      return one && middle(one, 6)
    }
    if (id === 'rogatka' || id === 'dworzec') {
      const one = id === 'rogatka' ? this.#nearest(world.crossings.values()) : this.#nearest(world.stations.values())
      return one && middle(one, 8)
    }
    if (STAMPS[id].page === 'pociagi') {
      const one = this.#nearest(scene.trains.filter(t => stampsHere({...scene, trains: [t]}, x, y, time).includes(id)))
      return one && {x: one.x, y: one.y, size: id === 'dlugi' ? 9 : 5.5}
    }
    if (STAMPS[id].page === 'miasto') {
      const one = this.#nearest(
        [...world.buildings.values()].filter(b => stampsHere({...scene, buildings: new Set([czynny(b).id])}, x, y, time).includes(id))
      )
      return one && middle(one, 8)
    }
    if (scene.event && scene.event.kind === (id as string) && id !== 'kometa' && id !== 'stulecia')
      return {x: scene.event.x, y: scene.event.y, size: 12}
    return null
  }

  #nearest<T extends {x: number; y: number}>(list: Iterable<T>): T | null {
    let best: T | null = null
    let near = PHOTO_RANGE + 4
    for (const one of list) {
      const far = Math.hypot(one.x - this.#self.x, one.y - this.#self.y)
      if (far >= near) continue
      near = far
      best = one
    }
    return best
  }

  async #pick(spot: FindSpot): Promise<void> {
    const {finds, floats, puffs} = this.#view
    finds.pop(spot, performance.now())
    const {name, price, joke} = findOf(spot.find)
    if (!(await act({t: 'zbierz', x: spot.x, y: spot.y}))) {
      finds.refresh()
      return
    }
    const x = spot.x + 0.5
    const y = spot.y + 0.5
    const h = world.ground(x, y)
    puffs.burst(x, h + 0.4, y, 9, 0.9, ['#fff3b0', '#ffd24a'], {size: 0.09, grow: 0.8, vy: 2.4, fall: 6, life: 0.7})
    // Pieniądze da dopiero kram, więc tu widać wartość, a nie zarobek
    floats.add(x, h + 1, y, tr('{co}, warte {cena:zl}', {co: tr(name), cena: price}), 'krzyk', {size: 0.8, life: 1.8, rise: 1.1})
    // Żart tylko przy pierwszej sztuce: za dziesiątym razem przestaje bawić
    if ((bag().pocket[spot.find] ?? 0) <= 1) toast(joke, 'dobrze')
  }

  // --- Co jest w pobliżu ---

  #arm = (): number =>
    FIND_REACH * (ui.me?.gear === 'traktorek' ? 1.8 : 1) * (ui.me ? traitOf(ui.me.items, ui.me.buffs, 'rece', serverNow()) : 1)

  #ammo(): boolean {
    const time = serverNow()
    const {season} = yearAt(time)
    return jest('dyngus', time) || snowyIn(this.#biome(), time) || season === 'lato' || season === 'jesien'
  }

  #biome = (): BiomeId => world.biome(Math.floor(this.#self.x), Math.floor(this.#self.y))

  #fits(id: GearId): boolean {
    if (!GEARS[id].snow) return true
    const water = isWater(world.kind(Math.floor(this.#self.x), Math.floor(this.#self.y)))
    return (water ? frozenIn : snowyIn)(this.#biome(), serverNow())
  }

  #other(x: number, y: number, reach: number): Walker | null {
    let best: Walker | null = null
    let near = reach
    for (const w of world.players.values()) {
      if (w.info.id === ui.me?.id || w.info.riding !== null) continue
      const far = Math.hypot(w.x - x, w.y - y)
      if (far >= near) continue
      near = far
      best = w
    }
    return best
  }

  #where(id: number): (() => {x: number; y: number}) | null {
    if (id === ui.me?.id) return () => this.#self
    const w = world.players.get(id)
    return w ? () => w : null
  }

  /** Zdjęcie robi się temu, co widać, a nie temu, co stoi za plecami */
  #visible(at: {x: number; y: number}): boolean {
    const spot = new Vector3(at.x, world.ground(at.x, at.y) + 0.3, at.y).project(this.#view.stage.camera)
    return spot.z < 1 && Math.abs(spot.x) < 0.97 && Math.abs(spot.y) < 0.97
  }

  /** Wszystko w zasięgu obiektywu */
  #scene(): PhotoScene {
    const {x, y} = this.#self
    const near = (p: {x: number; y: number}): boolean => Math.hypot(p.x + 0.5 - x, p.y + 0.5 - y) <= PHOTO_RANGE
    const trains: PhotoScene['trains'][number][] = []
    for (const t of world.moving.values()) {
      const spot = this.#view.trains.spot(t.id)
      const info = world.trains.get(t.id)
      if (spot && info && near(spot) && this.#visible(spot)) trains.push({x: spot.x, y: spot.y, v: t.motion.v, cars: info.cars})
    }
    const buildings = new Set<string>()
    for (const b of world.buildings.values()) if (gotowy(b) && near(b)) buildings.add(czynny(b).id)
    let station = 0
    for (const s of world.stations.values()) if (near(s)) station = Math.max(station, s.level)
    let crossing = false
    for (const c of world.crossings.values()) crossing ||= c.category !== 'W' && near(c)
    const stuck = [...world.obstacles.values()].filter(near)
    return {
      view: world,
      trains,
      buildings,
      station,
      crossing,
      driver: stuck.some(o => o.kind === 'auto'),
      cow: stuck.some(o => o.kind === 'krowa'),
      event: party.event
    }
  }

  /** Czego z tego, co widać, jeszcze nie ma w albumie */
  #seen(): StampId[] {
    if (!ui.me || ui.phase !== 'gra') return []
    const {x, y} = this.#self
    const time = serverNow()
    const have = new Set<StampId>(bag().album)
    const animals = this.#view.wildlife
      .near(x, y, PHOTO_RANGE - 3)
      .filter(a => this.#visible(a))
      .map(a => a.kind)
      .filter(
        (k): k is (typeof ANIMAL_STAMPS)[number] =>
          isAnimal(k as StampId) && couldLive(k as (typeof ANIMAL_STAMPS)[number], world, x, y, time)
      )
    // Sensacja zaraz zniknie, a jeż poczeka
    return [...new Set<StampId>([...animals, ...stampsHere(this.#scene(), x, y, time)])]
      .filter(id => !have.has(id))
      .toSorted((a, b) => Number(sensacja(b)) - Number(sensacja(a)))
  }

  // --- Tło ---

  /** Kołowrotek terkocze tym szybciej, im mocniej napięta żyłka */
  #hum(): void {
    const pull = party.rod?.pull?.now
    if (pull && !this.#reel) this.#reel = audio.loop('kolowrotek', {volume: 0.5})
    if (!pull && this.#reel) {
      this.#reel.stop(120)
      this.#reel = null
    }
    if (pull) this.#reel?.set({rate: 0.7 + pull.tension * 0.8, volume: 0.25 + pull.tension * 0.45})
  }

  /** Co jakiś czas odzywa się któreś zwierzę z okolicy, więc wiadomo, gdzie iść z aparatem */
  #voices(now: number): void {
    this.#voiceAt = now + 5000 + Math.random() * 9000
    const heard = this.#view.wildlife.near(this.#self.x, this.#self.y, 16).filter(a => a.kind in VOICES)
    const one = heard[Math.floor(Math.random() * heard.length)]
    if (one) audio.at(VOICES[one.kind]!, one.x, one.y, {volume: 0.6})
  }

  /** Podpowiedź do wyścigu: czy właśnie biegniemy */
  get racing(): boolean {
    return myRace() !== null
  }
}
