import {czynny} from '../../shared/budowy.ts'
import {GOODS, type Goods} from '../../shared/catalog/types.ts'
import {clamp} from '../../shared/geo.ts'
import {msg} from '../../shared/i18n/tlumacz.ts'
import {bierzeTowar, limitOf, miejsceNa} from '../../shared/surowce.ts'
import {naMinute, odstep, polaBudynku, PROMIEN_TRAGARZA, type Przeplyw} from '../../shared/transport.ts'
import {obokSiebie, odPrzystanku, poSasiedzku} from '../../shared/wezel.ts'
import {moze} from '../../shared/ziemia.ts'
import {tellLater} from '../do/ziemia.ts'
import type {Game} from '../game.ts'
import type {Building, Player, Tragarze} from '../types.ts'
import {wyrobOf} from './industry.ts'
import {czyMagazyn} from './magazyny.ts'
import {potrzebuje} from './odbiorcy.ts'
import {
  czyjKoniec,
  type Koniec,
  okolicaOf,
  polaKonca,
  type Polaczenie,
  przepuszcza,
  towarowy,
  type Wezel,
  wolnoNosic,
  zasiegMiedzy
} from './wezel.ts'

/**
 * Jakie trasy mają sens: co da się nosić między dwoma miejscami, czego w danym miejscu brakuje i jak dawne samoczynne
 * przechodzenie towaru zamienić na tragarzy. Zasady w docs/TRANSPORT.md.
 */

const TOWARY = Object.keys(GOODS) as Goods[]

/** Co w ogóle może stąd wyjść */
export function wychodzi(g: Game, k: Koniec): Goods[] {
  if (k.w) return TOWARY
  const type = czynny(k.b)
  const wyrob = wyrobOf(g, k.b, type)
  return TOWARY.filter(goods => goods === wyrob || miejsceNa(type, goods) > 0)
}
/** I co może tu wejść */
export function wchodzi(k: Koniec): Goods[] {
  if (k.w) return TOWARY.filter(goods => bierzeTowar(k.w.s, goods))
  const type = czynny(k.b)
  return TOWARY.filter(goods => type.needs?.includes(goods) || miejsceNa(type, goods) > 0)
}
export function miedzy(g: Game, z: Koniec, cel: Koniec): Goods[] {
  const tam = new Set(wchodzi(cel))
  return wychodzi(g, z).filter(goods => tam.has(goods))
}

export const numerOf = (k: Koniec): number => (k.b ? k.b.id : k.w.s.id)

/** Budynki i rampy, do których można stąd chodzić, od najbliższych */
export function wZasiegu(g: Game, k: Koniec): {k: Koniec; pol: number}[] {
  const {world: w} = g
  const sciany = polaKonca(k)
  const {x, y} = sciany[0]!
  // Największy budynek i najdłuższy peron razem, żeby nikogo nie minąć
  const blisko = (o: {x: number; y: number}): boolean =>
    Math.abs(o.x - x) < PROMIEN_TRAGARZA + 24 && Math.abs(o.y - y) < PROMIEN_TRAGARZA + 24
  const wszystkie: Koniec[] = [
    ...[...new Set([...w.industry, ...w.sklady])].map(id => ({b: w.buildings.get(id)!})).filter(({b}) => blisko(b)),
    ...[...okolicaOf(g).wezly.values()].filter(({s}) => blisko(s)).map(one => ({w: one}))
  ]
  return wszystkie
    .filter(o => numerOf(o) !== numerOf(k))
    .map(o => ({k: o, pol: Math.round(odstep(sciany, polaKonca(o)) * 10) / 10}))
    .filter(o => o.pol <= zasiegMiedzy(k, o.k))
    .sort((a, b) => a.pol - b.pol || numerOf(a.k) - numerOf(b.k))
}

/** Przystanki, na których stają czyjeś pojazdy z towarem: tam coś naprawdę przyjeżdża i stamtąd coś wyjedzie */
function obslugiwane(g: Game): Set<number> {
  const out = new Set<number>()
  for (const t of g.world.pojazdy()) if (t.driver?.kind === 'maszynista' && towarowy(t)) for (const id of t.stops) out.add(id)
  return out
}

/** Tylu tragarzy, żeby przenieśli na minutę mniej więcej tyle sztuk. Płaci się za sztukę, więc zapas ludzi nic nie kosztuje. */
const dlaTempa = (pol: number, naMinuteSztuk: number): number => clamp(Math.ceil(naMinuteSztuk / naMinute(pol, 1)), 2, 15)
/** Z pociągu schodzi naraz kilka wagonów, a z placu po trochu */
export const ileTragarzy = (z: Koniec, cel: Koniec, pol: number): number => dlaTempa(pol, z.w && cel.b ? 300 : 120)

export function zatrudnij(g: Game, owner: number, z: number, cel: number, ile: number, przeplyw: Przeplyw = {}): Tragarze {
  const t: Tragarze = {id: g.world.newId(), owner, z, do: cel, ile, ...przeplyw}
  g.world.addTragarze(t)
  return t
}

// --- „Podłącz, co trzeba” ---

export interface Rada {
  z: Koniec
  cel: Koniec
  pol: number
  ile: number
  towary: Goods[]
}

/** Trasy, których temu miejscu brakuje, żeby miało skąd brać i dokąd oddawać */
export function radyDla(g: Game, kto: number, k: Koniec): Rada[] {
  const obok = wZasiegu(g, k)
  const ruch = obslugiwane(g)
  const {stad, tu} = okolicaOf(g)
  const maWyjscie = (o: Koniec, goods: Goods): boolean => stad.get(numerOf(o))?.some(p => przepuszcza(p, goods)) ?? false
  const maWejscie = (o: Koniec, goods: Goods): boolean => tu.get(numerOf(o))?.some(p => przepuszcza(p, goods)) ?? false
  const wolnoTam = (o: Koniec): boolean => {
    const czyj = czyjKoniec(o)
    return czyj === null || moze(g.world, kto, czyj)
  }
  const rady = new Map<string, Rada>()
  const dodaj = (z: Koniec, cel: Koniec, pol: number, goods: Goods): void => {
    if (!wolnoNosic(g, kto, z, cel)) return
    const key = `${numerOf(z)} ${numerOf(cel)}`
    const jest = rady.get(key)
    if (!jest) rady.set(key, {z, cel, pol, ile: ileTragarzy(z, cel, pol), towary: [goods]})
    else if (!jest.towary.includes(goods)) jest.towary.push(goods)
  }
  const magazyn = (o: Koniec, goods: Goods): boolean =>
    o.b !== undefined && limitOf(czynny(o.b), goods, o.b.ustaw?.[goods]) > 0 && wolnoTam(o)
  const rampa = (o: Koniec, goods: Goods): boolean => o.w !== undefined && bierzeTowar(o.w.s, goods)
  /** Najbliższa rampa, na której coś staje, a gdy nic jeszcze nie jeździ, po prostu najbliższa */
  const najlepszaRampa = (goods: Goods): {k: Koniec; pol: number} | undefined => {
    const rampy = obok.filter(o => rampa(o.k, goods))
    return rampy.find(o => ruch.has(numerOf(o.k))) ?? rampy[0]
  }

  const {b} = k
  if (b && g.world.industry.has(b.id)) {
    const type = czynny(b)
    for (const goods of type.needs ?? []) {
      if (maWejscie(k, goods)) continue
      const r = najlepszaRampa(goods)
      if (r) dodaj(r.k, k, r.pol, goods)
      const m = obok.find(o => magazyn(o.k, goods))
      if (m) dodaj(m.k, k, m.pol, goods)
      const z = obok.find(o => o.k.b && wyrobOf(g, o.k.b, czynny(o.k.b)) === goods && wolnoTam(o.k))
      if (z) dodaj(z.k, k, z.pol, goods)
    }
    const wyrob = wyrobOf(g, b, type)
    if (wyrob && !maWyjscie(k, wyrob)) {
      for (const o of obok.filter(one => one.k.b && potrzebuje(one.k.b, wyrob) && wolnoTam(one.k)).slice(0, 2)) dodaj(k, o.k, o.pol, wyrob)
      const m = obok.find(o => magazyn(o.k, wyrob))
      if (m) dodaj(k, m.k, m.pol, wyrob)
      const r = najlepszaRampa(wyrob)
      if (r && (!m || ruch.has(numerOf(r.k)))) dodaj(k, r.k, r.pol, wyrob)
    }
  }
  if (b && czyMagazyn(b)) {
    for (const o of obok) {
      if (!o.k.b || !g.world.industry.has(o.k.b.id) || !wolnoTam(o.k)) continue
      const type = czynny(o.k.b)
      for (const goods of type.needs ?? []) if (magazyn(k, goods) && !maWejscie(o.k, goods)) dodaj(k, o.k, o.pol, goods)
      const wyrob = wyrobOf(g, o.k.b, type)
      if (wyrob && magazyn(k, wyrob) && !maWyjscie(o.k, wyrob)) dodaj(o.k, k, o.pol, wyrob)
    }
    for (const goods of TOWARY) {
      const r = magazyn(k, goods) ? najlepszaRampa(goods) : undefined
      if (!r) continue
      if (!stad.get(b.id)?.some(p => p.cel.w)) dodaj(k, r.k, r.pol, goods)
      if (!tu.get(b.id)?.some(p => p.zrodlo.w)) dodaj(r.k, k, r.pol, goods)
    }
  }
  if (k.w) {
    const {s} = k.w
    for (const o of obok) {
      if (o.k.b) {
        const type = czynny(o.k.b)
        for (const goods of type.needs ?? []) if (bierzeTowar(s, goods) && !maWejscie(o.k, goods)) dodaj(k, o.k, o.pol, goods)
        const wyrob = wyrobOf(g, o.k.b, type)
        if (wyrob && bierzeTowar(s, wyrob) && !maWyjscie(o.k, wyrob)) dodaj(o.k, k, o.pol, wyrob)
        if (!czyMagazyn(o.k.b) || !wolnoTam(o.k)) continue
        const [wywozi, zwozi] = [stad, tu].map(strona => strona.get(o.k.b!.id)?.some(p => p.cel.w ?? p.zrodlo.w))
        for (const goods of miedzy(g, o.k, k)) {
          if (!wywozi) dodaj(o.k, k, o.pol, goods)
          if (!zwozi) dodaj(k, o.k, o.pol, goods)
        }
      } else if (o.k.w.s.layer !== s.layer && ruch.has(s.id) && ruch.has(o.k.w.s.id) && wolnoTam(o.k) && wolnoTam(k)) {
        // Port i stacja obok siebie: statek przywozi, a pociąg zabiera dalej
        for (const goods of TOWARY) {
          if (!stad.get(s.id)?.some(p => p.cel.w === o.k.w) && bierzeTowar(o.k.w.s, goods)) dodaj(k, o.k, o.pol, goods)
          if (!tu.get(s.id)?.some(p => p.zrodlo.w === o.k.w) && bierzeTowar(s, goods)) dodaj(o.k, k, o.pol, goods)
        }
      }
    }
  }
  return [...rady.values()].sort((a, c) => a.pol - c.pol)
}

// --- Dawne światy ---

/** Do wersji 0.11 towar sam przechodził między tym, co stało do tylu pól od siebie */
const DAWNY_ZASIEG = 7
const PRZENIESIONE = 'tragarze-za-zasieg'

/**
 * Zamienia dawne przechodzenie na tragarzy: każde połączenie, z którego zakład, magazyn albo rampa korzystały, dostaje gotową
 * trasę, więc po aktualizacji nic nie staje. Robi to raz w życiu świata.
 */
export function przeniesZasieg(g: Game): void {
  if (g.world.noted(PRZENIESIONE, false)) return
  g.world.note(PRZENIESIONE, true)
  for (const [p, n] of zasiegNaTragarzy(g))
    tellLater(
      g,
      p,
      msg(
        'Towar nie przechodzi już sam. Noszą go twoi tragarze: {n} {n|trasa|trasy|tras}. Zmienisz je w panelu budynku, w części Transport.',
        {n}
      )
    )
}

/** Zakłada trasy na wszystkim, co dawniej wymieniało się samo, i mówi, ile komu przybyło */
export function zasiegNaTragarzy(g: Game): Map<Player, number> {
  const {world: w} = g
  const ileTras = new Map<Player, number>()
  const domy = [...new Set([...w.industry, ...w.sklady])].map(id => w.buildings.get(id)!)
  if (!domy.length) return ileTras
  const wezly = [...okolicaOf(g).wezly.values()]
  const ruch = obslugiwane(g)
  const trasy = new Map<string, {owner: number; z: Koniec; cel: Koniec; pol: number}>()
  const sa = new Set([...w.tragarze.values()].map(t => `${t.z} ${t.do}`))
  const dodaj = (owner: number | null, z: Koniec, cel: Koniec): void => {
    const key = `${numerOf(z)} ${numerOf(cel)}`
    if (owner === null || sa.has(key) || trasy.has(key) || !w.players.has(owner) || !wolnoNosic(g, owner, z, cel)) return
    trasy.set(key, {owner, z, cel, pol: odstep(polaKonca(z), polaKonca(cel))})
  }
  const blisko = (a: {x: number; y: number}, b: {x: number; y: number}): boolean => Math.abs(a.x - b.x) < 40 && Math.abs(a.y - b.y) < 40
  /** Te, na których coś staje, a gdy nic nie jeździ, najbliższa */
  const wazne = (rampy: readonly Wezel[]): Wezel[] => {
    const zRuchem = rampy.filter(r => ruch.has(r.s.id))
    return zRuchem.length ? zRuchem : rampy.slice(0, 1)
  }

  const przyBudynku = new Map<Building, Wezel[]>()
  for (const b of domy)
    przyBudynku.set(
      b,
      wezly
        .filter(r => blisko(r.s, b) && odPrzystanku(b, r.s) <= DAWNY_ZASIEG)
        .sort((a, c) => odPrzystanku(b, a.s) - odPrzystanku(b, c.s) || a.s.id - c.s.id)
    )
  for (const b of domy) {
    const sciany = polaBudynku(b)
    const sasiedzi = domy
      .filter(o => o !== b && blisko(o, b) && poSasiedzku(b, o, DAWNY_ZASIEG))
      .map(o => ({o, pol: odstep(sciany, polaBudynku(o))}))
      .sort((a, c) => a.pol - c.pol || a.o.id - c.o.id)
      .map(one => one.o)
    const rampy = przyBudynku.get(b)!
    if (w.industry.has(b.id)) {
      for (const goods of czynny(b).needs ?? []) {
        for (const r of wazne(rampy.filter(one => bierzeTowar(one.s, goods)))) dodaj(r.s.owner, {w: r}, {b})
        const sklady = sasiedzi.filter(m => miejsceNa(czynny(m), goods) > 0 && moze(w, b.owner ?? 0, m.owner))
        const pelne = sklady.filter(m => (m.stock[goods] ?? 0) >= 1)
        for (const m of pelne.length ? pelne : sklady.slice(0, 1)) dodaj(m.owner, {b: m}, {b})
      }
      const wyrob = wyrobOf(g, b, czynny(b))
      if (wyrob) {
        for (const z of sasiedzi) if (potrzebuje(z, wyrob)) dodaj(b.owner ?? z.owner, {b}, {b: z})
        const sklady = sasiedzi.filter(
          m => limitOf(czynny(m), wyrob, m.ustaw?.[wyrob]) > 0 && b.owner !== null && moze(w, b.owner, m.owner)
        )
        for (const m of sklady.slice(0, 2)) dodaj(b.owner, {b}, {b: m})
        for (const r of wazne(rampy.filter(one => bierzeTowar(one.s, wyrob)))) dodaj(b.owner ?? r.s.owner, {b}, {w: r})
      }
    }
    if (w.sklady.has(b.id))
      for (const r of wazne(rampy)) {
        dodaj(b.owner, {b}, {w: r})
        dodaj(r.s.owner, {w: r}, {b})
      }
  }
  // Przesiadka albo zakład po drugiej stronie peronu: z tej rampy coś wychodzi, a na tamtej ktoś to odbiera
  const przyDomach = new Set([...przyBudynku.values()].flat())
  const zywe = wezly.filter(one => ruch.has(one.s.id) || przyDomach.has(one) || Object.keys(one.s.cargo).length > 0)
  for (const a of zywe)
    for (const c of zywe)
      if (a !== c && blisko(a.s, c.s) && (ruch.has(c.s.id) || przyDomach.has(c)) && obokSiebie(a.s, c.s, DAWNY_ZASIEG))
        dodaj(a.s.owner, {w: a}, {w: c})

  for (const {owner, z, cel, pol} of trasy.values()) {
    zatrudnij(g, owner, numerOf(z), numerOf(cel), ileTragarzy(z, cel, pol))
    const p = w.players.get(owner)!
    ileTras.set(p, (ileTras.get(p) ?? 0) + 1)
  }
  return ileTras
}

/** Połączenia, którymi z tego miejsca coś wychodzi albo tu wchodzi */
export const przyMiejscu = (g: Game, id: number): {stad: readonly Polaczenie[]; tu: readonly Polaczenie[]} => {
  const {stad, tu} = okolicaOf(g)
  return {stad: stad.get(id) ?? [], tu: tu.get(id) ?? []}
}
