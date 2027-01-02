import {reactive} from 'vue'
import type {Point} from '../shared/geo.ts'
import {tr} from '../shared/i18n/tlumacz.ts'
import {coords} from '../shared/wspolrzedne.ts'
import {act, actions, phone, toast, ui} from './state.ts'
import {profile} from './profile.ts'
import {mojeMiejsce, znaneStacje} from './ui/pamiec.ts'
import {world} from './world.ts'

/**
 * Dokąd gracz chce trafić: własny znacznik i cel kompasu. Znacznik pamięta tylko przeglądarka, osobno dla każdego świata,
 * a serwer przekazuje go znajomym, którzy są w grze. Znajomego na kompasie pamięta serwer w `me.kompas`.
 */
export type Miejsce = 'dom' | 'stacja' | 'znacznik'

/** Znacznik, do którego gra prowadzi krok po kroku (podroz.ts). Sam znacznik to tylko strzałka prosto do celu. */
export interface Nawigacja {
  /** Co tam jest; null = gracz wybrał pole na mapie */
  nazwa: string | null
  /** Tak blisko jest już „na miejscu”: do środka dużego budynku nikt nie wejdzie */
  promien: number
  /** Cel to osoba: znacznik idzie za nią, a jej miejsca nie widzi nikt poza graczem */
  znajomy?: number
}

export const trop = reactive({
  znacznik: null as Point | null,
  /** Null = nawigacja wyłączona */
  nawigacja: null as Nawigacja | null,
  /** Cel kompasu, gdy nie jest nim znajomy */
  cel: null as Miejsce | null,
  /** Ostatnie położenie znajomego z serwera; null, gdy nie ma go w grze */
  znajomy: null as Point | null,
  dom: null as Point | null,
  /** Miejscowość, którą można nazwać: propozycja po pierwszym urzędzie w życiu */
  nazwij: null as {town: number; until: number | null} | null
})

/** Tak blisko znacznika jest się już na miejscu */
export const NA_MIEJSCU = 3

/** Obrót kamery w tej klatce. Zwykły obiekt, bo zmienia się sześćdziesiąt razy na sekundę. */
export const igla = {turned: 0}

let swiat = Number.NaN
const klucz = (): string => `wykolejka-trop-${swiat}`

/** Czyj dom pokazuje igła: po zalogowaniu ta sama karta prowadzi kogo innego */
let kto = 0

/** Woła klatka gry: świat i postać potrafią się zmienić po ponownym połączeniu */
export function wczytajTrop(): void {
  if (!ui.me || (swiat === world.gen.seed && kto === ui.me.id)) return
  swiat = world.gen.seed
  kto = ui.me.id
  trop.znacznik = trop.nawigacja = trop.cel = trop.dom = null
  try {
    const stare = JSON.parse(localStorage.getItem(klucz()) ?? '{}') as {znacznik?: Point; nawigacja?: Partial<Nawigacja>; cel?: Miejsce}
    if (Number.isFinite(stare.znacznik?.x) && Number.isFinite(stare.znacznik?.y)) trop.znacznik = stare.znacznik!
    const {nazwa, promien, znajomy} = stare.nawigacja ?? {}
    if (trop.znacznik && Number.isFinite(promien))
      trop.nawigacja = {
        nazwa: typeof nazwa === 'string' ? nazwa : null,
        promien: Math.max(NA_MIEJSCU, promien!),
        ...(Number.isInteger(znajomy) && {znajomy})
      }
    trop.cel = stare.cel ?? null
  } catch {
    // Zablokowana pamięć: znacznik żyje do zamknięcia karty
  }
  if (trop.cel === 'dom') void szukajDomu()
  oglosZnacznik()
}

function zapisz(): void {
  try {
    localStorage.setItem(klucz(), JSON.stringify({znacznik: trop.znacznik, nawigacja: trop.nawigacja, cel: trop.cel}))
  } catch {
    // Jak wyżej
  }
}

// --- Znacznik ---

/** Kto szuka właściwego pola, ten przestawia znacznik kilka razy z rzędu, a znajomi mają dostać tylko ostatni */
const OGLOS_MS = 900
let oglasza = 0
/** Znacznik dla znajomych. Woła się po każdej zmianie i po każdym wejściu do gry, bo serwer go nie zapisuje. */
export function oglosZnacznik(): void {
  clearTimeout(oglasza)
  oglasza = window.setTimeout(
    () => void actions.act({t: 'znak', at: profile.znacznik && trop.znacznik && trop.nawigacja?.znajomy === undefined ? {...trop.znacznik} : null}),
    OGLOS_MS
  )
}

/** Nawigacja nie ma własnego celu, tylko ten sam znacznik, więc na mapie i w świecie zawsze jest jeden */
export function ustawZnacznik(x: number, y: number, nawigacja: Nawigacja | null): void {
  trop.znacznik = {x: Math.floor(x), y: Math.floor(y)}
  trop.nawigacja = nawigacja
  zapisz()
  oglosZnacznik()
}

export function postawZnacznik(x: number, y: number): void {
  ustawZnacznik(x, y, null)
  toast(tr('Znacznik stoi: {gdzie}. Strzałka już wie, dokąd.', {gdzie: coords(x, y)}), 'dobrze')
}

export function zdejmijZnacznik(): void {
  trop.znacznik = trop.nawigacja = null
  if (trop.cel === 'znacznik') trop.cel = null
  zapisz()
  oglosZnacznik()
}

export async function kopiuj(x: number, y: number): Promise<void> {
  const gdzie = coords(x, y)
  try {
    await navigator.clipboard.writeText(gdzie)
    toast(tr('Skopiowane: {gdzie}. Wklej je komuś na czacie.', {gdzie}), 'dobrze')
  } catch {
    toast(tr('Schowek zamknięty na klucz. Twoje miejsce: {gdzie}', {gdzie}))
  }
}

// --- Kompas ---

export const maKompas = (): boolean => (ui.me?.items.kompas ?? 0) > 0

export async function szukajDomu(): Promise<void> {
  const wynik = await actions.act({t: 'gdzie-dom'})
  if (wynik.ok) trop.dom = wynik.spot ?? null
}

/** Ustawia cel: miejsce, znajomego (numer) albo nic */
export async function celuj(cel: Miejsce | number | null): Promise<void> {
  if (typeof cel === 'number') {
    if (!(await act({t: 'kompas', player: cel}))) return
    trop.cel = null
  } else {
    if (ui.me?.kompas != null && !(await act({t: 'kompas', player: null}))) return
    if (cel === 'dom') await szukajDomu()
    trop.cel = cel
  }
  zapisz()
}

export function najblizszaStacja(): {name: string; x: number; y: number} | null {
  const tu = mojeMiejsce()
  let best = null
  let near = Infinity
  for (const s of znaneStacje().values()) {
    const far = Math.hypot(s.x - tu.x, s.y - tu.y)
    if (far >= near) continue
    near = far
    best = s
  }
  return best
}

export interface CelKompasu {
  nazwa: string
  /** Null, gdy nie ma czego pokazać; wtedy `brak` mówi dlaczego */
  at: Point | null
  brak: string
}

/** Na co patrzy igła; null, gdy kompas leży w plecaku */
export function celKompasu(): CelKompasu | null {
  if (!maKompas()) return null
  const id = ui.me?.kompas ?? null
  if (id !== null) {
    const nazwa = phone.state?.friends.find(f => f.id === id)?.name ?? tr('Znajomy z telefonu')
    // Kogo widać na ekranie, tego kompas zna co do kroku, a nie co półtorej sekundy. W pociągu zostaje po nim stare miejsce.
    const {znajomy} = trop
    const w = world.players.get(id)
    const obok = w && znajomy && Math.hypot(w.x - znajomy.x, w.y - znajomy.y) < 8
    return {nazwa, at: obok ? {x: w.x, y: w.y} : znajomy, brak: tr('Teraz poza grą. Igła czeka.')}
  }
  if (trop.cel === 'dom') return {nazwa: tr('Mój dom'), at: srodek(trop.dom), brak: tr('Najpierw trzeba mieć dom.')}
  if (trop.cel === 'znacznik') return {nazwa: tr('Znacznik'), at: srodek(trop.znacznik), brak: tr('Znacznik stawia się na mapie.')}
  if (trop.cel !== 'stacja') return null
  const s = najblizszaStacja()
  return {nazwa: s?.name ?? tr('Przystanek'), at: srodek(s), brak: tr('Żadnego przystanku jeszcze nie widać.')}
}

const srodek = (p: Point | null): Point | null => p && {x: p.x + 0.5, y: p.y + 0.5}

/** Kierunek do celu względem kamery: 0 to prosto przed siebie, rośnie zgodnie z zegarem */
export const wzgledemKamery = (dx: number, dy: number, turned: number): number => Math.atan2(dx, -dy) + turned
