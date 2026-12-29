import {fare} from '../../shared/balance.ts'
import {stopTypeOf} from '../../shared/catalog/przystanki.ts'
import {statekType} from '../../shared/catalog/statki.ts'
import {distance} from '../../shared/geo.ts'
import {keenness} from '../../shared/miasta.ts'
import {drogaPod} from '../../shared/drogi.ts'
import {dojazdDo} from '../../shared/przystanki.ts'
import type {Game} from '../game.ts'
import type {Station, Train} from '../types.ts'
import {areaOf, pullOf, sourceOf} from './okolica.ts'
import {payOut} from './passengers.ts'
import {statekKursu} from './promy.ts'

/**
 * Auta mieszkańców. Serwer zna tylko liczby: ile stoi w kolejce do której przystani i ile jedzie na pokładzie. Karoserie
 * dorysowuje klient. To na nich zarabia prom samochodowy.
 */

/** Tyle biletów pasażera kosztuje przewiezienie auta */
const WOZ = 6
/** Aut na minutę: tyle przejeżdża tędy zawsze, a tyle dokłada każdy mieszkaniec okolicy */
const PRZEJAZDEM = 5
const Z_OKOLICY = 0.05
/** Aut na sekundę przez rampę; wielki prom ma ich kilka */
const tempo = (miejsc: number): number => Math.max(1.6, miejsc / 7)
/** Tyle różnych kierunków mieści kolejka */
const KIERUNKOW = 6

export const cenaWozu = (far: number): number => fare(far, WOZ)

/** Czy do rampy da się dojechać */
export const maDojazd = (g: Game, s: Station): boolean => {
  const p = dojazdDo(s)
  return drogaPod(g.world, p.x + 0.5, p.y + 0.5) !== null
}

/** Dokąd z której przystani wożą auta promy z kapitanem */
function polaczenia(g: Game): Map<Station, Set<Station>> {
  const out = new Map<Station, Set<Station>>()
  for (const s of g.world.samochodowe) {
    const t = s.kurs
    if (t?.driver?.kind !== 'maszynista' || !g.isActive(t.owner)) continue
    const rampy = t.stops
      .map(id => g.world.stations.get(id))
      .filter(o => o !== undefined && stopTypeOf(o).auta && maDojazd(g, o)) as Station[]
    for (const a of rampy) {
      const tu = out.get(a) ?? new Set()
      for (const b of rampy) if (b !== a) tu.add(b)
      out.set(a, tu)
    }
  }
  return out
}

/** Co sekundę: ktoś dojeżdża do kolejki, ale tylko tam, skąd naprawdę pływa prom z autami */
export function spawnWozy(g: Game, dt: number): void {
  const dokad = polaczenia(g)
  for (const [s, cele] of dokad) {
    const {auta = 0} = stopTypeOf(s)
    const kolejka = (s.wozy ??= {})
    // Kurs się zmienił i nikt tam już nie płynie: kierowcy zawracają
    for (const to of Object.keys(kolejka)) if (![...cele].some(o => o.id === Number(to))) delete kolejka[to]
    const stoi = Object.values(kolejka).reduce((a, b) => a + b, 0)
    if (stoi >= auta) continue
    const chetni = [...cele]
      .map(o => ({o, waga: keenness(distance(s.x, s.y, o.x, o.y), 'woda') * (4 + pullOf(areaOf(g, o)))}))
      .filter(c => c.waga > 0)
      .slice(0, KIERUNKOW)
    const suma = chetni.reduce((sum, c) => sum + c.waga, 0)
    if (!suma) continue
    const n = Math.min(auta - stoi, Math.floor(((PRZEJAZDEM + sourceOf(areaOf(g, s)) * Z_OKOLICY) / 60) * dt + g.random()))
    if (n < 1) continue
    let los = g.random() * suma
    const {o} = chetni.find(c => (los -= c.waga) <= 0) ?? chetni[0]!
    kolejka[o.id] = (kolejka[o.id] ?? 0) + n
    g.stationsChanged.add(s)
    g.world.touch('stacja', s)
  }
}

export const wozowNa = (t: Train): number => (t.wozy ?? []).reduce((sum, w) => sum + w.count, 0)

/** Zjazd i wjazd na postoju, auto po aucie; `moved` mówi, że prom ma jeszcze na co czekać */
export function wymienWozy(g: Game, t: Train, s: Station, dt: number): {earned: number; moved: number} {
  const statek = statekKursu(g, t)
  const {auta} = statekType(statek.type)
  const nic = {earned: 0, moved: 0}
  // Dopóki rampa nie leży, nikt nie rusza
  if (!auta || !g.world.rampy.all.has(statek.id)) return nic
  const n = Math.floor(tempo(auta) * dt + g.random())
  const schodzi = t.wozy?.find(w => w.to === s.id || !g.world.stations.has(w.to))
  if (schodzi) {
    const zjechalo = Math.min(n, schodzi.count)
    if (!zjechalo) return {earned: 0, moved: 1}
    const z = g.world.stations.get(schodzi.from)
    schodzi.count -= zjechalo
    t.wozy = t.wozy!.filter(w => w.count > 0)
    if (!t.wozy.length) delete t.wozy
    const oplata = z && schodzi.to === s.id ? cenaWozu(distance(z.x, z.y, s.x, s.y)) * zjechalo : 0
    return {earned: oplata ? payOut(g, t, s, oplata) : 0, moved: zjechalo}
  }
  if (t.driver?.kind !== 'maszynista' || !s.wozy) return nic
  // Jedno miejsce zostaje zawsze dla kogoś, kto naprawdę siedzi za kierownicą
  const wolne = auta - 1 - wozowNa(t)
  const [to, ile] = Object.entries(s.wozy).find(([id]) => t.stops.includes(Number(id))) ?? []
  if (!to || !ile || wolne <= 0) return nic
  const wjechalo = Math.min(n, ile, wolne)
  if (!wjechalo) return {earned: 0, moved: 1}
  if (ile === wjechalo) delete s.wozy[to]
  else s.wozy[to] = ile - wjechalo
  const grupy = (t.wozy ??= [])
  const same = grupy.find(w => w.from === s.id && w.to === Number(to))
  if (same) same.count += wjechalo
  else grupy.push({from: s.id, to: Number(to), count: wjechalo})
  g.stationsChanged.add(s)
  return {earned: 0, moved: wjechalo}
}
