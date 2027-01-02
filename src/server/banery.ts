import {createHash} from 'node:crypto'
import {appendFileSync, mkdirSync, readdirSync, readFileSync, renameSync, statSync, unlinkSync, writeFileSync} from 'node:fs'
import {dirname, join} from 'node:path'
import {type BanerInfo, MIESIECY_MAX, ODSTAPIENIE_DNI, type Powod, POWODY} from '../shared/banery.ts'
import {GRAFIKA_MAX, NOSNIKI, rozmiarGrafiki} from '../shared/catalog/tablice.ts'
import {chunkAt} from '../shared/geo.ts'
import {type Msg, msg} from '../shared/i18n/tlumacz.ts'
import {zaDni, zaMiesiecy} from '../shared/terminy.ts'
import {skrot} from './api/hamulec.ts'
import {dropOzdoba} from './do/ozdoby.ts'
import {tellLater} from './do/ziemia.ts'
import type {Game} from './game.ts'
import {KLUCZE} from './klucze.ts'
import {accountWith} from './konta.ts'
import {LIMITY} from './limity-banerow.ts'
import type {Ozdoba, Player} from './types.ts'
import {readWebp} from './webp.ts'
import {findPurchase, giveBack, onAsk, onBack, onPaid, type Zakup, zaBaner} from './zakupy.ts'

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
 * inni. Numer banera jest w zakupie, więc zapłacony baner nie ginie, choćby zginęła grafika. Czas liczy banery-czas.ts.
 */
export interface Baner {
  id: number
  player: number
  type: string
  live?: Grafika
  next?: Grafika
  /** Numer pierwszego zakupu; bez niego to dopiero szkic */
  bought?: string
  /** Numery zakupów, po jednym na miesiąc. Przedłużenie po wygaśnięciu zaczyna tę listę od nowa. */
  paid: string[]
  /** Kiedy pierwszy raz zobaczyli go inni: od tej chwili idzie opłacony czas */
  start?: number
  /** Kiedy opłacony czas minął. Od tej pory baneru nie ma w świecie, a grafika czeka na przedłużenie. */
  ended?: number
  /** Miejsce, z którego wtedy zniknął */
  spot?: Ozdoba
  /** O czym właściciel już usłyszał: że koniec jest blisko albo że już był */
  told?: 'blisko' | 'koniec'
  /** Skrót miejsca, z którego go kupiono; znika po akceptacji albo dobę po odrzuceniu */
  from?: string
  /** Jakaś grafika już na nim wisiała, więc odrzucenie następnej nie oddaje pieniędzy: inaczej ktoś wisiałby za darmo */
  used?: boolean
  ozdoba: number | null
  /** Schowany po zgłoszeniach, dopóki ktoś na niego nie spojrzy */
  hidden?: boolean
  /** Ktoś już sprawdził zgłoszenia tej grafiki i uznał ją za dobrą, więc nie znika od następnych */
  checked?: string
  /** Spór w banku: nie wisi, dopóki się nie skończy */
  frozen?: boolean
  /** Już go nie będzie: pieniądze wracają albo nikt go w porę nie przedłużył */
  gone?: 'odrzucony' | 'zwrot' | 'koniec'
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
const DAY = 24 * HOUR
const DRAFT_MS = 48 * HOUR
const DRAFTS = 2
/** Zapłaconych na jedną osobę */
const MOST = 40
/** Tylu różnych graczy musi zgłosić baner, żeby zniknął do ponownej oceny */
export const REPORTS = 3
/** Od tego poziomu zgłoszenie liczy się do zniknięcia; świeżą postać robi się w sekundę */
export const REPORT_LEVEL = 2
/** Niezapłacone szkice i wszystko razem, w bajtach */
const DRAFTS_ROOM = 60 * 1024 * 1024
const ROOM = 600 * 1024 * 1024

/** Zapisuje zmianę i mówi o niej właścicielowi, żeby baner bez miejsca nie czekał na niego po cichu */
export function save(g: Game, b: Baner): void {
  g.world.touch('baner', b)
  if (b.player) g.out.player(b.player, 'banery')
}

/** Nazwa pod /banery/, w takiej postaci trzyma ją ozdoba */
const fileName = (hash: string): string => `${hash}.webp`
/** Czy ten baner widzą teraz wszyscy */
const shown = (b: Baner): boolean => !!(b.live && b.bought && !b.hidden && !b.frozen && !b.ended && !b.gone)

export function standing(g: Game, b: Baner): Ozdoba | null {
  const o = b.ozdoba === null ? undefined : g.world.ozdoby.get(b.ozdoba)
  return o?.type === b.type ? o : null
}

/** Grafika na postawionym nośniku idzie za tym, co wolno pokazać, a czas rusza, gdy pierwszy raz ją widać */
export function sync(g: Game, b: Baner): void {
  const o = standing(g, b)
  if (o && shown(b)) b.start ??= Date.now()
  save(g, b)
  const image = shown(b) ? fileName(b.live!.hash) : undefined
  if (!o || o.image === image) return
  if (image) o.image = image
  else delete o.image
  g.world.touch('ozdoba', o)
  g.out.chunk(chunkAt(o.x, o.y), 'ozdoby', [o])
}

// --- Czas ---

/** Do kiedy jest opłacony; null, dopóki nikt inny go nie widział */
export const endOf = (b: Baner): number | null =>
  b.start === undefined ? null : b.paid.length ? zaMiesiecy(b.start, b.paid.length) : b.start

/** Wpłaty za miesiące, które się jeszcze nie skończyły */
const unspent = (b: Baner): string[] =>
  b.ended ? [] : b.paid.filter((_, i) => b.start === undefined || zaMiesiecy(b.start, i + 1) > Date.now())

/** Ile wraca z `i`-tej wpłaty: za dni, które minęły, płaci się po równo, a miesiąc, który nie ruszył, wraca cały */
function unused(b: Baner, i: number, amount: number): number {
  if (b.ended) return 0
  if (b.start === undefined) return amount
  const from = i ? zaMiesiecy(b.start, i) : b.start
  const used = Math.max(0, (Date.now() - from) / (zaMiesiecy(b.start, i + 1) - from))
  return used < 1 ? Math.ceil(amount * (1 - used)) : 0
}

/** Ostatnia wpłata, jeśli można jeszcze od niej odstąpić, i ile z niej wraca */
export function undoable(g: Game, b: Baner): {z: Zakup; until: number; back: number} | null {
  const nr = b.paid.at(-1)
  const z = nr !== undefined && !b.gone && !b.ended ? findPurchase(g, one => one.nr === nr) : undefined
  if (z?.status !== 'zaplacone') return null
  const until = zaDni(z.at, ODSTAPIENIE_DNI)
  const back = Date.now() > until ? 0 : unused(b, b.paid.length - 1, z.amount)
  return back ? {z, until, back} : null
}

export function infoOf(g: Game, b: Baner): BanerInfo {
  const state = b.gone
    ? b.gone === 'koniec'
      ? 'koniec'
      : 'odrzucony'
    : b.frozen
      ? 'wstrzymany'
      : !b.bought
        ? 'szkic'
        : b.ended
          ? 'minal'
          : b.hidden
            ? 'sprawdzany'
            : b.next
              ? b.live
                ? 'zmiana'
                : 'czeka'
              : b.live
                ? 'wisi'
                : 'pusty'
  const undo = undoable(g, b)
  const {id, type, why, note} = b
  return {
    id,
    type,
    state,
    picture: (b.next ?? b.live)?.hash ?? null,
    ozdoba: standing(g, b)?.id ?? null,
    ...(why && {why}),
    ...(note && {note}),
    until: b.ended ?? endOf(b),
    months: b.paid.length,
    stop: notLonger(g, b),
    ...(undo && {undo: {until: undo.until, back: undo.back, currency: undo.z.currency}})
  }
}

export const banersOf = (g: Game, player: number): BanerInfo[] =>
  [...g.world.banery.values()].filter(b => b.player === player).map(b => infoOf(g, b))

export function tell(g: Game, player: number, text: Msg, tone: 'dobrze' | 'zle'): void {
  const p = g.world.players.get(player)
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

/** Czy ktoś właśnie płaci za ten baner */
export const paying = (g: Game, b: Baner): boolean => !!findPurchase(g, z => z.ref === String(b.id) && z.status === 'czeka')

function drop(g: Game, b: Baner): void {
  g.world.banery.delete(b.id)
  g.world.forget('baner', b.id)
}

/** Usuwa stare szkice, dawno odrzucone banery i pliki, do których nic już nie prowadzi */
export function tidy(g: Game, now = Date.now()): void {
  const used = new Set<string>()
  for (const b of g.world.banery.values()) {
    if (b.gone ? b.at < now - (b.player ? 90 : 1) * DAY : !b.bought && b.at < now - DRAFT_MS && !paying(g, b)) {
      drop(g, b)
      continue
    }
    for (const p of [b.live, b.next]) if (p) used.add(fileName(p.hash))
    if (b.from && b.gone && b.at < now - DAY) {
      delete b.from
      save(g, b)
    }
  }
  const left = g.world.noted<Slad[]>(LEFT, [])
  const fresh = left.filter(s => s.at > now - PAUSE_MS)
  if (fresh.length < left.length) g.world.note(LEFT, fresh)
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

// --- Kto może kupić ---

const BLOCKED = 'banery-blokady'
/** Osoby, którym nie sprzedajemy banerów, dopóki ktoś nie odblokuje ich w panelu */
export const blocked = (g: Game): number[] => g.world.noted<number[]>(BLOCKED, [])
const LOCKED = 'Twoje banery nie przeszły, więc kasa z banerami jest dla ciebie na razie zamknięta.'
const PAUSE_MS = 30 * DAY
/** Zwroty po usuniętych kontach, po jednym wpisie na zwrot. Same skróty: miejsca i sposobów logowania, bez numeru gracza. */
const LEFT = 'banery-po-kontach'
interface Slad {
  who: string[]
  at: number
}
export const signsOf = (g: Game, p: Player, from?: string): string[] => [
  ...(accountWith(g.world, p)?.ways ?? []).map(w => skrot(`konto ${w.kind} ${w.id}`)),
  ...(from ? [from] : [])
]

/** Kto kupuje i odstępuje w kółko, kosztuje przy każdym obrocie. Usunięcie konta tego nie zeruje. */
function wavering(g: Game, player: number, from?: string): string | null {
  const recent = Date.now() - PAUSE_MS
  const own = [...g.world.zakupy.values()].filter(z => z.player === player && zaBaner(z) && z.why === 'odstapienie' && z.at > recent).length
  if (own >= LIMITY.odstapien) return WAVERS
  const p = g.world.players.get(player)
  const who = p ? signsOf(g, p, from) : []
  const left = g.world.noted<Slad[]>(LEFT, []).filter(s => s.at > recent && s.who.some(w => who.includes(w))).length
  // Z tego samego domu może kupować ktoś zupełnie inny, więc bez wypominania
  return own + left >= LIMITY.odstapien ? 'Kasa z banerami ma teraz przerwę. Zapraszamy za parę tygodni.' : null
}
const WAVERS = 'Dwa razy zmieniasz zdanie, więc kasa z banerami ma przerwę. Zapraszamy za parę tygodni.'

function lock(g: Game, b: Baner, hash: string): void {
  if (blocked(g).includes(b.player)) return
  g.world.note(BLOCKED, [...blocked(g), b.player])
  log('blokada', b, hash)
}

export function unlock(g: Game, player: number): void {
  if (!blocked(g).includes(player)) return
  g.world.note(
    BLOCKED,
    blocked(g).filter(id => id !== player)
  )
  log('odblokowanie', {player})
  tell(g, player, 'Możesz znowu kupować banery. Niech ten następny przejdzie.', 'dobrze')
}

/**
 * Wszystko, co zajmuje miejsce w dziennym limicie. Otwarta kasa też, bo da się ją zapłacić w każdej chwili, a po wpłacie
 * odmowa kosztuje tyle samo co odrzucony baner.
 */
export function unproven(g: Game, now = Date.now()): {player: number; from?: string}[] {
  const banners = [...g.world.banery.values()].filter(b => b.bought && !b.used && (!b.gone || b.at > now - DAY))
  const orders = [...g.world.zakupy.values()].filter(
    z => z.product === 'baner' && (z.status === 'czeka' || z.why === 'bez-gracza') && z.at > now - DAY
  )
  return [...banners, ...orders]
}

/** Dlaczego ta osoba nie kupi teraz nowego banera; null = może. `from` to skrót miejsca, z którego pyta. */
export function notNow(g: Game, p: Player, from: string): string | null {
  if (blocked(g).includes(p.id)) return LOCKED
  const pause = wavering(g, p.id, from)
  if (pause) return pause
  const mine = [...g.world.banery.values()].filter(b => b.player === p.id && b.bought)
  const current = mine.filter(b => !b.gone && !b.ended)
  if (current.length >= MOST) return 'Masz już tyle banerów, że starczy na całe województwo'
  if (current.length && !mine.some(b => b.used)) return 'Twój baner czeka jeszcze na akceptację. Następny kupisz, gdy ktoś go obejrzy.'
  // Własna otwarta kasa nie przeszkadza: zamknie się, zanim otworzy się następna
  const taken = unproven(g).filter(one => one.player !== p.id || 'bought' in one)
  if (taken.length >= LIMITY.naSerwerze) return 'Kolejka banerów do obejrzenia jest na dziś pełna. Zapraszamy jutro.'
  if (taken.filter(one => one.from === from).length >= LIMITY.zMiejsca)
    return 'Z twojej okolicy mamy na dziś dość nowych banerów. Zapraszamy jutro.'
  return null
}

/** Dlaczego nie da się teraz dopłacić do tego banera następnego miesiąca; null = da się */
export function notLonger(g: Game, b: Baner): string | null {
  if (b.gone || !b.bought) return 'Tego banera nie ma już jak przedłużyć'
  if (blocked(g).includes(b.player)) return LOCKED
  if (b.frozen) return 'Bank sprawdza płatność za ten baner'
  if (b.hidden) return 'Ktoś zgłosił ten baner. Przedłużysz go, gdy go sprawdzimy.'
  if (!b.used) return 'Przedłużysz go, gdy ktoś go zatwierdzi'
  const pause = wavering(g, b.player)
  if (pause) return pause
  const months = b.ended ? 1 : b.paid.length + 1
  const far = b.ended || b.start === undefined ? months > MIESIECY_MAX : zaMiesiecy(b.start, months) > zaMiesiecy(Date.now(), MIESIECY_MAX)
  return far ? 'Dalej niż na rok naprzód się nie da' : null
}

// --- Wgrywanie ---

const ENDED = 'Czas tego banera minął. Najpierw go przedłuż.'

/** Nowy szkic albo nowa grafika na zapłacony baner. Napis zamiast wyniku to powód odmowy. */
export function upload(g: Game, p: Player, type: string, file: Buffer, id: number | null, from: string): Baner | string {
  if (!NOSNIKI.has(type)) return 'Nie ma takiego nośnika'
  const paidFor = id !== null && !!g.world.banery.get(id)?.bought
  const why = paidFor ? (blocked(g).includes(p.id) ? LOCKED : null) : notNow(g, p, from)
  if (why) return why
  const picture = file.length > GRAFIKA_MAX ? null : readWebp(file)
  const size = rozmiarGrafiki(type)
  if (!picture || picture.w !== size.w || picture.h !== size.h) return 'Ta grafika nie pasuje. Wgraj ją jeszcze raz.'
  const all = [...g.world.banery.values()]
  if (weight(all) > ROOM) return 'Magazyn banerów jest pełny. Spróbuj za parę dni.'

  if (id !== null) {
    const b = g.world.banery.get(id)
    if (!b || b.player !== p.id || b.gone) return 'Nie ma takiego banera'
    if (b.frozen) return 'Bank sprawdza płatność za ten baner'
    if (b.ended) return ENDED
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
    paid: [],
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

onAsk('baner', (g, p, ref, from) => {
  if (!KLUCZE.admin) return 'Banerów na razie nie sprzedajemy'
  const b = g.world.banery.get(Number(ref))
  // „1e2” to też liczba, ale zakup musi mieć zawsze ten sam numer
  if (!b || String(b.id) !== ref || b.player !== p.id || b.gone || !b.next) return 'Wgraj grafikę jeszcze raz'
  if (b.bought) return 'Ten baner jest już opłacony'
  return notNow(g, p, from)
})

onPaid('baner', (g, p, z) => {
  const id = Number(z.ref)
  // Odrzucony w trakcie sporu, który bank rozstrzygnął dla nas
  if (g.world.banery.get(id)?.gone) return 'bez-banera'
  // Szkic mógł przepaść, zanim doszedł przelew. Zapłacony baner i tak się należy, tylko grafikę trzeba wgrać od nowa.
  const b = g.world.banery.get(id) ?? {id, player: p.id, type: 'baner-plot', paid: [], ozdoba: null, reports: [], at: Date.now()}
  b.player = p.id
  b.bought = z.nr
  // Ta sama wpłata wraca tu po wygranym sporze i nie jest drugim miesiącem
  if (!b.paid.includes(z.nr)) b.paid.push(z.nr)
  if (z.from) b.from = z.from
  delete z.from
  delete b.frozen
  g.world.banery.set(id, b)
  sync(g, b)
  return
})

onBack('baner', (g, _p, z) => {
  const b = g.world.banery.get(Number(z.ref))
  // Miesiąc, który już minął i został przedłużony następnym, nie zabiera tego następnego
  if (!b?.paid.includes(z.nr) || b.gone) return
  if (z.status === 'spor') {
    b.frozen = true
    sync(g, b)
  } else finish(g, b, 'zwrot')
})

/** Baner znika ze świata razem z nośnikiem, a miesiące, których nikt już nie wykorzysta, wracają do gracza */
export function finish(g: Game, b: Baner, how: NonNullable<Baner['gone']>): void {
  const o = standing(g, b)
  if (o) dropOzdoba(g, o)
  const back = new Set(unspent(b))
  b.gone = how
  b.ozdoba = null
  b.at = Date.now()
  b.reports = []
  delete b.live
  delete b.next
  delete b.hidden
  delete b.frozen
  delete b.spot
  save(g, b)
  for (const z of g.world.zakupy.values()) if (back.has(z.nr) && z.status === 'zaplacone') giveBack(g, z, `${how}-baner`)
}

// --- Stawianie ---

/** Baner, który ten gracz może właśnie postawić, albo powód odmowy */
export function toHang(g: Game, p: Player, id: unknown, type: string): Baner | string {
  const b = typeof id === 'number' ? g.world.banery.get(id) : undefined
  if (!b || b.player !== p.id || !b.bought || b.gone) return 'Nie ma takiego banera'
  if (b.ended) return ENDED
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

/**
 * Usunięta postać zabiera swoje banery i zgłoszenia, a pieniądze za niewykorzystane dni wracają. Zwroty czekają w zakupach,
 * więc niczego tu nie wstrzymuje ani nie gubi Stripe, który akurat milczy. `from` to skrót miejsca, z którego ktoś usuwa konto.
 * Pliki po banerach sprzątnie `tidy`.
 */
export function forgetBanery(g: Game, p: Player, from?: string): void {
  const bought = [...g.world.zakupy.values()].filter(z => z.player === p.id && zaBaner(z))
  for (const b of g.world.banery.values()) {
    if (b.player !== p.id) {
      if (!b.reports.some(r => r.player === p.id)) continue
      b.reports = b.reports.filter(r => r.player !== p.id)
      save(g, b)
      continue
    }
    if (b.bought && !b.gone) {
      // Przed `finish`, bo ono oddaje cały miesiąc, który trwa
      for (const z of bought) {
        const i = b.paid.indexOf(z.nr)
        const back = i < 0 ? 0 : unused(b, i, z.amount)
        if (back && z.status === 'zaplacone') giveBack(g, z, 'usuniete-konto', back)
        if (back && z.status === 'spor') z.back = back
      }
      log('wycofany', b)
      finish(g, b, 'zwrot')
    }
    if (!b.bought || b.used) {
      drop(g, b)
      continue
    }
    // Bezimienny zostaje jeszcze dobę: inaczej usunięcie konta zwalniałoby miejsce w dziennym limicie
    b.player = 0
    delete b.why
    delete b.note
    save(g, b)
  }
  const recent = Date.now() - PAUSE_MS
  const refunds = bought.filter(z => (z.status === 'do-zwrotu' || z.status === 'zwrot') && z.at > recent).length
  const locked = blocked(g).includes(p.id)
  const count = locked ? Math.max(refunds, LIMITY.odstapien) : refunds
  const who = signsOf(g, p, from)
  if (count && who.length)
    g.world.note(LEFT, [...g.world.noted<Slad[]>(LEFT, []), ...Array.from({length: count}, (): Slad => ({who, at: Date.now()}))])
  if (locked)
    g.world.note(
      BLOCKED,
      blocked(g).filter(id => id !== p.id)
    )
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
    .filter(b => b.bought && !b.gone && ((b.next && !b.ended) || b.hidden || b.reports.length))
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
  delete b.from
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
  if (fresh)
    tell(
      g,
      b.player,
      standing(g, b) ? 'Baner zatwierdzony. Widzą go już wszyscy.' : 'Baner zatwierdzony. Zostało go postawić na swojej działce.',
      'dobrze'
    )
  return true
}

export function reject(g: Game, b: Baner, hash: string, why: Powod, note: string, block: boolean): boolean {
  const picture = inQuestion(b)
  if (!picture || picture.hash !== hash || b.gone) return false
  b.why = why
  if (note) b.note = note
  else delete b.note
  log('odrzucony', b, hash, why, note)
  if (block) lock(g, b, hash)
  const reason = msg(POWODY[why])
  if (b.next && b.used) {
    delete b.next
    sync(g, b)
    const text = b.live
      ? 'Nowa grafika na baner odrzucona: {powod}. Zostaje stara.'
      : 'Nowa grafika na baner odrzucona: {powod}. Wgraj inną.'
    tell(g, b.player, msg(text, {powod: reason}), 'zle')
    return true
  }
  finish(g, b, 'odrzucony')
  const rejected = [...g.world.banery.values()].filter(one => one.player === b.player && one.gone === 'odrzucony')
  if (rejected.length >= LIMITY.odrzuconych) lock(g, b, hash)
  const text = b.ended ? 'Baner odrzucony: {powod}. Czas i tak już minął.' : 'Baner odrzucony: {powod}. Pieniądze wracają do ciebie.'
  tell(g, b.player, msg(text, {powod: reason}), 'zle')
  return true
}

// --- Dziennik ---

export interface Wpis {
  at: string
  what: string
  baner?: number
  player: number
  hash?: string
  why?: string
  note?: string
}

/** Zwykły plik, do którego tylko się dopisuje: przeżywa nowy świat i da się go przeczytać bez gry */
export function log(what: string, {id, player}: {id?: number; player: number}, hash?: string, why?: string, note?: string): void {
  const line: Wpis = {
    at: new Date().toISOString(),
    what,
    ...(id && {baner: id}),
    player,
    ...(hash && {hash}),
    ...(why && {why}),
    ...(note && {note})
  }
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
