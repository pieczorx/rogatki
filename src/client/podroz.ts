import {reactive} from 'vue'
import type {Point} from '../shared/geo.ts'
import {tr} from '../shared/i18n/tlumacz.ts'
import type {KrokPodrozy, Podroz, Przejazd} from '../shared/podroz.ts'
import type {StationInfo} from '../shared/protocol.ts'
import {audio} from './audio/audio.ts'
import {profile} from './profile.ts'
import {gdzieZnajomy, imieZnajomego} from './sledzenie.ts'
import {act, actions, openPanel, ster, toast, ui, wheel} from './state.ts'
import {NA_MIEJSCU, trop, ustawZnacznik, zdejmijZnacznik} from './trop.ts'
import {mojeMiejsce, nazwaCelu} from './ui/pamiec.ts'
import {dlugosc, naTrasie, przedSoba} from './ui/trasa.ts'
import {findPath, prosto} from './walk.ts'
import {world} from './world.ts'
import {wsiadanie} from './wsiadanie.ts'

/**
 * Prowadzenie do znacznika krok po kroku: dojdź, wsiądź, wysiądź, przesiądź się. Drogę liczy serwer, bo tylko on zna kursy,
 * a tu jest to, co się z nią dzieje, zanim przyjdzie następna odpowiedź: który krok trwa, dokąd patrzy strzałka i ile zostało.
 */
export const podroz = reactive({
  plan: null as Podroz | null,
  /** Pierwszy krok planu, którego gracz jeszcze nie zrobił */
  nr: 0,
  /** Kiedy przyszedł plan, w zegarze przeglądarki */
  od: 0,
  /** `sam`: gracz sam siedzi za sterem, więc strzałka patrzy prosto na cel; `brak`: nie ma żadnej drogi */
  stan: 'liczy' as 'liczy' | 'prowadzi' | 'sam' | 'brak',
  /** Przez chwilę po dojściu: pasek mówi wtedy, że to już tu */
  dotarl: null as {nazwa: string | null} | null
})

/** Co tyle ms plan liczy się od nowa, zależnie od tego, co gracz robi */
const CO_MS = {pieszo: 20_000, czeka: 9000, jedzie: 20_000, sam: 6000, brak: 15_000, autem: 15_000}
/** Między pytaniami o jeszcze niegotową odpowiedź i po błędzie */
const DOPYTAJ_MS = 220
const PO_BLEDZIE_MS = 3000
/** Najczęściej tyle razy plan liczy się od nowa, choćby ciągle coś się zmieniało */
const NAJCZESCIEJ_MS = 3000
/** Tyle pól od kreski to już zboczenie z drogi, a tyle od peronu to odejście z przystanku */
const ZBOCZYL = 14
const ODSZEDL = 9
/** Tak blisko miejsca na peronie krok jest zrobiony, a pojazd zabierze gracza sam */
const DOSZEDL = 1.8
const PRZY_PERONIE = 4
/** Strzałka patrzy tyle pól do przodu, żeby na zakręcie prowadzić łagodnie, a nie szarpać */
const NAPRZOD = 12
/** Serwer zna drogę z grubsza, więc gdy to miejsce wypadnie w domu, szuka się trochę bliżej albo dalej */
const CELUJ = [NAPRZOD, 16, 8, 20] as const
/** Wokół domów i wiaty strzałka idzie po dokładnej drodze: tak daleko, jak da się przejść prosto, i co tyle ms od nowa */
const OBOK_SCIANY = [3.5, 2, 1.2, 0.7] as const
const OBEJSCIE_MS = 400
/** Tyle pól wolno przejrzeć w poszukiwaniu obejścia */
const OBEJSCIE_POL = 2500
/** Za kółkiem nikt nie trafi w pole co do metra */
const AUTEM = 7
/** Za kółkiem strzałka patrzy dalej, bo skręt trzeba widzieć wcześniej, a tyle pól obok drogi to już inna ulica */
const NAPRZOD_AUTEM = 9
const SKRECIL = 3.5
/** Kawałek za skrętem i tyle stopni: łagodnego łuku nikt nie nazywa skrętem */
const SKRET = 0.75
/** Przy znajomym jest się już z tylu pól: na głowę nikt mu nie wejdzie */
const PRZY_KIMS = 4
/** Znajomy idzie, a droga do niego liczy się od nowa, gdy odszedł o tyle pól albo o taką część odległości */
const ODEJSCIE = 7
const ODEJSCIE_CZESC = 0.08

// --- Włączanie i koniec ---

/** `rozmiar` to bok budynku, który stoi w tym miejscu, a `znajomy` to osoba, za którą cel ma chodzić */
export function nawiguj(x: number, y: number, nazwa: string | null = null, rozmiar = 0, znajomy?: number): void {
  const promien = znajomy === undefined ? Math.max(NA_MIEJSCU, rozmiar / 2 + 2.5) : PRZY_KIMS
  ustawZnacznik(x, y, {nazwa, promien, ...(znajomy !== undefined && {znajomy})})
  odNowa()
  openPanel(null)
  // Mapa pokazywała cel z góry, a teraz trzeba widzieć własne nogi i strzałkę
  if (ui.me) actions.lookAt(ui.me.x, ui.me.y, 0)
}

/** Prowadzi do osoby, a nie do miejsca: cel idzie za nią, dopóki jest w grze i dopóki się znacie */
export function nawigujDo(id: number): void {
  const kto = imieZnajomego(id)
  const at = gdzieZnajomy(id)
  if (at) nawiguj(at.x, at.y, kto, 0, id)
  else toast(tr('{kto}: teraz poza grą.', {kto}))
}

export function zakoncz(): void {
  // Postój, o który prosiła nawigacja, jest już nikomu niepotrzebny. Wybrany potem ręcznie zostaje.
  if (wsiadanie.cel !== null && wysiadka.endsWith(` ${wsiadanie.cel}`))
    void act({t: 'wysiade', station: null}).then(ok => ok && (wsiadanie.cel = null))
  zdejmijZnacznik()
  odNowa()
}

export function przelaczOplaty(): void {
  profile.bezOplat = !profile.bezOplat
  if (trop.nawigacja) odNowa()
}

function odNowa(): void {
  Object.assign(podroz, {plan: null, nr: 0, stan: 'liczy', dotarl: null})
  nastepne = ostatnie = kiedyObejscie = 0
  obejscie = []
  wysiadka = ''
  wPojezdzie = null
  czym = undefined
}

// --- Pytanie serwera ---

let pyta = false
let nastepne = 0
let ostatnie = 0
/** Czym gracz się teraz porusza; każda zmiana to nowy plan */
let czym: string | undefined
/** Pojazd i przystanek, na którym poprosiliśmy o wysadzenie: kto potem wybierze inny, ten wie, co robi */
let wysiadka = ''
/** Pojazd z planu, w którym gracz siedział przy poprzednim sprawdzeniu */
let wPojezdzie: number | null = null

async function zapytaj(now: number): Promise<void> {
  const cel = trop.znacznik
  const unikaj = profile.bezOplat
  if (!cel || pyta) return
  pyta = true
  const prowadzil = sam()
  const czymJechac = podroz.plan?.kroki.slice(podroz.nr).find(k => k.t === 'jazda')?.pojazd
  const wynik = await actions.act({t: 'podroz', x: cel.x, y: cel.y, unikaj, ...(czymJechac !== undefined && {czym: czymJechac})})
  pyta = false
  // Zanim przyszła odpowiedź, gracz mógł wybrać inne miejsce
  if (trop.znacznik !== cel || !trop.nawigacja || profile.bezOplat !== unikaj) return
  // Kto w tym czasie wsiadł do auta albo z niego wysiadł, ten pyta od razu jeszcze raz
  if (prowadzil !== sam()) {
    Object.assign(podroz, {plan: null, stan: 'liczy'})
    nastepne = 0
  } else if (!wynik.ok) nastepne = now + PO_BLEDZIE_MS
  else if (wynik.pending) nastepne = performance.now() + DOPYTAJ_MS
  else przyjmij(wynik.podroz ?? null)
}

function przyjmij(plan: Podroz | null): void {
  const teraz = performance.now()
  // Odpowiedź sprzed wyjścia z auta albo sprzed wejścia do niego mówi o innej podróży
  if (plan && !plan.autem === sam()) plan = null
  Object.assign(podroz, {plan, nr: 0, od: teraz, stan: !plan || plan.autem ? 'sam' : plan.kroki.length ? 'prowadzi' : 'brak'})
  ostatnie = teraz
  nastepne = teraz + (plan?.autem ? CO_MS.autem : plan ? coIle() : CO_MS.sam)
}

const coIle = (): number => {
  const k = krokTeraz()
  return !k ? CO_MS.brak : k.t === 'pieszo' ? CO_MS.pieszo : jedzie(k) ? CO_MS.jedzie : CO_MS.czeka
}

/** Coś poszło inaczej niż w planie, więc następne pytanie idzie od razu, ale nie częściej niż co parę sekund */
const zmienPlan = (now: number): void => void (nastepne = Math.min(nastepne, Math.max(now, ostatnie + NAJCZESCIEJ_MS)))

// --- Krok, który trwa ---

export const krokTeraz = (): KrokPodrozy | undefined => podroz.plan?.kroki[podroz.nr]
/** Gracz siedzi już w pojeździe z tego kroku */
export const jedzie = (k: Przejazd): boolean =>
  k.statek === undefined ? ui.me?.riding === k.pojazd : ui.me?.statek === k.statek && ui.me.statek !== null

/** Za ile sekund od teraz zaczyna się i kończy krok o tym numerze; po terminie zostaje zero */
export function zaIle(nr: number, now = performance.now()): {czeka: number; koniec: number} {
  let s = (podroz.od - now) / 1000
  let czeka = 0
  for (const [i, k] of (podroz.plan?.kroki ?? []).entries()) {
    if (i > nr) break
    if (k.t === 'jazda') s += k.czeka
    if (i === nr) czeka = s
    s += k.s
  }
  return {czeka: Math.max(0, czeka), koniec: Math.max(0, s)}
}
export const zostalo = (now = performance.now()): number => Math.max(0, (podroz.plan?.s ?? 0) - (now - podroz.od) / 1000)

/**
 * Czy samo wsiadanie z peronu ma zabrać gracza do tego pojazdu. Kto jedzie według planu, ten nie chce wsiąść do pierwszego
 * lepszego, który akurat tu stanął.
 */
export function moznaWsiasc(pojazd: number): boolean {
  if (!trop.nawigacja || podroz.stan === 'sam' || podroz.stan === 'brak') return true
  const [k, dalej] = podroz.plan?.kroki.slice(podroz.nr) ?? []
  if ([k, dalej].some(one => one?.t === 'jazda' && one.pojazd === pojazd)) return true
  // Może ten też tam jedzie, tylko plan jest sprzed chwili
  if (!obce.has(pojazd)) {
    obce.add(pojazd)
    zmienPlan(performance.now())
  }
  return false
}
const obce = new Set<number>()

/** Przystanek, na którym nawigacja każe teraz czekać. Kto stoi obok wiaty, a nie na samym pasie, też ma pojechać. */
export function peronPodrozy(): StationInfo | null {
  if (!trop.nawigacja || podroz.stan !== 'prowadzi') return null
  const k = podroz.plan?.kroki.slice(podroz.nr, podroz.nr + 2).find(one => one.t === 'jazda')
  const tu = mojeMiejsce()
  return k?.t === 'jazda' && !jedzie(k) && Math.hypot(k.z.x - tu.x, k.z.y - tu.y) < PRZY_PERONIE
    ? (world.stations.get(k.z.id) ?? null)
    : null
}

/** Za kierownicą, za sterem i na lokomotywie drogę wybiera gracz */
const sam = (): boolean => ui.me?.auto != null || ui.drive !== null || (ster.statek?.helm ?? false)
const zaKierownica = (): boolean => ui.me?.auto != null && (wheel.auto?.driver ?? false)

/** Następny skręt na drodze autem i ile do niego pól; null, gdy do końca jedzie się prosto */
export function skret(): {w: 'lewo' | 'prawo'; za: number} | null {
  const trasa = podroz.plan?.autem?.trasa
  if (!trasa) return null
  const {ile} = naTrasie(trasa, mojeMiejsce())
  let przed = 0
  for (let i = 2; i + 3 < trasa.length; i += 2) {
    const [ax, ay, bx, by, cx, cy] = trasa.slice(i - 2, i + 4) as [number, number, number, number, number, number]
    przed += Math.hypot(bx - ax, by - ay)
    if (przed < ile + 0.5) continue
    const kat = Math.atan2(cy - by, cx - bx) - Math.atan2(by - ay, bx - ax)
    const o = Math.atan2(Math.sin(kat), Math.cos(kat))
    if (Math.abs(o) > SKRET) return {w: o > 0 ? 'prawo' : 'lewo', za: przed - ile}
  }
  return null
}
/** Droga zaczyna się za plecami kierowcy */
export function zawrocic(): boolean {
  const a = world.autos.get(ui.me?.auto ?? -1)
  const na = podroz.plan?.autem && strzalka()
  return !!a && !!na && (na.x - a.x) * Math.cos(a.angle) + (na.y - a.y) * Math.sin(a.angle) < -2
}
/** Ile drogi zostało za kierownicą */
export function autemZostalo(): number | null {
  const autem = podroz.plan?.autem
  return autem ? Math.max(0, dlugosc(autem.trasa) - naTrasie(autem.trasa, mojeMiejsce()).ile) + autem.reszta : null
}

/** Dokąd patrzy strzałka; null = teraz się czeka albo jedzie i nie ma dokąd iść */
export function strzalka(): Point | null {
  const cel = trop.znacznik && {x: trop.znacznik.x + 0.5, y: trop.znacznik.y + 0.5}
  const autem = podroz.plan?.autem
  if (cel && autem && zaKierownica()) {
    const tu = mojeMiejsce()
    const na = przedSoba(autem.trasa, tu, NAPRZOD_AUTEM)
    // Ulica się skończyła, a do celu trzeba jeszcze podjechać przez trawnik
    return Math.hypot(na.x - tu.x, na.y - tu.y) < 2 ? cel : na
  }
  if (podroz.stan !== 'prowadzi' || sam()) return cel
  const tu = mojeMiejsce()
  const na = dokad(tu, NAPRZOD)
  return na && obejscie.length ? przedSoba(obejscie, tu, przodem) : na
}

/** Miejsce na drodze z serwera, tyle pól przed graczem */
function dokad(tu: Point, naprzod: number): Point | null {
  const k = krokTeraz()
  if (k?.t === 'pieszo') return przedSoba(k.trasa, tu, naprzod)
  return !k || jedzie(k) || Math.hypot(k.z.x - tu.x, k.z.y - tu.y) < 1.2 ? null : k.z
}

/** Dokładna droga do najbliższego kawałka trasy. Pusta, gdy mapa się jeszcze nie wczytała: wtedy zostaje droga z serwera. */
let obejscie: number[] = []
let przodem: number = OBOK_SCIANY[0]
let kiedyObejscie = 0
function omijaj(now: number, tu: Point): void {
  if (now < kiedyObejscie) return
  kiedyObejscie = now + OBEJSCIE_MS
  obejscie = []
  for (const naprzod of CELUJ) {
    const na = dokad(tu, naprzod)
    const droga = na && findPath(tu, na, OBEJSCIE_POL)
    if (!droga?.length) continue
    obejscie = [tu.x, tu.y, ...droga.flatMap(p => [p.x, p.y])]
    przodem = OBOK_SCIANY.find(ile => prosto(tu, przedSoba(obejscie, tu, ile))) ?? OBOK_SCIANY.at(-1)!
    return
  }
}

/** Miejsce, w którym kończy się ten krok; tam w świecie stoi chorągiewka */
export function koniecKroku(): Point | null {
  const k = podroz.stan === 'prowadzi' && !sam() ? krokTeraz() : undefined
  if (!k) return null
  return k.t === 'pieszo' ? {x: k.x, y: k.y} : jedzie(k) ? null : k.z
}

// --- Co chwilę ---

/** Tyle wisi na ekranie wiadomość, że to już tu */
const DOTARL_MS = 6000
let budzik = 0

/** Kilka razy na sekundę: przesuwa krok, pilnuje drogi i w porę pyta o nową */
export function pilnuj(now: number): void {
  const {me} = ui
  if (!trop.nawigacja || !trop.znacznik || !me) return
  const tu = mojeMiejsce()
  zaZnajomym(now, tu)
  const {promien, nazwa} = trop.nawigacja
  const daleko = Math.hypot(trop.znacznik.x + 0.5 - tu.x, trop.znacznik.y + 0.5 - tu.y)
  // Kto przepływa obok promem, ten jeszcze nie dotarł
  if (me.riding === null && (me.statek === null || sam()) && daleko <= (sam() ? Math.max(promien, AUTEM) : promien)) {
    zakoncz()
    podroz.dotarl = {nazwa}
    clearTimeout(budzik)
    budzik = window.setTimeout(() => (podroz.dotarl = null), DOTARL_MS)
    audio.play('pieczatka')
    return
  }
  const k = krokTeraz()
  // Wysiadł tam, gdzie miał: następny krok jest od razu, a nowy plan dojdzie za chwilę
  if (k?.t === 'jazda' && wPojezdzie === k.pojazd && !jedzie(k) && Math.hypot(k.na.x - tu.x, k.na.y - tu.y) < ODSZEDL) podroz.nr++
  wPojezdzie = k?.t === 'jazda' && jedzie(k) ? k.pojazd : null
  const teraz = `${me.riding} ${me.statek} ${me.auto} ${sam()}`
  if (teraz !== czym) {
    if (czym !== undefined) nastepne = Math.min(nastepne, now)
    czym = teraz
    obce.clear()
  }
  if (sam()) {
    podroz.stan = 'sam'
    const autem = podroz.plan?.autem
    if (!zaKierownica()) {
      // Po wyjściu liczy się wszystko od nowa
      podroz.plan = null
      nastepne = 0
      return
    }
    if (!autem) podroz.plan = null
    else if (naTrasie(autem.trasa, tu).obok > SKRECIL) zmienPlan(now)
    if (now >= nastepne) void zapytaj(now)
    return
  }
  if (podroz.plan?.autem) Object.assign(podroz, {plan: null, stan: 'liczy'})
  pilnujKroku(now, tu)
  if (me.riding === null) omijaj(now, tu)
  if (now >= nastepne) void zapytaj(now)
}

/**
 * Znacznik idzie za znajomym. Meta rusza się od razu, ale o nową drogę pyta się dopiero, gdy stara prowadzi w inne miejsce:
 * z daleka kilka kroków niczego nie zmienia, a serwer liczy drogi wszystkim po kolei. Kto wyszedł z gry, ten zostawia ślad.
 */
function zaZnajomym(now: number, tu: Point): void {
  const {znajomy} = trop.nawigacja!
  const at = znajomy === undefined ? null : gdzieZnajomy(znajomy)
  if (!at) return
  const {znacznik} = trop
  const [x, y] = [Math.floor(at.x), Math.floor(at.y)]
  if (znacznik!.x === x && znacznik!.y === y) return
  znacznik!.x = x
  znacznik!.y = y
  const meta = podroz.plan?.kroki.at(-1)
  const dokad = meta && (meta.t === 'pieszo' ? meta : meta.na)
  const wolno = Math.max(ODEJSCIE, Math.hypot(x - tu.x, y - tu.y) * ODEJSCIE_CZESC)
  if (dokad && Math.hypot(dokad.x - at.x, dokad.y - at.y) > wolno) zmienPlan(now)
}

function pilnujKroku(now: number, tu: Point): void {
  const k = krokTeraz()
  if (!k) return
  if (k.t === 'pieszo') {
    if (Math.hypot(k.x - tu.x, k.y - tu.y) < DOSZEDL && podroz.nr < podroz.plan!.kroki.length - 1) {
      podroz.nr++
      nastepne = Math.min(nastepne, now + CO_MS.czeka)
    } else if (naTrasie(k.trasa, tu).obok > ZBOCZYL) zmienPlan(now)
    return
  }
  if (jedzie(k)) {
    const prosba = `${k.pojazd} ${k.na.id}`
    if (wysiadka === prosba) return
    wysiadka = prosba
    void act({t: 'wysiade', station: k.na.id}).then(ok => ok && (wsiadanie.cel = k.na.id))
  } else if (Math.hypot(k.z.x - tu.x, k.z.y - tu.y) > ODSZEDL) zmienPlan(now)
}

// --- Słowa ---

/** Krótko: „40 s” albo „3 min”. Dokładniej nikt tego nie wie. */
export const czas = (s: number): string =>
  s < 55 ? tr('{n} s', {n: Math.max(5, Math.ceil(s / 5) * 5)}) : tr('{n} min', {n: Math.max(1, Math.round(s / 60))})

/** Czym się jedzie: oznaczenie linii, a bez niego nazwa pojazdu */
export const czymJedzie = (k: Przejazd): string => k.linia ?? tr(k.name)
export const dokadJedzie = (k: Przejazd): string => nazwaCelu(k.kierunek ?? k.na.id)
