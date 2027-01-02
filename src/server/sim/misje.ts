import {type GestureId, GESTURES} from '../../shared/characters.ts'
import {darkAt, DAY_MS, hourAt} from '../../shared/climate.ts'
import type {FindGroup} from '../../shared/finds.ts'
import {chunkAt, DIRS, distance, DX, DY, type Point, tileKey} from '../../shared/geo.ts'
import {naStarcie, type Stat} from '../../shared/goals.ts'
import {msg, type Msg} from '../../shared/i18n/tlumacz.ts'
import {levelForMore, taskLimit} from '../../shared/limity.ts'
import {snowyIn} from '../../shared/seasons.ts'
import {
  idzPo,
  krokTeraz,
  type Licznik,
  MAX_WPADEK,
  type Misja,
  type MisjaKrok,
  NA_SZNURKU,
  naKolkach,
  ODSTEP,
  prosto,
  RAZEM,
  RAZEM_S,
  rywalTeraz,
  type Rzecz,
  TEMPO_ZWIERZA,
  type Warunek,
  ZA_BLISKO,
  ZA_DALEKO,
  ZASIEG_ROZMOWY
} from '../../shared/misje.ts'
import {stampOfFamily} from '../../shared/album.ts'
import {paste} from '../do/album.ts'
import {zdarzenie} from '../analityka.ts'
import {type Game, refuse, type Session} from '../game.ts'
import {droga, podloga} from '../misje/droga.ts'
import {RODZAJE} from '../misje/katalog.ts'
import {oddaj, podstaw, zamarzlo} from '../misje/lodka.ts'
import {promien} from '../misje/okolica.ts'
import {gadaj} from '../misje/rodzaj.ts'
import {uloz} from '../misje/uklad.ts'
import type {Player, Train} from '../types.ts'
import {krokOf} from './pogoda.ts'
import {dropStatek} from './statki.ts'

/** Tyle propozycji czeka naraz */
const PROPOZYCJE = 3
/** A tyle, dopóki nie jeździ pierwsza linia: trzy wykrzykniki naraz zagłuszały główny cel */
const NA_STARCIE = 1
/** Tyle nowych misji układa cały serwer w jednym takcie; reszta czeka w kolejce */
const NA_TAKT = 4
/** Co tyle sekund gracz sprawdza, czy propozycje nie zostały za daleko */
const CO_ILE = 5
/** Tyle zapasu na krok, który jeszcze nie doszedł z sieci */
const ZAPAS = 1.2
const LOG = 40
/** Tyle zapalonych latarni pamięta się przy jednej osobie */
const LATARNIE = 12

/** To, co nie przeżywa restartu, bo ważne jest tylko przez chwilę */
interface Pamiec {
  kolejka: Set<Player>
  /** Kto jaki gest zrobił i kiedy */
  gesty: Map<number, {gest: GestureId; at: number}>
  /** Pole przejazdu, przy którym ktoś liczy, i pociągi, które zaraz na nie wjadą */
  przejazdy: Map<number, {train: number; at: number}[]>
  /** Gdzie gracz był sekundę temu: czy biegnie, czy tylko ma włączony bieg */
  byl: Map<number, {x: number; y: number}>
  /** Komu maszynista już odmachał, a komu jeszcze nie */
  machane: Map<string, number>
  /** Latarnie, które ktoś zapalił: świecą wszystkim aż do rana, także po skończonej misji */
  latarnie: Map<number, {gdzie: [x: number, y: number][]; until: number}>
}
const pamiec = new WeakMap<Game, Pamiec>()
function pamietaj(g: Game): Pamiec {
  let m = pamiec.get(g)
  if (m) return m
  pamiec.set(g, (m = {kolejka: new Set(), gesty: new Map(), przejazdy: new Map(), byl: new Map(), machane: new Map(), latarnie: new Map()}))
  // Pożyczone łódki nie przeżywają restartu: kto nadal ich potrzebuje, dostanie nową
  for (const s of g.world.statki.values()) if (s.lent) dropStatek(g, s)
  return m
}

/** W każdym takcie, a to, co dotyczy misji w toku, raz na sekundę */
export function stepMisje(g: Game): void {
  const mem = pamietaj(g)
  if (g.tick % 10 === 0) coSekunde(g, mem)
  let left = NA_TAKT
  for (const p of mem.kolejka) {
    if (left-- <= 0) break
    mem.kolejka.delete(p)
    if (!g.sessions.has(p.id) || p.riding !== null) continue
    const m = uloz(g, p)
    if (!m) continue
    p.misje.push(m)
    zapisz(g, p)
    if (brakuje(p)) mem.kolejka.add(p)
  }
}

function coSekunde(g: Game, mem: Pamiec): void {
  const second = Math.floor(g.time / 1000)
  for (const s of g.sessions.values()) {
    const p = s.player
    if (p.misje.some(m => !m.offer)) for (const m of p.misje) if (!m.offer) pilnuj(g, s, m)
    if ((p.id + second) % CO_ILE === 0 || !p.misje.length) odswiez(g, p, mem)
  }
  if (second % 30 === 0) sprzatnij(g, mem)
}

const brakuje = (p: Player): boolean => p.misje.reduce((n, m) => n + (m.offer ? 1 : 0), 0) < (naStarcie(p.goal) ? NA_STARCIE : PROPOZYCJE)

/** Propozycje, od których gracz odszedł, znikają, a w ich miejsce staną nowe */
function odswiez(g: Game, p: Player, mem: Pamiec): void {
  const far = promien(g, p) * 1.3
  const stays = p.misje.filter(m =>
    m.offer ? m.kind in RODZAJE && (m.until ?? 0) > g.time && distance(m.giver!.x, m.giver!.y, p.x, p.y) < far : true
  )
  const nazwane = przemianuj(g, stays)
  if (stays.length !== p.misje.length || nazwane) {
    p.misje = stays
    zapisz(g, p)
  }
  if (brakuje(p)) mem.kolejka.add(p)
}

/** Nazwę tego, co widać, klient bierze prosto z tablicy, a tu odświeżają się miejsca spoza okolicy. True, gdy coś się zmieniło. */
function przemianuj(g: Game, list: readonly Misja[]): boolean {
  let nowa = false
  for (const m of list)
    for (const k of m.steps) {
      if (!k.nazwa || typeof k.text === 'string') continue
      const {co, id} = k.nazwa
      const name = (co === 'wies' ? g.world.towns : g.world.stations).get(id)?.name
      if (!name || k.text.p?.[co] === name) continue
      k.text = {...k.text, p: {...k.text.p, [co]: name}}
      nowa = true
    }
  return nowa
}

function sprzatnij(g: Game, mem: Pamiec): void {
  for (const id of mem.gesty.keys()) if (!g.sessions.has(id)) mem.gesty.delete(id)
  for (const id of mem.byl.keys()) if (!g.sessions.has(id)) mem.byl.delete(id)
  // Kto wyszedł z gry, temu kapitan zabiera łódkę; po powrocie podstawi nową
  for (const s of g.world.statki.values())
    if (s.lent && !g.sessions.get(s.owner)?.player.misje.some(m => m.lodka === s.id)) dropStatek(g, s)
  for (const [id, l] of mem.latarnie) if (l.until < g.time) mem.latarnie.delete(id)
  for (const [key, at] of mem.machane) if (at < g.time - 60_000) mem.machane.delete(key)
  for (const [key, list] of mem.przejazdy) if (list.every(t => t.at < g.time - 60_000)) mem.przejazdy.delete(key)
}

const zapisz = (g: Game, p: Player): void => {
  g.tell(p, {misje: p.misje})
  g.world.touch('gracz', p)
}

/** Co gracz teraz niesie; widzą to wszyscy obok */
export function niesie(p: Player): Rzecz | undefined {
  for (const m of p.misje) {
    const rzecz = m.offer ? undefined : krokTeraz(m)?.niesie
    if (rzecz) return rzecz
  }
  return undefined
}

function zapal(g: Game, p: Player, q: Point): void {
  const {latarnie} = pamietaj(g)
  const old = latarnie.get(p.id)
  // Doba w grze zaczyna się o świcie, a wtedy latarnie gasną same
  const until = (Math.floor(g.time / DAY_MS) + 1) * DAY_MS
  const gdzie = old && old.until > g.time ? old.gdzie : []
  latarnie.set(p.id, {gdzie: [...gdzie, [q.x, q.y] satisfies [number, number]].slice(-LATARNIE), until})
  g.showPlayer(p)
}

/** Latarnie zapalone przez tę osobę; widzą je wszyscy, którzy widzą ją */
export function zapalone(g: Game, p: Player): [x: number, y: number][] | undefined {
  const l = pamiec.get(g)?.latarnie.get(p.id)
  return l && l.until > g.time ? l.gdzie : undefined
}

// --- Warunki ---

const DLACZEGO: Record<Warunek, Msg> = {
  spokojnie: msg('Powoli, bez biegania'),
  sucho: msg('Suchą nogą, mostem'),
  wplaw: msg('Tu liczy się tylko wpław'),
  noc: msg('Z tym trzeba poczekać do nocy'),
  razem: msg('Do tego trzeba dwóch osób'),
  pieszo: msg('Najpierw wysiądź'),
  auto: msg('Tu trzeba przyjechać autem'),
  statek: msg('Tu trzeba przypłynąć'),
  pociag: msg('Tu trzeba przyjechać pociągiem'),
  kolka: msg('Tu trzeba czegoś z kółkami, na przykład roweru'),
  sanki: msg('Tu trzeba sanek')
}

/** Inny gracz tuż obok, na nogach */
function obok(g: Game, p: Player, r = RAZEM): Player | null {
  for (const {player: q} of g.sessions.values())
    if (q !== p && q.riding === null && q.auto === null && distance(p.x, p.y, q.x, q.y) <= r) return q
  return null
}

function spelnia(g: Game, p: Player, k: MisjaKrok): boolean {
  switch (k.warunek) {
    case 'noc':
      return darkAt(hourAt(g.time)) > 0.6
    case 'razem':
      return obok(g, p) !== null
    case 'pieszo':
      return naNogach(p)
    case 'auto':
      return p.auto !== null
    case 'statek':
      return p.statek !== null
    case 'pociag':
      return p.riding !== null
    case 'kolka':
      return naNogach(p) && naKolkach(p.gear)
    case 'sanki':
      return naNogach(p) && p.gear === 'sanki'
    case 'wplaw':
      return przeplyniete(g, p) - (k.start ?? 0) >= (k.need ?? 0) * 0.55
    default:
      return true
  }
}

const naNogach = (p: Player): boolean => p.riding === null && p.auto === null && p.statek === null
const przeplyniete = (g: Game, p: Player): number => (p.stats.plywanie ?? 0) + (g.sessions.get(p.id)?.swum ?? 0)
const wKole = (p: Player, k: MisjaKrok, zapas = ZAPAS): boolean => !k.at || distance(p.x, p.y, k.at.x, k.at.y) <= k.at.r + zapas

/** Mówi, czego brakuje, ale nie co sekundę */
function podpowiedz(g: Game, p: Player, k: MisjaKrok): void {
  if (k.warunek && g.ready(p, 'misja-hint', 8000)) g.toast(p, DLACZEGO[k.warunek])
}

/** Niezrobiony punkt w zasięgu albo null; przy `kolejno` liczy się tylko następny */
function punkt(p: Player, k: MisjaKrok, r: number): NonNullable<MisjaKrok['punkty']>[number] | null {
  for (const q of k.punkty ?? []) {
    if (q.ok) continue
    if (distance(p.x, p.y, q.x, q.y) <= r) return q
    if (k.kolejno) return null
  }
  return null
}

// --- Co sekundę ---

function pilnuj(g: Game, s: Session, m: Misja): void {
  const p = s.player
  const k = krokTeraz(m)
  if (!k || !(m.kind in RODZAJE)) {
    p.misje = p.misje.filter(o => o !== m)
    oddaj(g, m)
    zapisz(g, p)
    return
  }
  if (m.until && m.until < g.time) {
    przegraj(g, p, m, k.rywal ? msg('Kurierka już na mecie. Je kanapkę.') : msg('Po czasie. Zdarza się nawet pociągom.'))
    return
  }
  if (k.warunek === 'spokojnie' && biegnie(g, s) && !wpadka(g, p, m, k)) return
  if (k.warunek === 'sucho' && g.swimmers.has(s)) {
    przegraj(g, p, m, msg('Chlup! Miało być suchą nogą.'))
    return
  }
  if (k.warunek === 'statek') lodz(g, p, m)
  if ((k.warunek === 'statek' || k.warunek === 'wplaw') && zamarzlo(g, p, m)) {
    przegraj(g, p, m, msg('Woda zamarzła w pół drogi. Zawody przełożone na łyżwy.'))
    return
  }
  if (k.warunek === 'sanki' && !snowyIn(g.world.biome(Math.floor(k.at!.x), Math.floor(k.at!.y)), g.time)) {
    przegraj(g, p, m, msg('Śnieg stopniał w pół drogi. Renifer wraca z urlopu za rok.'))
    return
  }
  switch (k.co) {
    case 'idz':
      if (k.punkty) {
        const q = punkt(p, k, k.warunek === 'auto' || k.warunek === 'statek' ? 6 : 3.2)
        if (q) zalicz(g, p, m, k, q)
      } else if (wKole(p, k, 0)) {
        if (spelnia(g, p, k)) dalej(g, p, m)
        else podpowiedz(g, p, k)
      }
      return
    case 'czekaj':
      if (!wKole(p, k, 0.5) || !naNogach(p) || !spelnia(g, p, k)) {
        if (wKole(p, k, 0.5)) podpowiedz(g, p, k)
        if (k.od === undefined) return
        delete k.od
        zapisz(g, p)
      } else if (k.od === undefined) {
        k.od = g.time
        zapisz(g, p)
      } else if (g.time - k.od >= k.trwa!) dalej(g, p, m)
      return
    case 'sledz':
      sledz(g, p, m, k)
      return
    case 'prowadz':
      prowadz(g, p, m, k)
      return
    case 'pociagi':
      licz(g, p, m, k)
      return
    default:
  }
}

/** Kto nie ma czym płynąć, dostaje łódkę kapitana */
function lodz(g: Game, p: Player, m: Misja): void {
  const {lodka} = m
  if (!podstaw(g, p, m)) {
    if (g.ready(p, 'misja-hint', 8000)) g.toast(p, msg('Przy brzegu tłok. Łódka przypłynie, gdy zrobi się miejsce.'))
  } else if (m.lodka !== lodka) {
    g.toast(p, msg('Łódka czeka przy brzegu. Oddać suchą.'), 'dobrze')
    zapisz(g, p)
  }
}

/** Bieg to włączony bieg i naprawdę przebyta droga */
function biegnie(g: Game, s: Session): boolean {
  const {byl} = pamietaj(g)
  const {id, x, y} = s.player
  const last = byl.get(id)
  byl.set(id, {x, y})
  return s.run && !!last && distance(last.x, last.y, x, y) > 2.6
}

const ROZLANE: Partial<Record<Rzecz, readonly [Msg, Msg]>> = {
  tort: [msg('Krem się przesunął! Powoli.'), msg('Tort ma teraz kształt chodnika.')],
  wiadro: [msg('Chlup! Połowa wody w bucie.'), msg('Wiadro dojechało. Woda nie.')],
  ul: [msg('Bzzz! Pszczoły proszą o wolniejszą jazdę.'), msg('Pszczoły wysiadły w biegu.')]
}

/** Zwraca false, gdy to była ostatnia */
function wpadka(g: Game, p: Player, m: Misja, k: MisjaKrok): boolean {
  k.wpadki = (k.wpadki ?? 0) + 1
  const [ups, koniec] = ROZLANE[k.niesie ?? 'tort'] ?? ROZLANE.tort!
  if (k.wpadki >= MAX_WPADEK) {
    przegraj(g, p, m, koniec)
    return false
  }
  g.toast(p, ups, 'zle')
  zapisz(g, p)
  return true
}

function sledz(g: Game, p: Player, m: Misja, k: MisjaKrok): void {
  if (k.start === undefined) {
    const [x, y] = k.trasa![0]!
    if (distance(p.x, p.y, x, y) > ZA_DALEKO - 2) return
    k.start = g.time
    zapisz(g, p)
    return
  }
  const it = rywalTeraz(k, g.time)
  const far = distance(p.x, p.y, it.x, it.y)
  if (it.koniec) {
    if (far <= ZA_DALEKO + 3) dalej(g, p, m)
    return
  }
  if (far < ZA_BLISKO && g.ready(p, 'misja-zauwazyl', 4000)) {
    k.wpadki = (k.wpadki ?? 0) + 1
    if (k.wpadki >= MAX_WPADEK) {
      przegraj(g, p, m, msg('Zauważył! Teraz to on śledzi ciebie.'))
      return
    }
    // Staje i się rozgląda
    k.start += 3000
    g.toast(p, msg('Obejrzał się! Trochę dalej, udawaj krzak.'), 'zle')
    zapisz(g, p)
  } else if (far > ZA_DALEKO) {
    // Poczeka za rogiem, bo sznuruje but
    k.start += 1000
    if (g.ready(p, 'misja-hint', 8000)) g.toast(p, msg('Znika z oczu. Szybciej!'))
    zapisz(g, p)
  }
}

function prowadz(g: Game, p: Player, m: Misja, k: MisjaKrok): void {
  const z = k.zwierz!
  const far = distance(z.x, z.y, p.x, p.y)
  const lost = far > NA_SZNURKU
  if (!lost && far > ODSTEP) podejdz(g, p, z, far)
  if (lost !== (z.zgubiony ?? false)) {
    z.zgubiony = lost
    if (lost) g.toast(p, msg('Ktoś został z tyłu. Poczekaj na pasażera.'))
    zapisz(g, p)
  }
  if (distance(z.x, z.y, k.at!.x, k.at!.y) <= k.at!.r + 1) dalej(g, p, m)
}

/** Prosto, a gdy po drodze stoi dom albo woda, dookoła. Klient liczy to samo co klatkę i wychodzi mu prawie to samo. */
function podejdz(g: Game, p: Player, z: NonNullable<MisjaKrok['zwierz']>, far: number): void {
  const ile = TEMPO_ZWIERZA[z.typ]
  if (prosto(z, p, (x, y) => podloga(g, Math.floor(x), Math.floor(y)) === 1)) {
    idzPo(z, [{x: p.x, y: p.y}], Math.min(ile, far - ODSTEP))
    return
  }
  const way = droga(g, z, p)
  if (way)
    idzPo(
      z,
      way.trasa.slice(1).map(([x, y]) => ({x, y})),
      ile
    )
  else Object.assign(z, tuzObok(g, p))
}

/** Suche pole przy graczu dla zwierzęcia, które nie ma którędy przyjść */
function tuzObok(g: Game, p: Player): Point {
  const [x, y] = [Math.floor(p.x), Math.floor(p.y)]
  const d = DIRS.find(q => podloga(g, x + DX[q], y + DY[q]) === 1)
  return d === undefined ? {x: p.x, y: p.y} : {x: x + DX[d] + 0.5, y: y + DY[d] + 0.5}
}

function licz(g: Game, p: Player, m: Misja, k: MisjaKrok): void {
  const {przejazdy} = pamietaj(g)
  const key = tileKey(Math.floor(k.at!.x), Math.floor(k.at!.y))
  const list = przejazdy.get(key)
  if (!list) {
    // Od teraz pociągi meldują się przed tym przejazdem
    przejazdy.set(key, [])
    return
  }
  if (!wKole(p, k)) return
  for (const t of list) {
    if (t.at > g.time || t.at <= g.time - 1000) continue
    if (postep(g, p, m, k)) return
  }
}

/** Pociąg dojedzie do tego przejazdu za tyle sekund. Woła to symulacja, raz na kurs. */
export function pociagJedzie(g: Game, t: Train, key: number, seconds: number): void {
  pamiec
    .get(g)
    ?.przejazdy.get(key)
    ?.push({train: t.id, at: g.time + seconds * 1000})
}

// --- Postęp ---

/** Dolicza sztukę; true, gdy krok się skończył */
function postep(g: Game, p: Player, m: Misja, k: MisjaKrok, n = 1): boolean {
  k.have = Math.min(k.need ?? 1, (k.have ?? 0) + n)
  if (k.have >= (k.need ?? 1)) {
    dalej(g, p, m)
    return true
  }
  zapisz(g, p)
  return false
}

function zalicz(g: Game, p: Player, m: Misja, k: MisjaKrok, q: NonNullable<MisjaKrok['punkty']>[number]): void {
  if (!spelnia(g, p, k)) {
    podpowiedz(g, p, k)
    return
  }
  q.ok = true
  postep(g, p, m, k)
}

function dalej(g: Game, p: Player, m: Misja): void {
  m.step++
  if (m.step >= m.steps.length) {
    wygraj(g, p, m)
    return
  }
  ruszKrok(g, p, m)
  zapisz(g, p)
  g.showPlayer(p)
}

function ruszKrok(g: Game, p: Player, m: Misja): void {
  const k = krokTeraz(m)!
  // W śnieżycy nogi idą wolniej, więc zegar i rywal też
  const nogi = Math.min(1, krokOf(g, p))
  if (k.czas) m.until = g.time + k.czas / nogi
  else delete m.until
  if (k.warunek === 'wplaw') k.start = przeplyniete(g, p)
  if (k.rywal && k.co === 'idz') {
    k.start = g.time
    k.tempo! *= nogi
  }
}

function wygraj(g: Game, p: Player, m: Misja): void {
  zdarzenie('misja', {gracz: p.id, co: `wygrana:${m.kind}`})
  p.misje = p.misje.filter(o => o !== m)
  oddaj(g, m)
  if (m.watek) p.watki[m.watek.id] = m.watek.czesc
  zapisz(g, p)
  g.showPlayer(p)
  const last = m.steps.at(-1)!
  const kto = last.kto ?? m.giver
  const mowi = last.mowi ?? last.punkty?.at(-1)?.mowi
  g.out.player(p.id, 'misja', {
    id: m.id,
    ok: true,
    title: m.title,
    text: m.puenta,
    ...(mowi && {mowi}),
    ...(kto && {kto}),
    money: m.money,
    xp: m.xp
  })
  g.out.chunk(chunkAt(p.x, p.y), 'efekt', {t: 'brawo', player: p.id, text: msg('Misja zrobiona!')})
  g.earn(p, m.money, 'misje')
  g.experience(p, m.xp, 'misje')
  g.bump(p, 'misje')
  g.bump(p, `misje:${m.rodzina}`)
  paste(g, p, stampOfFamily(m.rodzina))
}

function przegraj(g: Game, p: Player, m: Misja, why: Msg): void {
  zdarzenie('misja', {gracz: p.id, co: `przegrana:${m.kind}`})
  p.misje = p.misje.filter(o => o !== m)
  oddaj(g, m)
  zapisz(g, p)
  g.showPlayer(p)
  g.out.player(p.id, 'misja', {id: m.id, ok: false, title: m.title, text: why, ...(m.giver && {kto: m.giver}), money: 0, xp: 0})
}

// --- Czynności gracza ---

export function wez(g: Game, p: Player, id: number): void {
  const m = p.misje.find(o => o.offer && o.id === id) ?? refuse('Ktoś już się tym zajął')
  const n = p.misje.filter(o => !o.offer).length
  const poziom = levelForMore(taskLimit, p.level, n)
  if (poziom) refuse(msg('Masz już {n} {n|misję|misje|misji}. Na więcej naraz trzeba {poziom}. poziomu.', {n, poziom}))
  const giver = m.giver!
  zdarzenie('misja', {gracz: p.id, co: `wzieta:${m.kind}`})
  delete m.offer
  // Kto bierze misję z listy, najpierw idzie po szczegóły
  if (distance(p.x, p.y, giver.x, giver.y) > ZASIEG_ROZMOWY + 1.5 || !naNogach(p))
    m.steps.unshift(gadaj(giver, msg('Porozmawiaj. Czeka: {imie}', {imie: giver.name}), m.prosba))
  p.misjeLog = [...p.misjeLog, m.kind].slice(-LOG)
  ruszKrok(g, p, m)
  zapisz(g, p)
  g.showPlayer(p)
}

export function porzuc(g: Game, p: Player, id: number): void {
  const m = p.misje.find(o => o.id === id) ?? refuse('Nie masz takiej misji')
  p.misje = p.misje.filter(o => o !== m)
  if (!m.offer) zdarzenie('misja', {gracz: p.id, co: `porzucona:${m.kind}`})
  oddaj(g, m)
  // Odrzucona nie wraca od razu pod tym samym płotem
  if (m.offer) p.misjeLog = [...p.misjeLog, m.kind].slice(-LOG)
  zapisz(g, p)
  g.showPlayer(p)
}

/** Guzik kroku: rozmowa, pukanie, kopanie */
export function nacisnij(g: Game, p: Player, id: number): void {
  const m = p.misje.find(o => !o.offer && o.id === id) ?? refuse('Nie masz takiej misji')
  const k = krokTeraz(m)
  if (!k || (k.co !== 'rozmowa' && k.co !== 'akcja')) return refuse('Tu nie ma czego naciskać')
  if (!naNogach(p)) refuse('Najpierw wysiądź')
  if (k.warunek && !spelnia(g, p, k)) refuse(DLACZEGO[k.warunek])
  if (k.punkty) {
    const q = punkt(p, k, ZASIEG_ROZMOWY + ZAPAS) ?? refuse('Trzeba podejść bliżej')
    if (!g.ready(p, 'misja', 300)) return
    // Przy jednym punkcie liczą się naciśnięcia, przy kilku miejsca
    if (k.punkty.length > 1) q.ok = true
    if (k.stoi === 'lampa') zapal(g, p, q)
  } else {
    if (!wKole(p, k)) refuse('Trzeba podejść bliżej')
    if (!g.ready(p, 'misja', 300)) return
  }
  if (k.need) postep(g, p, m, k)
  else dalej(g, p, m)
}

const trwajace = (p: Player, co: MisjaKrok['co']): [Misja, MisjaKrok][] =>
  p.misje.flatMap(m => {
    const k = m.offer ? undefined : krokTeraz(m)
    return k?.co === co ? [[m, k] as [Misja, MisjaKrok]] : []
  })

export function gest(g: Game, p: Player, id: GestureId): void {
  const mem = pamietaj(g)
  mem.gesty.set(p.id, {gest: id, at: g.time})
  for (const [m, k] of trwajace(p, 'gest')) gestKroku(g, p, m, k, id)
  if (id === 'macha') pomachane(g, p, mem)
  // Drugi gracz mógł na to czekać ze swoim gestem
  for (const {player: q} of g.sessions.values()) {
    if (q === p || !q.misje.length || distance(p.x, p.y, q.x, q.y) > RAZEM) continue
    const his = mem.gesty.get(q.id)
    if (his?.gest !== id || g.time - his.at > RAZEM_S * 1000) continue
    for (const [m, k] of trwajace(q, 'gest')) if (k.warunek === 'razem') gestKroku(g, q, m, k, id)
  }
}

function gestKroku(g: Game, p: Player, m: Misja, k: MisjaKrok, id: GestureId): void {
  if (k.punkty) {
    const q = id === k.gesty![0] ? punkt(p, k, 4) : null
    if (q) zalicz(g, p, m, k, q)
    return
  }
  if (id !== k.gesty![k.have ?? 0] || !wKole(p, k)) return
  if (k.warunek === 'razem') {
    const {gesty} = pamietaj(g)
    const near = [...g.sessions.values()].some(({player: q}) => {
      const his = gesty.get(q.id)
      return q !== p && his?.gest === id && g.time - his.at <= RAZEM_S * 1000 && distance(p.x, p.y, q.x, q.y) <= RAZEM
    })
    if (!near) {
      czekaNaDrugiego(g, p, id)
      return
    }
  }
  postep(g, p, m, k)
}

/** Druga osoba nie zna cudzej misji, więc sama dostaje prośbę o ten sam gest */
function czekaNaDrugiego(g: Game, p: Player, id: GestureId): void {
  const q = obok(g, p)
  if (!q) {
    g.toast(p, msg('Nikogo tu nie ma. Stańcie obok siebie i zróbcie to razem.'))
    return
  }
  g.toast(p, msg('Teraz {kto}! {n} sekund na ten sam gest.', {kto: q.name, n: RAZEM_S}))
  if (g.ready(q, 'gest-razem', 5000))
    g.toast(q, msg('{kto} czeka na ten sam gest: {gest}. Masz {n} sekund!', {kto: p.name, gest: msg(GESTURES[id]), n: RAZEM_S}))
}

/** Każdy maszynista liczy się raz na minutę */
function pomachane(g: Game, p: Player, mem: Pamiec): void {
  for (const [m, k] of trwajace(p, 'licz')) {
    if (k.licznik!.co !== 'maszynista') continue
    for (const t of g.world.pojazdy()) {
      if (!t.driver || t.owner === p.id || t.motion.v < 0.3) continue
      const at = g.trainSpot(t)
      const key = `${p.id}:${t.id}`
      if (distance(at.x, at.y, p.x, p.y) > 12 || (mem.machane.get(key) ?? 0) > g.time - 20_000) continue
      mem.machane.set(key, g.time)
      if (postep(g, p, m, k)) break
    }
  }
}

export function krzyk(g: Game, p: Player): void {
  if (!p.misje.length || !g.ready(p, 'misja-krzyk', 700)) return
  for (const [m, k] of trwajace(p, 'krzyk')) {
    if (k.punkty) {
      const q = punkt(p, k, 5)
      if (q) zalicz(g, p, m, k, q)
    } else if (wKole(p, k)) postep(g, p, m, k)
  }
}

/** Gdzie spadła śnieżka albo pomidor */
export function rzut(g: Game, p: Player, x: number, y: number): void {
  // Z przyłożenia się nie liczy
  for (const [m, k] of trwajace(p, 'rzut'))
    if (distance(x, y, k.at!.x, k.at!.y) <= 1.4 && distance(p.x, p.y, k.at!.x, k.at!.y) >= 2) postep(g, p, m, k)
}

function liczy(g: Game, p: Player, pasuje: (l: Licznik) => boolean, n = 1): void {
  if (!p.misje.length) return
  for (const [m, k] of trwajace(p, 'licz')) if (pasuje(k.licznik!)) postep(g, p, m, k, n)
}

export const znalezisko = (g: Game, p: Player, grupa: FindGroup): void =>
  liczy(g, p, l => l.co === 'znalezisko' && (!l.grupa || l.grupa === grupa))

export const ryba = (g: Game, p: Player, cm: number): void => liczy(g, p, l => l.co === 'ryba' && cm >= (l.min ?? 0))

const LICZNIKI: Partial<Record<Stat, Licznik['co']>> = {pasazerowie: 'pasazer', zakupy: 'zakup', uratowani: 'ratunek', odkryte: 'odkrycie'}

/** Wołane przy każdej zmianie licznika gracza */
export function licznik(g: Game, p: Player, stat: Stat, n: number): void {
  const co = LICZNIKI[stat]
  if (co) liczy(g, p, l => l.co === co, n)
}
