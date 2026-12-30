import {autoType} from '../../shared/catalog/auta.ts'
import {chunkAt, clamp, type Point} from '../../shared/geo.ts'
import {BUMPER, type Pedals, placeFor, type Rig, roll, shoveable, zwrotnosc} from '../../shared/jazda.ts'
import {type Bryla, LEKKO, styk} from '../../shared/zderzenie.ts'
import {barred} from '../../shared/zwodzone.ts'
import type {Game} from '../game.ts'
import type {Auto, Player} from '../types.ts'
import {fleetOf, hitPeople, kursTrasy, pasTrasy, placeAuto, type Trip} from './auta.ts'
import {accuse} from './policja.ts'
import {clearWay} from './trasa.ts'

/**
 * Jak jeździ radiowóz: tą samą fizyką co gracz, z kierownicą, hamulcem i poślizgiem. Dzięki temu zwalnia przed zakrętem, nie
 * przejeżdża przez ściany i da się go wyprzedzić, zmylić albo staranować. Dokąd ma jechać, mówi dyspozytor z policja.ts.
 */

/** Ogon trzyma się za ściganym, wsparcie jedzie kawałek dalej, a zajazd próbuje wyjechać przed maskę */
export type Rola = 'ogon' | 'wsparcie' | 'zajazd'

export interface Patrol {
  quarry: Player
  rola: Rola
  /** Do tylu wolno mu się w tej sekundzie rozpędzić */
  szybko: number
  /** Ma ściganego przed oczami, więc z bliska jedzie na niego, a nie po pasie */
  widzi: boolean
  side: number
  wheel: number
  /** Do kiedy stoi po mocnym uderzeniu */
  ogluszony: number
  /** Do kiedy to samo otarcie nie jest nową stłuczką */
  puk: number
  /** Od ilu sekund próbuje jechać i nie może */
  utknal: number
  /** Ile razy z rzędu musiał cofać */
  proby: number
  /** Do kiedy cofa i z jak skręconymi kołami */
  cofa: number
  skret: number
  /** Dokąd jedzie sprawdzić, gdy zgubił trop */
  szuka: Point | null
  /** Zajechał drogę i stoi ściganemu przed maską */
  przed: boolean
}

export const nowyPatrol = (quarry: Player): Patrol => ({
  quarry,
  rola: 'ogon',
  szybko: 9,
  widzi: false,
  side: 0,
  wheel: 0,
  ogluszony: 0,
  puk: 0,
  utknal: 0,
  proby: 0,
  cofa: 0,
  skret: 0,
  szuka: null,
  przed: false
})

const BRYLA: Bryla = {front: 0.3, back: -0.3, half: 0.13}
const TYP = autoType('radiowoz')
/** Takt serwera to dla fizyki auta za długo: w tyle przejeżdża się pół zakrętu */
const KROKI = 4
/** Z tak bliska jedzie się na ściganego, a nie po pasie */
const BLISKO = 4.5
/** Odstęp ogona i wsparcia, od środka do środka */
const OGON = 0.95
const WSPARCIE = 1.9
/** Od tej prędkości uderzenie to już taran: radiowóz staje na kilka sekund */
export const TARAN = 3.5
const OGLUSZENIE_MS = 3500

const bend = (from: number, to: number): number => Math.atan2(Math.sin(to - from), Math.cos(to - from))
const brylaAuta = (a: Auto): Bryla => {
  const pol = placeFor(autoType(a.type)) / 2 - 0.05
  return {front: pol, back: -pol, half: 0.14}
}

/** Dokąd i jak szybko; bez celu radiowóz staje */
interface Plan {
  cel: Point | null
  v: number
}
const STOP: Plan = {cel: null, v: 0}

/** Z jaką prędkością wychodzi się z takiego zakrętu */
const zakret = (kat: number): number => clamp(4.3 - kat * 1.5, 1.6, 4)

/** Trasa od dyspozytora: patrzy się kawałek przed maskę, a hamuje przed zakrętem, nie w nim */
function poPasach(g: Game, a: Auto, t: Trip, p: Patrol): Plan {
  const {path} = t
  const kierunek = (i: number): number => {
    if (i + 1 >= path.length) return a.angle
    const kurs = kursTrasy(g, path, i)
    return Math.atan2(kurs.y, kurs.x)
  }
  for (; t.i < path.length; t.i++) {
    const q = pasTrasy(g, path, t.i)
    const far = Math.hypot(q.x - a.x, q.y - a.y)
    if (far < 0.4) continue
    const kurs = kierunek(t.i)
    // Punkt, który został z boku, jest już za nim: nikt nie zawraca po pole trasy
    if (far > 1.2 || t.i + 1 >= path.length || (a.x - q.x) * Math.cos(kurs) + (a.y - q.y) * Math.sin(kurs) <= 0) break
  }
  if (t.i >= path.length) return STOP
  let from: Point = a
  let left = 0.55 + Math.abs(a.v) * 0.2
  let cel = pasTrasy(g, path, t.i)
  let v = p.szybko
  let droga = 0
  // Z dwunastu pól na sekundę hamuje się przez dziesięć pól, więc tak daleko trzeba patrzeć
  for (let i = t.i; i < Math.min(path.length, t.i + 5 + Math.ceil(Math.abs(a.v))); i++) {
    const q = pasTrasy(g, path, i)
    const far = Math.hypot(q.x - from.x, q.y - from.y)
    if (left > 0) {
      const k = Math.min(1, left / (far || 1))
      cel = {x: from.x + (q.x - from.x) * k, y: from.y + (q.y - from.y) * k}
      left -= far
    }
    droga += far
    // Zakręt trwa, dopóki maska nie patrzy w nową ulicę, choćby pole narożnika było już za nim
    const skos = Math.abs(bend(i > t.i ? kierunek(i - 1) : a.angle, kierunek(i)))
    if (skos > 0.3) v = Math.min(v, Math.sqrt(zakret(skos) ** 2 + 11 * Math.max(0, droga - 0.9)))
    from = q
  }
  return {cel, v}
}

/** Z bliska: każdy zna swoje miejsce przy ściganym */
function przyScganym(g: Game, a: Auto, p: Patrol): Plan {
  const q = p.quarry
  const jego = q.auto === null ? undefined : g.world.autos.get(q.auto)
  const far = Math.hypot(q.x - a.x, q.y - a.y)
  // Do kogoś na piechotę podjeżdża się i staje, zamiast go przejechać
  if (!jego) return far < 0.75 ? STOP : {cel: q, v: Math.min(p.szybko, 1 + (far - 0.7) * 2.2)}
  const vq = predkosc(g, jego)
  // Kto stanął, do tego podjeżdża się najkrótszą drogą, z której strony by się nie było
  if (Math.abs(vq) < 0.6 && p.rola !== 'zajazd') return far < 1 ? STOP : {cel: q, v: Math.min(p.szybko, 0.6 + (far - 0.95) * 2)}
  const [c, s] = [Math.cos(jego.angle), Math.sin(jego.angle)]
  const [wzdluz, wbok] = [(a.x - q.x) * c + (a.y - q.y) * s, (a.y - q.y) * c - (a.x - q.x) * s]
  const przy = (along: number, side: number): Point => ({x: q.x + c * along - s * side, y: q.y + s * along + c * side})
  if (p.rola !== 'zajazd') {
    const odstep = p.rola === 'ogon' ? OGON : WSPARCIE
    // Kto wyprzedził przez przypadek, ten puszcza ściganego przodem
    if (wzdluz > -0.2) return {cel: przy(wzdluz + 1, wbok < 0 ? -0.45 : 0.45), v: Math.max(0, vq * 0.5)}
    const v = vq + (-wzdluz - odstep) * 1.8
    return v < 0.15 ? STOP : {cel: far > odstep + 0.4 ? przy(-0.35, 0) : przy(0.2, 0), v: Math.min(p.szybko + 1, v)}
  }
  // Kto już wyjechał przed maskę, ten jej pilnuje, dopóki ścigany naprawdę go nie minie
  p.przed = wzdluz > (p.przed ? 0.25 : 0.95) && wzdluz < 3
  if (!p.przed && wzdluz < 0.95) {
    // Lewą stroną, bo z prawej jest krawężnik i trawa, a po trawie nikogo się nie wyprzedzi
    const strona = [-0.46, 0.46].find(b => clearWay(g.world, a, przy(Math.max(wzdluz, 0) + 0.7, b), true))
    if (strona === undefined) return {cel: przy(-0.35, 0), v: vq + (-wzdluz - WSPARCIE) * 1.8}
    return {cel: przy(wzdluz + 1.1, strona), v: Math.min(p.szybko + 1.5, vq + 2.6)}
  }
  // Już z przodu: zjeżdża na jego pas i hamuje, a kto stanął, temu zastawia wyjazd
  if (vq < 0.6 && (Math.abs(wbok) < 0.2 || wzdluz < 0.7)) return STOP
  return {
    cel: przy(wzdluz + 0.7, wbok * 0.15),
    v: wzdluz > 1.3 ? Math.max(0.8, vq * 0.7) : Math.abs(wbok) < 0.15 ? 0.2 : Math.max(0.5, vq - 1.8)
  }
}

/** Jak szybko naprawdę jedzie gracz: po uderzeniu jego ekran od razu przysyła już mniejszą prędkość */
function predkosc(g: Game, a: Auto): number {
  const w = fleetOf(g).wheels.get(a.id)
  if (!w || g.time - w.at > 900) return 0
  return Math.max(w.pace, Math.abs(a.v)) * (a.v < 0 ? -1 : 1)
}

/** Ktoś stoi na drodze: radiowóz go objeżdża, a za jadącym kolegą trzyma odstęp */
function uwaga(g: Game, a: Auto, p: Patrol, plan: Plan): Plan {
  if (!plan.cel) return plan
  const way = Math.atan2(plan.cel.y - a.y, plan.cel.x - a.x)
  // Kolegę wyprzedza tylko ten, kto ma zajechać drogę, i to dopiero przy samym ściganym
  const wyprzedza = p.rola === 'zajazd' && Math.hypot(p.quarry.x - a.x, p.quarry.y - a.y) < BLISKO
  const [c, s] = [Math.cos(way), Math.sin(way)]
  let {cel, v} = plan
  for (const id of g.world.autoGrid.near(a.x, a.y, 2.2)) {
    const b = g.world.autos.get(id)!
    if (b === a || b.id === p.quarry.auto || Math.abs((b.z ?? 0) - (a.z ?? 0)) > 0.3) continue
    const [dx, dy] = [b.x - a.x, b.y - a.y]
    const [przed, bok] = [dx * c + dy * s, dy * c - dx * s]
    if (przed < 0.1 || przed > 1.9 || Math.abs(bok) > 0.32) continue
    const kolega = b.driver?.kind === 'policja' && fleetOf(g).trips.get(b.id)?.patrol
    if (kolega && kolega.ogluszony < g.time && Math.cos(b.angle - a.angle) > 0 && !wyprzedza) {
      v = Math.min(v, Math.max(0, Math.abs(b.v) + (przed - 0.9) * 2.4))
      continue
    }
    const obok = (strona: number): Point => ({x: b.x - s * strona, y: b.y + c * strona})
    const wolne = [bok > 0 ? -0.44 : 0.44, bok > 0 ? 0.44 : -0.44].map(obok).find(q => shoveable(g.world, q.x, q.y, a.z))
    if (wolne) cel = wolne
    // Jadącego kolegę wyprzedza się w biegu, a przy stojącym aucie noga schodzi z gazu
    v = Math.min(v, wolne ? Math.abs(b.v) + 3.4 : kolega ? Math.abs(b.v) : 0.8)
  }
  return {cel, v}
}

/** Noga i ręce policjanta */
function pedaly(r: Rig, plan: Plan, cofa: number | null): Pedals {
  const out: Pedals = {gas: 0, brake: 0, wheel: 0, hand: false}
  if (cofa !== null) return {...out, brake: 1, wheel: cofa}
  if (!plan.cel) return Math.abs(r.v) > 0.3 && r.v > 0 ? {...out, brake: 1} : {...out, hand: true}
  const [dx, dy] = [plan.cel.x - r.x, plan.cel.y - r.y]
  const kat = bend(r.angle, Math.atan2(dy, dx))
  const v = Math.max(0.3, Math.abs(r.v))
  // Łuk, który przechodzi przez cel; za plecami kręci się do oporu
  out.wheel =
    Math.abs(kat) > 1.7 ? Math.sign(kat) : clamp((((2 * Math.sin(kat)) / Math.max(0.25, Math.hypot(dx, dy))) * v) / zwrotnosc(v), -1, 1)
  const want = Math.abs(kat) > 1.1 ? Math.min(plan.v, 1.5) : plan.v
  // Na zwykłej ulicy między domami zawraca się tylko z ręcznym
  out.hand = Math.abs(kat) > 1.7 && Math.abs(r.v) < 2.5
  if (r.v < want - 0.05) out.gas = clamp((want - r.v) * 1.5, 0.15, 1)
  else if (r.v > want + 0.25) out.brake = clamp((r.v - want) * 1.6, 0.2, 1)
  return out
}

/** Odbija radiowóz od `b`; zwraca, jak szybko auta się zbliżały i ile z tego dołożył tamten */
function odbij(g: Game, r: Rig, b: Auto, vb: number, oddaje: number): {razem: number; jego: number} | null {
  const s = Math.abs((b.z ?? 0) - (r.z ?? 0)) > 0.3 ? null : styk(r, BRYLA, b, brylaAuta(b))
  if (!s) return null
  const {nx, ny, wglab} = s
  const [px, py] = [r.x + nx * wglab, r.y + ny * wglab]
  if (shoveable(g.world, px, py, r.z)) {
    r.x = px
    r.y = py
  }
  const [along, across] = [Math.cos(r.angle) * nx + Math.sin(r.angle) * ny, Math.cos(r.angle) * ny - Math.sin(r.angle) * nx]
  const jego = (Math.cos(b.angle) * nx + Math.sin(b.angle) * ny) * vb
  const razem = jego - (along * r.v + across * r.side)
  if (razem > 0) {
    r.v += along * razem * oddaje
    r.side += across * razem * oddaje
  }
  return {razem, jego}
}

function zderzenia(g: Game, a: Auto, p: Patrol, r: Rig): void {
  const {trips} = fleetOf(g)
  for (const id of g.world.autoGrid.near(r.x, r.y, 1.3)) {
    const b = g.world.autos.get(id)!
    if (b === a) continue
    if (b.id !== p.quarry.auto) {
      odbij(g, r, b, trips.has(b.id) ? b.v : predkosc(g, b), LEKKO)
      continue
    }
    const hit = odbij(g, r, b, predkosc(g, b), LEKKO)
    if (!hit || hit.razem < 1.2 || p.puk > g.time) continue
    p.puk = g.time + 700
    g.out.chunk(chunkAt(r.x, r.y), 'efekt', {t: 'stluczka', x: (r.x + b.x) / 2, y: (r.y + b.y) / 2, v: hit.razem, player: p.quarry.id})
    if (hit.jego < TARAN) continue
    // Mocne trafienie: chłodnica syczy, kogut gaśnie, a w raporcie przybywa punkt
    p.ogluszony = g.time + OGLUSZENIE_MS + Math.min(4, hit.jego - TARAN) * 600
    p.cofa = 0
    a.siren = false
    a.rozbity = true
    g.autosChanged.add(a)
    accuse(g, p.quarry, 'staranowanie')
  }
}

export function jedzRadiowoz(g: Game, a: Auto, t: Trip, p: Patrol, dt: number): void {
  const {quarry: q} = p
  const caly = p.ogluszony <= g.time
  if (caly && a.rozbity) {
    delete a.rozbity
    a.siren = true
    g.autosChanged.add(a)
  }
  const far = Math.hypot(q.x - a.x, q.y - a.y)
  const zBliska = p.widzi && far < BLISKO && Math.abs((q.z ?? 0) - (a.z ?? 0)) < 0.3 && clearWay(g.world, a, q, far > 1.2)
  let plan = !caly ? STOP : uwaga(g, a, p, zBliska ? przyScganym(g, a, p) : poPasach(g, a, t, p))
  // Przed zwodzonym czeka i kurier, i policja
  const nos = {x: a.x + Math.cos(a.angle) * 0.35, y: a.y + Math.sin(a.angle) * 0.35}
  const czeka = !a.z && barred(g.world, a, nos, g.time, BUMPER)
  if (czeka) plan = STOP
  const r: Rig = {x: a.x, y: a.y, angle: a.angle, v: a.v, side: p.side, wheel: p.wheel, z: a.z ?? 0}
  const cofa = caly && p.cofa > g.time ? p.skret : null
  const [ox, oy] = [a.x, a.y]
  for (let i = 0; i < KROKI; i++) {
    roll(r, pedaly(r, plan, cofa), TYP, g.world, dt / KROKI, false, BRYLA)
    if (Math.abs(r.v) < 0.02) r.v = 0
  }
  zderzenia(g, a, p, r)
  const ruszyl = Math.hypot(r.x - ox, r.y - oy)
  // Kto wbił się w narożnik, ten wrzuca wsteczny i próbuje jeszcze raz
  if (plan.cel && plan.v > 0.8 && cofa === null) {
    p.utknal = ruszyl < 0.35 * dt ? p.utknal + dt : Math.max(0, p.utknal - dt * 2)
    if (ruszyl > dt) p.proby = 0
    if (p.utknal > 0.6) {
      p.utknal = 0
      p.proby++
      p.cofa = g.time + 500 + Math.min(4, p.proby) * 200
      p.skret = -Math.sign(bend(a.angle, Math.atan2(plan.cel.y - a.y, plan.cel.x - a.x)) || 1)
    }
  }
  placeAuto(g, a, r.x, r.y)
  a.angle = Math.atan2(Math.sin(r.angle), Math.cos(r.angle))
  a.v = r.v
  p.side = r.side
  p.wheel = r.wheel
  g.autosMoved.add(a)
  hitPeople(g, a, ox, oy, Math.abs(a.v), null, q)
}
