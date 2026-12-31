import {czynny} from '../../shared/budowy.ts'
import {GOODS, type Goods} from '../../shared/catalog/types.ts'
import {clamp} from '../../shared/geo.ts'
import {homeOf, isRegional, VILLAGE_GOODS} from '../../shared/handel.ts'
import {bierzeTowar, limitOf, miejsceNa, PLAC, PODRECZNY, zapasOf} from '../../shared/surowce.ts'
import {moze} from '../../shared/ziemia.ts'
import type {Game} from '../game.ts'
import type {Building, Station, Train} from '../types.ts'
import {brakZapasu, naBudowe, naZaklady} from './magazyny.ts'
import {biomeAt, hungry, stocksUp} from './rynek.ts'
import {
  DALEKO,
  type Kurs,
  laduje,
  okolicaOf,
  podwiezie,
  przejsciem,
  rzad,
  type Siec,
  siecBez,
  siecOf,
  type Wezel,
  wszystkieSieci,
  wyladowuje
} from './wezel.ts'

/**
 * Kto czeka na towar i komu należy się pierwszemu. Kolejność jest jedna dla kopalni, magazynów, ramp i pojazdów:
 * zakład bez surowca, magazyn poniżej zapasu, miejscowość, która zapłaci, reszta miejsca w magazynie, skład podręczny.
 */
export type Klasa = 'zaklad' | 'zapas' | 'sprzedaz' | 'magazyn' | 'podreczny'
export const KLASY: readonly Klasa[] = ['zaklad', 'zapas', 'sprzedaz', 'magazyn', 'podreczny']
export const kolejnosc = (k: Klasa): number => KLASY.indexOf(k)
/** Kto bierze z magazynu. `sasiad` to zakład za płotem: tylko jemu wydaje się towar z hurtowni, bo w drodze znak by zginął. */
export type Odbiorca = Klasa | 'sasiad'

/** Gotowe wyroby kupuje każda miejscowość, surowce tylko ten, kto ich potrzebuje */
export const WYROBY: ReadonlySet<Goods> = new Set<Goods>(['meble', 'stal', 'pierogi', 'bizuteria', 'deski', 'cegly', 'maszyny'])

/** Między magazynami towar płynie, dopóki jeden jest pełniejszy od drugiego o tyle */
const ROZNICA = 0.1

export const potrzebuje = (b: Building, goods: Goods): boolean => czynny(b).needs?.includes(goods) ?? false
/** Ile surowca zmieści jeszcze plac tego zakładu */
export const brakNaPlacu = (b: Building, goods: Goods): number => (potrzebuje(b, goods) ? Math.max(0, PLAC - (b.stock[goods] ?? 0)) : 0)

/** Czy budynek jest gotowym magazynem, z którego ta osoba może korzystać, i czy przyjmuje taki towar */
export const skladDla = (g: Game, kto: number | null, b: Building, goods: Goods): boolean =>
  kto !== null && miejsceNa(czynny(b), goods) > 0 && moze(g.world, kto, b.owner)

const limit = (b: Building, goods: Goods): number => limitOf(czynny(b), goods, b.ustaw?.[goods])
const zapas = (b: Building, goods: Goods): number => zapasOf(czynny(b), goods, b.ustaw?.[goods])
const jest = (b: Building, goods: Goods): number => b.stock[goods] ?? 0

/**
 * Ile z magazynu wolno zabrać dla takiego odbiorcy. Zapas domyślny chroni przed sprzedażą, a ustawiony ręcznie także przed
 * zakładami i innymi magazynami: kto sam wpisał liczbę, ten chce ją tu widzieć. Towar z hurtowni bierze tylko zakład obok,
 * i to bez oglądania się na zapas, bo zapas jest na budowy.
 */
export const doWziecia = (b: Building, goods: Goods, dla: Odbiorca): number => {
  const hurtowe = naZaklady(b, goods)
  const zaklad = dla === 'zaklad' || dla === 'sasiad'
  const zostaje = zaklad || dla === 'magazyn' ? (b.ustaw?.[goods]?.zapas ?? 0) : zapas(b, goods)
  const swoje = Math.max(0, jest(b, goods) - hurtowe - (zaklad ? zostaje : Math.max(zostaje, naBudowe(b, goods))))
  return Math.floor(dla === 'sasiad' ? swoje + hurtowe : swoje)
}

/** Budynki, w których gracz ma dom, sklep albo cokolwiek w tej miejscowości: tam sięga jego skład podręczny */
export function maTuCos(g: Game, owner: number, s: Station): boolean {
  if (s.town === null) return false
  for (const id of g.world.estates.get(owner) ?? []) if (g.world.buildings.get(id)!.town === s.town) return true
  return false
}
export function maMagazyn(g: Game, owner: number): boolean {
  for (const id of g.world.estates.get(owner) ?? []) if (g.world.sklady.has(id)) return true
  return false
}

/** Czy przy tych samych torach stoi zakład, który bierze ten surowiec, choćby teraz miał pełno */
const PLANTS_MS = 5000
const plants = new WeakMap<Game, Map<Goods, {at: number; nets: Set<string>}>>()
const netOf = (g: Game, s: Station): string => `${s.layer}|${g.network.component(s.layer, s.x, s.y)}`
function plantOn(g: Game, s: Station, goods: Goods): boolean {
  let known = plants.get(g)
  if (!known) plants.set(g, (known = new Map()))
  let list = known.get(goods)
  if (!list || g.time - list.at >= PLANTS_MS) {
    known.set(goods, (list = {at: g.time, nets: new Set()}))
    for (const {s: o, zaklady} of okolicaOf(g).wezly.values())
      if (bierzeTowar(o, goods) && zaklady.some(b => potrzebuje(b, goods))) list.nets.add(netOf(g, o))
  }
  return list.nets.has(netOf(g, s))
}

/** Czy na tej samej trasie jest zakład na ten surowiec. Wtedy wieś nie kupuje go na opał, nawet gdy zakład ma akurat pełny plac. */
function zakladNaTrasie(g: Game, owner: number, s: Station, goods: Goods): boolean {
  const S = siecOf(g, owner)
  const i = S?.nr.get(s.id)
  if (!S || i === undefined) return plantOn(g, s, goods)
  const od = rzad(S, goods, i)
  return S.wezly.some((w, n) => od[n]! < DALEKO && w.zaklady.some(b => potrzebuje(b, goods)))
}

/** Czy miejscowość przy tym przystanku kupi teraz towar przywieziony ze `skad` */
export function kupi(g: Game, owner: number, s: Station, goods: Goods, skad: Station | undefined): boolean {
  // Na przystanku, z którego towar wyjechał, nikt za niego nie zapłaci, więc nie wolno go tam oddać i po cichu zgubić
  if (s.town === null || s === skad) return false
  if (isRegional(goods)) return hungry(g, s, goods)
  if (s.town === skad?.town) return false
  return WYROBY.has(goods) || (stocksUp(g, s, goods) && !zakladNaTrasie(g, owner, s, goods))
}

/** Co gracz ma w tym węźle: miejsce i zawartość jego magazynów na ten towar */
function sklady(g: Game, owner: number, w: Wezel, goods: Goods): {stan: number; limit: number; zapas: number; brak: number} {
  const out = {stan: 0, limit: 0, zapas: 0, brak: 0}
  for (const b of w.sklady) {
    if (!skladDla(g, owner, b, goods)) continue
    out.stan += jest(b, goods)
    out.limit += limit(b, goods)
    out.zapas += zapas(b, goods)
    out.brak += brakZapasu(b, goods)
  }
  return out
}

interface Miejsce {
  ile: number
  razem: number
  pelny: number
}
const wynik = (ile: number, razem: number, stan = razem - ile): Miejsce => ({
  ile: Math.max(0, Math.floor(ile)),
  razem,
  pelny: razem ? stan / razem : 1
})

/** Ile sztuk przyjmie jeszcze ten węzeł w tej klasie i ile mieści w ogóle. Towar, którego przystanek nie bierze, nie ma tu miejsca wcale. */
export const przyjmie = (g: Game, owner: number, w: Wezel, goods: Goods, klasa: Klasa, skad?: Station): Miejsce =>
  bierzeTowar(w.s, goods) ? chcialby(g, owner, w, goods, klasa, skad) : wynik(0, 0)

/** To samo, ale bez pytania przystanku: tyle weźmie z tego, co już leży na rampie, i tyle wzięłoby, gdyby ktoś włączył towar z powrotem */
export function chcialby(g: Game, owner: number, w: Wezel, goods: Goods, klasa: Klasa, skad?: Station): Miejsce {
  const lezy = w.s.cargo[goods] ?? 0
  switch (klasa) {
    case 'zaklad': {
      let [brak, razem] = [0, 0]
      for (const b of w.zaklady) {
        if (!potrzebuje(b, goods)) continue
        razem += PLAC
        brak += brakNaPlacu(b, goods)
      }
      if (!razem) return wynik(0, 0)
      // Rampa przy hucie to jej drugi plac, chyba że obok jest magazyn, który przechowa więcej
      const obok = sklady(g, owner, w, goods).limit > 0 ? 0 : Math.min(w.rampa.miejsce, PLAC)
      return wynik(brak + Math.max(0, obok - lezy), razem + obok)
    }
    case 'zapas': {
      const m = sklady(g, owner, w, goods)
      return wynik(m.brak - lezy, m.zapas)
    }
    case 'magazyn': {
      const m = sklady(g, owner, w, goods)
      return wynik(m.limit - m.stan - lezy, m.limit, m.stan + lezy)
    }
    case 'podreczny': {
      if (maMagazyn(g, owner) || !maTuCos(g, owner, w.s)) return wynik(0, 0)
      return wynik(PODRECZNY - (g.world.players.get(owner)?.depot[goods] ?? 0), PODRECZNY)
    }
    case 'sprzedaz':
      return kupi(g, owner, w.s, goods, skad) ? {ile: Infinity, razem: Infinity, pelny: 0} : wynik(0, 0)
  }
}

/** Numery węzłów, które z samej zabudowy mogą być odbiorcą tej klasy. Pytanie o resztę kosztuje więcej, więc idzie tylko do nich. */
const mozliwi = (S: Siec, goods: Goods, klasa: Klasa): number[] =>
  S.wezly.flatMap(({s, zaklady, sklady: m}, i) => {
    if (!bierzeTowar(s, goods)) return []
    if (klasa === 'zaklad') return zaklady.some(b => potrzebuje(b, goods)) ? [i] : []
    if (klasa === 'zapas' || klasa === 'magazyn') return m.some(b => miejsceNa(czynny(b), goods) > 0) ? [i] : []
    return s.town !== null && (klasa === 'podreczny' || WYROBY.has(goods) || VILLAGE_GOODS.has(goods) || isRegional(goods)) ? [i] : []
  })
const spisy = new WeakMap<Siec, Map<string, number[]>>()
function kandydaci(S: Siec, goods: Goods, klasa: Klasa): readonly number[] {
  let spis = spisy.get(S)
  if (!spis) spisy.set(S, (spis = new Map()))
  const key = `${klasa} ${goods}`
  let lista = spis.get(key)
  if (!lista) spis.set(key, (lista = mozliwi(S, goods, klasa)))
  return lista
}

/** Ile tego towaru już tam jedzie albo czeka po drodze na przesiadkę: bez tego dwa składy naraz wiozłyby na jeden plac */
function wDrodze(S: Siec, goods: Goods, z: number, cel: number): number {
  let sum = 0
  for (const k of S.kursy)
    for (const {load} of k.t!.cars) if (load?.goods === goods && podwiezie(S, k, goods, cel, -1) < DALEKO) sum += load.amount
  const stad = rzad(S, goods, z)[cel]!
  for (const [n, w] of S.wezly.entries()) {
    const lezy = w.s.cargo[goods] ?? 0
    if (n === z || lezy < 1) continue
    const far = rzad(S, goods, n)[cel]!
    if (far > 0 && far < stad) sum += lezy
  }
  return sum
}

/** Tyle surowca ponad brak zostaje na rampie dla zakładu, który stoi obok, zanim cokolwiek pojedzie do innych */
const DLA_SASIADA = 30

/** Czy ktoś w tym samym węźle czeka na ten towar pilniej niż każdy, do kogo można go zawieźć */
function czekaTutaj(g: Game, owner: number, w: Wezel, goods: Goods, klasa: Klasa): boolean {
  if (klasa === 'zapas' || klasa === 'podreczny') return chcialby(g, owner, w, goods, klasa).ile > 0
  if (klasa !== 'zaklad') return false
  const brak = w.zaklady.reduce((sum, b) => sum + brakNaPlacu(b, goods), 0)
  return brak >= 1 && (w.s.cargo[goods] ?? 0) < brak + DLA_SASIADA
}

export interface Plan {
  klasa: Klasa
  /** Tyle sztuk ma stąd wyjechać; bez granic, gdy miejscowość kupi każdą liczbę */
  ile: number
  /** Jak bardzo tego tam brakuje, od 0 do 1 */
  pilnosc: number
  /** Numer węzła odbiorcy w sieci */
  cel: number
}

/** Czy opłaca się wziąć ten towar z węzła `z` tym kursem: ktoś musi na niego czekać i pojazd musi go do niego przybliżyć */
export function planZaladunku(g: Game, S: Siec, kurs: Kurs, z: number, goods: Goods): Plan | null {
  const tu = S.wezly[z]!
  if (kurs.t && !laduje(kurs.t, tu.s.id, goods)) return null
  const od = rzad(S, goods, z)
  let poprzednie = 0
  for (const klasa of KLASY) {
    // Kto czeka na miejscu, jest pierwszy. O sprzedaży na miejscu nie ma mowy, bo miejscowość nie płaci za swoje.
    if (czekaTutaj(g, S.owner, tu, goods, klasa)) return null
    const swoj = klasa === 'magazyn' ? chcialby(g, S.owner, tu, goods, klasa) : null
    let sum = 0
    let cel = -1
    let blisko = DALEKO
    let luzny = {ile: 0, razem: 0, pelny: 1}
    for (const n of kandydaci(S, goods, klasa)) {
      if (n === z || od[n] === DALEKO) continue
      const far = podwiezie(S, kurs, goods, n, z)
      if (far >= od[n]!) continue
      const tam = przyjmie(g, S.owner, S.wezly[n]!, goods, klasa, tu.s)
      let {ile} = tam
      if (swoj?.razem) {
        const nadmiar = swoj.pelny - tam.pelny
        ile = nadmiar < ROZNICA ? 0 : Math.min(ile, Math.floor((nadmiar * swoj.razem * tam.razem) / (swoj.razem + tam.razem)))
      }
      if (ile <= 0) continue
      sum += ile
      if (far < blisko || (far === blisko && tam.pelny < luzny.pelny)) [cel, blisko, luzny] = [n, far, tam]
    }
    if (cel < 0) continue
    if (sum === Infinity) return {klasa, ile: Infinity, pilnosc: Math.min(1, GOODS[goods].price / 200), cel}
    const jedzie = wDrodze(S, goods, z, cel)
    const ile = sum + poprzednie - jedzie
    if (ile >= 1) return {klasa, ile, pilnosc: clamp((luzny.ile - Math.max(0, jedzie - poprzednie)) / luzny.razem, 0, 1), cel}
    poprzednie += sum
  }
  return null
}

/** Dokąd ten pojazd zawiezie to, co już wiezie: `far` to zero u odbiorcy, a więcej, gdy tu towar tylko się przesiada */
export interface Wyladunek {
  klasa: Klasa
  far: number
}

/**
 * Czy wyładować tutaj. Pojazd zostawia towar na najlepszym przystanku swojego kursu: `wiez` znaczy, że lepszy jest dalej,
 * a null, że nikt na trasie tego teraz nie weźmie.
 */
export function planWyladunku(g: Game, S: Siec, kurs: Kurs, z: number, goods: Goods, skad?: Station): Wyladunek | 'wiez' | null {
  const od = rzad(S, goods, z)
  const wolnoTu = wyladowuje(kurs.t, S.wezly[z]!.s, goods)
  for (const klasa of KLASY) {
    let tu = {far: DALEKO, pelny: 1}
    let dalej = {far: DALEKO, pelny: 1}
    for (const n of kandydaci(S, goods, klasa)) {
      const stad = wolnoTu ? od[n]! : DALEKO
      const inaczej = podwiezie(S, kurs, goods, n, z)
      if (stad === DALEKO && inaczej === DALEKO) continue
      const {ile, pelny} = przyjmie(g, S.owner, S.wezly[n]!, goods, klasa, skad)
      if (ile <= 0) continue
      if (stad < tu.far || (stad === tu.far && pelny < tu.pelny)) tu = {far: stad, pelny}
      if (inaczej < dalej.far || (inaczej === dalej.far && pelny < dalej.pelny)) dalej = {far: inaczej, pelny}
    }
    if (tu.far === DALEKO && dalej.far === DALEKO) continue
    if (klasa === 'magazyn' && !tu.far && !dalej.far && tu.pelny > dalej.pelny + ROZNICA) return 'wiez'
    return tu.far <= dalej.far ? {klasa, far: tu.far} : 'wiez'
  }
  return null
}

/** Co wzięłyby stąd pojazdy: po jednym najlepszym planie na każdego właściciela, który tu ładuje */
export interface Wywoz extends Plan {
  owner: number
}
const ZNANE_MS = 1500
const wywozy = new WeakMap<Station, Map<Goods, {at: number; wersja: number; plany: Wywoz[]}>>()

export function wywoz(g: Game, w: Wezel, goods: Goods): readonly Wywoz[] {
  let znane = wywozy.get(w.s)
  if (!znane) wywozy.set(w.s, (znane = new Map()))
  const known = znane.get(goods)
  const wersja = g.world.odmowyVersion
  if (known?.wersja === wersja && g.time - known.at < ZNANE_MS && g.time >= known.at) return known.plany
  const plany: Wywoz[] = []
  for (const S of wszystkieSieci(g).values()) {
    const z = S.nr.get(w.s.id)
    if (z === undefined) continue
    let best: Plan | null = null
    for (const k of S.przy[z]!) {
      const plan = planZaladunku(g, S, S.kursy[k]!, z, goods)
      if (!plan) continue
      if (!best || kolejnosc(plan.klasa) < kolejnosc(best.klasa) || (plan.klasa === best.klasa && plan.ile > best.ile)) best = plan
    }
    if (best) plany.push({...best, owner: S.owner})
  }
  znane.set(goods, {at: g.time, wersja, plany})
  return plany
}

/** Sąsiedni przystanek, na który towar ma przejść sam, i ile sztuk, licząc po sieciach tych, którzy tu jeżdżą */
export function przesiadkaTowaru(g: Game, w: Wezel, goods: Goods): {na: Wezel; ile: number; klasa: Klasa} | null {
  if (!w.obok.length) return null
  for (const S of wszystkieSieci(g).values()) {
    const z = S.nr.get(w.s.id)
    if (z === undefined || !(S.owner === w.s.owner || S.przy[z]!.length)) continue
    for (const na of w.obok) {
      const n = S.nr.get(na.s.id)
      if (n === undefined) continue
      const plan = planZaladunku(g, S, {t: null, stops: [n]}, z, goods)
      if (plan && przejsciem(S, goods, z, n, plan.cel)) return {na, ile: plan.ile, klasa: plan.klasa}
    }
  }
  // Bez żadnego kursu wystarczy, że po drugiej stronie peronu stoi zakład
  for (const na of w.obok) {
    const {ile} = przyjmie(g, w.s.owner, na, goods, 'zaklad')
    if (ile > 0) return {na, ile, klasa: 'zaklad'}
  }
  return null
}

/** Z czego słynie okolica, tego nikt tu nie kupi */
export const tutejszy = (g: Game, s: Station, goods: Goods): boolean => isRegional(goods) && biomeAt(g, s.x, s.y) === homeOf(goods)

/**
 * Czy opłaca się tu wysłać kogoś z towarem na kwadrans. Miejscowość, która akurat ma dość, za parę minut znowu kupi,
 * a zakład z pełnym placem może stać bez ludzi, więc na niego się nie liczy.
 */
export const willBuy = (g: Game, s: Station, goods: Goods, from: Station, owner: number): boolean =>
  bierzeTowar(s, goods) && kupilby(g, s, goods, from, owner)

/** To samo, gdyby przystanek przyjmował wszystko */
export function kupilby(g: Game, s: Station, goods: Goods, from: Station, owner: number): boolean {
  const w = okolicaOf(g).wezly.get(s.id)
  if (!w) return false
  if (chcialby(g, owner, w, goods, 'zaklad').ile > 0 && w.zaklady.some(b => brakNaPlacu(b, goods) > 0)) return true
  if (chcialby(g, owner, w, goods, 'zapas').ile > 0) return true
  if (s.town === null || (!isRegional(goods) && s.town === from.town)) return chcialby(g, owner, w, goods, 'magazyn').ile > 0
  if (isRegional(goods) ? !tutejszy(g, s, goods) : WYROBY.has(goods) || (VILLAGE_GOODS.has(goods) && !plantOn(g, s, goods))) return true
  return chcialby(g, owner, w, goods, 'magazyn').ile > 0
}

/** Czy z tego przystanku towar pojedzie dalej bez pojazdu `t`: innym kursem właściciela albo przez sąsiednią rampę */
export function przesiadki(g: Game, t: Train): (s: Station, goods: Goods, skad: Station) => boolean {
  const S = siecBez(g, t.owner, t)
  const {wezly} = okolicaOf(g)
  const znane = new Map<string, boolean>()
  const szukaj = (s: Station, goods: Goods, skad: Station): boolean => {
    if (!bierzeTowar(s, goods)) return false
    if (wezly.get(s.id)?.obok.some(o => o.s !== skad && willBuy(g, o.s, goods, skad, t.owner))) return true
    const z = S?.nr.get(s.id)
    if (!S || z === undefined) return false
    const od = rzad(S, goods, z)
    return S.wezly.some((w, n) => n !== z && w.s !== skad && od[n]! < DALEKO && willBuy(g, w.s, goods, skad, t.owner))
  }
  return (s, goods, skad) => {
    const key = `${s.id} ${goods} ${skad.id}`
    let known = znane.get(key)
    if (known === undefined) znane.set(key, (known = szukaj(s, goods, skad)))
    return known
  }
}
