import {createHash} from 'node:crypto'
import {appendFileSync, mkdirSync, readdirSync, readFileSync, renameSync, statSync, unlinkSync, writeFileSync} from 'node:fs'
import {dirname, join} from 'node:path'
import {type BanerInfo, type Powod, POWODY} from '../shared/banery.ts'
import {GRAFIKA_MAX, NOSNIKI, rozmiarGrafiki} from '../shared/catalog/tablice.ts'
import {chunkAt} from '../shared/geo.ts'
import {type Msg, msg} from '../shared/i18n/tlumacz.ts'
import {dropOzdoba} from './do/ozdoby.ts'
import {tellLater} from './do/ziemia.ts'
import type {Game} from './game.ts'
import {KLUCZE} from './klucze.ts'
import type {Ozdoba, Player} from './types.ts'
import {readWebp} from './webp.ts'
import {findPurchase, giveBack, onAsk, onBack, onPaid} from './zakupy.ts'

interface Grafika {
  /** SHA-256 treści i zarazem nazwa pliku */
  hash: string
  bytes: number
}
interface Zgloszenie {
  player: number
  /** Skrót miejsca, z którego przyszło; sam adres nie jest nigdzie zapisany */
  from: string
  why: Powod
  at: number
}

/**
 * Baner z grafiką gracza. `next` czeka na decyzję i widzi go tylko właściciel, a `live` ktoś zatwierdził i tylko to widzą
 * inni. Numer banera jest w zakupie, więc zapłacony baner nie ginie, choćby zginęła grafika.
 */
export interface Baner {
  id: number
  player: number
  type: string
  live?: Grafika
  next?: Grafika
  /** Numer zapłaconego zakupu */
  bought?: string
  /** Jakaś grafika już na nim wisiała, więc odrzucenie następnej nie oddaje pieniędzy: inaczej ktoś wisiałby za darmo */
  used?: boolean
  ozdoba: number | null
  /** Schowany po zgłoszeniach, dopóki ktoś na niego nie spojrzy */
  hidden?: boolean
  /** Ktoś już sprawdził zgłoszenia tej grafiki i uznał ją za dobrą, więc nie znika od następnych */
  checked?: string
  /** Spór w banku: nie wisi, dopóki się nie skończy */
  frozen?: boolean
  /** Koniec: pieniądze wróciły albo wracają */
  gone?: 'odrzucony' | 'zwrot'
  why?: Powod
  note?: string
  reports: Zgloszenie[]
  /** Wgrany albo zmieniony; od tego liczy się kolejka i wiek szkicu */
  at: number
}

/** Obok bazy, więc kopia zapasowa świata bierze je ze sobą */
const FOLDER = join(dirname(process.env.DANE ?? 'dane/swiat.db'), 'banery')
const DIARY = join(FOLDER, 'dziennik.jsonl')

const HOUR = 60 * 60_000
const DRAFT_MS = 48 * HOUR
const DRAFTS = 2
/** Zapłaconych na jedną osobę */
const MOST = 40
/** Tylu różnych graczy musi zgłosić baner, żeby zniknął do ponownej oceny */
export const REPORTS = 3
/** Od tego poziomu zgłoszenie liczy się do zniknięcia; świeżą postać robi się w sekundę */
export const REPORT_LEVEL = 2
/** Po tylu odrzuconych banerach nie sprzedajemy następnych, bo każdy zwrot kosztuje */
export const STRIKES = 3
/** Niezapłacone szkice i wszystko razem, w bajtach */
const DRAFTS_ROOM = 60 * 1024 * 1024
const ROOM = 600 * 1024 * 1024

const save = (g: Game, b: Baner): void => g.world.touch('baner', b)
const minePaid = (g: Game, player: number): Baner[] => [...g.world.banery.values()].filter(b => b.player === player && b.bought && !b.gone)

/** Nazwa pod /banery/, w takiej postaci trzyma ją ozdoba */
const fileName = (hash: string): string => `${hash}.webp`
/** Czy ten baner widzą teraz wszyscy */
const shown = (b: Baner): boolean => !!(b.live && b.bought && !b.hidden && !b.frozen && !b.gone)

function standing(g: Game, b: Baner): Ozdoba | null {
  const o = b.ozdoba === null ? undefined : g.world.ozdoby.get(b.ozdoba)
  return o?.type === b.type ? o : null
}

/** Grafika na postawionym nośniku idzie za tym, co wolno pokazać */
function sync(g: Game, b: Baner): void {
  save(g, b)
  const o = standing(g, b)
  const image = shown(b) ? fileName(b.live!.hash) : undefined
  if (!o || o.image === image) return
  if (image) o.image = image
  else delete o.image
  g.world.touch('ozdoba', o)
  g.out.chunk(chunkAt(o.x, o.y), 'ozdoby', [o])
}

export function infoOf(g: Game, b: Baner): BanerInfo {
  const state = b.gone
    ? 'odrzucony'
    : b.frozen
      ? 'wstrzymany'
      : !b.bought
        ? 'szkic'
        : b.hidden
          ? 'sprawdzany'
          : b.next
            ? b.live
              ? 'zmiana'
              : 'czeka'
            : b.live
              ? 'wisi'
              : 'pusty'
  const {id, type, why, note} = b
  return {
    id,
    type,
    state,
    picture: (b.next ?? b.live)?.hash ?? null,
    ozdoba: standing(g, b)?.id ?? null,
    ...(why && {why}),
    ...(note && {note})
  }
}

export const banersOf = (g: Game, player: number): BanerInfo[] =>
  [...g.world.banery.values()].filter(b => b.player === player).map(b => infoOf(g, b))

function tell(g: Game, b: Baner, text: Msg, tone: 'dobrze' | 'zle' | 'info'): void {
  const p = g.world.players.get(b.player)
  if (!p) return
  if (g.isOnline(p.id)) g.toast(p, text, tone)
  else tellLater(g, p, text)
}

// --- Pliki ---

const fileOf = (hash: string): string => join(FOLDER, fileName(hash))

export function pictureFile(hash: string): Buffer | null {
  if (!/^[0-9a-f]{64}$/.test(hash)) return null
  try {
    return readFileSync(fileOf(hash))
  } catch {
    return null
  }
}

/** Grafika, którą wolno pokazać każdemu. Czekająca i odrzucona nie wychodzą nawet do kogoś, kto zna ich nazwę. */
export const publicPicture = (g: Game, hash: string): Buffer | null => {
  for (const b of g.world.banery.values()) if (b.live?.hash === hash && shown(b)) return pictureFile(hash)
  return null
}

function store(data: Buffer): Grafika {
  const hash = createHash('sha256').update(data).digest('hex')
  mkdirSync(FOLDER, {recursive: true})
  // Najpierw obok, potem podmiana: po awarii w połowie zapisu nie zostaje ucięty plik pod dobrą nazwą
  const part = `${fileOf(hash)}.czesc`
  writeFileSync(part, data)
  renameSync(part, fileOf(hash))
  return {hash, bytes: data.length}
}

const weight = (list: Iterable<Baner>): number => {
  let sum = 0
  for (const b of list) sum += (b.live?.bytes ?? 0) + (b.next?.bytes ?? 0)
  return sum
}

/** Czy ktoś właśnie płaci za ten szkic */
const paying = (g: Game, b: Baner): boolean => !!findPurchase(g, z => z.ref === String(b.id) && z.status === 'czeka')

function drop(g: Game, b: Baner): void {
  g.world.banery.delete(b.id)
  g.world.forget('baner', b.id)
}

/** Usuwa stare szkice, dawno odrzucone banery i pliki, do których nic już nie prowadzi */
export function tidy(g: Game, now = Date.now()): void {
  const used = new Set<string>()
  for (const b of g.world.banery.values()) {
    if (b.gone ? b.at < now - 90 * 24 * HOUR : !b.bought && b.at < now - DRAFT_MS && !paying(g, b)) drop(g, b)
    else for (const p of [b.live, b.next]) if (p) used.add(fileName(p.hash))
  }
  let files: string[]
  try {
    files = readdirSync(FOLDER)
  } catch {
    return
  }
  for (const name of files) {
    if (used.has(name) || !/\.(?:webp|czesc)$/.test(name)) continue
    // Świeży plik może czekać na wpis w bazie, a ten zapisuje się co dwie sekundy
    if (statSync(join(FOLDER, name)).mtimeMs < now - HOUR) unlinkSync(join(FOLDER, name))
  }
}

export function tidyOften(game: () => Game): void {
  tidy(game())
  setInterval(() => tidy(game()), HOUR).unref()
}

// --- Wgrywanie ---

const BLOCKED = 'banery-blokady'
const isBlocked = (g: Game, player: number): boolean => {
  let strikes = 0
  for (const b of g.world.banery.values()) if (b.player === player && b.gone === 'odrzucony') strikes++
  return strikes >= STRIKES || g.world.noted<number[]>(BLOCKED, []).includes(player)
}

/** Nowy szkic albo nowa grafika na zapłacony baner. Napis zamiast wyniku to powód odmowy. */
export function upload(g: Game, p: Player, type: string, file: Buffer, id: number | null): Baner | string {
  if (!NOSNIKI.has(type)) return 'Nie ma takiego nośnika'
  if (isBlocked(g, p.id)) return 'Za dużo odrzuconych banerów. Więcej już nie przyjmiemy.'
  const picture = file.length > GRAFIKA_MAX ? null : readWebp(file)
  const size = rozmiarGrafiki(type)
  if (!picture || picture.w !== size.w || picture.h !== size.h) return 'Ta grafika nie pasuje. Wgraj ją jeszcze raz.'
  const all = [...g.world.banery.values()]
  if (weight(all) > ROOM) return 'Magazyn banerów jest pełny. Spróbuj za parę dni.'

  if (id !== null) {
    const b = g.world.banery.get(id)
    if (!b || b.player !== p.id || b.gone) return 'Nie ma takiego banera'
    if (b.frozen) return 'Bank sprawdza płatność za ten baner'
    if (b.type !== type && standing(g, b)) return 'Najpierw zdejmij baner, potem zmień nośnik'
    // Inny nośnik ma inny kształt, więc stara grafika już na niego nie wejdzie
    if (b.type !== type) delete b.live
    b.type = type
    b.next = store(picture.data)
    b.at = Date.now()
    delete b.why
    delete b.note
    sync(g, b)
    return b
  }

  const drafts = all.filter(b => !b.bought && !b.gone && !paying(g, b)).sort((a, b) => a.at - b.at)
  const mine = drafts.filter(b => b.player === p.id)
  for (const old of mine.slice(0, Math.max(0, mine.length - DRAFTS + 1))) drop(g, old)
  // Przy braku miejsca znika najstarszy szkic, a nie prawo do wgrania: inaczej jedna osoba zapchałaby sprzedaż wszystkim
  for (let i = 0, room = weight(drafts); room > DRAFTS_ROOM && i < drafts.length; i++) {
    room -= weight([drafts[i]!])
    drop(g, drafts[i]!)
  }
  const b: Baner = {
    id: g.world.newId(),
    player: p.id,
    type,
    next: store(picture.data),
    ozdoba: null,
    reports: [],
    at: Date.now()
  }
  g.world.banery.set(b.id, b)
  save(g, b)
  return b
}

/** Wyrzuca szkic, za który nikt nie płaci */
export function dropDraft(g: Game, p: Player, id: number): boolean {
  const b = g.world.banery.get(id)
  if (!b || b.player !== p.id || b.bought || b.gone || paying(g, b)) return false
  drop(g, b)
  return true
}

/** Najnowsza grafika dla właściciela, także ta, której nikt jeszcze nie zatwierdził */
export function ownPicture(g: Game, p: Player, id: number): Buffer | null {
  const b = g.world.banery.get(id)
  const picture = b?.player === p.id ? (b.next ?? b.live) : undefined
  return picture ? pictureFile(picture.hash) : null
}

// --- Kasa ---

onAsk('baner', (g, p, ref) => {
  if (!KLUCZE.admin) return 'Banerów na razie nie sprzedajemy'
  const b = g.world.banery.get(Number(ref))
  // „1e2” to też liczba, ale zakup musi mieć zawsze ten sam numer
  if (!b || String(b.id) !== ref || b.player !== p.id || b.gone || !b.next) return 'Wgraj grafikę jeszcze raz'
  if (b.bought) return 'Ten baner jest już opłacony'
  if (isBlocked(g, p.id)) return 'Za dużo odrzuconych banerów. Więcej już nie przyjmiemy.'
  if (minePaid(g, p.id).length >= MOST) return 'Masz już tyle banerów, że starczy na całe województwo'
  return null
})

onPaid('baner', (g, p, z) => {
  const id = Number(z.ref)
  // Szkic mógł przepaść, zanim doszedł przelew. Zapłacony baner i tak się należy, tylko grafikę trzeba wgrać od nowa.
  const b = g.world.banery.get(id) ?? {id, player: p.id, type: 'baner-plot', ozdoba: null, reports: [], at: Date.now()}
  b.player = p.id
  b.bought = z.nr
  delete b.frozen
  delete b.gone
  g.world.banery.set(id, b)
  sync(g, b)
})

onBack('baner', (g, _p, z) => {
  const b = g.world.banery.get(Number(z.ref))
  if (!b || b.bought !== z.nr || b.gone) return
  if (z.status === 'spor') {
    b.frozen = true
    sync(g, b)
  } else finish(g, b, 'zwrot')
})

/** Baner znika ze świata razem z nośnikiem. Zostaje po nim wpis, żeby właściciel widział dlaczego. */
function finish(g: Game, b: Baner, how: 'odrzucony' | 'zwrot'): void {
  const o = standing(g, b)
  if (o) dropOzdoba(g, o)
  b.gone = how
  b.ozdoba = null
  b.at = Date.now()
  b.reports = []
  delete b.live
  delete b.next
  delete b.hidden
  delete b.frozen
  save(g, b)
}

// --- Stawianie ---

/** Baner, który ten gracz może właśnie postawić, albo powód odmowy */
export function toHang(g: Game, p: Player, id: unknown, type: string): Baner | string {
  const b = typeof id === 'number' ? g.world.banery.get(id) : undefined
  if (!b || b.player !== p.id || !b.bought || b.gone) return 'Nie ma takiego banera'
  if (b.type !== type) return 'Ten baner ma inny nośnik'
  if (standing(g, b)) return 'Ten baner już gdzieś stoi. Najpierw go zdejmij.'
  return b
}

/** Wiąże baner z ozdobą, którą właśnie postawiono */
export function hang(g: Game, b: Baner, o: Ozdoba): void {
  b.ozdoba = o.id
  sync(g, b)
}

/** Zdejmuje baner z dowolnej odległości: zapłacony nie może przepaść tylko dlatego, że nie wiadomo, gdzie stoi */
export function takeDown(g: Game, p: Player, id: number): boolean {
  const b = g.world.banery.get(id)
  const o = b?.player === p.id ? standing(g, b) : null
  if (o) dropOzdoba(g, o)
  return !!o
}

// --- Gdy właściciel się zmienia albo znika ---

/** Blokada idzie za człowiekiem, gdy z dwóch jego postaci robi się jedna. Oddaje to, co ją cofa. */
export function passBlock(g: Game, from: number, to: number): () => void {
  const all = g.world.noted<number[]>(BLOCKED, [])
  if (!all.includes(from)) return () => undefined
  g.world.note(BLOCKED, [...new Set(all.map(id => (id === from ? to : id)))])
  return () => g.world.note(BLOCKED, all)
}

/** Usunięta postać zabiera swoje banery i zgłoszenia. Pliki po nich sprzątnie `tidy`. */
export function forgetBanery(g: Game, player: number): void {
  for (const b of g.world.banery.values()) {
    if (b.player === player) {
      takeDown(g, g.world.players.get(player)!, b.id)
      drop(g, b)
    } else if (b.reports.some(r => r.player === player)) {
      b.reports = b.reports.filter(r => r.player !== player)
      save(g, b)
    }
  }
}

// --- Zgłoszenia ---

export function report(g: Game, p: Player, ozdoba: number, why: Powod, from: string): string | null {
  const b = [...g.world.banery.values()].find(one => one.ozdoba === ozdoba && standing(g, one))
  if (!b || !shown(b)) return 'Tego banera już nie ma'
  if (b.player === p.id) return 'To twój baner. Możesz go po prostu zdjąć.'
  if (b.reports.some(r => r.player === p.id)) return 'To zgłoszenie już mamy'
  b.reports.push({player: p.id, from, why, at: Date.now()})
  b.reports = b.reports.slice(-50)
  // Trzy karty prywatne jednej osoby to jedno zgłoszenie
  const places = new Set(b.reports.filter(r => (g.world.players.get(r.player)?.level ?? 0) >= REPORT_LEVEL).map(r => r.from))
  if (places.size >= REPORTS && b.checked !== b.live!.hash) {
    b.hidden = true
    log('schowany', b, b.live!.hash, why)
  }
  sync(g, b)
  return null
}

// --- Decyzje ---

/** To, na co trzeba spojrzeć: najpierw schowane i zgłoszone, potem od najstarszych */
export const queue = (g: Game): Baner[] =>
  [...g.world.banery.values()]
    .filter(b => b.bought && !b.gone && (b.next || b.hidden || b.reports.length))
    .sort((a, b) => b.reports.length - a.reports.length || a.at - b.at)

/** Grafika, o której właśnie się decyduje */
export const inQuestion = (b: Baner): Grafika | undefined => b.next ?? b.live

/**
 * `hash` to grafika, którą widział oceniający. Gdy gracz podmienił ją w międzyczasie, decyzja przepada: inaczej wystarczyłoby
 * pokazać kotka i podłożyć coś innego w chwili kliknięcia.
 */
export function approve(g: Game, b: Baner, hash: string): boolean {
  const picture = inQuestion(b)
  if (!picture || picture.hash !== hash || b.gone) return false
  const fresh = !!b.next
  b.live = picture
  b.used = true
  // Pierwsza akceptacja nie chroni przed zgłoszeniami: dopiero grafika obejrzana po nich jest naprawdę sprawdzona
  if (fresh) delete b.checked
  else b.checked = picture.hash
  b.reports = []
  delete b.next
  delete b.hidden
  delete b.why
  delete b.note
  sync(g, b)
  log('zatwierdzony', b, hash)
  if (fresh) tell(g, b, 'Baner zatwierdzony. Widzą go już wszyscy.', 'dobrze')
  return true
}

export function reject(g: Game, b: Baner, hash: string, why: Powod, note: string, block: boolean): boolean {
  const picture = inQuestion(b)
  if (!picture || picture.hash !== hash || b.gone) return false
  b.why = why
  if (note) b.note = note
  else delete b.note
  log('odrzucony', b, hash, why, note)
  if (block && !isBlocked(g, b.player)) {
    g.world.note(BLOCKED, [...g.world.noted<number[]>(BLOCKED, []), b.player])
    log('blokada', b, hash)
  }
  const reason = msg(POWODY[why])
  if (b.next && b.used) {
    delete b.next
    sync(g, b)
    const text = b.live
      ? 'Nowa grafika na baner odrzucona: {powod}. Zostaje stara.'
      : 'Nowa grafika na baner odrzucona: {powod}. Wgraj inną.'
    tell(g, b, msg(text, {powod: reason}), 'zle')
    return true
  }
  const z = findPurchase(g, one => one.nr === b.bought)
  finish(g, b, 'odrzucony')
  if (z) giveBack(g, z, 'odrzucony-baner')
  tell(g, b, msg('Baner odrzucony: {powod}. Pieniądze wracają do ciebie.', {powod: reason}), 'zle')
  return true
}

// --- Dziennik ---

export interface Wpis {
  at: string
  what: string
  baner: number
  player: number
  hash: string
  why?: string
  note?: string
}

/** Zwykły plik, do którego tylko się dopisuje: przeżywa nowy świat i da się go przeczytać bez gry */
function log(what: string, b: Baner, hash: string, why?: string, note?: string): void {
  const line: Wpis = {at: new Date().toISOString(), what, baner: b.id, player: b.player, hash, ...(why && {why}), ...(note && {note})}
  mkdirSync(FOLDER, {recursive: true})
  appendFileSync(DIARY, `${JSON.stringify(line)}\n`)
}

export function diary(last: number): Wpis[] {
  try {
    const lines = readFileSync(DIARY, 'utf8').trimEnd().split('\n')
    return lines
      .slice(-last)
      .reverse()
      .map(line => JSON.parse(line) as Wpis)
  } catch {
    return []
  }
}
