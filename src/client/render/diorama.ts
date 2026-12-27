import type {Scene} from 'three'
import {Clouds} from './clouds.ts'
import {Crossings, type Cue} from './crossings.ts'
import {Far} from './far.ts'
import {Finds} from './finds.ts'
import {Floats} from './floats.ts'
import {Grass} from './grass.ts'
import {Ground} from './ground.ts'
import {People} from './people.ts'
import {Puffs} from './puffs.ts'
import {Signs} from './signs.ts'
import type {Stage} from './stage.ts'
import {Traffic} from './traffic.ts'
import {Trains} from './trains.ts'
import {Skyfall} from './weather.ts'
import {Wildlife} from './wildlife.ts'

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
  readonly traffic: Traffic
  readonly wildlife: Wildlife
  readonly finds: Finds
  readonly signs: Signs
  readonly skyfall: Skyfall

  constructor(stage: Stage, cue: Cue) {
    const scene: Scene = stage.scene
    this.stage = stage
    this.ground = new Ground(scene)
    this.clouds = new Clouds(scene)
    this.far = new Far(scene)
    this.grass = new Grass(scene)
    this.puffs = new Puffs(scene)
    this.floats = new Floats(scene)
    this.people = new People(scene)
    this.trains = new Trains(scene, this.puffs)
    this.crossings = new Crossings(scene, this.floats, this.puffs, cue)
    this.traffic = new Traffic(scene)
    this.wildlife = new Wildlife(scene)
    this.finds = new Finds(scene)
    this.signs = new Signs(scene)
    this.skyfall = new Skyfall(scene)
    this.people.ride = (id, behind) => {
      const spot = this.trains.spot(id, behind)
      return spot ? {...spot, roof: this.trains.roof(id)} : null
    }
  }

  /** `budget` to milisekundy na budowanie okolicy; zwraca, czy jeszcze coś zostało do zbudowania */
  update(f: Frame, budget: number): boolean {
    const {dt, now, x, y, grow, stage} = f
    const busy = this.ground.work(x, y, budget)
    this.clouds.update(x, y, now)
    this.far.update(f)
    this.grass.update(f)
    this.trains.update(dt, x, y, grow, f.riding)
    this.crossings.update(dt, x, y, this.people.self, grow)
    this.traffic.update(f)
    this.people.update(dt, stage.turned, x, y, grow)
    this.wildlife.update(f)
    this.finds.update(f)
    this.signs.update(x, y, grow)
    this.floats.update(dt, grow)
    this.puffs.update(dt)
    this.skyfall.update(f)
    return busy
  }
}