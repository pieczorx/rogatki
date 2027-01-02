import type {Color, Scene} from 'three'
import type {GestureId, Look} from '../../../shared/characters.ts'
import {stopTypeOf} from '../../../shared/catalog/przystanki.ts'
import {DX, DY} from '../../../shared/geo.ts'
import {chance} from '../../../shared/random.ts'
import type {Scenka} from '../../../shared/sekrety/scenki.ts'
import {audio, type SoundOptions} from '../../audio/audio.ts'
import type {SoundName} from '../../audio/names.ts'
import {world} from '../../world.ts'
import {Actor, type Doing} from '../chars/actor.ts'
import {Cast} from '../chars/cast.ts'
import {gotowa} from '../chars/warsztat.ts'
import type {Diorama, Frame} from '../diorama.ts'
import {floorAt} from '../krew.ts'
import {levelOf} from '../line.ts'
import type {People} from '../people.ts'
import {BODIES, type Body} from '../models/zwierzeta.ts'
import {perony} from '../torowisko.ts'
import {Cast as Zoo, type partShape} from '../wildlife.ts'
import {Rzeczy, type Ustawienie} from './modele.ts'

export type Czesc = Parameters<typeof partShape>[0]
/** Kąt z mapy na kierunek patrzenia postaci */
export const yaw = (kat: number): number => Math.atan2(Math.cos(kat), Math.sin(kat))
export const dokad = (ax: number, ay: number, bx: number, by: number): number => Math.atan2(by - ay, bx - ax)
export const od01 = (v: number): number => Math.max(0, Math.min(1, v))
/** Gładkie przejście od 0 do 1 między `a` i `b` */
export const plynnie = (a: number, b: number, v: number): number => {
  const k = od01((v - a) / (b - a))
  return k * k * (3 - 2 * k)
}
export type Punkt = readonly [number, number]

/** Kto idzie z `a` do `b` ze stałą prędkością: gdzie jest po `t` sekundach i czy jeszcze idzie */
export function idzie(a: Punkt, b: Punkt, t: number, v: number): {x: number; y: number; kat: number; szybko: number} {
  const far = Math.hypot(b[0] - a[0], b[1] - a[1])
  const k = far ? od01((t * v) / far) : 1
  return {x: a[0] + (b[0] - a[0]) * k, y: a[1] + (b[1] - a[1]) * k, kat: dokad(...a, ...b), szybko: k > 0 && k < 1 ? v : 0}
}

/** Ludzie scenek. Każdy ma swój klucz, więc przechodzi z ruchu w ruch tak samo płynnie jak tłum. */
export class Osoby {
  readonly #cast: Cast
  readonly #kto = new Map<string, {actor: Actor; doing: Doing; seen: number; gest: GestureId | null}>()
  #now = 0

  constructor(scene: Scene) {
    this.#cast = new Cast(scene)
  }

  begin(now: number): void {
    this.#now = now
    this.#cast.begin()
  }

  end(dt: number): void {
    this.#cast.end(dt)
    for (const [key, o] of this.#kto) if (this.#now - o.seen > 4000) this.#kto.delete(key)
  }

  /** Null, dopóki bryła tej osoby dopiero się lepi */
  graj(key: string, look: Look, d: Doing, dt: number, gest: GestureId | null): Actor | null {
    let o = this.#kto.get(key)
    if (!o) {
      if (!gotowa(look, 'tlum')) return null
      const seed = [...key].reduce((a, c) => (a * 31 + c.charCodeAt(0)) % 9973, 7)
      o = {actor: new Actor(look, seed), doing: {x: d.x, y: d.y, z: d.z, speed: 0}, seen: this.#now, gest: null}
      if (d.yaw !== undefined) o.actor.yaw = d.yaw
      this.#kto.set(key, o)
    }
    const {actor, doing} = o
    o.seen = this.#now
    for (const k of Object.keys(doing) as (keyof Doing)[]) if (!(k in d)) delete doing[k]
    Object.assign(doing, d)
    if (gest !== o.gest || (gest && actor.doing !== `gest-${gest}`)) {
      if (gest) actor.gesture(gest)
      else if (o.gest) actor.calm()
      o.gest = gest
    }
    actor.update(Math.min(0.1, dt), doing)
    actor.draw(this.#cast, doing)
    return actor
  }
}

/** Wszystko, na czym gra się scenki; jedno na całą cechę */
export interface Deski {
  view: Diorama
  self: People['self']
  rzeczy: Rzeczy
  zoo: Zoo
  osoby: Osoby
}
export const noweDeski = (scene: Scene, view: Diorama, self: People['self']): Deski => ({
  view,
  self,
  rzeczy: new Rzeczy(scene),
  zoo: new Zoo(scene),
  osoby: new Osoby(scene)
})

interface Poza extends Partial<Omit<Doing, 'x' | 'y' | 'z' | 'yaw' | 'speed'>> {
  /** Wysokość stóp; bez tego stoi na ziemi */
  h?: number
  kat?: number
  szybko?: number
  gest?: GestureId | null
}

/** Jedna scenka na tym ekranie: dane z serwera i pamięć o tym, co już wybrzmiało */
export class Kadr {
  s: Scenka
  readonly d: Deski
  f!: Frame
  readonly #zrobione = new Set<string>()
  readonly #ostatnio = new Map<string, number>()
  /** Pamięć scenki: to, co sama musi zapamiętać między klatkami */
  readonly pamiec: Record<string, number> = {}

  constructor(s: Scenka, d: Deski) {
    this.s = s
    this.d = d
  }

  /** Sekundy od początku, od ostatniej odsłony i do końca */
  get t(): number {
    return (this.f.time - this.s.od) / 1000
  }
  get e(): number {
    return (this.f.time - (this.s.zmiana ?? this.s.od)) / 1000
  }
  get k(): number {
    return (this.s.do - this.f.time) / 1000
  }
  /** Wchodzi na scenę i schodzi z niej, zamiast mrugnąć */
  get jest(): number {
    return Math.max(0.001, Math.min(1, plynnie(0, 0.4, this.t), plynnie(0, 0.5, this.k)))
  }

  /** Zawsze ta sama liczba 0-1 dla tej scenki, więc każdy ekran losuje to samo */
  los(i: number): number {
    return chance(this.s.los, i)
  }

  /** Raz, gdy czas `t` minie chwilę `at`. Kto przyszedł dużo później, ten tego nie usłyszy. */
  raz(klucz: string, at: number, run: () => void, t = this.t): void {
    if (t < at || this.#zrobione.has(klucz)) return
    this.#zrobione.add(klucz)
    if (t - at < 1.2) run()
  }

  /** Co tyle sekund, od pierwszej klatki */
  co(klucz: string, every: number, run: () => void): void {
    const now = this.f.now
    if (now - (this.#ostatnio.get(klucz) ?? -Infinity) < every * 1000) return
    this.#ostatnio.set(klucz, now)
    run()
  }

  mow(klucz: string, at: number, x: number, y: number, h: number, text: string, life = 2.6, t = this.t): void {
    this.raz(klucz, at, () => this.d.view.floats.say(x, h, y, text, life), t)
  }

  graj(name: SoundName, x: number, y: number, o: SoundOptions = {}): void {
    audio.at(name, x, y, o)
  }

  put(name: Parameters<Rzeczy['put']>[0], x: number, y: number, h: number, o?: Ustawienie): void {
    this.d.rzeczy.put(name, x, y, h, o)
  }

  osoba(nr: number | string, look: Look, x: number, y: number, {h, kat, szybko = 0, gest = null, ...reszta}: Poza = {}): Actor | null {
    const daleko = Math.hypot(x - this.f.x, y - this.f.y)
    const d: Doing = {
      ...reszta,
      x,
      y: h ?? floorAt(x, y),
      z: y,
      speed: szybko,
      ...(kat !== undefined && {yaw: yaw(kat)}),
      lite: daleko > 18,
      plain: daleko > 9
    }
    return this.d.osoby.graj(`${this.s.nr}:${nr}`, look, d, this.f.dt, gest)
  }

  /** Czworonóg z części: nogi chodzą w rytm drogi `krok` */
  zwierz(
    name: 'bizon' | 'bobr' | 'wilk',
    x: number,
    y: number,
    h: number,
    o: {kat: number; skala?: number; krok?: number; glowa?: number; kiwa?: number; pochyl?: number; przechyl?: number; kolor?: Color}
  ): void {
    const {kat, skala = 1, krok = 0, glowa = 0, kiwa = 0, pochyl = 0, przechyl = 0, kolor} = o
    const b: Body = BODIES[name]
    const {zoo} = this.d
    zoo.at(x, h, y, -kat, skala, pochyl, przechyl).part(name, 0, 0, 0, 0, 0, 1, kolor)
    const beat = krok / Math.max(0.05, b.legs * skala)
    for (let i = 0; i < 4; i++)
      zoo.part(
        `${name}Noga`,
        i < 2 ? b.long * 0.62 : -b.long * 0.62,
        b.legs,
        i % 2 ? b.wide * 0.6 : -b.wide * 0.6,
        0,
        krok ? Math.sin(beat + (i === 0 || i === 3 ? 0 : Math.PI)) * 0.5 : 0,
        1,
        kolor
      )
    zoo.at(x, h, y, -kat + kiwa, skala, pochyl, przechyl).part(`${name}Glowa`, b.neck[0], b.neck[1], 0, 0, glowa, 1, kolor)
  }
}

export type Rysuj = (k: Kadr) => void

/** Peron oczami scenki: `w(u, v)` to punkt `u` pól wzdłuż toru i `v` pól od jego osi w stronę peronu */
export interface Peron {
  h: number
  /** Wysokość trawy za peronem */
  od: number
  gleb: number
  pol: number
  wzdluz: number
  kuTorom: number
  w(u: number, v: number): Punkt
}
export function peron(id: number | undefined): Peron | null {
  const s = id === undefined ? undefined : world.stations.get(id)
  if (!s) return null
  const {pierwszy: p} = perony(s)
  const [la, lb] = [Math.hypot(DX[s.axis], DY[s.axis]), Math.hypot(DX[s.side], DY[s.side])]
  const [ax, ay, bx, by] = [DX[s.axis] / la, DY[s.axis] / la, DX[s.side] / lb, DY[s.side] / lb]
  return {
    h: levelOf(s.x, s.y) + p.up,
    od: p.od,
    gleb: p.gleb,
    pol: stopTypeOf(s).long / 2 - 0.15,
    wzdluz: Math.atan2(ay, ax),
    kuTorom: Math.atan2(-by, -bx),
    w: (u, v) => [s.x + 0.5 + ax * u + bx * v, s.y + 0.5 + ay * u + by * v]
  }
}

/** Kto czeka na peronie, ten stoi najwyżej na jego krawędzi, a nie w powietrzu */
export const wGleb = (p: Peron, k: number): number => p.od + p.gleb * k

const OBOK = [0, 0.3, -0.3, 0.6, -0.6, 0.9, -0.9, 1.2, -1.2] as const
/**
 * Miejsce blisko `u`, w którym nikt akurat nie stoi. Szuka przez pierwsze pół sekundy, bo tłum też dopiero wchodzi na ekran,
 * a potem zostaje tam do końca scenki, choć podróżni się wymieniają.
 */
export function wolne(k: Kadr, p: Peron, u: number, v: number): Punkt {
  k.pamiec.szuka ??= k.f.now + 500
  if (k.pamiec.u === undefined || k.f.now < k.pamiec.szuka) {
    const ludzie = k.s.ref === undefined ? [] : k.d.view.people.crowd.naPeronie(k.s.ref)
    let luz = -1
    for (const o of OBOK) {
      const [x, y] = p.w(u + o, v)
      const ile = ludzie.reduce((min, {doing}) => Math.min(min, Math.hypot(doing.x - x, doing.z - y)), 0.55)
      if (Math.abs(u + o) > Math.max(p.pol, Math.abs(u)) || ile <= luz + 0.01) continue
      k.pamiec.u = u + o
      luz = ile
    }
  }
  return p.w(k.pamiec.u ?? u, v)
}
