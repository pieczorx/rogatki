import {czynny, gotowy} from '../../shared/budowy.ts'
import {BUILDING_LIST} from '../../shared/catalog/buildings.ts'
import {GOODS, type Goods} from '../../shared/catalog/types.ts'
import {distance, type Point} from '../../shared/geo.ts'
import {homeOf, isRegional, REGION_LIST, TRADERS, VILLAGE_GOODS} from '../../shared/handel.ts'
import {type Msg, msg} from '../../shared/i18n/tlumacz.ts'
import {
  HURTOWNIA_DALEKO,
  type KlopotZakladu,
  miejsceNa,
  PLAC,
  type StanMagazynu,
  type StanSurowcow,
  type StanZakladu,
  type Zastoj,
  ZASIEG_WEZLA
} from '../../shared/surowce.ts'
import type {Game} from '../game.ts'
import type {Building, Player, Station} from '../types.ts'
import {tempoOf, wyrobOf} from './industry.ts'
import {zajeteWagony, zastojOf} from './ladunki.ts'
import {magazynyGracza, wolne} from './magazyny.ts'
import {brakNaPlacu, potrzebuje, przesiadkaTowaru, skladDla, WYROBY, wywoz} from './odbiorcy.ts'
import {biomeAt} from './rynek.ts'
import {dalekoDoHurtowni, hurtDla} from './transporty.ts'
import {DALEKO, okolicaOf, rzad, siecOf, type Wezel} from './wezel.ts'

/**
 * Dlaczego zakład, magazyn albo rampa stoi i co z tym zrobić. Każdy powód jest całym zdaniem z nazwą miejsca, bo „brak
 * surowca” nic nie mówi komuś, kto właśnie postawił hutę.
 */

interface Miejsce extends Point {
  kto: Msg
  far: number
}

/** Miejscowość, w której coś stoi, a na pustkowiu najbliższa: dwa silosy mają się nie mylić */
function okolica(g: Game, x: number, y: number): string {
  const tu = g.world.townNear(x, y)
  if (tu) return tu.name
  let best = ''
  let blisko = Infinity
  for (const t of g.world.towns.values()) {
    const far = distance(t.x, t.y, x, y)
    if (far < blisko) [best, blisko] = [t.name, far]
  }
  return best
}

const opis = (g: Game, b: Building): Msg => msg('{co} ({gdzie})', {co: msg(czynny(b).name), gdzie: okolica(g, b.x, b.y)})

/** Zbiera najbliższe z podanych miejsc */
function najblizsze(od: Point): {dodaj: (at: Point, kto: () => Msg) => void; wynik: () => Miejsce | null} {
  let best: {at: Point; kto: () => Msg; far: number} | null = null
  return {
    dodaj: (at, kto) => {
      const far = distance(at.x, at.y, od.x, od.y)
      if (!best || far < best.far) best = {at, kto, far}
    },
    wynik: () => best && {x: best.at.x, y: best.at.y, kto: best.kto(), far: Math.round(best.far)}
  }
}

/** Kto najbliżej wziąłby ten towar: zakład, własny magazyn albo miejscowość */
function najblizszyOdbiorca(g: Game, owner: number, od: Point, goods: Goods): Miejsce | null {
  const {dodaj, wynik} = najblizsze(od)
  for (const id of g.world.industry) {
    const b = g.world.buildings.get(id)!
    if (potrzebuje(b, goods)) dodaj(b, () => opis(g, b))
  }
  for (const b of magazynyGracza(g, owner)) if (wolne(b, goods) >= 1) dodaj(b, () => opis(g, b))
  if (WYROBY.has(goods) || VILLAGE_GOODS.has(goods) || isRegional(goods)) {
    const tu = g.world.townNear(od.x, od.y)
    for (const t of g.world.towns.values())
      if (t !== tu && !(isRegional(goods) && biomeAt(g, t.x, t.y) === homeOf(goods))) dodaj(t, () => t.name)
  }
  return wynik()
}

function najblizszeZrodlo(g: Game, od: Point, goods: Goods): (Miejsce & {b: Building}) | null {
  let best: Building | null = null
  let blisko = Infinity
  for (const id of g.world.industry) {
    const b = g.world.buildings.get(id)!
    const far = distance(b.x, b.y, od.x, od.y)
    if (far < blisko && wyrobOf(g, b, czynny(b)) === goods) [best, blisko] = [b, far]
  }
  return best && {b: best, x: best.x, y: best.y, kto: opis(g, best), far: Math.round(blisko)}
}

/** Czy kursy właściciela wożą ten towar spod jednego budynku pod drugi */
function jezdzi(g: Game, owner: number, z: readonly Wezel[], dokad: readonly Wezel[], goods: Goods): boolean {
  const S = siecOf(g, owner)
  if (!S) return false
  return z.some(a => {
    const i = S.nr.get(a.s.id)
    if (i === undefined) return false
    const od = rzad(S, goods, i)
    return dokad.some(b => (od[S.nr.get(b.s.id) ?? -1] ?? DALEKO) < DALEKO)
  })
}

function brakSurowca(g: Game, b: Building, goods: Goods, przy: readonly Wezel[]): KlopotZakladu {
  const towar = msg(GOODS[goods].name)
  const zrodlo = najblizszeZrodlo(g, b, goods)
  const gdzie = zrodlo && {gdzie: {x: zrodlo.x, y: zrodlo.y}}
  if (!zrodlo) {
    const robi = BUILDING_LIST.find(t => t.makes === goods)
    const powod = robi
      ? msg('Brakuje: {towar}. Daje to {zaklad}, ale nigdzie jeszcze nie stoi. Możesz też zamówić dostawę do magazynu obok.', {
          towar,
          zaklad: msg(robi.name)
        })
      : msg('Brakuje: {towar}. Zamów dostawę do magazynu obok.', {towar})
    return {rodzaj: 'brak-surowca', goods, powod}
  }
  const {kto, far} = zrodlo
  const powod = jezdzi(g, b.owner ?? 0, okolicaOf(g).przy.get(zrodlo.b.id) ?? [], przy, goods)
    ? msg('Brakuje: {towar}. Kurs już tu jest, więc towar jest w drodze albo {kto} nie nadąża.', {towar, kto})
    : msg('Brakuje: {towar}. Najbliżej ma to {kto}, {n} {n|pole|pola|pól} stąd. Połącz oba miejsca kursem.', {towar, kto, n: far})
  return {rodzaj: 'brak-surowca', goods, powod, ...gdzie}
}

/** Pojazd tu staje, ale przywozi pełne wagony czegoś innego: bez tego zdania rampa rośnie, a nikt nie wie czemu */
function wagonyZajete(g: Game, przy: readonly Wezel[], goods: Goods): Msg | undefined {
  for (const {s} of przy) {
    const one = zajeteWagony(g, s, goods)
    if (one)
      return msg('{towar}: staje tu {pociag}, ale wagony ma już zajęte ({co}). Dołóż wagon albo ustaw w kursie, gdzie ma nic nie brać.', {
        towar: msg(GOODS[goods].name),
        pociag: one.t.name,
        co: msg(GOODS[one.co].name)
      })
  }
  return undefined
}

function pelnyPlac(g: Game, b: Building, goods: Goods, przy: readonly Wezel[]): KlopotZakladu {
  const zajete = wagonyZajete(g, przy, goods)
  if (zajete) return {rodzaj: 'pelno', goods, powod: zajete}
  const wozy = przy.some(w => wywoz(g, w, goods).length > 0)
  if (wozy)
    return {rodzaj: 'pelno', goods, powod: msg('Plac jest pełny. Pojazdy tu zaglądają, ale za rzadko: dołóż wagon albo drugi kurs.')}
  const tam = najblizszyOdbiorca(g, b.owner ?? 0, b, goods)
  if (!tam) return {rodzaj: 'pelno', goods, powod: msg('Plac jest pełny, a nikt tego nie chce. Postaw obok magazyn.')}
  return {
    rodzaj: 'pelno',
    goods,
    powod: msg('Plac jest pełny, bo nikt tego stąd nie wozi. Najbliżej weźmie to {kto}, {n} {n|pole|pola|pól} stąd.', {
      kto: tam.kto,
      n: tam.far
    }),
    gdzie: {x: tam.x, y: tam.y}
  }
}

/** Czemu zakład albo kopalnia nie pracuje; undefined, gdy pracuje */
export function klopotZakladu(g: Game, b: Building): KlopotZakladu | undefined {
  const type = czynny(b)
  if (!g.world.industry.has(b.id) || !gotowy(b) || TRADERS[type.id]) return undefined
  const makes = wyrobOf(g, b, type)
  const {przy, sasiedzi} = okolicaOf(g)
  const rampy = przy.get(b.id) ?? []
  const obok = sasiedzi.get(b.id)
  const samotny = !rampy.length && !obok?.sklady.some(m => skladDla(g, b.owner, m, makes ?? type.needs![0]!))
  if (type.jobs && b.staff < 0.02)
    return {rodzaj: 'brak-ludzi', powod: msg('Nikt tu nie pracuje. Dowieź ludzi albo postaw w pobliżu domy.')}
  if (makes && (b.stock[makes] ?? 0) >= PLAC - 1) {
    if (samotny && !obok?.zaklady.some(z => brakNaPlacu(z, makes) >= 1))
      return {
        rodzaj: 'bez-przystanku',
        goods: makes,
        powod: msg('Plac jest pełny, a w zasięgu {n} pól nie ma ani przystanku z rampą, ani magazynu.', {n: ZASIEG_WEZLA})
      }
    return pelnyPlac(g, b, makes, rampy)
  }
  const brak = type.needs?.find(goods => (b.stock[goods] ?? 0) < 1)
  if (!brak) return undefined
  if (samotny && !obok?.zaklady.length)
    return {
      rodzaj: 'bez-przystanku',
      goods: brak,
      powod: msg('Brakuje: {towar}. W zasięgu {n} pól nie ma ani przystanku z rampą, ani magazynu, więc nie ma jak tu dojechać.', {
        towar: msg(GOODS[brak].name),
        n: ZASIEG_WEZLA
      })
    }
  return brakSurowca(g, b, brak, rampy)
}

/** Dlaczego towar nie ma dokąd jechać; `trasa` to przystanki, na które mógłby trafić */
export function czemuStoi(g: Game, owner: number, od: Point, goods: Goods, trasa: readonly Station[]): Pick<Zastoj, 'powod' | 'gdzie'> {
  const towar = msg(GOODS[goods].name)
  const {wezly} = okolicaOf(g)
  if (trasa.some(s => wezly.get(s.id)?.zaklady.some(b => potrzebuje(b, goods))))
    return {powod: msg('{towar}: zakłady na tej trasie mają pełne place. Gdy zrobią miejsce, wezmą.', {towar})}
  if (trasa.some(s => s.town !== null && (VILLAGE_GOODS.has(goods) || isRegional(goods)) && biomeAt(g, s.x, s.y) !== domOf(goods)))
    return {powod: msg('{towar}: na tej trasie wszyscy mają na razie dość. Za parę minut znowu kupią.', {towar})}
  const tam = najblizszyOdbiorca(g, owner, od, goods)
  if (!tam) return {powod: msg('{towar}: nikt tego nie chce. Postaw magazyn przy tej trasie.', {towar})}
  return {
    powod: msg('{towar}: na tej trasie nikt tego nie chce. Najbliżej weźmie to {kto}, {n} {n|pole|pola|pól} stąd.', {
      towar,
      kto: tam.kto,
      n: tam.far
    }),
    gdzie: {x: tam.x, y: tam.y}
  }
}
const domOf = (goods: Goods): string | null => (isRegional(goods) ? homeOf(goods) : null)

/** Tyle sztuk na rampie to już sterta, o której warto powiedzieć */
const STERTA = 10

function naRampie(g: Game, w: Wezel): Zastoj[] {
  return (Object.entries(w.s.cargo) as [Goods, number][]).flatMap(([goods, n]) => {
    if (n < STERTA || w.zaklady.some(b => potrzebuje(b, goods))) return []
    const zajete = wagonyZajete(g, [w], goods)
    if (zajete) return [{id: w.s.id, co: 'przystanek' as const, goods, n: Math.floor(n), powod: zajete}]
    if (wywoz(g, w, goods).length || przesiadkaTowaru(g, w, goods)) return []
    return [{id: w.s.id, co: 'przystanek' as const, goods, n: Math.floor(n), ...czemuStoi(g, w.s.owner, w.s, goods, [])}]
  })
}

function klopotMagazynu(g: Game, b: Building, przy: readonly Wezel[]): StanMagazynu['klopot'] {
  const pelny = (Object.keys(b.stock) as Goods[]).find(goods => miejsceNa(czynny(b), goods) && wolne(b, goods) < 1)
  if (pelny)
    return {
      goods: pelny,
      powod: msg('{towar}: magazyn więcej nie przyjmie. Podnieś limit, dostaw drugi albo puść stąd kurs.', {towar: msg(GOODS[pelny].name)})
    }
  if (przy.length || okolicaOf(g).sasiedzi.get(b.id)?.zaklady.length) return undefined
  return {
    powod: msg('W zasięgu {n} pól nie ma przystanku z rampą ani zakładu, więc towar trafi tu tylko z plecaka albo z innego magazynu.', {
      n: ZASIEG_WEZLA
    })
  }
}

const calkowite = (stock: Building['stock']): Partial<Record<Goods, number>> =>
  Object.fromEntries(Object.entries(stock).flatMap(([goods, n]) => (n >= 1 ? [[goods, Math.floor(n)]] : [])))

function stanMagazynu(g: Game, b: Building): StanMagazynu {
  const przy = okolicaOf(g).przy.get(b.id) ?? []
  const klopot = klopotMagazynu(g, b, przy)
  const hurt = hurtDla(g, b)
  const daleko = REGION_LIST.map(goods => [goods, dalekoDoHurtowni(g, b, goods)] as const).filter(([, far]) => far !== HURTOWNIA_DALEKO)
  return {
    id: b.id,
    type: czynny(b).id,
    x: b.x,
    y: b.y,
    nazwa: okolica(g, b.x, b.y),
    stan: calkowite(b.stock),
    ustaw: b.ustaw ?? {},
    ...(b.naBudowe && {naBudowe: calkowite(b.naBudowe)}),
    ...(b.naZaklady && {naZaklady: calkowite(b.naZaklady)}),
    ...(hurt.length && {hurt}),
    przystanki: przy.map(w => w.s.id),
    ...(daleko.length && {daleko: Object.fromEntries(daleko)}),
    ...(klopot && {klopot})
  }
}

function stanZakladu(g: Game, b: Building): StanZakladu {
  const type = czynny(b)
  const klopot = klopotZakladu(g, b)
  return {
    id: b.id,
    type: type.id,
    x: b.x,
    y: b.y,
    nazwa: okolica(g, b.x, b.y),
    stan: calkowite(b.stock),
    ...(b.naZaklady && {naZaklady: calkowite(b.naZaklady)}),
    obsada: b.staff,
    tempo: klopot ? 0 : Math.round(tempoOf(g, b, type) * 600) / 10,
    ...(klopot && {klopot})
  }
}

/** Wszystko, co gracz ma w surowcach: panel pyta o to, gdy jest otwarty */
export function stanSurowcow(g: Game, p: Player): StanSurowcow {
  const {world: w} = g
  const moje = [...(w.estates.get(p.id) ?? [])].map(id => w.buildings.get(id)!)
  const zastoje: Zastoj[] = []
  for (const wezel of okolicaOf(g).wezly.values()) if (wezel.s.owner === p.id) zastoje.push(...naRampie(g, wezel))
  for (const t of w.pojazdy()) {
    const z = t.owner === p.id ? zastojOf(t) : undefined
    if (z) zastoje.push(z)
  }
  return {
    magazyny: moje.filter(b => w.sklady.has(b.id)).map(b => stanMagazynu(g, b)),
    zaklady: moje.filter(b => w.industry.has(b.id) && !TRADERS[b.type]).map(b => stanZakladu(g, b)),
    dostawy: [...w.transporty.values()].filter(d => d.player === p.id).sort((a, b) => a.przyjazd - b.przyjazd),
    ...(zastoje.length && {zastoje})
  }
}
