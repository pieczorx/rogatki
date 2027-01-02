import {gotowy} from '../../shared/budowy.ts'
import {autoType} from '../../shared/catalog/auta.ts'
import {buildingType} from '../../shared/catalog/buildings.ts'
import {ITEMS} from '../../shared/catalog/rzeczy.ts'
import type {Point} from '../../shared/geo.ts'
import {tr} from '../../shared/i18n/tlumacz.ts'
import {CAN_FILLS, DOOR, farFrom, fillCost, FUELS, HOSE, marginFor} from '../../shared/jazda.ts'
import {cenaLadowania} from '../../shared/ladowanie.ts'
import type {Action, BuildingInfo, Effect} from '../../shared/protocol.ts'
import {theftBan} from '../../shared/skutki-budynkow.ts'
import {audio, type LoopHandle, type SoundName} from '../audio/audio.ts'
import {pad} from '../input/pad.ts'
import type {Frame} from '../render/diorama.ts'
import {czekaKtosInny, ktoStoi, mojaKolej, toLadowarka, wBaku} from '../ladowanie.ts'
import {act, acted, openPanel, type Prompt, ui, wheel} from '../state.ts'
import {zl} from '../ui/slowa.ts'
import {tankowanie} from './tankowanie.ts'
import {zabierze} from './podwozka.ts'
import {type ParkedAuto, world} from '../world.ts'
import {ukradnij} from '../ui/garaz.ts'
import type {Cecha, Miejsce, NowaCecha} from './cecha.ts'
import {Kierowca} from './kierowca.ts'
import {Motorki} from './motorki.ts'
import {Silniki} from './silniki.ts'

let verdicts = 0
/** Z tylu pól widać, że ładowarka jest zajęta, i można stanąć w kolejce */
const PO_KOLEJCE = 4
/** Ładowanie trwa godzinami, więc słychać tylko jego początek */
const BUCZY_MS = 3500

type Dodaj = (id: string, icon: string, text: string, run: () => void) => void

const SOUNDS: Partial<Record<Action['t'], SoundName>> = {
  'kup-auto': 'zakup',
  'sprzedaj-auto': 'kasa',
  laweta: 'drzwi-auta',
  ukradnij: 'drzwi-auta'
}

/** Auta na mapie i jazda nimi, tankowanie, policja */
class Auta implements Cecha {
  readonly #place: Miejsce
  readonly #driver: Kierowca
  readonly #engines = new Silniki()
  readonly #motorki = new Motorki()
  /** Za ile sekund następny kłąb pary spod rozbitych masek */
  #para = 0
  #squealAt = 0
  #ocieraAt = 0
  #bangAt = 0
  /** Kiedy ostatnio ktoś mnie gonił; mandat bez pościgu to fotoradar */
  #chasedAt = 0
  /** W czym siedziałem klatkę temu i czy silnik jeszcze pracował */
  #seat: number | null = null
  #runs = true
  #pump: {stand: number; loop: LoopHandle} | null = null
  /** O czym mówi kartka o ładowaniu; do `wheel` trafia dopiero, gdy się zmieni */
  #karta: typeof wheel.prad = null

  constructor(place: Miejsce) {
    this.#place = place
    this.#driver = new Kierowca(place.view, place.self)
    acted(a => {
      const name = SOUNDS[a.t]
      if (name) audio.play(name, {volume: 0.8})
    })
  }

  move = (dt: number, move: Parameters<NonNullable<Cecha['move']>>[1], turned: number): boolean => {
    const taken = this.#driver.move(dt, move, turned)
    if (taken) this.#feel()
    return taken
  }

  seat = (): ReturnType<Kierowca['seat']> => this.#driver.seat()

  // --- Podpowiedzi ---

  /** Budynki w zasięgu ręki; przegląda się je tylko wtedy, gdy odświeżają się podpowiedzi */
  #near(reach: number, ok: (b: BuildingInfo) => boolean, {x, y}: Point = this.#place.self): BuildingInfo | null {
    let best: BuildingInfo | null = null
    let near = reach
    for (const b of world.buildings.values()) {
      if (Math.abs(b.x - x) > 12 || Math.abs(b.y - y) > 12 || !gotowy(b) || !ok(b)) continue
      const far = farFrom(buildingType(b.type), b, x, y)
      if (far > near) continue
      near = far
      best = b
    }
    return best
  }

  offers = (): Prompt[] => {
    const {me} = ui
    this.#karta = null
    const out = this.#offers(me)
    const [jest, ma] = [wheel.prad, this.#karta as typeof wheel.prad]
    if (jest?.auto !== ma?.auto || jest?.stand !== ma?.stand) wheel.prad = ma
    return out
  }

  /** Mój elektryk przy ładowarce: kabel albo kolejka. True, gdy jest o czym mówić, a wtedy pokazuje to też kartka. */
  #prad(a: ParkedAuto, add: Dodaj): boolean {
    const {id, lad} = a.info
    if (lad) {
      this.#karta = {auto: id, stand: lad.stand}
      add('odlacz', 'zamknij', tr('Odłącz'), () => void this.#kabel(lad.stand, id, false))
      return true
    }
    if (wBaku(a.info) >= 0.98) return false
    const blisko = this.#near(HOSE, toLadowarka, a)
    const b = blisko ?? this.#near(PO_KOLEJCE, one => toLadowarka(one) && (ktoStoi(one) !== null || mojaKolej(one) > 0), a)
    if (!b) return false
    this.#karta = {auto: id, stand: b.id}
    const kolejka = (stan: boolean) => (): void => void act({t: 'kolejka', stand: b.id, auto: id, stan})
    if (mojaKolej(b)) add('z-kolejki', 'zamknij', tr('Wyjdź z kolejki'), kolejka(false))
    else if (ktoStoi(b) || czekaKtosInny(b)) add('do-kolejki', 'zegar', tr('Stań w kolejce'), kolejka(true))
    else {
      const cena = zl(cenaLadowania(autoType(a.info.type), a.info.fuel, marginFor(b, ui.me!.id)))
      add('tankuj', 'trakcja', `${tr(FUELS.prad.verb)}: ${cena}`, () => void this.#kabel(b.id, id, true))
    }
    return true
  }

  async #kabel(stand: number, auto: number, wpina: boolean): Promise<void> {
    if (!(await act({t: 'tankuj', stand, auto}))) return
    if (!wpina) return audio.play('ui-zamknij', {volume: 0.5})
    const b = world.buildings.get(stand)
    if (!b) return
    const loop = audio.loop('ladowanie', {volume: 0.6, x: b.x + 0.5, y: b.y + 0.5})
    setTimeout(() => loop.stop(600), BUCZY_MS)
  }

  #offers(me: typeof ui.me): Prompt[] {
    if (!me || me.riding !== null || (me.statek !== null && !me.na) || ui.tool) return []
    return me.auto === null ? this.#onFoot() : this.#inCar()
  }

  #inCar(): Prompt[] {
    const out: Prompt[] = []
    const add: Dodaj = (id, icon, text, run) => void out.push({id, icon, text, run})
    const a = this.#driver.auto
    if (!a || !wheel.auto) return out
    const slow = Math.abs(a.v) < 0.4
    if (this.#driver.drives) {
      const type = autoType(a.info.type)
      const {fuel} = wheel.auto
      const fuels = FUELS[type.fuel]
      const naPrad = type.fuel === 'prad'
      const stand = slow && !naPrad ? this.#near(HOSE, b => buildingType(b.type).fuel === type.fuel) : null
      const przyLadowarce = naPrad && slow && a.info.owner === ui.me!.id && this.#prad(a, add)
      if (wheel.pump !== null) add('tankuj', 'gotowe', tr('Wystarczy'), () => void this.#fill(wheel.pump!))
      else if (stand && fuel < 0.98)
        tankowanie(
          add,
          stand,
          fuel,
          part => fillCost(type, part),
          fuels.verb,
          () => void this.#fill(stand.id)
        )
      else if (!przyLadowarce && slow && fuel <= 1 - CAN_FILLS && fuel < 0.2 && ui.me!.items[fuels.can])
        add('tankuj', 'plus', tr('Dolej: {co}', {co: tr(ITEMS.get(fuels.can)!.name)}), () => void act({t: 'uzyj', item: fuels.can}))
      if (slow && fuel === 0 && !przyLadowarce)
        add('auto-laweta', 'laweta', tr('Wezwij lawetę'), () => void act({t: 'laweta', auto: a.info.id}))
    }
    if (slow && wheel.pump === null)
      add(
        'auto-wysiadz',
        'wysiadz',
        a.info.prom ? tr('Wysiądź na pokład') : tr('Wysiądź', undefined, 'z auta'),
        () => void act({t: 'wysiadz-auto'})
      )
    return out
  }

  #closest(): ParkedAuto | null {
    const {x, y} = this.#place.self
    let best: ParkedAuto | null = null
    let near = DOOR
    for (const a of world.autos.values()) {
      const far = Math.hypot(a.x - x, a.y - y)
      if (far >= near || a.info.driver?.kind === 'policja' || a.info.driver?.kind === 'kurier') continue
      near = far
      best = a
    }
    return best
  }

  #onFoot(): Prompt[] {
    const out: Prompt[] = []
    const add: Dodaj = (id, icon, text, run) => void out.push({id, icon, text, run})
    const me = ui.me!
    const a = this.#closest()
    if (a) {
      const {id, owner, ownerName, driver, fuel} = a.info
      const type = autoType(a.info.type)
      const get = (): void => void act({t: 'wsiadz-auto', auto: id})
      if (owner === me.id && !driver) {
        add(`auto${id}`, 'auto', tr('Wsiądź: {co}', {co: tr(type.name)}, 'do auta'), get)
        const {can} = FUELS[type.fuel]
        if (type.fuel === 'prad' && this.#prad(a, add)) void 0
        else if (fuel < 0.2 && me.items[can])
          add('tankuj', 'plus', tr('Dolej: {co}', {co: tr(ITEMS.get(can)!.name)}), () => void act({t: 'uzyj', item: can}))
        add('autopanel', 'narzedzia', tr(type.name), () => openPanel({kind: 'auto', id}))
      } else if (driver?.kind === 'gracz') {
        // Nieznajomy nikogo nie zabierze, więc zamiast odmowy stoi tu przycisk z `telefon.ts`: dodaj do znajomych
        if (Math.abs(a.v) < 1 && zabierze(a.info, me.id))
          add(`auto${id}`, 'wsiadz', tr('Zabierz się: {kto}', {kto: world.players.get(driver.id)?.info.name ?? ownerName}), get)
      } else if (!driver && me.statek === null && wheel.pick === null && !theftBan(a.x, a.y, world.buildings.values()))
        add(`kradziez${id}`, 'klodka', tr('Ukradnij auto: {kto}', {kto: ownerName}), () => void ukradnij(id))
    }
    return out
  }

  async #fill(stand: number): Promise<void> {
    const stop = wheel.pump !== null
    if (!(await act({t: 'tankuj', stand}))) return
    wheel.pump = stop ? null : stand
  }

  select = (at: Point): boolean => {
    let best: ParkedAuto | null = null
    let near = 0.5
    for (const a of world.autos.values()) {
      const far = Math.hypot(a.x - at.x, a.y - at.y)
      if (far >= near || !a.info.owner) continue
      near = far
      best = a
    }
    if (!best || best.info.id === ui.me?.auto) return false
    openPanel({kind: 'auto', id: best.info.id})
    return true
  }

  // --- Klatka ---

  /** To, co kierowca czuje: pisk, dym i uderzenie */
  #feel(): void {
    const {hit, skid, brzeg} = this.#driver.last
    const a = this.#driver.auto
    if (!a) return
    const now = performance.now()
    const {puffs, stage, flota} = this.#place.view
    const h = flota.heightOf(a.info.id)
    if (skid) {
      for (const m of [-0.1, 0.1])
        puffs.add(a.x - Math.cos(a.angle) * 0.2 - Math.sin(a.angle) * m, h + 0.04, a.y - Math.sin(a.angle) * 0.2 + Math.cos(a.angle) * m, {
          color: '#e9e9ee',
          size: 0.08,
          grow: 2.2,
          life: 0.6,
          vy: 0.25
        })
      if (now > this.#squealAt) {
        this.#squealAt = now + 900
        audio.at('poslizg', a.x, a.y, {volume: 0.45})
      }
    }
    // Krawędź jezdni czuć w rękach, zanim ją widać: koła szorują o krawężnik, a spod nich leci kurz
    if (brzeg > 0.15 && !skid && now > this.#ocieraAt) {
      this.#ocieraAt = now + 70
      pad.wibruj(brzeg * 0.25, brzeg * 0.5, 70)
      puffs.add(a.x - Math.cos(a.angle) * 0.15, h + 0.03, a.y - Math.sin(a.angle) * 0.15, {
        color: '#cfc6b4',
        size: 0.05,
        grow: 1.8,
        life: 0.4,
        vy: 0.3
      })
      if (brzeg > 0.5 && now > this.#squealAt) {
        this.#squealAt = now + 700
        audio.at('poslizg', a.x, a.y, {volume: 0.22})
      }
    }
    if (hit < 1 || now < this.#bangAt) return
    this.#bangAt = now + 350
    const force = Math.min(1, hit / 7)
    audio.at('bum', a.x, a.y, {volume: 0.2 + force * 0.5})
    stage.shake(0.15 + force * 0.7)
    pad.wibruj(0.3 + force * 0.7, 0.4, 90 + force * 160)
    puffs.burst(
      a.x + Math.cos(a.angle) * 0.25,
      h + 0.15,
      a.y + Math.sin(a.angle) * 0.25,
      4 + Math.round(force * 8),
      1.4,
      ['#ffe27a', '#d6d9df'],
      {
        size: 0.06,
        grow: 0.6,
        vy: 1.2,
        fall: 5,
        life: 0.5
      }
    )
  }

  update = (f: Frame): void => {
    this.#place.view.flota.self = this.#place.self
    const seat = ui.me?.auto ?? null
    if (seat !== this.#seat) {
      this.#seat = seat
      this.#runs = true
      audio.play('drzwi-auta', {volume: 0.7})
    }
    const runs = wheel.auto?.fuel !== 0
    if (this.#runs && !runs) audio.play('zgasl', {volume: 0.8})
    this.#runs = runs
    this.#engines.update(f.x, f.y, seat)
    this.#motorki.update(f.dt, f.x, f.y, this.#place.self)
    this.#pumping()
    this.#dymi(f.dt)
    if (wheel.pick !== null && ui.me?.auto != null) wheel.pick = null
    let near: number | null = null
    if (ui.me?.wanted) {
      this.#chasedAt = performance.now()
      const {x, y} = this.#place.self
      for (const a of world.autos.values()) if (a.info.siren) near = Math.min(near ?? Infinity, Math.hypot(a.x - x, a.y - y))
      if (near !== null) near = Math.round(near)
    }
    if (wheel.near !== near) wheel.near = near
  }

  /** Staranowany radiowóz: spod maski leci para, dopóki nie ruszy */
  #dymi(dt: number): void {
    this.#para -= dt
    if (this.#para > 0) return
    this.#para = 0.12
    const {puffs, flota} = this.#place.view
    for (const a of world.autos.values()) {
      // Dymi też auto po gradzie albo tornadzie, ale okopcone już nie: z niego wszystko, co mogło, wyleciało
      if (!a.info.rozbity && (!a.info.szkoda || a.info.szkoda.przez === 'teslunia')) continue
      const h = flota.heightOf(a.info.id) + 0.18
      puffs.add(a.x + Math.cos(a.angle) * 0.24, h, a.y + Math.sin(a.angle) * 0.24, {
        color: Math.random() < 0.3 ? '#9aa1ab' : '#eef1f5',
        size: 0.09,
        grow: 1.9,
        life: 1.3,
        vy: 0.7
      })
    }
  }

  /** Dystrybutor szumi, dopóki serwer dolewa. Wąż, własny i cudzy, wiesza flota. */
  #pumping(): void {
    const a = this.#driver.auto
    const stand = wheel.pump === null ? undefined : world.buildings.get(wheel.pump)
    if (wheel.pump !== null && (!a || !stand || a.info.fuel >= 1 || Math.abs(a.v) > 0.3)) wheel.pump = null
    if (wheel.pump === null) {
      if (!this.#pump) return
      this.#pump.loop.stop(250)
      this.#pump = null
      audio.play('ui-zamknij', {volume: 0.5})
      return
    }
    if (this.#pump) return
    const {size} = buildingType(stand!.type)
    const [x, y] = [stand!.x + size / 2, stand!.y + size / 2]
    this.#pump = {stand: stand!.id, loop: audio.loop('tankowanie', {volume: 0.6, x, y})}
  }

  effect = (e: Effect): void => {
    const {puffs, floats, stage, flota} = this.#place.view
    const me = ui.me?.id
    if (e.t === 'krzyk') {
      const w = world.players.get(e.player)
      if (w?.info.auto != null) audio.at('klakson', w.x, w.y)
    } else if (e.t === 'chlup') {
      audio.at('plusk', e.x, e.y)
      puffs.burst(e.x, 0, e.y, 26, 1.9, ['#ffffff', '#bfe6f5', '#7cc4e0'], {size: 0.13, grow: 0.9, vy: 3.4, fall: 8, life: 1})
      if (Math.hypot(e.x - this.#place.self.x, e.y - this.#place.self.y) < 3) stage.shake(0.6)
    } else if (e.t === 'stluczka') {
      const force = Math.min(1, e.v / 7)
      // Własne uderzenie kierowca poczuł od razu, bez czekania na serwer
      if (e.player === me && performance.now() < this.#bangAt + 400) return
      audio.at('bum', e.x, e.y, {volume: 0.2 + force * 0.5})
      puffs.burst(e.x, world.ground(e.x, e.y) + 0.15, e.y, 4 + Math.round(force * 8), 1.4, ['#ffe27a', '#d6d9df'], {
        size: 0.06,
        grow: 0.6,
        vy: 1.2,
        fall: 5,
        life: 0.5
      })
      if (e.player === me) stage.shake(0.15 + force * 0.6)
    } else if (e.t === 'rozjechany') {
      const a = this.#driver.auto
      if (a && Math.hypot(a.x - e.x, a.y - e.y) < 1.5) stage.shake(0.8)
    } else if (e.t === 'mandat') {
      const h = world.ground(e.x, e.y) + 0.9
      if (e.escaped) {
        floats.add(e.x, h, e.y, tr('I TYLE GO WIDZIELI'), 'krzyk', {life: 3, rise: 0.6})
        // Radiowozy zostają z tyłu w kłębach pary spod maski
        for (const a of world.autos.values())
          if (a.info.driver?.kind === 'policja')
            puffs.burst(a.x, flota.heightOf(a.info.id) + 0.2, a.y, 14, 0.5, ['#ffffff', '#d9dde4'], {
              size: 0.14,
              grow: 1.6,
              vy: 0.9,
              life: 1.8
            })
      } else if (e.amount) floats.add(e.x, h, e.y, `-${zl(e.amount)}`, 'strata', {life: 2.6, rise: 1.4})
      if (e.player !== me) return
      const radar = !e.escaped && performance.now() - this.#chasedAt > 2500
      wheel.verdict = {id: ++verdicts, amount: e.amount, crime: e.crime, escaped: e.escaped, radar}
      if (radar) audio.play('aparat')
      else audio.play(e.escaped ? 'oklaski' : 'mandat', {volume: 0.8})
      pad.wzor(e.escaped ? 'wygrana' : 'blad')
      const {id} = wheel.verdict
      setTimeout(() => {
        if (wheel.verdict?.id === id) wheel.verdict = null
      }, 5500)
    }
  }
}

export const auta: NowaCecha = place => new Auta(place)
