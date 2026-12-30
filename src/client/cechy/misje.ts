import {type BufferGeometry, InstancedMesh, Matrix4, Mesh, Quaternion, type Scene, type Sprite, Vector3} from 'three'
import {THROW_RANGE} from '../../shared/balance.ts'
import {GESTURES} from '../../shared/characters.ts'
import type {Point} from '../../shared/geo.ts'
import {naStarcie} from '../../shared/goals.ts'
import {say, tr} from '../../shared/i18n/tlumacz.ts'
import {
  idzPo,
  krokTeraz,
  type Misja,
  type MisjaKrok,
  naTrasie,
  ODSTEP,
  type Postac,
  prosto,
  type Rzecz,
  TEMPO_ZWIERZA,
  ZASIEG_ROZMOWY,
  type Zwierz
} from '../../shared/misje.ts'
import {audio} from '../audio/audio.ts'
import {pad} from '../input/pad.ts'
import {biore, celMisji, cieplo, kluczMisji, naKrok, propozycje, sprawy, trwajace, zamknij, zapytaj} from '../misje.ts'
import {play} from '../party.ts'
import {przyNogach, ustalCel} from '../prowadzenie.ts'
import {Actor, type Doing} from '../render/chars/actor.ts'
import {Cast} from '../render/chars/cast.ts'
import type {Frame} from '../render/diorama.ts'
import {Shape, WORLD, worldMaterial} from '../render/kit.ts'
import {label, setLabel, sizeLabel} from '../render/labels.ts'
import {lamps} from '../render/lamps.ts'
import {MODELE, wykrzyknik, zgaszona, ZWIERZETA} from '../render/models/misje.ts'
import {arrow, pin} from '../render/models/zabawy.ts'
import {act, type Prompt, ui} from '../state.ts'
import {findPath} from '../walk.ts'
import {world} from '../world.ts'
import type {NowaCecha} from './cecha.ts'

/** Dalej niż tyle pól od środka uwagi nikogo z misji nie widać */
const WIDAC = 70
/** Z tylu pól ukryte miejsce przestaje się ukrywać */
const ODKRYTE = 5
/** Z tylu pól widać pinezki spraw, do których teraz nie prowadzi strzałka */
const Z_BLISKA = 8
const UP = new Vector3(0, 1, 0)
const ISKRY = ['#ffd23f', '#fff6dc', '#7ed957'] as const
/** Te rzeczy nosi się nad głową, bo w łapach by się nie zmieściły */
const DUZE = new Set<Rzecz>(['szafa', 'deski', 'ul', 'lawka', 'patyki', 'kosz'])
const SWIATLO: Partial<Record<Rzecz, {color: string; r: number}>> = {
  ognisko: {color: '#ff9a3a', r: 6},
  lampa: {color: '#ffd98a', r: 5},
  latarka: {color: '#ffe2a0', r: 6}
}

/** Kilka sztuk tego samego kształtu, układanych od nowa co klatkę */
class Stado {
  readonly #mesh: InstancedMesh
  readonly #most: number
  #n = 0

  constructor(scene: Scene, shape: Shape, most: number, material = WORLD) {
    this.#mesh = new InstancedMesh(shape.build(), material, most)
    this.#mesh.frustumCulled = false
    this.#most = most
    scene.add(this.#mesh)
  }

  put(m: Matrix4): void {
    if (this.#n < this.#most) this.#mesh.setMatrixAt(this.#n++, m)
  }

  flush(): void {
    this.#mesh.count = this.#n
    this.#mesh.visible = this.#n > 0
    this.#mesh.instanceMatrix.needsUpdate = this.#n > 0
    this.#n = 0
  }
}

/** Kreska obrączki na ziemi */
const kreska = (): Shape => new Shape().look({season: 'czysty', neon: 0.6}).box(0, 0, 0, 0.09, 0.035, 0.34, '#ffd24a')

interface Osoba {
  actor: Actor
  doing: Doing
  name: Sprite
  waved: boolean
  /** Kiedy ostatnio pokazała gest, którego uczy */
  showed: number
  /** Droga, którą już przeszła na oczach gracza: na trasie nikt się nie cofa */
  s: number
  used: boolean
}

interface Zwierzak {
  typ: Zwierz
  x: number
  y: number
  angle: number
  mesh: Mesh
  used: boolean
  /** Droga dookoła domu i kiedy wolno szukać następnej */
  trasa: Point[]
  szuka: number
  /** Ostatnia wiadomość z serwera, na którą już patrzyliśmy */
  wiesc: Point
}

/** Zleceniodawcy, rekwizyty i strzałki misji */
export const misje: NowaCecha = ({scene, view, self}) => {
  const {puffs, people} = view
  const cast = new Cast(scene)
  const osoby = new Map<string, Osoba>()
  const zwierzaki = new Map<number, Zwierzak>()
  const rzeczy = new Map<string, {mesh: Mesh; used: boolean}>()
  const niesione = new Map<number, {mesh: Mesh; rzecz: Rzecz}>()
  const ksztalty = new Map<string, BufferGeometry>()
  const ksztalt = (key: string, make: () => Shape): BufferGeometry => {
    let g = ksztalty.get(key)
    if (!g) ksztalty.set(key, (g = make().build()))
    return g
  }
  const nowa = (geometry: BufferGeometry): Mesh => {
    const mesh = new Mesh(geometry, WORLD)
    mesh.castShadow = true
    scene.add(mesh)
    return mesh
  }
  const sprawa = new Stado(scene, wykrzyknik(false), 8)
  const czeka = new Stado(scene, wykrzyknik(true), 8)
  const pinezki = new Stado(scene, pin(), 24)
  // W lesie strzałka ginęłaby pod koronami, więc widać ją przez wszystko
  const przezWszystko = worldMaterial()
  przezWszystko.depthTest = false
  const strzalki = new Stado(scene, arrow(), 1, przezWszystko)
  const obraczka = new Stado(scene, kreska(), 96)

  const m4 = new Matrix4()
  const turn = new Quaternion()
  const at = new Vector3()
  const size = new Vector3()
  const uloz = (x: number, h: number, y: number, angle: number, s: number): Matrix4 =>
    m4.compose(at.set(x, h, y), turn.setFromAxisAngle(UP, angle), size.setScalar(s))

  naKrok.run = (m, cala) => {
    const h = world.ground(self.x, self.y)
    puffs.burst(self.x, h + 0.5, self.y, cala ? 18 : 9, 1.2, ISKRY, {size: 0.08, grow: 1, vy: 2.4, fall: 4, life: 0.9})
    audio.play(cala ? 'prezent' : 'zbierz', {volume: cala ? 0.55 : 0.8})
    if (cala && krokTeraz(m)?.niesie) audio.play('drzwi-otworz', {volume: 0.3})
    pad.wzor('moneta')
  }

  // --- Kto tu stoi ---

  function osoba(p: Postac, f: Frame, x: number, y: number, o: {yaw?: number; speed?: number; big: number}): Osoba {
    const key = `${p.name},${Math.round(p.x)},${Math.round(p.y)}`
    let it = osoby.get(key)
    if (!it) {
      const name = label(p.name, 'gracz')
      scene.add(name)
      const actor = new Actor(p.look, Math.round(p.x * 31 + p.y))
      osoby.set(key, (it = {actor, doing: {x, y: 0, z: y, speed: 0}, name, waved: false, showed: 0, s: 0, used: true}))
    }
    it.used = true
    const {doing: d, actor} = it
    const h = world.ground(x, y)
    const near = Math.hypot(self.x - x, self.y - y)
    Object.assign(d, {x, y: h, z: y, speed: o.speed ?? 0, scale: o.big, far: near > 40})
    // Z bliska patrzy na gracza
    if (o.yaw !== undefined) d.yaw = o.yaw
    else if (near < 9) d.yaw = Math.atan2(self.x - x, self.y - y)
    if (near < 9 && !it.waved && !o.speed) {
      it.waved = true
      actor.gesture('macha')
    }
    actor.update(f.dt, d)
    actor.draw(cast, d)
    it.name.visible = near < 16
    if (it.name.visible) {
      setLabel(it.name, p.name, 'gracz')
      sizeLabel(it.name, f.grow)
      it.name.position.set(x, h + actor.top + 0.16 * f.grow, y)
    }
    return it
  }

  /** Znak nad głową, żeby z daleka było widać, że ktoś ma sprawę */
  function znak(stado: Stado, it: Osoba, f: Frame): void {
    const {x, y, z} = it.doing
    const t = f.now / 1000
    const grow = Math.max(1, f.grow)
    const up = it.name.visible ? 0.34 * f.grow : 0.08
    stado.put(uloz(x, y + it.actor.top + up + Math.abs(Math.sin(t * 2.4)) * 0.1, z, t * 1.6, 1.15 * grow))
  }

  // --- Co tu stoi ---

  function postaw(key: string, rzecz: Rzecz, x: number, y: number, f: Frame, pali = true): void {
    let it = rzeczy.get(key)
    if (!it) {
      it = {mesh: nowa(pali ? ksztalt(rzecz, MODELE[rzecz]) : ksztalt('zgaszona', zgaszona)), used: true}
      it.mesh.rotation.y = ((Math.round(x * 7 + y * 13) % 8) / 8) * 1.2 - 0.6
      rzeczy.set(key, it)
    }
    it.used = true
    const h = world.ground(x, y)
    it.mesh.position.set(x, h, y)
    const s = pali ? SWIATLO[rzecz] : undefined
    if (s && Math.hypot(x - f.x, y - f.y) < 40) lamps.flash({x, z: y, r: s.r, color: s.color, power: 1.2 + Math.sin(f.now / 90) * 0.08})
  }

  /** Ta sama latarnia bywa w misji i na liście zapalonych, a ma stać raz */
  const latarniaKey = (x: number, y: number): string => `latarnia,${x},${y}`

  /** Latarnie zapalone tej nocy przez każdego, kogo widać */
  function latarnie(f: Frame): void {
    for (const {info} of world.players.values())
      for (const [x, y] of info.lampy ?? []) if (Math.hypot(x - f.x, y - f.y) < WIDAC) postaw(latarniaKey(x, y), 'lampa', x, y, f)
  }

  /** Prosto do celu, a gdy stoi na nim dom, dookoła. False, gdy drogi nie ma. */
  function idzie(it: Zwierzak, cel: Point, odstep: number, tempo: number, f: Frame): boolean {
    const far = Math.hypot(cel.x - it.x, cel.y - it.y)
    if (far <= odstep) return true
    const ile = Math.min(tempo * f.dt, far - odstep)
    if (prosto(it, cel, (x, y) => world.walkable(x, y))) {
      it.trasa.length = 0
      idzPo(it, [cel], ile)
      return true
    }
    if (f.now > it.szuka) {
      it.szuka = f.now + 400
      const trasa = findPath(it, cel, 3000)
      if (!trasa) return false
      it.trasa = trasa
    }
    idzPo(it, it.trasa, ile)
    return true
  }

  /** Nie ma którędy przyjść: wychodzi spoza kadru, tak jakby cały czas szło z tyłu */
  function zaKadrem(it: Zwierzak): void {
    const tyl = Math.PI / 2 - people.yawOf(ui.me?.id ?? 0) + Math.PI
    for (let r = 4; r <= 24; r += 2)
      for (const bok of [0, 0.5, -0.5, 1, -1]) {
        const x = Math.floor(self.x + Math.cos(tyl + bok) * r) + 0.5
        const y = Math.floor(self.y + Math.sin(tyl + bok) * r) + 0.5
        if (!world.walkable(x, y) || people.crowd.sees(x, world.ground(x, y), y) || !findPath({x, y}, self, 800)) continue
        ;[it.x, it.y] = [x, y]
        return
      }
    ;[it.x, it.y] = [self.x, self.y]
  }

  function zwierz(m: Misja, k: MisjaKrok, f: Frame): void {
    const z = k.zwierz!
    // Kura czeka zawsze w następnym miejscu
    const next = k.kolejno ? k.punkty?.find(q => !q.ok) : undefined
    const home = next ?? z
    let it = zwierzaki.get(m.id)
    if (it && it.typ !== z.typ) {
      scene.remove(it.mesh)
      it = undefined
    }
    if (!it) {
      const mesh = nowa(ksztalt(`zwierz-${z.typ}`, ZWIERZETA[z.typ]))
      it = {typ: z.typ, x: home.x, y: home.y, angle: 0, mesh, used: true, trasa: [], szuka: 0, wiesc: z}
      zwierzaki.set(m.id, it)
    }
    it.used = true
    const [ox, oy] = [it.x, it.y]
    if (k.co === 'prowadz') {
      // Zgubione stoi dokładnie tam, gdzie widzi je serwer
      if (z.zgubiony) idzie(it, z, 0, 6, f)
      else if (!idzie(it, self, ODSTEP, TEMPO_ZWIERZA[z.typ], f)) zaKadrem(it)
      // Serwer mówi, gdzie jest zwierzę, tylko przy zmianie kroku, więc stara wiadomość nie może go cofać
      if (it.wiesc !== z && Math.hypot(it.x - z.x, it.y - z.y) > 14) [it.x, it.y] = [z.x, z.y]
      it.wiesc = z
    } else if (!idzie(it, home, 0, 6, f)) [it.x, it.y] = [home.x, home.y]
    const moved = Math.hypot(it.x - ox, it.y - oy)
    const walks = moved > f.dt * 0.4
    if (walks) it.angle = -Math.atan2(it.y - oy, it.x - ox)
    const t = f.now / 1000
    it.mesh.position.set(it.x, world.ground(it.x, it.y) + (walks ? Math.abs(Math.sin(t * 9)) * 0.06 : 0), it.y)
    it.mesh.rotation.set(0, it.angle, walks ? Math.sin(t * 9) * 0.05 : 0)
  }

  // --- Kroki ---

  function krok(m: Misja, k: MisjaKrok, main: boolean, f: Frame, big: number): void {
    const blisko = (p: Point): boolean => Math.hypot(p.x - f.x, p.y - f.y) < WIDAC
    const t = f.now / 1000
    if (k.kto && blisko(k.kto)) {
      const it = osoba(k.kto, f, k.kto.x, k.kto.y, {big})
      // Uczy gestów: pokazuje ten, na który teraz kolej
      const uczy = k.co === 'gest' ? k.gesty?.[k.have ?? 0] : undefined
      if (uczy && f.now - it.showed > 3600 && Math.hypot(self.x - k.kto.x, self.y - k.kto.y) < 14) {
        it.showed = f.now
        it.actor.gesture(uczy)
      }
      if (!uczy) znak(czeka, it, f)
    }
    if (k.rywal && k.trasa) {
      const s = k.start === undefined ? 0 : Math.max(0, ((f.time - k.start) / 1000) * (k.tempo ?? 1))
      const it0 = osoby.get(`${k.rywal.name},${Math.round(k.rywal.x)},${Math.round(k.rywal.y)}`)
      const went = it0 ? Math.max(it0.s, s) : s
      const p = naTrasie(k.trasa, went)
      if (blisko(p)) {
        const walks = went > (it0?.s ?? 0) && !p.koniec
        const it = osoba(k.rywal, f, p.x, p.y, {big, speed: walks ? k.tempo! : 0, ...(walks && {yaw: Math.PI / 2 - p.angle})})
        it.s = went
      }
    }
    if (k.zwierz && (k.co === 'prowadz' || blisko(k.zwierz))) zwierz(m, k, f)

    const grow = Math.max(1, f.grow)
    // Sprawa bez strzałki przypomina o sobie dopiero z bliska
    const szpilka = (x: number, y: number, i: number, up = 0.9): void => {
      if (!main && Math.hypot(x - self.x, y - self.y) > Z_BLISKA) return
      pinezki.put(uloz(x, world.ground(x, y) + up + Math.abs(Math.sin(t * 2.6 + i)) * 0.2, y, t * 1.4, (main ? 0.62 : 0.46) * grow))
    }

    if (k.punkty) {
      for (const [i, q] of k.punkty.entries()) {
        if (!blisko(q)) continue
        // Zapalona latarnia zostaje i świeci, a gaśnie tylko pinezka nad nią
        if (q.ok && k.stoi === 'lampa') postaw(latarniaKey(q.x, q.y), 'lampa', q.x, q.y, f)
        if (q.ok) continue
        const near = Math.hypot(q.x - self.x, q.y - self.y)
        if (k.ukryte && near > ODKRYTE) continue
        if (q.kto) znak(czeka, osoba(q.kto, f, q.kto.x, q.kto.y, {big}), f)
        else {
          if (k.stoi) postaw(`${m.id},${m.step},${i}`, k.stoi, q.x, q.y, f, k.stoi !== 'lampa')
          szpilka(q.x, q.y, i, k.stoi ? 0.95 : 0.6)
        }
        if (k.kolejno) break
      }
    } else if (k.at && blisko(k.at)) {
      if (k.stoi) postaw(`${m.id},${m.step}`, k.stoi, k.at.x, k.at.y, f)
      if (!k.kto && k.co !== 'sledz' && k.co !== 'licz') szpilka(k.at.x, k.at.y, 0, k.stoi ? 1 : 0.7)
    }
    // Zostawiona babcia z poprzedniego kroku nadal tu mieszka
    if (m.giver && m.giver !== k.kto && blisko(m.giver) && !(k.kto && k.kto.name === m.giver.name))
      osoba(m.giver, f, m.giver.x, m.giver.y, {big})
    if (main) prowadz(m, k, f)
  }

  /** Obrączka wokół celu i strzałka przy nogach */
  function prowadz(m: Misja, k: MisjaKrok, f: Frame): void {
    const cel = celMisji(m, self.x, self.y)
    if (!cel) return
    const t = f.now / 1000
    const duzy = k.at && (k.ukryte || k.co === 'czekaj' || k.co === 'licz' || k.co === 'pociagi')
    const kolo = duzy ? k.at! : {x: cel.x, y: cel.y, r: Math.min(cel.r, 1.3)}
    if (Math.hypot(kolo.x - f.x, kolo.y - f.y) < WIDAC && k.co !== 'sledz') {
      const n = Math.max(10, Math.min(90, Math.round(kolo.r * 6)))
      for (let i = 0; i < n; i++) {
        const a = (i / n) * Math.PI * 2 + t * (0.5 / Math.max(1, kolo.r))
        const x = kolo.x + Math.cos(a) * kolo.r
        const y = kolo.y + Math.sin(a) * kolo.r
        obraczka.put(uloz(x, world.ground(x, y) + 0.05, y, -a, Math.min(1.6, 0.7 + kolo.r * 0.12) * Math.max(1, f.grow * 0.8)))
      }
    }
    if (ui.me?.riding != null || cel.far < Math.max(2.4, k.ukryte ? cel.r : 0)) return
    const a = Math.atan2(cel.y - self.y, cel.x - self.x)
    strzalki.put(przyNogach(self, a, (ui.me?.auto == null ? 0.78 : 1.7) + Math.sin(t * 5) * 0.06, 0.1, 0.8))
  }

  // --- Co kto niesie ---

  function wLapach(f: Frame, big: number): void {
    for (const [id, n] of niesione) {
      if (world.players.get(id)?.info.niesie === n.rzecz) continue
      scene.remove(n.mesh)
      niesione.delete(id)
    }
    for (const [id, w] of world.players) {
      const {niesie: rzecz, riding, auto} = w.info
      if (!rzecz) continue
      let n = niesione.get(id)
      if (!n) niesione.set(id, (n = {mesh: nowa(ksztalt(rzecz, MODELE[rzecz])), rzecz}))
      const {mesh} = n
      mesh.visible =
        riding === null && auto == null && !(id === ui.me?.id && people.inside > 0.5) && Math.hypot(w.x - f.x, w.y - f.y) < WIDAC
      if (!mesh.visible) continue
      const yaw = people.yawOf(id)
      const h = world.ground(w.x, w.y)
      const sway = Math.sin(f.now / 160 + id) * 0.012
      if (DUZE.has(rzecz)) mesh.position.set(w.x, h + (0.35 + sway) * big, w.y)
      else mesh.position.set(w.x + Math.sin(yaw) * 0.15 * big, h + (0.12 + sway) * big, w.y + Math.cos(yaw) * 0.15 * big)
      mesh.rotation.y = yaw
      mesh.scale.setScalar((DUZE.has(rzecz) ? 0.72 : 0.6) * big)
      const s = SWIATLO[rzecz]
      if (s) lamps.flash({x: w.x, z: w.y, r: s.r, color: s.color, power: 1.3})
    }
  }

  function sprzatnij(): void {
    for (const [key, o] of osoby) {
      if (o.used) {
        o.used = false
        continue
      }
      scene.remove(o.name)
      o.name.material.dispose()
      osoby.delete(key)
    }
    for (const [key, r] of rzeczy) {
      if (r.used) r.used = false
      else {
        scene.remove(r.mesh)
        rzeczy.delete(key)
      }
    }
    for (const [id, z] of zwierzaki) {
      if (z.used) z.used = false
      else {
        scene.remove(z.mesh)
        zwierzaki.delete(id)
      }
    }
  }

  // --- Co można tu zrobić ---

  const naNogach = (): boolean => ui.me?.riding === null && ui.me.auto === null && ui.me.statek == null

  /** Guzik trwającego kroku, jeśli gracz stoi tam, gdzie trzeba */
  function guzik(m: Misja, k: MisjaKrok): Prompt | null {
    const {x, y} = self
    const punkt = k.punkty?.find(q => !q.ok && (k.kolejno || Math.hypot(q.x - x, q.y - y) <= ZASIEG_ROZMOWY))
    const tu = k.punkty
      ? !!punkt && Math.hypot(punkt.x - x, punkt.y - y) <= ZASIEG_ROZMOWY
      : !k.at || Math.hypot(k.at.x - x, k.at.y - y) <= k.at.r
    const id = `misja${m.id}`
    if (k.co === 'rzut') {
      const far = Math.hypot(k.at!.x - x, k.at!.y - y)
      if (far < 2 || far > THROW_RANGE) return null
      return {id, icon: 'rzut', text: tr('Rzuć w cel'), run: () => void act({t: 'rzuc', x: k.at!.x, y: k.at!.y})}
    }
    if (!tu) return null
    switch (k.co) {
      case 'rozmowa':
      case 'akcja': {
        const kto = punkt?.kto ?? k.kto
        const text = k.guzik ? say(k.guzik) : kto ? tr('Porozmawiaj: {imie}', {imie: kto.name}) : tr('Zrób to')
        return {id, icon: k.co === 'rozmowa' || kto ? 'czat' : 'gotowe', text, run: () => void act({t: 'misja-krok', id: m.id})}
      }
      case 'gest': {
        const gest = k.gesty?.[k.punkty ? 0 : (k.have ?? 0)]
        return gest ? {id, icon: gest, text: tr(GESTURES[gest]), run: () => play.gesture(gest)} : null
      }
      case 'krzyk':
        return {id, icon: 'krzyk', text: tr('Krzyknij'), run: () => void act({t: 'krzyknij'})}
      case 'licz':
        return k.licznik?.co === 'maszynista'
          ? {id, icon: 'macha', text: tr('Pomachaj maszyniście'), run: () => play.gesture('macha')}
          : null
      default:
        return null
    }
  }

  /** Najbliższy zwierzak, który ma sprawę i stoi na wyciągnięcie łapy */
  function zaczepia(): Misja | null {
    let best: Misja | null = null
    let near = ZASIEG_ROZMOWY
    for (const m of propozycje()) {
      const far = Math.hypot(m.giver!.x - self.x, m.giver!.y - self.y)
      if (far < near) [best, near] = [m, far]
    }
    return best
  }

  let grzeje = 0

  return {
    offers() {
      if (!ui.me || ui.tool || !naNogach()) return []
      const oferta = sprawy.plansza?.oferta
      if (oferta !== undefined)
        return [
          {id: 'misja-tak', icon: 'gotowe', text: tr('Biorę'), run: () => void biore(oferta)},
          {id: 'misja-nie', icon: 'zamknij', text: tr('Nie teraz'), run: zamknij}
        ]
      const out: Prompt[] = []
      for (const m of trwajace()) {
        const k = krokTeraz(m)
        const p = k && guzik(m, k)
        if (p) out.push(p)
      }
      const m = zaczepia()
      if (m) {
        const id = naStarcie(ui.me.goal) ? `misja-obok${m.id}` : `misja${m.id}`
        out.push({id, icon: 'misja', text: tr('Porozmawiaj: {imie}', {imie: m.giver!.name}), run: () => zapytaj(m)})
      }
      return out
    },

    update(f) {
      const big = 1 + Math.max(0, Math.min(0.7, (f.grow - 0.9) * 0.5))
      cast.begin()
      for (const m of propozycje()) {
        const g = m.giver!
        if (Math.hypot(g.x - f.x, g.y - f.y) < WIDAC) znak(sprawa, osoba(g, f, g.x, g.y, {big}), f)
      }
      ustalCel(self.x, self.y)
      // Coraz cieplej: pad drży, gdy skarb jest pod nogami
      let teraz = 0
      for (const m of trwajace()) {
        const k = krokTeraz(m)
        if (!k) continue
        krok(m, k, kluczMisji(m.id) === sprawy.cel, f, big)
        if (k.ukryte) teraz = Math.max(teraz, cieplo(k, self.x, self.y))
      }
      cast.end(f.dt)
      latarnie(f)
      wLapach(f, big)
      for (const s of [sprawa, czeka, pinezki, strzalki, obraczka]) s.flush()
      sprzatnij()

      const pytanie = sprawy.plansza?.oferta
      if (pytanie !== undefined) {
        const g = propozycje().find(m => m.id === pytanie)?.giver
        if (!g || Math.hypot(g.x - self.x, g.y - self.y) > ZASIEG_ROZMOWY + 3) zamknij()
      }
      if (teraz > grzeje) {
        audio.play('ui-klik', {volume: 0.4 + teraz * 0.15})
        if (teraz === 3) pad.wzor('moneta')
      }
      grzeje = teraz
    },

    /** Kliknięcie w kogoś, przy kim się stoi, zaczyna rozmowę */
    select(p) {
      if (!naNogach()) return false
      const m = zaczepia()
      if (m && Math.hypot(m.giver!.x - p.x, m.giver!.y - p.y) < 0.8) {
        zapytaj(m)
        return true
      }
      for (const t of trwajace()) {
        const k = krokTeraz(t)
        const where = k?.punkty?.find(q => !q.ok && Math.hypot(q.x - p.x, q.y - p.y) < 0.8) ?? k?.at
        if (!k || !where || (k.co !== 'rozmowa' && k.co !== 'akcja') || Math.hypot(where.x - p.x, where.y - p.y) >= 0.8) continue
        const g = guzik(t, k)
        if (!g) continue
        g.run()
        return true
      }
      return false
    }
  }
}
