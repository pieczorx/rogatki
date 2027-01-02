import {czynny, gotowy} from '../../shared/budowy.ts'
import {BUILDING_LIST} from '../../shared/catalog/buildings.ts'
import {GOODS, type Goods} from '../../shared/catalog/types.ts'
import {distance, type Point} from '../../shared/geo.ts'
import {homeOf, isRegional, REGION_LIST, TRADERS, VILLAGE_GOODS} from '../../shared/handel.ts'
import {type Msg, msg} from '../../shared/i18n/tlumacz.ts'
import {
  bierzeTowar,
  HURTOWNIA_DALEKO,
  type KlopotZakladu,
  miejsceNa,
  NIE_Z_HURTOWNI,
  placOf,
  type StanMagazynu,
  type StanSurowcow,
  type StanZakladu,
  type Zastoj
} from '../../shared/surowce.ts'
import {PROMIEN_TRAGARZA, UDZWIG} from '../../shared/transport.ts'
import type {Game} from '../game.ts'
import type {Building, Player, Station} from '../types.ts'
import {tempoOf, wyrobOf} from './industry.ts'
import {zajeteWagony, zastojOf} from './ladunki.ts'
import {magazynyGracza, wolne} from './magazyny.ts'
import {potrzebuje, przesiadkaTowaru, WYROBY, wywoz} from './odbiorcy.ts'
import {odmowa, odmowaZastoju, zamyka, zatrzymuje} from './odmowy.ts'
import {biomeAt} from './rynek.ts'
import {naRezerwie, stacjaOf, zasob} from './paliwo.ts'
import {BEZ_PLANU, chce} from './transport.ts'
import {czemuStoi as czemuPolaczenie, staneloPrzez} from './transport-panel.ts'
import {dalekoDoHurtowni, hurtDla} from './transporty.ts'
import {miedzy, przyMiejscu, wZasiegu} from './trasy.ts'
import {DALEKO, dlaTowaru, okolicaOf, type Polaczenie, przepuszcza, rampyDo, rampyZ, rzad, siecOf, type Wezel} from './wezel.ts'

/**
 * Dlaczego zakład, magazyn albo rampa stoi i co z tym zrobić. Każdy powód jest całym zdaniem z nazwą miejsca, bo „brak
 * surowca” nic nie mówi komuś, kto właśnie postawił hutę.
 */

interface Miejsce<T extends Point> {
  at: T
  kto: Msg
  far: number
  /** Wziąłby, gdyby nie ten przystanek; takie miejsce liczy się dopiero wtedy, gdy innego nie ma */
  zamyka?: Station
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

/** Zbiera najbliższe z podanych miejsc, a te, do których nie wpuszcza przystanek, zostawia na koniec */
function najblizsze<T extends Point>(od: Point): {dodaj: (at: T, kto: () => Msg, przez?: Station) => void; wynik: () => Miejsce<T> | null} {
  let best: {at: T; kto: () => Msg; far: number; przez: Station | undefined} | null = null
  return {
    dodaj: (at, kto, przez) => {
      const far = distance(at.x, at.y, od.x, od.y)
      if (!best || (!przez === !best.przez ? far < best.far : !przez)) best = {at, kto, far, przez}
    },
    wynik: () => best && {at: best.at, kto: best.kto(), far: Math.round(best.far), ...(best.przez && {zamyka: best.przez})}
  }
}

/** Kto najbliżej wziąłby ten towar: zakład, własny magazyn albo miejscowość */
function najblizszyOdbiorca(g: Game, owner: number, od: Point, goods: Goods): Miejsce<Point> | null {
  const {dodaj, wynik} = najblizsze(od)
  for (const id of g.world.industry) {
    const b = g.world.buildings.get(id)!
    if (potrzebuje(b, goods)) dodaj(b, () => opis(g, b), zamyka(g, b, goods))
  }
  for (const b of magazynyGracza(g, owner)) if (wolne(b, goods) >= 1) dodaj(b, () => opis(g, b), zamyka(g, b, goods))
  if (WYROBY.has(goods) || VILLAGE_GOODS.has(goods) || isRegional(goods)) {
    const tu = g.world.townNear(od.x, od.y)
    for (const t of g.world.towns.values())
      if (t !== tu && !(isRegional(goods) && biomeAt(g, t.x, t.y) === homeOf(goods))) dodaj(t, () => t.name)
  }
  return wynik()
}

/** Kto najbliżej to wytwarza. Swój przystanek przy kopalni da się przestawić, więc zamyka drogę tylko cudzy. */
function najblizszeZrodlo(g: Game, owner: number | null, od: Point, goods: Goods): Miejsce<Building> | null {
  const {dodaj, wynik} = najblizsze<Building>(od)
  for (const id of g.world.industry) {
    const b = g.world.buildings.get(id)!
    if (wyrobOf(g, b, czynny(b)) !== goods) continue
    const s = zamyka(g, b, goods)
    dodaj(b, () => opis(g, b), s && s.owner !== owner ? s : undefined)
  }
  return wynik()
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
  const przezOdmowe = (s: Station): KlopotZakladu => {
    const {zdanie, ...reszta} = odmowa(g, b.owner, s, goods)
    return {rodzaj: 'brak-surowca', goods, powod: msg('Brakuje: {towar}. {odmowa}', {towar, odmowa: zdanie}), ...reszta}
  }
  const tu = zamyka(g, b, goods)
  if (tu) return przezOdmowe(tu)
  const zrodlo = najblizszeZrodlo(g, b.owner, b, goods)
  const gdzie = zrodlo && {gdzie: {x: zrodlo.at.x, y: zrodlo.at.y}}
  if (!zrodlo) {
    const robi = BUILDING_LIST.find(t => t.makes === goods)
    if (robi && NIE_Z_HURTOWNI.has(goods))
      return {
        rodzaj: 'brak-surowca',
        goods,
        powod: msg('Brakuje: {towar}. Daje to {zaklad}, ale nigdzie jeszcze nie stoi, a hurtownia tego nie wozi.', {
          towar,
          zaklad: msg(robi.name)
        })
      }
    const powod = robi
      ? msg(
          'Brakuje: {towar}. Daje to {zaklad}, ale nigdzie jeszcze nie stoi. Możesz też zamówić dostawę do magazynu, z którego tu noszą.',
          {
            towar,
            zaklad: msg(robi.name)
          }
        )
      : msg('Brakuje: {towar}. Zamów dostawę do magazynu, z którego tu noszą.', {towar})
    return {rodzaj: 'brak-surowca', goods, powod}
  }
  const {kto, far} = zrodlo
  if (przyMiejscu(g, b.id).tu.some(p => p.z === zrodlo.at.id && przepuszcza(p, goods)))
    return {
      rodzaj: 'brak-surowca',
      goods,
      powod: msg('Brakuje: {towar}. Przynoszą to stąd: {kto}, ale na razie za mało.', {towar, kto}),
      ...gdzie
    }
  const rampy = rampyZ(g, zrodlo.at, goods)
  const jest = jezdzi(g, b.owner ?? 0, rampy, przy, goods)
  const staje =
    zamyka(g, zrodlo.at, goods) ??
    (jest
      ? undefined
      : zatrzymuje(
          g,
          b.owner ?? 0,
          goods,
          rampy.map(w => w.s),
          rampy[0]?.s
        ))
  if (staje) return przezOdmowe(staje)
  const powod = jest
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

/** Ktoś stąd nosi, a na drugim końcu czekają na więcej: brakuje tylko rąk */
const nieNadazaja = (g: Game, lista: readonly Polaczenie[], goods: Goods): boolean =>
  lista.some(p => {
    if (!p.trasa || !przepuszcza(p, goods) || czemuPolaczenie(g, p) !== null) return false
    const {ile, ranga} = chce(g, p, goods)
    return ile >= UDZWIG && ranga < BEZ_PLANU
  })

function pelnyPlac(g: Game, b: Building, goods: Goods, przy: readonly Wezel[], wychodzi: readonly Polaczenie[]): KlopotZakladu {
  const przezOdmowe = (s: Station): KlopotZakladu => {
    const {zdanie, ...reszta} = odmowa(g, b.owner, s, goods)
    return {rodzaj: 'pelno', goods, powod: msg('Plac jest pełny. {odmowa}', {odmowa: zdanie}), ...reszta}
  }
  const tu = zamyka(g, b, goods)
  if (tu) return przezOdmowe(tu)
  if (nieNadazaja(g, wychodzi, goods))
    return {rodzaj: 'pelno', goods, powod: msg('Plac jest pełny, bo tragarze nie nadążają. Zatrudnij ich więcej albo podłącz taśmę.')}
  const zajete = wagonyZajete(g, przy, goods)
  if (zajete) return {rodzaj: 'pelno', goods, powod: zajete}
  const wozy = przy.some(w => wywoz(g, w, goods).length > 0)
  if (wozy)
    return {rodzaj: 'pelno', goods, powod: msg('Plac jest pełny. Pojazdy tu zaglądają, ale za rzadko: dołóż wagon albo drugi kurs.')}
  const dalej = zatrzymuje(
    g,
    b.owner ?? 0,
    goods,
    przy.map(w => w.s),
    przy[0]?.s
  )
  if (dalej) return przezOdmowe(dalej)
  const tam = najblizszyOdbiorca(g, b.owner ?? 0, b, goods)
  if (!tam) return {rodzaj: 'pelno', goods, powod: msg('Plac jest pełny, a nikt tego nie chce. Postaw obok magazyn.')}
  if (tam.zamyka) return przezOdmowe(tam.zamyka)
  return {
    rodzaj: 'pelno',
    goods,
    powod: msg('Plac jest pełny, bo nikt tego stąd nie wozi. Najbliżej weźmie to {kto}, {n} {n|pole|pola|pól} stąd.', {
      kto: tam.kto,
      n: tam.far
    }),
    gdzie: {x: tam.at.x, y: tam.at.y}
  }
}

/** Czy w zasięgu tragarzy stoi coś, z czym ten budynek mógłby się wymieniać tym towarem */
const jestZKim = (g: Game, b: Building, goods: Goods, wychodzi: boolean): boolean =>
  wZasiegu(g, {b}).some(({k}) => (wychodzi ? miedzy(g, {b}, k) : miedzy(g, k, {b})).includes(goods))

/** Czemu zakład albo kopalnia nie pracuje; undefined, gdy pracuje */
export function klopotZakladu(g: Game, b: Building): KlopotZakladu | undefined {
  const type = czynny(b)
  // Kto bez surowca obejdzie się dalej, ten nie ma kłopotu, tylko okazję
  if (!g.world.industry.has(b.id) || !gotowy(b) || TRADERS[type.id] || type.premia) return undefined
  const makes = wyrobOf(g, b, type)
  const {stad} = przyMiejscu(g, b.id)
  // Stanowiska jednej stacji mają wspólny zbiornik, więc wystarczy, że paliwo dochodzi do któregokolwiek
  const razem = stacjaOf(g, b)?.stanowiska ?? [b]
  const tu = razem.flatMap(one => przyMiejscu(g, one.id).tu)
  if (type.jobs && b.staff < 0.02)
    return {rodzaj: 'brak-ludzi', powod: msg('Nikt tu nie pracuje. Dowieź ludzi albo postaw w pobliżu domy.')}
  if (makes && (b.stock[makes] ?? 0) >= placOf(type) - 1) {
    if (!stad.some(p => przepuszcza(p, makes)))
      return {
        rodzaj: 'bez-przystanku',
        goods: makes,
        powod: jestZKim(g, b, makes, true)
          ? msg('Plac jest pełny, a nikt stąd niczego nie zabiera. Zatrudnij tragarzy albo podłącz taśmę.')
          : msg('Plac jest pełny, a do {n} pól stąd nie ma ani przystanku z rampą, ani magazynu.', {n: PROMIEN_TRAGARZA})
      }
    const stanelo = zamyka(g, b, makes) ? null : staneloPrzez(g, stad, makes)
    if (stanelo) return {rodzaj: 'pelno', goods: makes, powod: msg('Plac jest pełny. {powod}', {powod: stanelo})}
    return pelnyPlac(g, b, makes, rampyZ(g, b, makes), stad)
  }
  const brak = type.needs?.find(goods => (goods === 'paliwo' ? naRezerwie(g, b) : (b.stock[goods] ?? 0) < 1))
  if (!brak) return undefined
  const towar = msg(GOODS[brak].name)
  if (!tu.some(p => przepuszcza(p, brak)))
    return {
      rodzaj: 'bez-przystanku',
      goods: brak,
      powod: jestZKim(g, b, brak, false)
        ? msg('Brakuje: {towar}. Nikt tego tu nie przynosi: zatrudnij tragarzy albo podłącz taśmę.', {towar})
        : msg('Brakuje: {towar}. Do {n} pól stąd nie ma ani przystanku z rampą, ani magazynu, więc nie ma skąd tego przynieść.', {
            towar,
            n: PROMIEN_TRAGARZA
          })
    }
  const stanelo = zamyka(g, b, brak) ? null : staneloPrzez(g, tu, brak)
  if (stanelo) return {rodzaj: 'brak-surowca', goods: brak, powod: msg('Brakuje: {towar}. {powod}', {towar, powod: stanelo})}
  return brakSurowca(g, b, brak, [...new Set(razem.flatMap(one => rampyDo(g, one, brak)))])
}

/**
 * Dlaczego towar nie ma dokąd jechać. `trasa` to przystanki, na które mógłby trafić, a `skad` to ten, z którego wyjechał albo
 * na którym leży.
 */
export function czemuStoi(
  g: Game,
  owner: number,
  od: Point,
  goods: Goods,
  trasa: readonly Station[],
  skad?: Station
): Pick<Zastoj, 'powod' | 'gdzie'> {
  const towar = msg(GOODS[goods].name)
  const {wezly} = okolicaOf(g)
  const biora = trasa.filter(s => bierzeTowar(s, goods))
  const maZaklad = (w: Wezel | undefined): boolean => w !== undefined && dlaTowaru(w, goods).zaklady.length > 0
  if (biora.some(s => maZaklad(wezly.get(s.id))))
    return {powod: msg('{towar}: zakłady na tej trasie mają pełne place. Gdy zrobią miejsce, wezmą.', {towar})}
  const staje = zatrzymuje(g, owner, goods, trasa.length || !skad ? trasa : [skad], skad)
  if (staje) return odmowaZastoju(g, owner, staje, goods)
  if (biora.some(s => s.town !== null && (VILLAGE_GOODS.has(goods) || isRegional(goods)) && biomeAt(g, s.x, s.y) !== domOf(goods)))
    return {powod: msg('{towar}: na tej trasie wszyscy mają na razie dość. Za parę minut znowu kupią.', {towar})}
  const tam = najblizszyOdbiorca(g, owner, od, goods)
  if (!tam) return {powod: msg('{towar}: nikt tego nie chce. Postaw magazyn przy tej trasie.', {towar})}
  if (tam.zamyka) return odmowaZastoju(g, owner, tam.zamyka, goods)
  return {
    powod: msg('{towar}: na tej trasie nikt tego nie chce. Najbliżej weźmie to {kto}, {n} {n|pole|pola|pól} stąd.', {
      towar,
      kto: tam.kto,
      n: tam.far
    }),
    gdzie: {x: tam.at.x, y: tam.at.y}
  }
}
const domOf = (goods: Goods): string | null => (isRegional(goods) ? homeOf(goods) : null)

/** Tyle sztuk na rampie to już sterta, o której warto powiedzieć */
const STERTA = 10

function naRampie(g: Game, w: Wezel): Zastoj[] {
  return (Object.entries(w.s.cargo) as [Goods, number][]).flatMap(([goods, n]) => {
    if (n < STERTA) return []
    // Towar ma dokąd iść, ale ci, którzy mieliby go stąd zabrać, sami stoją
    const stanelo = staneloPrzez(g, w.stad, goods)
    if (stanelo)
      return [
        {
          id: w.s.id,
          co: 'przystanek' as const,
          goods,
          n: Math.floor(n),
          powod: msg('{towar}: {powod}', {towar: msg(GOODS[goods].name), powod: stanelo})
        }
      ]
    if (dlaTowaru(w, goods).zaklady.length) return []
    const zajete = wagonyZajete(g, [w], goods)
    if (zajete) return [{id: w.s.id, co: 'przystanek' as const, goods, n: Math.floor(n), powod: zajete}]
    if (wywoz(g, w, goods).length || przesiadkaTowaru(g, w, goods)) return []
    return [{id: w.s.id, co: 'przystanek' as const, goods, n: Math.floor(n), ...czemuStoi(g, w.s.owner, w.s, goods, [], w.s)}]
  })
}

function klopotMagazynu(g: Game, b: Building): StanMagazynu['klopot'] {
  const pelny = (Object.keys(b.stock) as Goods[]).find(goods => miejsceNa(czynny(b), goods) && wolne(b, goods) < 1)
  const tu = pelny && zamyka(g, b, pelny)
  if (tu)
    return {
      goods: pelny,
      powod: msg('{towar}: magazyn więcej nie przyjmie i nic stąd nie wyjedzie. {odmowa}', {
        towar: msg(GOODS[pelny].name),
        odmowa: odmowa(g, b.owner, tu, pelny).zdanie
      })
    }
  if (pelny)
    return {
      goods: pelny,
      powod: msg('{towar}: magazyn więcej nie przyjmie. Podnieś limit, dostaw drugi albo puść stąd kurs.', {towar: msg(GOODS[pelny].name)})
    }
  const obok = przyMiejscu(g, b.id)
  if (obok.stad.length || obok.tu.length) return undefined
  return {
    powod: wZasiegu(g, {b}).length
      ? msg('Nikt tu niczego nie przynosi ani stąd nie zabiera. Zatrudnij tragarzy albo podłącz taśmę.')
      : msg('Do {n} pól stąd nie ma przystanku z rampą ani zakładu, więc nie ma z kim wymieniać towaru.', {n: PROMIEN_TRAGARZA})
  }
}

const calkowite = (stock: Building['stock']): Partial<Record<Goods, number>> =>
  Object.fromEntries(Object.entries(stock).flatMap(([goods, n]) => (n >= 1 ? [[goods, Math.floor(n)]] : [])))

function stanMagazynu(g: Game, b: Building): StanMagazynu {
  const {stad, tu} = przyMiejscu(g, b.id)
  const przystanki = new Set([...stad.flatMap(p => p.cel.w?.s.id ?? []), ...tu.flatMap(p => p.zrodlo.w?.s.id ?? [])])
  const klopot = klopotMagazynu(g, b)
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
    przystanki: [...przystanki],
    ...(daleko.length && {daleko: Object.fromEntries(daleko)}),
    ...(klopot && {klopot})
  }
}

function stanZakladu(g: Game, b: Building): StanZakladu {
  const type = czynny(b)
  const klopot = klopotZakladu(g, b)
  const stacja = stacjaOf(g, b)
  return {
    id: b.id,
    type: type.id,
    x: b.x,
    y: b.y,
    nazwa: okolica(g, b.x, b.y),
    stan: stacja ? {paliwo: Math.floor(zasob(g, b))} : calkowite(b.stock),
    ...(stacja && {zbiornik: stacja.miejsce, stanowisk: stacja.stanowiska.length}),
    ...(b.naZaklady && {naZaklady: calkowite(b.naZaklady)}),
    obsada: b.staff,
    tempo: klopot ? 0 : Math.round(tempoOf(g, b, type) * 600) / 10,
    ...(klopot && {klopot})
  }
}

/** Stacja paliw to jedna pozycja, choćby miała sześć stanowisk, a smażalnia trafia na listę dopiero, gdy ktoś wozi jej ryby */
function naLiscie(g: Game, b: Building): boolean {
  if (czynny(b).premia) return przyMiejscu(g, b.id).tu.length > 0 || Object.keys(b.stock).length > 0
  return (stacjaOf(g, b)?.stanowiska[0] ?? b) === b
}

/** Wszystko, co gracz ma w surowcach: panel pyta o to, gdy jest otwarty */
export function stanSurowcow(g: Game, p: Player): StanSurowcow {
  const {world: w} = g
  const moje = [...(w.estates.get(p.id) ?? [])].map(id => w.buildings.get(id)!)
  const zastoje: Zastoj[] = []
  const odmowy: NonNullable<StanSurowcow['odmowy']> = {}
  for (const wezel of okolicaOf(g).wezly.values()) {
    if (wezel.s.owner !== p.id) continue
    zastoje.push(...naRampie(g, wezel))
    if (wezel.s.nieBierze) odmowy[wezel.s.id] = wezel.s.nieBierze
  }
  for (const {s} of siecOf(g, p.id)?.wezly ?? []) if (s.nieBierze) odmowy[s.id] = s.nieBierze
  for (const t of w.pojazdy()) {
    const z = t.owner === p.id ? zastojOf(t) : undefined
    if (z) zastoje.push(z)
  }
  return {
    magazyny: moje.filter(b => w.sklady.has(b.id)).map(b => stanMagazynu(g, b)),
    zaklady: moje.filter(b => w.industry.has(b.id) && !TRADERS[b.type] && naLiscie(g, b)).map(b => stanZakladu(g, b)),
    dostawy: [...w.transporty.values()].filter(d => d.player === p.id).sort((a, b) => a.przyjazd - b.przyjazd),
    ...(zastoje.length && {zastoje}),
    ...(Object.keys(odmowy).length && {odmowy})
  }
}
