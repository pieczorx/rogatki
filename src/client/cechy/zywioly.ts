import {autoType} from '../../shared/catalog/auta.ts'
import {buildingType} from '../../shared/catalog/buildings.ts'
import type {Point} from '../../shared/geo.ts'
import {say, tr} from '../../shared/i18n/tlumacz.ts'
import type {Effect} from '../../shared/protocol.ts'
import {fazaOgnia, KRATER_ZASIEG, type MojaSzkoda, ochronaNad, type ZywiolId, type ZywiolTeraz, zywiolOf} from '../../shared/zywioly.ts'
import {audio, type LoopHandle, type LoopName} from '../audio/audio.ts'
import type {Frame} from '../render/diorama.ts'
import {Dymek} from '../render/dymek.ts'
import {budynekNa, dach} from '../render/zywioly/kopie.ts'
import {Ogien, silaPozaru} from '../render/zywioly/ogien.ts'
import {Lawina, Powodz} from '../render/zywioly/poziemi.ts'
import {Slady} from '../render/zywioly/slady.ts'
import {Tornado} from '../render/zywioly/tornado.ts'
import {Grad, Meteoryt, Pioruny, silaZjawiska} from '../render/zywioly/zniebem.ts'
import {act, type Prompt, serverNow, ui} from '../state.ts'
import {zl} from '../ui/slowa.ts'
import {world} from '../world.ts'
import {niebo, srodekZywiolu} from '../zywioly.ts'
import type {Cecha, Miejsce, NowaCecha} from './cecha.ts'

/** Dalej zjawiska nie widać, choć słychać je jeszcze trochę */
const WIDAC = 70
const SLYCHAC = 45
const ZASIEG_NAPRAWY = 3

/** Co mówią ci, którzy akurat przechodzą. Nikomu nic się nie dzieje, więc mają czas na uwagi. */
const KOMENTARZE: Record<ZywiolId | 'teslunia', readonly string[]> = {
  pozar: [
    tr('Mówiłam, że kaloryfer to nie grill.'),
    tr('Ktoś ma kiełbaski? Tak tylko pytam.'),
    tr('Strażacy! Trzeci dzwonek i jesteście!'),
    tr('Ja tylko wyszedłem po bułki.')
  ],
  tornado: [
    tr('To nie mój kapelusz! Mój leci wyżej.'),
    tr('Krowa leci. Mleko będzie spienione.'),
    tr('Przystanek odjechał przed autobusem.'),
    tr('Babciu, puść to pranie!')
  ],
  piorun: [
    tr('Zdjęłam antenę z głowy. Na wszelki wypadek.'),
    tr('Liczę do trzech i jestem w domu.'),
    tr('Ktoś na górze szuka włącznika.'),
    tr('Telefon naładowany, ale już go nie odbiorę.')
  ],
  grad: [
    tr('Mój parasol to teraz durszlak.'),
    tr('Kto zamawiał kostki lodu?'),
    tr('Auał! I jeszcze raz auał!'),
    tr('Babcia mówiła: noś garnek na głowie.')
  ],
  powodz: [
    tr('Kaloszy nie mam, ale mam wannę.'),
    tr('Rzeka przyszła do nas. Gościnnie.'),
    tr('Kaczka wyprzedziła mnie z prawej.'),
    tr('W piwnicy mam teraz basen. Kryty.')
  ],
  lawina: [
    tr('Kto kichnął? No kto kichnął?'),
    tr('Bałwan jedzie i nawet nie hamuje.'),
    tr('Zamówiłem trochę śniegu. Trochę!'),
    tr('Narty mam, góra sama przyszła.')
  ],
  meteoryt: [
    tr('Szybko, życzenie! Niech nie trafi w mój dom.'),
    tr('Spadająca gwiazda nie miała w planie spadać tutaj.'),
    tr('Kosmici znowu źle zaparkowali.'),
    tr('Ładne. A można trochę dalej?')
  ],
  teslunia: [
    tr('Mówili, że ma szybkie ładowanie. Ale żeby aż tak?'),
    tr('Aktualizacja się nie udała.'),
    tr('Już zgasła! A nie, jednak nie.'),
    tr('Ma tryb kominka. W standardzie.')
  ]
}

const SZUM: Partial<Record<ZywiolId, [LoopName, number, number]>> = {
  tornado: ['zamiec', 1, 0.85],
  grad: ['deszcz', 0.9, 1.5],
  powodz: ['woda', 1, 0.8],
  // Pomruk spod ziemi, a nie wiatr: lawinę najpierw się czuje, a dopiero potem widać
  lawina: ['wulkan', 1, 0.8],
  piorun: ['wiatr', 0.7, 1]
}

/** Groźna pogoda na ekranie: od dzwonu na alarm, przez lej z krową, po plandekę na dachu */
class Zywioly implements Cecha {
  readonly #m: Miejsce
  readonly #ogien: Ogien
  readonly #slady: Slady
  readonly #pioruny: Pioruny
  // Te rzeczy trafiają się raz na kilkanaście godzin, więc powstają dopiero, gdy są potrzebne
  #tornado: Tornado | null = null
  #grad: Grad | null = null
  #powodz: Powodz | null = null
  #lawina: Lawina | null = null
  #meteoryt: Meteoryt | null = null
  #petle = new Map<string, LoopHandle>()
  #zapowiedziany = 0
  #krzyk = 0
  readonly #dymki: {dymek: Dymek; key: number; text: string; until: number}[] = []
  #gada = 0
  #ostatni = ''

  constructor(m: Miejsce) {
    this.#m = m
    const {puffs} = m.view
    this.#ogien = new Ogien(m.scene, puffs)
    this.#slady = new Slady(m.scene, puffs)
    this.#pioruny = new Pioruny(m.scene, puffs)
  }

  offers = (): Prompt[] => {
    const {me} = ui
    if (!me || ui.tool || me.auto !== null || me.riding !== null) return []
    const {x, y} = this.#m.self
    const out: Prompt[] = []
    const krater = niebo.stan.kratery.find(k => k.kamien && Math.hypot(k.x - x, k.y - y) < KRATER_ZASIEG)
    if (krater)
      out.push({
        id: `kamien${krater.id}`,
        icon: 'kometa',
        text: tr('Weź kamień z kosmosu'),
        run: () => void act({t: 'kamien-z-nieba', id: krater.id})
      })
    const szkoda = this.#mojaObok(x, y)
    if (szkoda)
      out.push({
        id: `napraw${szkoda.id}-${szkoda.co}`,
        icon: 'narzedzia',
        text: tr('Napraw: {co}, {ile}', {co: nazwaSzkody(szkoda), ile: zl(szkoda.koszt)}),
        run: () => void act({t: 'napraw-szkode', co: szkoda.co, id: szkoda.id})
      })
    return out
  }

  #mojaObok(x: number, y: number): MojaSzkoda | undefined {
    let [best, near] = [undefined as MojaSzkoda | undefined, Infinity]
    for (const one of ui.me?.szkody ?? []) {
      const size = one.co === 'budynek' ? buildingType(one.type!).size / 2 : 0
      const far = Math.hypot(one.x - x, one.y - y) - size
      if (far < ZASIEG_NAPRAWY && far < near) [best, near] = [one, far]
    }
    return best
  }

  effect = (e: Effect): void => {
    const {puffs, stage, people} = this.#m.view
    const {self} = this.#m
    if (e.t === 'naprawione') {
      const h = world.ground(e.x, e.y)
      puffs.burst(e.x, h + 0.6, e.y, 16, 1.4, ['#ffd92e', '#fff4c2', '#8fe0a8'], {size: 0.1, grow: 0.7, vy: 2.4, fall: 4, life: 0.9})
      audio.at('mlotek', e.x, e.y)
      audio.at('mlotek', e.x, e.y, {delay: 260, rate: 1.1})
      return
    }
    if (e.t !== 'cios') return
    const far = Math.hypot(e.x - self.x, e.y - self.y)
    const dom = e.w === 'budynek' ? world.buildings.get(e.id) : undefined
    const h = dom ? dach(dom).y : world.ground(e.x, e.y) + (e.w === 'semafor' ? 0.9 : e.w === 'siec' ? 0.6 : 0.2)
    people.crowd.react('krzyk', e.x, e.y)
    if (e.co === 'piorun') {
      if (e.tarcza) this.#pioruny.uderz(e.tarcza.x, world.ground(e.tarcza.x, e.tarcza.y) + 1.5, e.tarcza.y, true)
      else this.#pioruny.uderz(e.x, h, e.y, false)
      if (far < 20) stage.shake(0.5)
    } else if (e.co === 'meteoryt') {
      audio.at(e.w === 'pole' ? 'czolowka' : 'burzenie', e.x, e.y, {rate: 0.6})
      if (e.w === 'pole') {
        this.#meteoryt ??= new Meteoryt(this.#m.scene, puffs)
        this.#meteoryt.lup(e)
      } else if (!e.tarcza)
        puffs.burst(e.x, h, e.y, 24, 2.4, ['#b8452f', '#7a3b35', '#d9cbb5'], {size: 0.14, grow: 0.9, vy: 3.4, fall: 9, life: 1.2})
      if (far < 30) stage.shake(e.w === 'pole' ? 1 : 0.6)
    } else if (e.co === 'tornado' && !e.tarcza) {
      // Dachówki, deski i jedna firanka
      puffs.burst(e.x, h, e.y, 30, 3.2, ['#b8452f', '#a8753f', '#7a3b35', '#fff4dc'], {size: 0.13, grow: 0.9, vy: 3.8, fall: 5, life: 1.6})
      audio.at('burzenie', e.x, e.y, {volume: 0.8})
      if (far < 16) stage.shake(0.6)
    } else if (e.co === 'grad') {
      puffs.burst(e.x, h, e.y, 14, 1.6, ['#eaf6fb', '#bfe6f5', '#ffffff'], {size: 0.06, grow: 0.7, vy: 2.2, fall: 8, life: 0.7})
      audio.at('szczatki', e.x, e.y, {rate: 1.3, volume: 0.6})
    } else if (e.co === 'powodz') {
      puffs.burst(e.x, world.ground(e.x, e.y) + 0.2, e.y, 18, 1.4, ['#ffffff', '#bfe6f5', '#7cc4e0'], {
        size: 0.12,
        grow: 1,
        vy: 2.6,
        fall: 7,
        life: 0.9
      })
      audio.at('plusk', e.x, e.y, {rate: 0.7})
    } else if (e.co === 'lawina') {
      audio.at('sniezka', e.x, e.y, {rate: 0.5, volume: 1})
      if (far < 20) stage.shake(0.5)
    }
  }

  update = (f: Frame): void => {
    const {stan} = niebo
    const time = serverNow()
    const g: Frame = {...f, time}
    const z = stan.teraz
    const at = z ? srodekZywiolu(z, time) : null
    const trwa = z !== null && time >= z.start && time < z.koniec
    const far = at ? Math.hypot(at.x - f.x, at.y - f.y) : Infinity
    this.#alarm(z, time)
    this.#ogien.zacznij(g)
    let tornado: Point | null = null
    if (z && at && trwa && far < WIDAC) tornado = this.#rysuj(g, z, at)
    else this.#schowaj()
    this.#pioruny.update(g, trwa && z?.co === 'piorun' && far < WIDAC ? z : null, zywiolOf('piorun').r)
    const pali = this.#teslunie(g, time)
    this.#ogien.koniec()
    this.#slady.update(g, stan, tornado)
    this.#szum(z && trwa ? z.co : null, at, far)
    const ogien = trwa && z ? {...at!, co: z.co} : pali
    this.#uciekaj(f, ogien)
    this.#gadaj(f.now, ogien && Math.hypot(ogien.x - this.#m.self.x, ogien.y - this.#m.self.y) < 18 ? ogien : null)
  }

  /** Oddaje miejsce tornada na ekranie, bo za nim patrzą wentylatory */
  #rysuj(f: Frame, z: ZywiolTeraz, at: Point): Point | null {
    const {scene, view} = this.#m
    const {ms, r} = zywiolOf(z.co)
    const s = (f.time - z.start) / 1000
    const sila = silaZjawiska(s, z.koniec - z.start)
    switch (z.co) {
      case 'tornado':
        this.#tornado ??= new Tornado(scene, view.puffs)
        if (Math.hypot(at.x - this.#m.self.x, at.y - this.#m.self.y) < 9) view.stage.shake(0.12 * sila)
        return this.#tornado.update(f, at, sila)
      case 'pozar': {
        const b = budynekNa(z.x, z.y)
        if (!b) break
        const tarcza = ochronaNad(z, z.x, z.y)
        this.#ogien.dom(f, b, silaPozaru(s, ms, !!tarcza))
        if (!tarcza || s < 5 || s > 36) break
        const {x, y, z: zz} = dach(b)
        this.#ogien.leje(f, b.id, x, y, zz, tarcza.type === 'hydrant' ? tarcza : null)
        break
      }
      case 'grad':
        this.#grad ??= new Grad(scene, view.puffs)
        this.#grad.update(f, z, r, sila)
        break
      case 'powodz':
        this.#powodz ??= new Powodz(scene, view.puffs)
        this.#powodz.update(f, z, r, silaZjawiska(s, ms, ms / 4000, ms / 4000))
        break
      case 'lawina':
        this.#lawina ??= new Lawina(scene, view.puffs)
        this.#lawina.update(f, z, ms)
        if (s < 9.5) view.stage.shake(0.1)
        break
      case 'meteoryt':
        this.#meteoryt ??= new Meteoryt(scene, view.puffs)
        this.#meteoryt.update(f, z)
        break
      case 'piorun':
        break
    }
    return null
  }

  #schowaj(): void {
    this.#tornado?.schowaj()
    this.#grad?.schowaj()
    this.#powodz?.schowaj()
    this.#lawina?.schowaj()
    this.#meteoryt?.schowaj()
  }

  /** Wszystkie płonące auta; oddaje najbliższe, bo o nim będą mówić przechodnie */
  #teslunie(f: Frame, time: number): (Point & {co: 'teslunia'}) | null {
    let best: (Point & {co: 'teslunia'}) | null = null
    let near = 30
    const {self, view} = this.#m
    const widac = (x: number, y: number): boolean => {
      const far = Math.hypot(x - self.x, y - self.y)
      if (far < near) [best, near] = [{x, y, co: 'teslunia'}, far]
      return Math.hypot(x - f.x, y - f.y) < WIDAC
    }
    for (const a of world.autos.values()) {
      if (!a.info.plonie || !widac(a.x, a.y)) continue
      const faza = fazaOgnia(a.info.plonie, time)
      if (faza !== 'koniec')
        this.#ogien.auto(
          f,
          a.info.id,
          {x: a.x, y: a.y, h: view.flota.heightOf(a.info.id), kat: a.angle},
          faza,
          a.info.plonie.pomoc !== undefined
        )
    }
    const mieszkancow = new Set<number>()
    for (const p of niebo.stan.plonace) {
      const faza = fazaOgnia(p, time)
      if (faza === 'koniec' || !widac(p.x, p.y)) continue
      mieszkancow.add(p.id)
      const h = world.ground(p.x, p.y)
      this.#ogien.wrak(p.id, p.variant, p.x, h, p.y, p.kat)
      this.#ogien.auto(f, p.id, {x: p.x, y: p.y, h, kat: p.kat}, faza, p.pomoc !== undefined)
    }
    // Ubezpieczalnia zabiera auto w kłębie dymu
    for (const q of this.#ogien.sprzatnij(mieszkancow))
      view.puffs.burst(q.x, world.ground(q.x, q.y) + 0.2, q.y, 16, 0.9, ['#d9dbdf', '#8b8d92'], {size: 0.24, grow: 2.6, vy: 1.2, life: 1.6})
    return best
  }

  /** Dzwon na alarm: raz na zapowiedź, i tylko tym, których to dotyczy */
  #alarm(z: ZywiolTeraz | null, time: number): void {
    if (!z || z.id === this.#zapowiedziany) return
    this.#zapowiedziany = z.id
    if (time > z.start || Math.hypot(z.x - this.#m.self.x, z.y - this.#m.self.y) > 90) return
    for (const delay of [0, 1100, 2200]) audio.play('dzwon', {delay, volume: 0.7})
  }

  #szum(co: ZywiolId | null, at: Point | null, far: number): void {
    const jaki = co && SZUM[co]
    for (const [nazwa, petla] of this.#petle)
      if (!jaki || nazwa !== co || far > SLYCHAC) {
        petla.stop(1500)
        this.#petle.delete(nazwa)
      }
    if (!jaki || !at || far > SLYCHAC) return
    const [nazwa, volume, rate] = jaki
    const petla = this.#petle.get(co) ?? audio.loop(nazwa, {volume: 0, rate, x: at.x, y: at.y})
    this.#petle.set(co, petla)
    petla.set({volume, x: at.x, y: at.y})
  }

  #uciekaj(f: Frame, skad: Point | null): void {
    if (!skad || f.now < this.#krzyk) return
    this.#krzyk = f.now + 1600
    this.#m.view.people.crowd.react('krzyk', skad.x, skad.y)
  }

  #gadaj(now: number, blisko: (Point & {co: ZywiolId | 'teslunia'}) | null): void {
    const {crowd} = this.#m.view.people
    if (!this.#dymki.length && !blisko) return
    const ludzie = crowd.spacerowicze
    for (let i = this.#dymki.length - 1; i >= 0; i--) {
      const d = this.#dymki[i]!
      const kto = d.until > now ? ludzie.find(p => p.key === d.key) : undefined
      if (kto) d.dymek.pokaz(d.text, kto.x, world.ground(kto.x, kto.y) + 0.72, kto.y, now)
      else this.#dymki.splice(i, 1)[0]!.dymek.usun()
    }
    if (!blisko || now < this.#gada || this.#dymki.length > 1) return
    this.#gada = now + 2600 + Math.random() * 3200
    const {self} = this.#m
    const obok = ludzie.filter(p => !p.padl && Math.hypot(p.x - self.x, p.y - self.y) < 9 && !this.#dymki.some(d => d.key === p.key))
    const kto = obok[Math.floor(Math.random() * obok.length)]
    if (!kto) return
    const reszta = KOMENTARZE[blisko.co].filter(k => k !== this.#ostatni)
    this.#ostatni = reszta[Math.floor(Math.random() * reszta.length)]!
    this.#dymki.push({dymek: new Dymek(this.#m.scene), key: kto.key, text: this.#ostatni, until: now + 4200})
    audio.at('mamrot', kto.x, kto.y, {rate: 1.15, volume: 0.6})
  }
}

const POLA = {tor: 'Tor', siec: 'Sieć nad torem', semafor: 'Semafor'} as const
/** Jak nazywa się ta szkoda na liście i na przycisku */
export const nazwaSzkody = (s: MojaSzkoda): string =>
  s.co === 'budynek' ? tr(buildingType(s.type!).name) : s.co === 'auto' ? tr(autoType(s.type!).name) : say(POLA[s.co])

export const zywioly: NowaCecha = m => new Zywioly(m)
