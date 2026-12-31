import {distance, type Point} from '../../shared/geo.ts'
import {msg} from '../../shared/i18n/tlumacz.ts'
import {przesiej, zmienKurs} from '../../shared/kursy.ts'
import type {Game} from '../game.ts'
import type {Player, Station, Train} from '../types.ts'

/**
 * Zburzony przystanek zostawia po sobie wspomnienie. Kto zaraz obok postawi nowy, ten go po prostu przesuwał:
 * nowy przejmuje nazwę, kolejkę i miejsce w kursach. Bez tego każda poprawka kosztowałaby układanie wszystkich kursów od nowa.
 */

/** Tyle czasu i tyle pól ma gracz na postawienie następcy */
export const PAMIEC_MS = 5 * 60_000
export const OBOK = 12

interface Wspomnienie {
  s: Station
  until: number
  /** `stops` to kurs sprzed zburzenia, a `reszta` to, co z niego zostało */
  kursy: {t: Train; stops: number[]; reszta: number[]; cel: boolean}[]
  /** Numer kolejny, wspólny z ułożonymi kursami */
  nr: number
}
interface Pamiec {
  zburzone: Wspomnienie[]
  /** Stary numer przystanku -> numer następcy */
  nastepcy: Map<number, number>
  /** Po którym zburzeniu gracz sam ułożył kurs: wtedy nikt mu już w nim nie grzebie */
  ulozone: WeakMap<Train, number>
  nr: number
}
const pamieci = new WeakMap<Game, Pamiec>()

function pamiecOf(g: Game): Pamiec {
  let p = pamieci.get(g)
  if (!p) pamieci.set(g, (p = {zburzone: [], nastepcy: new Map(), ulozone: new WeakMap(), nr: 0}))
  p.zburzone = p.zburzone.filter(one => one.until > g.time)
  return p
}

export function kursUlozony(g: Game, t: Train): void {
  const pamiec = pamiecOf(g)
  pamiec.ulozone.set(t, pamiec.nr)
}

/** Wyjmuje zburzony przystanek z kursów i mówi, z których: dotąd wychodziło to na jaw, dopiero gdy pociąg stanął */
export function wypadaZKursow(g: Game, p: Player, s: Station): void {
  const kursy: Wspomnienie['kursy'] = []
  for (const t of g.world.pojazdy()) {
    if (!t.stops.includes(s.id)) continue
    const [stops, cel] = [[...t.stops], t.stops[t.next] === s.id]
    przesiej(t, id => id !== s.id)
    kursy.push({t, stops, reszta: [...t.stops], cel})
    g.trainsChanged.add(t)
    g.world.touch('pociag', t)
  }
  const pamiec = pamiecOf(g)
  pamiec.zburzone.push({s, until: g.time + PAMIEC_MS, kursy, nr: ++pamiec.nr})
  for (const id of new Set([p.id, ...kursy.map(k => k.t.owner)])) {
    const kto = g.world.players.get(id)
    const jego = kursy.filter(k => k.t.owner === id)
    if (!kto || !jego.length) continue
    const dane = {stacja: s.name, pociag: jego[0]!.t.name, n: jego.length - 1}
    g.toast(
      kto,
      jego.length > 1
        ? msg('Przystanek {stacja} wypada z kursu: {pociag} i jeszcze {n}.', dane)
        : msg('Przystanek {stacja} wypada z kursu: {pociag}.', dane)
    )
  }
  if (kursy.length) g.toast(p, 'Postaw nowy tuż obok w ciągu pięciu minut, a przejmie nazwę i miejsce w kursach.')
}

/** Nowe miejsce w kursie: za tym samym sąsiadem co dawniej, a gdy poprzedniego już nie ma, przed następnym */
function wstawNaMiejsce(teraz: readonly number[], dawniej: readonly number[], stary: number, nowy: number): number[] {
  const out = [...teraz]
  for (const [i, id] of dawniej.entries()) {
    if (id !== stary) continue
    const przed = dawniej.slice(0, i).findLastIndex(o => out.includes(o))
    const po = dawniej.slice(i + 1).find(o => out.includes(o))
    if (przed >= 0) out.splice(out.indexOf(dawniej[przed]!) + 1, 0, nowy)
    else if (po !== undefined) out.splice(out.indexOf(po), 0, nowy)
    else out.push(nowy)
  }
  // Dwa razy ten sam przystanek z rzędu to żaden postój
  return out.filter((id, i) => id !== out[i - 1])
}

/** Czy ten przystanek stanął w miejsce niedawno zburzonego; jeśli tak, przejmuje po nim, co się da */
export function przejmij(g: Game, p: Player, s: Station): void {
  const pamiec = pamiecOf(g)
  const blisko = (o: Point): number => distance(o.x, o.y, s.x, s.y)
  const stary = pamiec.zburzone
    .filter(({s: o}) => o.layer === s.layer && o.owner === s.owner && blisko(o) <= OBOK)
    .toSorted((a, b) => blisko(a.s) - blisko(b.s))[0]
  if (!stary) return
  pamiec.zburzone.splice(pamiec.zburzone.indexOf(stary), 1)
  pamiec.nastepcy.set(stary.s.id, s.id)
  const {name, renamed, served, waiting, cargo, nieBierze} = stary.s
  Object.assign(s, {
    name,
    ...(renamed !== undefined && {renamed}),
    ...(served !== undefined && {served}),
    cargo: {...cargo},
    ...(nieBierze && {nieBierze})
  })
  const jest = (to: number): boolean => g.world.stations.has(Math.abs(to)) || g.world.towns.has(to)
  for (const [to, n] of Object.entries(waiting)) if (jest(Number(to))) s.waiting[to] = n
  let ile = 0
  const dzis = (id: number): number => pamiec.nastepcy.get(id) ?? id
  for (const {t, stops, reszta, cel} of stary.kursy) {
    if (g.world.pojazd(t.id) !== t || (pamiec.ulozone.get(t) ?? 0) >= stary.nr) continue
    // Nikt go nie ruszał, więc wraca dokładnie to, co było, także przystanek mijany dwa razy w kółku
    const bezZmian = t.stops.join() === reszta.map(dzis).join()
    const nowe = bezZmian
      ? stops.map(dzis)
      : wstawNaMiejsce(
          t.stops,
          stops.map(id => (id === stary.s.id ? id : dzis(id))),
          stary.s.id,
          s.id
        )
    const at = nowe.indexOf(s.id)
    zmienKurs(t, nowe, t.tryb ?? 'petla', Math.max(0, at))
    if (cel && !t.route.length && at >= 0) t.next = at
    g.trainsChanged.add(t)
    g.world.touch('pociag', t)
    ile++
  }
  g.toast(
    p,
    ile
      ? msg('{stacja}: nowy przystanek przejął nazwę i miejsce w {n} {n|kursie|kursach|kursach}.', {stacja: name, n: ile})
      : msg('{stacja}: nowy przystanek przejął nazwę po zburzonym.', {stacja: name}),
    'dobrze'
  )
}
