import {type BufferGeometry, Mesh, type Scene} from 'three'
import type {AnimalId, AnimalLook, GlassesId, HatId, OutfitId} from '../../../shared/characters.ts'
import {ANIMAL_IDS, isHuman} from '../../../shared/characters.ts'
import type {Point} from '../../../shared/geo.ts'
import {hash} from '../../../shared/random.ts'
import type {Effect} from '../../../shared/protocol.ts'
import type {SekretId} from '../../../shared/sekrety/index.ts'
import {Actor, type Doing} from '../../render/chars/actor.ts'
import {Cast} from '../../render/chars/cast.ts'
import type {Diorama, Frame} from '../../render/diorama.ts'
import {Dymek} from '../../render/dymek.ts'
import {type Shape, WORLD} from '../../render/kit.ts'
import {nutka, serce} from '../../render/models/budynki/uslugi/klocki.ts'
import {plaska} from '../../render/models/rzeczy-nowe/klocki.ts'
import {act, type Prompt, ui} from '../../state.ts'
import {world} from '../../world.ts'
import type {Miejsce} from '../cecha.ts'
import {Znaki} from '../zabawki.ts'

/** Wspólny warsztat easter eggów: modele, aktorzy, dymki i pokazy, które trwają kilka sekund i sprzątają po sobie */

export type Dziw = Extract<Effect, {t: 'dziw'}>

/** Coś, co trwa i znika */
export interface Pokaz {
  /** Ile sekund; nieskończoność kończy się wtedy, gdy `step` odda false */
  s: number
  step?: (dt: number, wiek: number, f: Frame) => boolean | void
  end?: () => void
}
export type Pokazy = Partial<Record<SekretId, (e: Dziw) => Pokaz | void>>

/** Jeden dział: pokazy na wezwanie serwera i to, co dzieje się samo */
export interface Dzial {
  pokazy?: Pokazy
  update?(f: Frame): void
  /** Każdy inny efekt świata: gest, rzut, zdjęcie */
  effect?(e: Effect): void
  select?(at: Point): boolean
  offers?(): Prompt[]
}
export type NowyDzial = (s: Scena) => Dzial

/** Dymek z daleka zasłaniałby świat, a i tak nikt go nie czyta */
const SLYCHAC = 15

export class Scena {
  readonly scene: Scene
  readonly view: Diorama
  readonly self: Miejsce['self']
  readonly cast: Cast
  readonly serca: Znaki
  readonly nuty: Znaki
  readonly #ksztalty = new Map<string, BufferGeometry>()
  readonly #dymki = new Map<string, Dymek>()
  readonly #zgloszone = new Set<SekretId>()
  readonly #trwa: {klucz: string; wiek: number; pokaz: Pokaz}[] = []
  #klatka = 0

  constructor({scene, view, self}: Miejsce) {
    this.scene = scene
    this.view = view
    this.self = self
    this.cast = new Cast(scene)
    this.serca = new Znaki(scene, plaska(serce(0.13), 0.06, '#f0406a', '#b8204a', 0.6))
    this.nuty = new Znaki(scene, nutka(0.34, '#ffb03a'))
  }

  get puffs(): Diorama['puffs'] {
    return this.view.puffs
  }

  /** Zegar serwera w milisekundach */
  get czas(): number {
    return world.now
  }

  /** Bryła robi się raz, a siatek z niej może być wiele */
  ksztalt(klucz: string, zrob: () => Shape): BufferGeometry {
    let g = this.#ksztalty.get(klucz)
    if (!g) this.#ksztalty.set(klucz, (g = zrob().build()))
    return g
  }

  postaw(klucz: string, zrob: () => Shape): Mesh {
    const mesh = new Mesh(this.ksztalt(klucz, zrob), WORLD)
    mesh.name = klucz
    mesh.castShadow = true
    this.scene.add(mesh)
    return mesh
  }

  zdejmij(...meshes: Mesh[]): void {
    this.scene.remove(...meshes)
  }

  /** Odległość od gracza */
  daleko(x: number, y: number): number {
    return Math.hypot(x - this.self.x, y - this.self.y)
  }

  /** Dymek nad czymś, co się rusza: trzeba o niego prosić w każdej klatce, a bez prośby znika */
  mow(klucz: string, text: string, x: number, y: number, z: number): void {
    if (this.daleko(x, z) > SLYCHAC) return
    let d = this.#dymki.get(klucz)
    if (!d) this.#dymki.set(klucz, (d = new Dymek(this.scene)))
    d.pokaz(text, x, y, z, this.#klatka)
  }

  graj(klucz: string, pokaz: Pokaz): void {
    const dawny = this.#trwa.findIndex(t => t.klucz === klucz)
    if (dawny >= 0) this.#trwa.splice(dawny, 1)[0]!.pokaz.end?.()
    this.#trwa.push({klucz, wiek: 0, pokaz})
  }

  trwa(klucz: string): boolean {
    return this.#trwa.some(t => t.klucz === klucz)
  }

  /** Odkrycie, którego serwer nie widzi. Zgłasza się raz, a serwer i tak liczy tylko pierwsze. */
  odkryj(id: SekretId): void {
    if (this.#zgloszone.has(id) || !ui.me || ui.me.sekrety?.includes(id)) return
    this.#zgloszone.add(id)
    void act({t: 'sekret', id})
  }

  zacznij(): void {
    this.#klatka++
    this.cast.begin()
  }

  skoncz(f: Frame): void {
    for (let i = this.#trwa.length - 1; i >= 0; i--) {
      const t = this.#trwa[i]!
      const dalej = t.pokaz.step?.(f.dt, t.wiek, f) !== false
      t.wiek += f.dt
      if (dalej && t.wiek < t.pokaz.s) continue
      const gdzie = this.#trwa.indexOf(t)
      if (gdzie >= 0) this.#trwa.splice(gdzie, 1)
      t.pokaz.end?.()
    }
    this.serca.update(f.dt, f.stage.turned)
    this.nuty.update(f.dt, f.stage.turned)
    this.cast.end(f.dt)
    for (const [klucz, d] of this.#dymki) {
      if (d.kiedy >= this.#klatka) continue
      d.usun()
      this.#dymki.delete(klucz)
    }
  }
}

/** Mieszkaniec, którego ustawia easter egg, a nie tłum */
export class Ludzik {
  readonly actor: Actor
  readonly doing: Doing
  #gest = 0

  constructor(look: AnimalLook, x: number, z: number, seed = 1, yaw = 0) {
    this.actor = new Actor(look, seed)
    this.actor.yaw = yaw
    this.doing = {x, y: world.ground(x, z), z, yaw, speed: 0, scale: 1}
  }

  /** Jeden krok w stronę celu; true, gdy już tam stoi */
  idz(dt: number, x: number, z: number, v: number): boolean {
    const d = this.doing
    const [dx, dz] = [x - d.x, z - d.z]
    const far = Math.hypot(dx, dz)
    if (far < 0.03) {
      d.speed = 0
      return true
    }
    const krok = Math.min(far, v * dt)
    d.x += (dx / far) * krok
    d.z += (dz / far) * krok
    d.y = world.ground(d.x, d.z)
    d.yaw = Math.atan2(dx, dz)
    d.speed = v
    d.run = v > 1.6
    return false
  }

  patrz(x: number, z: number): void {
    this.doing.yaw = Math.atan2(x - this.doing.x, z - this.doing.z)
  }

  /** Gest powtarzany co `co` sekund */
  gest(wiek: number, co: number, ktory: Parameters<Actor['gesture']>[0]): void {
    if (wiek < this.#gest) return
    this.#gest = wiek + co
    this.actor.gesture(ktory)
  }

  rysuj(dt: number, s: Scena): void {
    this.actor.update(dt, this.doing)
    this.actor.draw(s.cast, this.doing)
  }

  get czubek(): number {
    return this.doing.y + this.actor.top
  }
}

/** Co gracz ma teraz na głowie */
export const mojaCzapka = (): string | undefined => {
  const look = ui.me ? world.players.get(ui.me.id)?.info.look : undefined
  return look && isHuman(look) ? look.wear.glowa : undefined
}

const KAPELUSZE: readonly HatId[] = ['brak', 'kaszkiet', 'beret', 'brak', 'slomkowy', 'bejsbolowka']
const STROJE: readonly OutfitId[] = ['brak', 'garnitur', 'dres', 'ponczo', 'plecak', 'szalik', 'muszka']
/** Ktoś z ulicy: zawsze ten sam dla tego samego ziarna */
export function ktos(ziarno: number, o: Partial<AnimalLook> = {}): AnimalLook {
  const h = hash(ziarno, 7, 31)
  return {
    animal: ANIMAL_IDS[h % ANIMAL_IDS.length]!,
    fur: (h >>> 5) % 6,
    hat: KAPELUSZE[(h >>> 9) % KAPELUSZE.length]!,
    glasses: 'brak',
    outfit: STROJE[(h >>> 13) % STROJE.length]!,
    ...o
  }
}
export const wyglad = (animal: AnimalId, hat: HatId, outfit: OutfitId, glasses: GlassesId = 'brak', fur = 0): AnimalLook => ({
  animal,
  fur,
  hat,
  glasses,
  outfit
})

/** Łagodny start i koniec ruchu, 0-1 */
export const plynnie = (k: number): number => {
  const t = Math.max(0, Math.min(1, k))
  return t * t * (3 - 2 * t)
}

/** To samo ziarno daje ten sam los od 0 do 1 */
export const los = (a: number, b: number): number => (hash(a, b, 19) % 10_000) / 10_000
