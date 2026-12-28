import {reactive, watch} from 'vue'
import {type Msg, say, tr} from '../shared/i18n/tlumacz.ts'
import {celKroku, type KoniecMisji, krokTeraz, type Misja, type MisjaKrok, type Postac, rywalTeraz, type Rzecz} from '../shared/misje.ts'
import {chunkAt} from '../shared/geo.ts'
import {act, serverNow, ui} from './state.ts'
import {type Boat, world} from './world.ts'

/** Misje poza serwerem: kto właśnie mówi i którą sprawę pokazuje strzałka. Czytają to panele i obraz 3D. */

export interface Plansza {
  nr: number
  /** Kto mówi; bez niego obok tekstu stoi rzecz, o którą chodzi */
  kto?: Postac | undefined
  rzecz?: Rzecz | undefined
  text: Msg
  /** Numer propozycji, na którą czeka odpowiedź */
  oferta?: number
  koniec?: KoniecMisji
}

export const sprawy = reactive({
  plansza: null as Plansza | null,
  /** Klucz sprawy, do której gracz kazał się prowadzić; kolejność rozstrzyga `prowadzenie.ts` */
  wybrana: null as string | null,
  /** Klucz tego, co teraz pokazuje jedyna strzałka */
  cel: null as string | null
})

/** Wołane, gdy krok jest zrobiony; obraz 3D dokłada iskry i dźwięk */
export const naKrok = {run: (_m: Misja, _cala: boolean): void => undefined}

const kolejka: Plansza[] = []
let numer = 0
let budzik = 0

export const trwajace = (): Misja[] => (ui.me?.misje ?? []).filter(m => !m.offer)
export const propozycje = (): Misja[] => (ui.me?.misje ?? []).filter(m => m.offer)

export const kluczMisji = (id: number): string => `misja:${id}`

/** Pożyczona łódka, do której trzeba najpierw dojść */
const lodka = (m: Misja): Boat | undefined =>
  krokTeraz(m)?.warunek === 'statek' && ui.me?.statek === null ? world.statki.get(m.lodka ?? -1) : undefined

/** Nazwa wsi albo stacji prosto z tablicy, bo właściciel mógł ją właśnie zmienić. Czego nie widać, to zna z serwera. */
export function trescKroku(m: Misja): string {
  if (lodka(m)) return tr('Wsiądź do pożyczonej łódki')
  const {text, nazwa} = krokTeraz(m)!
  const it = nazwa && (nazwa.co === 'wies' ? world.towns : world.stations).get(nazwa.id)
  if (!it || typeof text === 'string' || !world.chunks.has(chunkAt(it.x, it.y))) return say(text)
  return say({...text, p: {...text.p, [nazwa.co]: it.name}})
}

// --- Plansza rozmowy ---

function nastepna(): void {
  clearTimeout(budzik)
  const p = kolejka.shift() ?? null
  sprawy.plansza = p
  if (!p || p.oferta !== undefined) return
  // Tyle, żeby spokojnie doczytać; kliknięcie zamyka wcześniej
  budzik = window.setTimeout(nastepna, (p.koniec ? 5200 : 2600) + (say(p.text).length + say(p.koniec?.mowi ?? '').length) * 55)
}
export const zamknij = (): void => nastepna()

/** Liczy się to, co dzieje się teraz, więc nowe zdanie zastępuje stare. Tylko finał zawsze da się doczytać. */
function mow(...zdania: Omit<Plansza, 'nr'>[]): void {
  if (!zdania.length) return
  kolejka.length = 0
  kolejka.push(...zdania.map(p => ({...p, nr: ++numer})))
  if (!sprawy.plansza?.koniec) nastepna()
}

export function zapytaj(m: Misja): void {
  if (sprawy.plansza?.oferta === m.id) return
  kolejka.unshift({nr: ++numer, kto: m.giver, text: m.prosba, oferta: m.id})
  nastepna()
}

export async function biore(id: number): Promise<boolean> {
  if (!(await act({t: 'wez-misje', id}))) return false
  sprawy.wybrana = kluczMisji(id)
  if (sprawy.plansza?.oferta === id) nastepna()
  return true
}

export function koniecMisji(k: KoniecMisji): void {
  mow({kto: k.kto, text: k.text, koniec: k})
}

// --- Co się zmieniło od ostatniej wiadomości z serwera ---

const zrobione = (k: MisjaKrok | undefined): number => k?.punkty?.filter(q => q.ok).length ?? 0

watch(
  () => ui.me?.misje,
  (now, before) => {
    if (sprawy.plansza?.oferta !== undefined && !now?.some(m => m.offer && m.id === sprawy.plansza?.oferta)) nastepna()
    if (!now || !before) return
    for (const m of now) {
      const old = before.find(o => o.id === m.id)
      if (!old || old.offer || m.offer) continue
      const k = krokTeraz(old)
      if (!k) continue
      const dalej = m.step > old.step
      const nowe = krokTeraz(m)
      if (!dalej && (nowe?.have ?? 0) <= (k.have ?? 0)) continue
      naKrok.run(m, dalej)
      // Ostatni punkt zaliczył się razem z krokiem, więc nie ma go w starym stanie jako zrobionego
      const punkty = m.steps[old.step]?.punkty ?? []
      const swiezy = zrobione(m.steps[old.step]) > zrobione(k) ? punkty.find((q, i) => q.ok && !k.punkty?.[i]?.ok) : undefined
      mow(
        ...(swiezy?.mowi ? [{kto: swiezy.kto, rzecz: k.stoi ?? k.niesie, text: swiezy.mowi}] : []),
        ...(dalej && k.mowi ? [{kto: k.kto ?? k.rywal, rzecz: nowe?.niesie ?? k.stoi ?? k.niesie, text: k.mowi}] : [])
      )
    }
  }
)

// --- Dokąd iść ---

export interface Cel {
  x: number
  y: number
  r: number
  /** Szuka się w kole: miejsce nie jest znane co do pola */
  szuka: boolean
  far: number
}

export function celMisji(m: Misja, x: number, y: number): Cel | null {
  if (m.offer) return m.giver ? {x: m.giver.x, y: m.giver.y, r: 1, szuka: false, far: Math.hypot(m.giver.x - x, m.giver.y - y)} : null
  const k = krokTeraz(m)
  const l = lodka(m)
  if (l) return {x: l.x, y: l.y, r: 1.4, szuka: false, far: Math.hypot(l.x - x, l.y - y)}
  const c = k && celKroku(k, x, y, serverNow())
  if (!c) return null
  return {...c, szuka: !!k.ukryte, far: Math.max(0, Math.hypot(c.x - x, c.y - y))}
}

/** Jak blisko ukrytego miejsca jest gracz: 0 = zimno, 3 = parzy */
export function cieplo(k: MisjaKrok, x: number, y: number): number {
  const q = k.punkty?.find(p => !p.ok)
  if (!q) return 0
  const far = Math.hypot(q.x - x, q.y - y)
  return far < 4 ? 3 : far < 8 ? 2 : far < 13 ? 1 : 0
}

/** Ile kroku już za graczem, 0-1 */
export function postepKroku(k: MisjaKrok, now: number): number {
  if (k.trwa) return k.od === undefined ? 0 : Math.min(1, (now - k.od) / k.trwa)
  if (k.co === 'sledz') return rywalTeraz(k, now).koniec ? 1 : 0
  return k.need ? (k.have ?? 0) / k.need : 0
}
