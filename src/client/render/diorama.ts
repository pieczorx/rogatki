import type {Scene} from 'three'
import {Flota} from './auta/flota.ts'
import {jezdnia} from './autobusy.ts'
import {Budowy} from './budowy.ts'
import {Clouds} from './clouds.ts'
import {Crossings, type Cue} from './crossings.ts'
import {Far} from './far.ts'
import {Finds} from './finds.ts'
import {Floats} from './floats.ts'
import {Grass} from './grass.ts'
import {Ground} from './ground.ts'
import {People} from './people.ts'
import {Pojemniki} from './pojemniki.ts'
import {Puffs} from './puffs.ts'
import {Signs} from './signs.ts'
import type {Stage} from './stage.ts'
import {PusteStacje} from './dystrybutory.ts'
import {Goscie} from './ladowarki.ts'
import {Traffic} from './traffic.ts'
import {Trains} from './trains.ts'
import {Skyfall} from './weather.ts'
import {Wildlife} from './wildlife.ts'
import {Zapasy} from './zapasy.ts'
import {Zwodzone} from './zwodzone.ts'

/** Wszystko, co część świata może potrzebować do narysowania jednej klatki */
export interface Frame {
  dt: number
  /** Zegar przeglądarki w ms, do animacji */
  now: number
  /** Zegar serwera w ms: to samo u wszystkich */
  time: number
  /** Środek uwagi: punkt, na który patrzy kamera, albo postać w widoku z oczu */
  x: number
  y: number
  /** Skala napisów: rośnie, gdy kamera się oddala */
  grow: number
  /** Pociąg, w którym siedzi gracz */
  riding: number | null
  stage: Stage
}

const broken = new Set<string>()

/** Błąd jednej części (np. chmur) nie może zatrzymać całej gry: zgłaszamy go raz i rysujemy resztę */
function safely(name: string, run: () => void): void {
  try {
    run()
  } catch (error) {
    if (!broken.has(name)) console.error(`[świat] ${name}`, error)
    broken.add(name)
  }
}

/** Świat złożony z części. Gra i studio używają tego samego, więc na zdjęciach z makiety jest dokładnie to, co w grze. */
export class Diorama {
  readonly stage: Stage
  readonly ground: Ground
  readonly clouds: Clouds
  readonly far: Far
  readonly grass: Grass
  readonly puffs: Puffs
  readonly floats: Floats
  readonly people: People
  readonly trains: Trains
  readonly crossings: Crossings
  readonly zwodzone: Zwodzone
  readonly budowy: Budowy
  readonly traffic: Traffic
  readonly #goscie: Goscie
  readonly #puste: PusteStacje
  readonly flota: Flota
  readonly wildlife: Wildlife
  readonly finds: Finds
  readonly signs: Signs
  readonly skyfall: Skyfall
  readonly zapasy: Zapasy
  readonly pojemniki: Pojemniki

  constructor(stage: Stage, cue: Cue) {
    const scene: Scene = stage.scene
    this.stage = stage
    this.ground = new Ground(scene)
    stage.kadr = camera => this.ground.kadr(camera)
    this.clouds = new Clouds(scene)
    this.far = new Far(scene)
    this.grass = new Grass(scene)
    this.puffs = new Puffs(scene)
    this.floats = new Floats(scene)
    this.people = new People(scene)
    this.trains = new Trains(scene, this.puffs)
    this.crossings = new Crossings(scene, this.floats, this.puffs, cue)
    this.zwodzone = new Zwodzone(scene, this.floats, cue)
    this.crossings.bridges = this.zwodzone.ringing
    this.budowy = new Budowy(scene, this.floats, this.puffs, cue)
    this.traffic = new Traffic(scene)
    this.#goscie = new Goscie(scene, this.floats)
    this.#puste = new PusteStacje(scene)
    this.traffic.goscie = this.#goscie.lista
    this.traffic.autobusy = (...a) => this.trains.naJezdni(...a)
    this.traffic.closed = (x, y) => this.crossings.closed(x, y)
    this.people.crowd.closed = (x, y) => this.crossings.dzwoni(x, y)
    this.traffic.rise = jezdnia.rise = (x, z) => this.crossings.rise(x, z)
    this.flota = new Flota(scene, this.puffs)
    this.wildlife = new Wildlife(scene)
    this.finds = new Finds(scene)
    this.signs = new Signs(scene)
    this.skyfall = new Skyfall(scene)
    this.zapasy = new Zapasy(scene)
    this.pojemniki = new Pojemniki(scene)
    this.people.drive = (id, n) => this.flota.head(id, n)
    this.people.ride = (id, behind) => {
      const spot = this.trains.spot(id, behind)
      return spot ? {...spot, roof: this.trains.roof(id)} : null
    }
    this.people.car = id => this.trains.car(id)
    this.people.klapa = (most, m) => this.zwodzone.krawedz(most, m)
  }

  /** `budget` to milisekundy na budowanie okolicy; zwraca, czy jeszcze coś zostało do zbudowania */
  update(f: Frame, budget: number): boolean {
    const {dt, now, x, y, grow, stage} = f
    let busy = false
    safely('teren', () => (busy = this.ground.work(x, y, budget)))
    safely('perony', () => (busy = this.signs.work(x, y, busy ? 1 : budget) || busy))
    safely('chmury', () => this.clouds.update(x, y, now))
    safely('horyzont', () => this.far.update(f))
    safely('trawa', () => this.grass.update(f))
    safely('pociągi', () => this.trains.update(dt, x, y, grow, f.riding))
    safely('zwodzone', () => this.zwodzone.update(dt))
    safely('zapasy', () => this.zapasy.update(f))
    safely('pojemniki', () => this.pojemniki.update(f))
    safely('przejazdy', () => this.crossings.update(dt, x, y, this.people.self, grow))
    safely('budowy', () => this.budowy.update(f))
    safely('ładowarki', () => this.#goscie.update(f))
    safely('puste stacje', () => this.#puste.update(f))
    safely('auta', () => this.traffic.update(f))
    safely('flota', () => this.flota.update(f))
    safely('ludzie', () => this.people.update(dt, f.time, stage.turned, x, y, grow))
    safely('zwierzęta', () => this.wildlife.update(f))
    safely('znaleziska', () => this.finds.update(f))
    safely('napisy', () => this.signs.update(x, y, grow))
    safely('dymki', () => this.floats.update(dt, grow))
    safely('dym', () => this.puffs.update(dt))
    safely('pogoda', () => this.skyfall.update(f))
    return busy
  }
}
