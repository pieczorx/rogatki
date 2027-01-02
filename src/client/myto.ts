import {reactive} from 'vue'
import {DAY_MS} from '../shared/climate.ts'
import type {Point} from '../shared/geo.ts'
import type {Bryla} from '../shared/zderzenie.ts'
import {KASA, kierunekPlacu, naPlacu, SZLABAN, toMyto} from '../shared/myto.ts'
import {BILET_MS, mytoDla} from '../shared/oplaty.ts'
import {kat, type MapaPasow, type Odcinek} from '../shared/pasy.ts'
import {placNa, type Wezel} from '../shared/wezly.ts'
import {phone, serverNow, ui} from './state.ts'
import {world} from './world.ts'

/** Co stanie się przy kasie: `pyta` = pierwszy raz albo podrożało, więc szlaban czeka na zgodę */
export type Jak = 'moje' | 'wolne' | 'znajomy' | 'bilet' | 'dosc' | 'reka' | 'zgoda' | 'pyta'

export interface Przede {
  id: number
  /** Ile zejdzie z konta; przy `pyta` cena z tablicy */
  zl: number
  jak: Jak
  /** Poprzednia zgoda, gdy od tego czasu podrożało */
  bylo?: number
  /** Ile pól do kasy i którą stroną placu */
  daleko: number
  way: 1 | -1
}

/** Bramki, do których właśnie dojeżdża gracz. Pokazuje je deska rozdzielcza, a auto samo przed nimi zwalnia. */
export const myto = reactive({przed: null as Przede | null})

/** Bilet widzi tylko serwer, ale o każdym przejeździe mówi, więc tu wystarczy go zapamiętać */
const bilety = new Map<number, number>()
const dosyc = new Map<number, number>()
export function zapamietajPrzejazd(id: number, jak: 'zaplacone' | 'bilet' | 'dosc' | string, teraz: number): void {
  if (jak === 'zaplacone') bilety.set(id, teraz + BILET_MS)
  const owner = world.spis.all.get(id)?.owner
  if (jak === 'dosc' && owner) dosyc.set(owner, Math.floor(teraz / DAY_MS))
}

export function ileDlaMnie(w: Wezel, teraz = serverNow()): {zl: number; jak: Jak; bylo?: number} {
  const m = w.myto
  const {me} = ui
  if (!me || w.owner === me.id) return {zl: 0, jak: 'moje'}
  if (!m?.zl || !w.owner) return {zl: 0, jak: 'wolne'}
  if ((bilety.get(w.id) ?? 0) > teraz) return {zl: 0, jak: 'bilet'}
  if (!m.znajomi && phone.state?.friends.some(f => f.id === w.owner)) return {zl: 0, jak: 'znajomy'}
  if (dosyc.get(w.owner) === Math.floor(teraz / DAY_MS)) return {zl: 0, jak: 'dosc'}
  const zgoda = me.myta?.[w.id]
  const cena = mytoDla(m, zgoda, teraz)
  if (me.money < (cena ?? m.zl)) return {zl: 0, jak: 'reka'}
  return cena === null ? {zl: m.zl, jak: 'pyta', ...(zgoda !== undefined && {bylo: zgoda})} : {zl: cena, jak: 'zgoda'}
}

// --- Co jest przede mną ---

/** Tyle pól przed kasą gra zaczyna o niej mówić: przy pełnej prędkości zostają jeszcze ponad dwie sekundy na decyzję */
export const WIDAC = 30
/** Tyle kawałków pasa wolno przejrzeć, zanim szukanie odpuści */
const KAWALKOW = 90

/** Najbliższe bramki wzdłuż pasa, po którym się jedzie: gdzie zaczyna się pas za szlabanem i ile do niego pól */
export function szukajBramek(
  mapa: Pick<MapaPasow, 'dalej'>,
  o: Odcinek,
  s: number,
  zasieg = WIDAC
): {at: Point; way: Odcinek; daleko: number} | null {
  const kolejka = [{o, far: -s}]
  const byly = new Set([o])
  for (let i = 0; i < kolejka.length && i < KAWALKOW; i++) {
    const {o: tu, far} = kolejka[i]!
    const koniec = far + tu.linia.long
    if (koniec > zasieg) continue
    for (const next of mapa.dalej(tu)) {
      if (next.bramka) {
        const [x, y] = next.linia.p as [number, number]
        return {at: {x, y}, way: next, daleko: koniec}
      }
      if (byly.has(next)) continue
      byly.add(next)
      kolejka.push({o: next, far: koniec})
    }
  }
  return null
}

/** Plac pod kołami albo tuż przed maską liczy się z samego miejsca, a dalszy wzdłuż pasa */
function przede(x: number, y: number, z: number, angle: number): {w: Wezel; way: 1 | -1; daleko: number} | null {
  for (const w of world.spis.na(Math.floor(x), Math.floor(y))) {
    if (!toMyto(w)) continue
    const way = Math.cos(angle - kat(kierunekPlacu(w))) >= 0 ? 1 : -1
    const daleko = KASA - naPlacu(placNa(w), w, x, y).s * way
    return daleko > 0 ? {w, way, daleko} : null
  }
  const hit = world.mapa.pod(x, y, z)
  if (!hit) return null
  const {p} = hit.odcinek.linia
  // Pod prąd za plecami jest akurat to, co pas ma przed sobą
  if (Math.cos(angle - p[3]!) < 0) return null
  const dalej = szukajBramek(world.mapa, hit.odcinek, hit.s)
  const w = dalej && world.spis.na(Math.floor(dalej.at.x), Math.floor(dalej.at.y)).find(toMyto)
  return w ? {w, way: dalej.way.wjazd === kierunekPlacu(w) ? 1 : -1, daleko: dalej.daleko - SZLABAN + KASA} : null
}

const CO_MS = 100
let kiedy = 0
/** Kilka razy na sekundę; między jednym a drugim drogę odlicza `przedSzlabanem` */
export function wypatruj(auto: {x: number; y: number; z: number; angle: number} | null, now: number): void {
  if (!auto) {
    myto.przed = null
    kiedy = 0
    return
  }
  if (now < kiedy) return
  kiedy = now + CO_MS
  const co = przede(auto.x, auto.y, auto.z, auto.angle)
  myto.przed = co && {id: co.w.id, ...ileDlaMnie(co.w), daleko: co.daleko, way: co.way}
}

/** Jak bardzo kamera za autem ma się schylić, żeby przejechać pod dachem, a nie po nim: od 0 do 1 */
export function podDachem(x: number, y: number, angle: number): number {
  let best = 0
  for (const back of [0, 1.5, 3]) {
    const [px, py] = [x - Math.cos(angle) * back, y - Math.sin(angle) * back]
    for (const w of world.spis.na(Math.floor(px), Math.floor(py))) {
      if (!toMyto(w)) continue
      const s = naPlacu(placNa(w), w, x, y).s * (Math.cos(angle - kat(kierunekPlacu(w))) >= 0 ? 1 : -1)
      // Kamera jedzie ponad dwa pola za autem, więc wstaje dopiero wtedy, gdy auto jest już daleko za szlabanem
      best = Math.max(best, Math.min(1, Math.max(0, (s + 1.9) / 1.5)) * Math.min(1, Math.max(0, (4.6 - s) / 1.2)))
    }
  }
  return best * best * (3 - 2 * best)
}

// --- Hamulec ---

/** Zatrzymuje się spokojnie przed zamkniętym szlabanem, a przez otwarty przejeżdża w tempie, w którym ramię zdąży w górę */
const HAMUJE = 7
const PRZEJAZD = 4.6
/** Zgaszone w jednej chwili auto wygląda jak zderzenie, więc nawet spóźniony hamulec ma swoje tempo */
const NAJMOCNIEJ = 17

interface Jadace {
  x: number
  y: number
  angle: number
  v: number
}
/**
 * Woła ją kierowca przed każdym krokiem jazdy. Zmienia tylko prędkość i nigdy nie rusza auta, więc zawrócić da się zawsze.
 * Oddaje pedał, który pchałby stojące auto w szlaban: bez tego wciśnięty gaz co krok przesuwałby je o włos do przodu.
 */
export function przedSzlabanem(rig: Jadace, size: Bryla, dt: number): 'gas' | 'brake' | null {
  const p = myto.przed
  const w = p && world.spis.all.get(p.id)
  if (!p || !w) return null
  const pl = placNa(w)
  const {s, o} = naPlacu(pl, w, rig.x, rig.y)
  const naWprost = Math.abs(s) < pl.long / 2 + 4 && Math.abs(o) < pl.wide / 2
  const maska = Math.cos(rig.angle - kat(kierunekPlacu(w))) * p.way
  const przodem = rig.v ? rig.v > 0 : maska > 0
  const nos = przodem ? size.front : -size.back
  const zamkniety = p.jak === 'pyta'
  let zostalo = p.daleko
  if (naWprost) {
    if ((przodem ? maska : -maska) <= 0 || s * p.way >= KASA) return null
    zostalo = KASA - s * p.way
  } else p.daleko -= rig.v * dt
  // Zderzak staje przed ramieniem, a środek auta nie może przy tym minąć kasy
  const stop = zamkniety ? zostalo - Math.max(0.03, KASA - SZLABAN + 0.05 + nos) : zostalo - 0.5
  if (zamkniety && stop <= 0.02) {
    rig.v = 0
    return przodem ? 'gas' : 'brake'
  }
  const wolno = Math.sqrt((zamkniety ? 0 : PRZEJAZD ** 2) + 2 * HAMUJE * Math.max(0, stop))
  const v = Math.abs(rig.v)
  if (v > wolno) rig.v = Math.sign(rig.v) * Math.max(wolno, v - NAJMOCNIEJ * dt)
  return null
}
