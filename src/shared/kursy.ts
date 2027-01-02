import {distance} from './geo.ts'
import {MinHeap} from './heap.ts'

/**
 * Kurs: przystanki po kolei i sposób jeżdżenia po nich. Wspólny dla pociągów, tramwajów, autobusów i promów,
 * bo kolejność przystanków i wybór linii nie zależą od tego, czym się jedzie.
 */

/** Pętla: z ostatniego przystanku prosto na pierwszy. Wahadło: z ostatniego z powrotem, po tych samych przystankach. */
export type Tryb = 'petla' | 'wahadlo'

export interface Kurs {
  /** W wahadle każdy przystanek jest na liście raz */
  stops: number[]
  /** Numer przystanku z listy, do którego teraz jedzie */
  next: number
  /** Brak = pętla, tak jeździły wszystkie kursy sprzed wahadła */
  tryb?: Tryb
  /** Wahadło jedzie teraz od końca listy do początku */
  wstecz?: true
}

export const MIN_STOPS = 2
export const MAX_STOPS = 40

export const trybOf = (tryb: unknown): Tryb => (tryb === 'wahadlo' ? 'wahadlo' : 'petla')

/** Jeden pełny obieg, jako numery z listy: wahadło po trzech przystankach to 0, 1, 2, 1 */
export function obieg(n: number, tryb?: Tryb): number[] {
  const tam = Array.from({length: n}, (_, i) => i)
  return tryb === 'wahadlo' ? [...tam, ...tam.slice(1, -1).reverse()] : tam
}

const ile = ({stops, tryb}: Kurs): number => Math.max(1, tryb === 'wahadlo' ? 2 * stops.length - 2 : stops.length)

/** Które miejsce obiegu jest teraz celem */
export const miejsce = (k: Kurs): number => (k.wstecz ? (ile(k) - k.next) % ile(k) : k.next % ile(k))

/** Przystanek, na który pojazd trafi za `o` postojów; 0 to ten, do którego jedzie teraz */
export function celZa(k: Kurs, o: number): {next: number; wstecz: boolean} {
  const n = ile(k)
  const at = (((miejsce(k) + o) % n) + n) % n
  if (k.tryb !== 'wahadlo') return {next: at, wstecz: false}
  const back = at === 0 || at >= k.stops.length
  return {next: at < k.stops.length ? at : n - at, wstecz: back}
}

function ustaw(k: Kurs, next: number, wstecz: boolean): void {
  k.next = next
  if (wstecz && k.tryb === 'wahadlo') k.wstecz = true
  else delete k.wstecz
}

/** Pojazd obsłużył przystanek i jedzie na następny */
export function dalej(k: Kurs): void {
  const {next, wstecz} = celZa(k, 1)
  ustaw(k, next, wstecz)
}

/** Dalej się nie da: wahadło wraca tam, skąd przyjechało, a pętla próbuje następnego przystanku */
export function odpusc(k: Kurs): void {
  if (k.tryb !== 'wahadlo') return dalej(k)
  const from = celZa(k, -1).next
  ustaw(k, from, from < k.next)
}

/** Zapisuje nową listę. Pojazd jedzie dalej tam, dokąd jechał, a gdy tego przystanku już nie ma, na `first`. */
export function zmienKurs(k: Kurs, stops: number[], tryb: Tryb, first: number): void {
  const goal = k.stops[k.next]
  const after = k.stops[celZa(k, 1).next]
  const at = goal === undefined ? -1 : stops.indexOf(goal)
  const then = after === undefined ? -1 : stops.indexOf(after)
  k.stops = stops
  if (tryb === 'wahadlo') k.tryb = tryb
  else delete k.tryb
  if (at < 0) ustaw(k, first, false)
  else ustaw(k, at, then >= 0 && then < at)
}

/** Wyrzuca z listy przystanki, których już nie ma. Cel zostaje ten sam, a zburzony przechodzi na następny po drodze. */
export function przesiej(k: Kurs, jest: (id: number) => boolean): void {
  if (k.stops.every(jest)) return
  const {stops, next} = k
  const before = stops.slice(0, next).filter(jest).length
  k.stops = stops.filter(jest)
  // Dwa razy ten sam przystanek z rzędu to żaden kurs
  const twice = k.stops.length > 1 && k.tryb !== 'wahadlo'
  if (twice) k.stops = k.stops.filter((id, i, all) => id !== all[(i + all.length - 1) % all.length])
  const at = stops[next] !== undefined && !jest(stops[next]) && k.wstecz ? before - 1 : before
  const n = Math.max(1, k.stops.length)
  ustaw(k, k.tryb === 'wahadlo' ? Math.max(0, Math.min(n - 1, at)) : at % n, k.wstecz === true)
}

/**
 * Dokłada przystanek tam, gdzie wydłuża kurs najmniej, bo gracz stuka w mapę, a nie układa kolejności.
 * Gdy środek nie jest krótszy od końca, przystanek trafia na koniec.
 */
export function wstaw<P extends {x: number; y: number}>(lista: readonly P[], nowy: P, tryb: Tryb): P[] {
  const d = (a: P | undefined, b: P | undefined): number => (a && b ? distance(a.x, a.y, b.x, b.y) : 0)
  const zPowrotem = tryb === 'petla' && lista.length > 1
  let at = lista.length
  let ile = Infinity
  for (let i = lista.length; i >= (zPowrotem ? 1 : 0); i--) {
    const przed = lista[i - 1]
    const po = lista[i] ?? (zPowrotem ? lista[0] : undefined)
    const wiecej = d(przed, nowy) + d(nowy, po) - d(przed, po)
    // Ułamek pola różnicy to zakręt toru, a nie powód, żeby coś wciskać w środek
    if (wiecej < ile - 0.5) [ile, at] = [wiecej, i]
  }
  return lista.toSpliced(at, 0, nowy)
}

/** Przystanek na wyświetlaczu: w wahadle koniec trasy, a w pętli następny postój */
export const kierunek = ({stops, next, tryb, wstecz}: Kurs): number | undefined =>
  tryb === 'wahadlo' ? stops.at(wstecz ? 0 : -1) : stops[next]

// --- Układanie linii ---

/** Przystanek widziany z góry. Numery w odcinkach to miejsca na liście węzłów. */
export interface Wezel {
  id: number
  x: number
  y: number
  /** Ilu ludzi na minutę może stąd wyjechać */
  ludzie: number
  /** Ile innych pojazdów tego gracza już tu staje */
  inne: number
  obcy?: boolean
}

/** Droga między dwoma przystankami bez trzeciego po drodze */
export interface Odcinek {
  a: number
  b: number
  /** Którą stroną peronu się wyjeżdża: gdy wjazd i wyjazd są po tej samej, pojazd musi zawrócić */
  zA: 0 | 1
  zB: 0 | 1
  /** Długość z a do b i z powrotem, razem z dopłatą za jazdę pod prąd */
  tam: number
  nazad: number
}

export interface Linia {
  /** Numery węzłów po kolei */
  wezly: number[]
  tryb: Tryb
  /** Pól od końca do końca, a w pętli całe okrążenie */
  dlugosc: number
  wartosc: number
}

export interface Pojazd {
  miejsc: number
  /** Pól na sekundę */
  tempo: number
  /** Towarowy nie patrzy na ludzi, tylko na to, skąd i dokąd jest co wieźć (sztuk na minutę) */
  potoki?: readonly {skad: number; dokad: number; ile: number}[]
}

/** Tyle sekund kosztuje jeden postój razem z hamowaniem i ruszaniem */
export const POSTOJ_S = 14
/** Zawracanie na przystanku pośrednim kosztuje tyle co tyle pól drogi, a linia z nim jest warta mniej */
const NAWROT = 30
const NAWROT_SZKODZI = 0.5
/** O tyle dłuższa droga przez przystanek pośredni znaczy, że tor bez postoju jest tylko obejściem */
const OBEJSCIE = 1.12
const OBEJSCIE_POL = 6

interface Krok {
  to: number
  /** Strona, którą się wyjeżdża, i strona, którą się wjeżdża */
  z: 0 | 1
  na: 0 | 1
  koszt: number
}

const krokiOf = (n: number, odcinki: readonly Odcinek[]): Krok[][] => {
  const out: Krok[][] = Array.from({length: n}, () => [])
  for (const {a, b, zA, zB, tam, nazad} of odcinki) {
    out[a]!.push({to: b, z: zA, na: zB, koszt: tam})
    out[b]!.push({to: a, z: zB, na: zA, koszt: nazad})
  }
  return out
}

interface Drogi {
  /** Koszt dojazdu do stanu `węzeł * 2 + strona wjazdu` */
  koszt: number[]
  skad: number[]
}

/** Najkrótsze drogi z węzła. `wjazd` to strona, którą się do niego wjechało; `nawrot` to cena zawracania po drodze. */
function drogi(kroki: readonly (readonly Krok[])[], start: number, wjazd: 0 | 1 | null, nawrot: number, most = Infinity): Drogi {
  const koszt = Array.from<number>({length: kroki.length * 2}).fill(Infinity)
  const skad = Array.from<number>({length: kroki.length * 2}).fill(-1)
  const heap = new MinHeap()
  const krok = (from: number, k: Krok, base: number): void => {
    const s = k.to * 2 + k.na
    const cost = base + k.koszt
    if (cost >= koszt[s]! || cost > most) return
    koszt[s] = cost
    skad[s] = from
    heap.push(s, cost)
  }
  for (const k of kroki[start]!) if (wjazd === null || k.z !== wjazd || nawrot < Infinity) krok(-1, k, k.z === wjazd ? nawrot : 0)
  const done = new Set<number>()
  while (heap.size) {
    const s = heap.pop()
    if (done.has(s)) continue
    done.add(s)
    const at = s >> 1
    if (at === start) continue
    for (const k of kroki[at]!) {
      const back = k.z === (s & 1)
      if (back && nawrot === Infinity) continue
      krok(s, k, koszt[s]! + (back ? nawrot : 0))
    }
  }
  return {koszt, skad}
}

/** Węzły po drodze do stanu `s`, bez początkowego */
function sladem(skad: readonly number[], s: number): number[] {
  const out: number[] = []
  for (let at = s; at >= 0; at = skad[at]!) out.push(at)
  return out.reverse()
}

/** Tor, który omija przystanek bokiem, nie jest osobną linią */
function bezObejsc(n: number, odcinki: readonly Odcinek[]): Odcinek[] {
  let left = [...odcinki]
  for (const o of odcinki.toSorted((p, q) => q.tam - p.tam)) {
    const most = Math.min(o.tam, o.nazad) * OBEJSCIE + OBEJSCIE_POL
    const rest = left.filter(one => one !== o)
    const {koszt} = drogi(krokiOf(n, rest), o.a, null, Infinity, most)
    if (koszt[o.b * 2 + o.zB]! <= most) left = rest
  }
  return left
}

/** Zysk na sekundę: albo tyle, ilu ludzi chce jechać i jak daleko, albo tyle, ile zmieści pełny pojazd */
function wartosc(
  wezly: readonly Wezel[],
  lista: readonly number[],
  tryb: Tryb,
  dlugosc: number,
  nawrotow: number,
  {miejsc, tempo, potoki}: Pojazd
): number {
  const okraz = tryb === 'wahadlo' ? 2 * dlugosc : dlugosc
  const czas = okraz / tempo + obieg(lista.length, tryb).length * POSTOJ_S
  const stoi = lista.map(i => wezly[i]!)
  const suma = stoi.reduce((sum, w) => sum + w.ludzie + 1, 0)
  let popyt = 0
  let wolni = 0
  for (const w of stoi) {
    const ludzie = w.ludzie + 1
    const daleko = stoi.reduce((sum, to) => sum + (to.ludzie + 1) * distance(w.x, w.y, to.x, to.y), 0) / Math.max(1, suma - ludzie)
    if (!potoki) popyt += ((ludzie / (1 + w.inne)) * daleko * (w.obcy ? 0.9 : 1)) / 60
    wolni += ludzie / (1 + w.inne)
  }
  for (const {skad, dokad, ile: sztuk} of potoki ?? []) {
    if (!lista.includes(skad) || !lista.includes(dokad)) continue
    const [from, to] = [wezly[skad]!, wezly[dokad]!]
    popyt += ((sztuk / (1 + from.inne)) * distance(from.x, from.y, to.x, to.y)) / 60
  }
  // Połowa wartości zależy od tego, ile z linii nie ma jeszcze żadnego pojazdu: dzięki temu następne jadą na inne gałęzie
  return Math.min(popyt, (miejsc * okraz) / czas) * (0.4 + (0.6 * wolni) / suma) * NAWROT_SZKODZI ** nawrotow + lista.length * 1e-4
}

/** Za długa lista: odpadają przystanki, na których czeka najmniej ludzi, ale nigdy końce */
function przytnij(wezly: readonly Wezel[], lista: number[]): number[] {
  if (lista.length <= MAX_STOPS) return lista
  const zbedne = new Set(
    lista
      .slice(1, -1)
      .toSorted((a, b) => wezly[a]!.ludzie - wezly[b]!.ludzie)
      .slice(0, lista.length - MAX_STOPS)
  )
  return lista.filter(i => !zbedne.has(i))
}

/** Ile razy na tej drodze trzeba zawrócić na przystanku pośrednim */
function zawracan(kroki: readonly (readonly Krok[])[], slad: readonly number[]): number {
  let n = 0
  for (let i = 1; i < slad.length; i++) {
    const [byl, jest] = [slad[i - 1]!, slad[i]!]
    if (kroki[byl >> 1]!.every(k => k.to !== jest >> 1 || k.na !== (jest & 1) || k.z === (byl & 1))) n++
  }
  return n
}

/**
 * Wszystkie sensowne linie, od najlepszej: od końca do końca, w kółko, a przy rozgałęzieniach każda para końców osobno.
 * Liczy na raty, bo sieć bywa ogromna: między krokami oddaje sterowanie.
 */
export function* linie(wezly: readonly Wezel[], wszystkie: readonly Odcinek[], pojazd: Pojazd): Generator<void, Linia[]> {
  const odcinki = bezObejsc(wezly.length, wszystkie)
  yield
  const kroki = krokiOf(wezly.length, odcinki)
  const wynik = new Map<string, Linia>()
  const dodaj = (lista: number[], tryb: Tryb, dlugosc: number, nawrotow = 0): void => {
    // Jednokierunkową ulicą w drugą stronę się nie wróci
    if (new Set(lista).size < lista.length || lista.length < MIN_STOPS || dlugosc === Infinity) return
    const wlasne = lista.filter(i => !wezly[i]!.obcy)
    for (const one of wlasne.length >= MIN_STOPS && wlasne.length < lista.length ? [lista, wlasne] : [lista]) {
      const stoi = przytnij(wezly, one)
      const klucz = `${tryb} ${stoi.toSorted((a, b) => a - b).join()}`
      if ((wynik.get(klucz)?.dlugosc ?? Infinity) <= dlugosc) continue
      wynik.set(klucz, {wezly: stoi, tryb, dlugosc, wartosc: wartosc(wezly, stoi, tryb, dlugosc, nawrotow, pojazd)})
    }
  }

  // W kółko: dla każdego odcinka najkrótsza droga, która wraca na jego początek bez zawracania
  const kola: {lista: number[]; dlugosc: number}[] = []
  for (const {a, b, zA, zB, tam, nazad} of odcinki) {
    for (const [from, to, z, na, koszt] of [
      [a, b, zA, zB, tam],
      [b, a, zB, zA, nazad]
    ] as const) {
      const wokol = drogi(kroki, to, na, Infinity)
      const koniec = from * 2 + (1 - z)
      if (wokol.koszt[koniec]! < Infinity) {
        const reszta = sladem(wokol.skad, koniec).map(s => s >> 1)
        const kolo = {lista: [from, to, ...reszta.slice(0, -1)], dlugosc: koszt + wokol.koszt[koniec]!}
        kola.push(kolo)
        dodaj(kolo.lista, 'petla', kolo.dlugosc)
      }
      yield
    }
  }

  const czynne = wezly.flatMap((_, i) => (kroki[i]!.length ? [i] : []))
  /** Przystanki, z których wyjeżdża się tylko w jedną stronę albo tylko do jednego sąsiada */
  const konce = czynne.filter(i => new Set(kroki[i]!.map(k => k.z)).size < 2 || new Set(kroki[i]!.map(k => k.to)).size < 2)
  const pary = konce.length > 1
  /** Bez dwóch końców wystarczy najdłuższa z najkrótszych dróg, na przykład między pętlami na obu końcach linii */
  let najdluzsza: {lista: number[]; dlugosc: number; nawrotow: number} | null = null
  for (const od of konce.length ? konce : czynne) {
    const {koszt, skad} = drogi(kroki, od, null, NAWROT)
    const stan = (i: number): number => (koszt[i * 2]! <= koszt[i * 2 + 1]! ? i * 2 : i * 2 + 1)
    for (const cel of pary ? konce : czynne) {
      const s = stan(cel)
      if (cel === od || (pary && cel < od) || koszt[s] === Infinity) continue
      const slad = sladem(skad, s)
      const nawrotow = zawracan(kroki, slad)
      const droga = {lista: [od, ...slad.map(one => one >> 1)], dlugosc: koszt[s]! - nawrotow * NAWROT, nawrotow}
      if (pary) dodaj(droga.lista, 'wahadlo', droga.dlugosc, nawrotow)
      else if (droga.dlugosc > (najdluzsza?.dlugosc ?? 0)) najdluzsza = droga
    }
    // Jeden koniec i koło: dojazd do koła, okrążenie i powrót
    if (konce.length === 1) {
      for (const {lista, dlugosc} of kola) {
        if (lista.includes(od)) continue
        const at = lista.reduce((best, i, j) => (koszt[stan(i)]! < koszt[stan(lista[best]!)]! ? j : best), 0)
        const dojazd = sladem(skad, stan(lista[at]!)).map(s => s >> 1)
        const wkolo = [...lista.slice(at), ...lista.slice(0, at)]
        dodaj([od, ...dojazd, ...wkolo.slice(1)], 'petla', dlugosc + 2 * koszt[stan(lista[at]!)]!)
      }
    }
    yield
  }
  if (najdluzsza) dodaj(najdluzsza.lista, 'wahadlo', najdluzsza.dlugosc, najdluzsza.nawrotow)

  // Najpierw gałęzie, na których nic jeszcze nie staje: gracz po coś je zbudował, a ludzie przyjdą, gdy coś zacznie jeździć
  const nowa = (l: Linia): boolean => l.wezly.some(i => !wezly[i]!.inne)
  const gotowe = [...wynik.values()]
  // Tam i z powrotem po kawałku koła, które da się objechać całe, nie ma sensu
  const petle = gotowe.filter(l => l.tryb === 'petla').map(l => new Set(l.wezly))
  return gotowe
    .filter(l => l.tryb === 'petla' || !petle.some(kolo => l.wezly.every(i => kolo.has(i))))
    .sort((a, b) => Number(nowa(b)) - Number(nowa(a)) || b.wartosc - a.wartosc)
}
