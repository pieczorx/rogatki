import {czasBudowy, czynny, materialyNa} from '../../shared/budowy.ts'
import {type BuildingType, buildingType, wartoscOf} from '../../shared/catalog/buildings.ts'
import type {Goods} from '../../shared/catalog/types.ts'
import {chunkAt, distance} from '../../shared/geo.ts'
import {isRegional} from '../../shared/handel.ts'
import {msg} from '../../shared/i18n/tlumacz.ts'
import {hash} from '../../shared/random.ts'
import {
  type Budowa,
  cenaHurtowa,
  czasDostawy,
  type Dostawa,
  HURTOWNIA_DALEKO,
  kosztDostawy,
  type PozycjaWyceny,
  type WycenaBudowy,
  type Zrodlo
} from '../../shared/surowce.ts'
import {poOtwarciu} from '../do/budynki.ts'
import type {Game} from '../game.ts'
import type {Building, Player} from '../types.ts'
import {doloz, magazynyGracza, naBudowe, zabierz} from './magazyny.ts'
import {farAt} from './rynek.ts'

/**
 * Budowy: skąd przyjadą materiały, ile to potrwa i co dzieje się, gdy dom jest gotowy. Kto stawia i burzy, tego pilnuje
 * `do/budynki.ts`, a czym jest budynek w budowie, mówi `shared/budowy.ts`. Zasady w docs/SUROWCE.md.
 */

interface Miejsce {
  type: BuildingType
  x: number
  y: number
}

const srodek = ({type, x, y}: Miejsce): {x: number; y: number} => ({x: x + type.size / 2, y: y + type.size / 2})

/** Jedno źródło materiałów: ciężarówka zabiera z niego wszystko naraz, więc dwa rodzaje towaru nie płacą dwa razy za drogę */
interface Kurs {
  skad: Zrodlo
  far: number
  /** Miejsce wyjazdu */
  x: number
  y: number
  nazwa?: string
  typ?: string
  ladunek: {goods: Goods; n: number; towar: number}[]
}

/** Skąd wziąć każdą sztukę: z ręki, potem z magazynów od najbliższego, a na końcu z hurtowni, która ma wszystko */
function zbierz(g: Game, p: Player, m: Miejsce, need: readonly [Goods, number][]): Kurs[] {
  if (!need.length) return []
  const at = srodek(m)
  const reczny: Kurs = {skad: {podreczny: true}, far: 0, ...at, ladunek: []}
  const magazyny = magazynyGracza(g, p.id)
    .map(b => {
      const z = srodek({type: buildingType(b.type), x: b.x, y: b.y})
      return {b, z, far: distance(z.x, z.y, at.x, at.y)}
    })
    .sort((a, b) => a.far - b.far || a.b.id - b.b.id)
  const zMagazynu = new Map<number, Kurs>()
  const zHurtowni = new Map<number, Kurs>()
  for (const [goods, ile] of need) {
    let brak = ile
    const wez = (jest: number): number => {
      const n = Math.min(brak, Math.floor(jest))
      brak -= Math.max(0, n)
      return n
    }
    const reka = wez(p.depot[goods] ?? 0)
    if (reka > 0) reczny.ladunek.push({goods, n: reka, towar: 0})
    for (const {b, z, far} of magazyny) {
      if (!brak) break
      const n = wez(b.stock[goods] ?? 0)
      if (n <= 0) continue
      let kurs = zMagazynu.get(b.id)
      if (!kurs) {
        const nazwa = g.world.townNear(b.x, b.y)?.name
        zMagazynu.set(b.id, (kurs = {skad: {magazyn: b.id}, far, ...z, typ: b.type, ...(nazwa && {nazwa}), ladunek: []}))
      }
      kurs.ladunek.push({goods, n, towar: 0})
    }
    if (!brak) continue
    // Towar krain jedzie stamtąd, skąd pochodzi, więc bywa dużo dalej niż cegły
    const far = isRegional(goods) ? Math.max(HURTOWNIA_DALEKO, farAt(g, at.x, at.y, goods)) : HURTOWNIA_DALEKO
    let kurs = zHurtowni.get(far)
    if (!kurs) {
      const kat = (hash(m.x, m.y, far) % 628) / 100
      const skad = {x: Math.round(at.x + Math.cos(kat) * far), y: Math.round(at.y + Math.sin(kat) * far)}
      zHurtowni.set(far, (kurs = {skad: {hurtownia: true}, far, ...skad, ladunek: []}))
    }
    kurs.ladunek.push({goods, n: brak, towar: cenaHurtowa(goods, brak, far)})
  }
  return [...(reczny.ladunek.length ? [reczny] : []), ...zMagazynu.values(), ...zHurtowni.values()]
}

interface Plan {
  wycena: WycenaBudowy
  /** Te same pozycje z miejscem wyjazdu, gotowe do zamówienia */
  kursy: readonly {pozycja: PozycjaWyceny; x: number; y: number}[]
}

/** `cena` to sama robota: od niej zależy, ile się buduje */
function zaplanuj(g: Game, p: Player, m: Miejsce, need: readonly [Goods, number][], cena: number): Plan {
  const kursy: {pozycja: PozycjaWyceny; x: number; y: number}[] = []
  for (const {skad, far, x, y, nazwa, typ, ladunek} of zbierz(g, p, m, need)) {
    const reka = 'podreczny' in skad
    const razem = ladunek.reduce((sum, l) => sum + l.n, 0)
    const droga = reka ? 0 : kosztDostawy(far, razem)
    let zostalo = droga
    for (const [i, {goods, n, towar}] of ladunek.entries()) {
      // Ostatni towar dopłaca resztę, żeby zaokrąglenia zgadzały się z ceną całego kursu
      const dostawa = i === ladunek.length - 1 ? zostalo : Math.round((droga * n) / razem)
      zostalo -= dostawa
      const czas = reka ? 0 : czasDostawy(far)
      kursy.push({pozycja: {goods, n, towar, dostawa, czas, skad, ...(nazwa && {nazwa}), ...(typ && {typ})}, x, y})
    }
  }
  const pozycje = kursy.map(k => k.pozycja)
  return {
    wycena: {
      pozycje,
      koszt: pozycje.reduce((sum, q) => sum + q.towar + q.dostawa, 0),
      czas: czasBudowy(
        cena,
        pozycje.map(q => q.czas)
      )
    },
    kursy
  }
}

/** Ile kosztują materiały i jak długo to potrwa; przy przebudowie `from` to stary budynek */
export function planBudowy(g: Game, p: Player, type: BuildingType, x: number, y: number, cena: number, from?: BuildingType): Plan {
  return zaplanuj(g, p, {type, x, y}, materialyNa(type, from), cena)
}

/** Zabiera materiały stamtąd, skąd je wyceniono, i wysyła ciężarówki. Pieniądze pobrał już ten, kto pytał o plan. */
export function zamow(g: Game, p: Player, {wycena, kursy}: Plan): Budowa {
  const od = g.time
  const dostawy = kursy.map(({pozycja: {goods, n, towar, dostawa, czas, skad}, x, y}): Dostawa => {
    if ('podreczny' in skad) {
      p.depot[goods] = (p.depot[goods] ?? 0) - n
      if (p.depot[goods]! <= 0) delete p.depot[goods]
    }
    const z = 'magazyn' in skad ? g.world.buildings.get(skad.magazyn)! : null
    // Gdy budowa padnie, do magazynu wraca dokładnie to, co z niego wyjechało: towar z hurtowni nadal nie na sprzedaż
    const budowlane = z ? Math.min(n, naBudowe(z, goods)) : 0
    if (z) zabierz(g, z, goods, n)
    const koszt = towar + dostawa
    return {goods, n, skad, x, y, wyjazd: od, przyjazd: od + czas, koszt, ...(budowlane && {naBudowe: budowlane})}
  })
  if (kursy.some(k => 'podreczny' in k.pozycja.skad)) {
    g.tell(p, {depot: p.depot})
    g.world.touch('gracz', p)
  }
  return {od, do: od + wycena.czas, dostawy}
}

/** Przerwana budowa oddaje materiały: do magazynu, z którego wyjechały, a czego nie ma dokąd odesłać, to do składu podręcznego */
export function oddajMaterialy(g: Game, b: Building): void {
  const p = b.owner === null ? undefined : g.world.players.get(b.owner)
  if (!p || !b.budowa) return
  let doReki = false
  for (const {goods, n, skad, naBudowe: budowlane} of b.budowa.dostawy) {
    const z = 'magazyn' in skad ? g.world.buildings.get(skad.magazyn) : undefined
    const left = n - (z && z.owner === p.id && !z.budowa ? doloz(g, z, goods, n, budowlane) : 0)
    if (left <= 0) continue
    // Zapłacone nie przepada, nawet gdy w składzie jest już więcej, niż wolno do niego dowieźć
    p.depot[goods] = (p.depot[goods] ?? 0) + left
    doReki = true
  }
  if (!doReki) return
  g.tell(p, {depot: p.depot})
  g.world.touch('gracz', p)
}

// --- Otwarcie ---


/** Doświadczenie jest za gotowy dom: za sam plac nie, bo ten można zwinąć i odzyskać pieniądze */
const nauka = (type: BuildingType, from?: BuildingType): number => 10 + Math.max(0, wartoscOf(type) - (from ? wartoscOf(from) : 0)) / 150

export function otworz(g: Game, b: Building): void {
  if (!b.budowa) return
  const stary = b.budowa.z === undefined ? undefined : czynny(b)
  const type = buildingType(b.type)
  let wyprowadzka = 0
  g.world.przemien(b, () => {
    delete b.budowa
    if (type.housing) {
      const people = Math.min(b.people ?? 0, type.housing)
      wyprowadzka = (b.people ?? 0) - people
      b.people = people
    } else {
      wyprowadzka = b.people ?? 0
      delete b.people
    }
  })
  g.out.chunk(chunkAt(b.x, b.y), 'budynek', g.buildingInfo(b))
  poOtwarciu(g, b, wyprowadzka)
  const owner = b.owner === null ? undefined : g.world.players.get(b.owner)
  if (!owner) return
  g.experience(owner, nauka(type, stary))
  if (g.ready(owner, 'otwarcie', 5000)) g.toast(owner, msg('Gotowe: {co}', {co: msg(type.name)}), 'dobrze')
}

/** Co sekundę: kończy budowy, których pora minęła, także te sprzed restartu i te, których właściciel śpi */
export function stepBudowy(g: Game): void {
  const {budowy, buildings} = g.world
  while (budowy.next <= g.time) {
    const b = buildings.get(budowy.pop())
    // Wpis zostaje po zburzonej budowie, a pod tym samym numerem mogła ruszyć następna przebudowa
    if (b?.budowa && b.budowa.do <= g.time) otworz(g, b)
  }
}

