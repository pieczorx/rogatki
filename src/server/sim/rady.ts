import {GOAL_XP, PLOT} from '../../shared/balance.ts'
import {naBilet} from '../../shared/bilet.ts'
import {czynny, gotowy} from '../../shared/budowy.ts'
import {BUILDING_LIST, buildingType, wartoscOf} from '../../shared/catalog/buildings.ts'
import {ITEM_LIST, type ItemType, perkOf, shelfOf, SHELVES, traitOf} from '../../shared/catalog/rzeczy.ts'
import {celDalej} from '../../shared/cele/lista.ts'
import {nagroda} from '../../shared/cele/nagrody.ts'
import type {CelWReku} from '../../shared/cele/typy.ts'
import {tradeOf} from '../../shared/czynsz.ts'
import {chunkAt, distance} from '../../shared/geo.ts'
import {GOALS} from '../../shared/goals.ts'
import {type Msg, msg} from '../../shared/i18n/tlumacz.ts'
import {farFrom} from '../../shared/jazda.ts'
import {vehicleLimit} from '../../shared/limity.ts'
import type {PlaceInfo} from '../../shared/protocol.ts'
import type {Punkty} from '../../shared/punkty.ts'
import {type Mnoznik, NAJWYZEJ_RAD, POCZATEK_DO, type PoziomInfo, type Rada, tempoOf} from '../../shared/rady.ts'
import {effectAt} from '../../shared/skutki-budynkow.ts'
import {plotLimit} from '../../shared/ziemia.ts'
import {maBilet} from '../bilet-stan.ts'
import {tekstCelu} from '../cele/index.ts'
import {countPlots} from '../do/ziemia.ts'
import type {Game} from '../game.ts'
import type {Building, Player} from '../types.ts'
import {eventNow} from './events.ts'
import {ostatniaGodzina, stanPracy} from './punkty.ts'
import {schooling} from './skutki.ts'
import {incomeOf, totalIncome, usualIncome} from './ziemia.ts'

/**
 * Rady na ekran poziomu, policzone z tego, co gracz naprawdę ma: czego mu brakuje i ile punktów by to dało. To szacunki, więc
 * ekran je zaokrągla, ale kolejność bierze się z liczb, a nie z przeczucia.
 */

/** Złotówka czynszu to jedna dwudziesta piąta punktu, a czynsz liczy się na minutę */
const Z_CZYNSZU = 60 / 25
/** Poza tym punkt jest za każde sto pięćdziesiąt złotych wartości nowego domu */
const Z_BUDOWY = 1 / 150

/** Sklepy dalej niż tyle pól to już podróż, a nie zakupy */
const SKLEPY = 900
/** Przy tylu najlepszych domach sprawdza się miejsce na szkołę */
const PROBY_SZKOLY = 40
/** Jedzenie ma kosztować najwyżej taką część kieszeni */
const NA_JEDZENIE = 0.05
/** Dopiero kwota większa od czynszu z tylu minut leży bez zajęcia */
const ZAPAS_MINUT = 30
const ZAPAS = 3000
/** Cel bliski końca: została najwyżej taka część */
const BLISKO = 0.25

/** Gra dla dzieci nie doradza, żeby uczyć się przy kieliszku */
const NIE_DORADZA = new Set(['nalewka', 'wino', 'szampan', 'szampan-butelka'])

interface Sytuacja {
  g: Game
  p: Player
  godzina: Punkty
  minuty: number
  /** Punkty na godzinę, od których liczą się mnożniki */
  baza: number
  /** Co mnoży punkty zawsze, bez jedzenia i komety */
  stale: number
  domy: Building[]
}

function mnozniki(g: Game, p: Player): Mnoznik[] {
  const out: Mnoznik[] = []
  const buff = g.sessions.get(p.id)?.buffs.nauka
  if (buff && buff.until > g.time) out.push({co: 'jedzenie', k: buff.k, until: buff.until})
  const k = perkOf(p.items, 'nauka')
  const rzecz = k > 1 && ITEM_LIST.find(i => i.perk?.trait === 'nauka' && i.perk.k === k && p.items[i.id]! > 0)
  if (rzecz) out.push({co: 'rzecz', id: rzecz.id, k})
  const szkola = schooling(g, p, incomeOf)
  if (szkola > 1) out.push({co: 'szkola', k: szkola})
  const kometa = eventNow(g, 'kometa')
  if (kometa) out.push({co: 'kometa', k: 2, until: kometa.until})
  return out
}

/** Najbliższe znane sklepy z tymi rzeczami. O nieodkrytym gra nie mówi: adres trzeba znaleźć samemu. */
function gdzieKupic(g: Game, p: Player, rzeczy: readonly ItemType[]): Map<string, PlaceInfo> {
  const {explored} = g.sessions.get(p.id)!
  const szukane = new Set(rzeczy.map(i => i.id))
  const blisko = new Map<string, {b: Building; far: number}>()
  for (const id of g.world.buildingGrid.near(p.x, p.y, SKLEPY)) {
    const b = g.world.buildings.get(id)!
    if (!SHELVES[b.type]?.some(i => szukane.has(i)) || !gotowy(b) || !explored.has(chunkAt(b.x, b.y))) continue
    const far = distance(b.x, b.y, p.x, p.y)
    for (const i of shelfOf(b.type, g.world.biome(b.x, b.y)))
      if (szukane.has(i.id) && far < (blisko.get(i.id)?.far ?? Infinity)) blisko.set(i.id, {b, far})
  }
  return new Map(
    [...blisko].map(([id, {b}]) => {
      const {size} = buildingType(b.type)
      return [id, {id: b.id, type: b.type, x: b.x + size / 2, y: b.y + size / 2}]
    })
  )
}

function zakupy({g, p, baza, stale}: Sytuacja): Rada[] {
  const wolno = (i: ItemType): boolean => (i.level ?? 1) <= p.level && !i.biome && !NIE_DORADZA.has(i.id)
  const ksiazki = ITEM_LIST.filter(i => i.perk?.trait === 'nauka' && i.perk.k > stale && i.price <= p.money && wolno(i))
  const glodny = (g.sessions.get(p.id)!.buffs.nauka?.until ?? 0) <= g.time
  const dania = glodny ? ITEM_LIST.filter(i => i.once && i.buff?.trait === 'nauka' && i.price <= p.money * NA_JEDZENIE && wolno(i)) : []
  const sklepy = gdzieKupic(g, p, [...ksiazki, ...dania])
  const out: Rada[] = []

  const ksiazka = ksiazki.sort((a, b) => b.perk!.k - a.perk!.k)[0]
  if (ksiazka) {
    const ile = baza * (ksiazka.perk!.k / stale - 1)
    out.push({co: 'rzecz', id: ksiazka.id, cena: ksiazka.price, sklep: sklepy.get(ksiazka.id) ?? null, ile, na: 'godzina'})
  }
  const dluzej = perkOf(p.items, 'sytosc')
  const sekund = (i: ItemType): number => i.buff!.s * dluzej
  const zysk = (i: ItemType): number => (baza * (i.buff!.k - 1) * sekund(i)) / 3600
  // Lepsze jest gorsze danie ze znanego sklepu niż najlepsze, którego nie ma gdzie kupić
  const danie = dania.sort((a, b) => Number(sklepy.has(b.id)) - Number(sklepy.has(a.id)) || zysk(b) - zysk(a))[0]
  if (danie) {
    const {id, price, buff} = danie
    out.push({
      co: 'jedzenie',
      id,
      k: buff!.k,
      minut: Math.round(sekund(danie) / 60),
      cena: price,
      sklep: sklepy.get(id) ?? null,
      ile: zysk(danie),
      na: 'raz'
    })
  }
  return out
}

/** Szkoła postawiona przy którym domu nauczy najwięcej. Liczy się tylko to, czego nie dają szkoły, które już stoją. */
function szkola({g, p, stale, domy}: Sytuacja): Rada | null {
  const typy = BUILDING_LIST.filter(
    t =>
      t.effect?.kind === 'nauka' &&
      t.level <= p.level &&
      (t.price ?? Infinity) <= p.money &&
      (!naBilet('budynek', t.id) || maBilet(g, p.id))
  )
  const szkoly = [...(g.world.estates.get(p.id) ?? [])]
    .map(id => g.world.buildings.get(id)!)
    .filter(b => buildingType(b.type).effect?.kind === 'nauka')
  // Kolejna szkoła, zanim pierwsza zdąży stanąć, to już wydatek bez rachunku
  if (!typy.length || szkoly.some(b => !gotowy(b))) return null
  const mieszkania = domy
    .filter(b => czynny(b).housing)
    .map(b => {
      const half = czynny(b).size / 2
      const [x, y] = [b.x + half, b.y + half]
      return {x, y, czynsz: usualIncome(g, b), uczy: effectAt('nauka', x, y, szkoly)}
    })
    .filter(d => d.czynsz > 0)
    .sort((a, b) => b.czynsz - a.czynsz)
  let best: {typ: string; cena: number; x: number; y: number; domy: number; zysk: number} | null = null
  for (const t of typy) {
    const {power, reach} = t.effect!
    for (const {x, y} of mieszkania.slice(0, PROBY_SZKOLY)) {
      const stoi = {x: Math.round(x - t.size / 2), y: Math.round(y - t.size / 2)}
      let zysk = 0
      let ile = 0
      for (const d of mieszkania) {
        if (d.uczy >= power || farFrom(t, stoi, d.x, d.y) > reach) continue
        zysk += d.czynsz * (power - d.uczy)
        ile++
      }
      if (zysk > (best?.zysk ?? 0)) best = {typ: t.id, cena: t.price!, x, y, domy: ile, zysk}
    }
  }
  if (!best) return null
  const {zysk, ...reszta} = best
  return {co: 'szkola', ...reszta, ile: zysk * Z_CZYNSZU * stale, na: 'godzina'}
}

function pojazdy({g, p, godzina, minuty}: Sytuacja): Rada | null {
  let garaz = 0
  let bezMaszynisty = 0
  let bezPunktow = 0
  let pracuje = 0
  for (const t of g.world.taborOf(p.id)) {
    if (t.garaz) garaz++
    else if (!t.driver) bezMaszynisty++
    else if (stanPracy(g, t) === 'stoi') bezPunktow++
    else if (stanPracy(g, t) === 'pracuje') pracuje++
  }
  // Tyle daje w godzinę jeden pojazd, który ma co robić
  const jeden = pracuje && minuty ? (((godzina.pasazerowie ?? 0) + (godzina.towary ?? 0)) * 60) / minuty / pracuje : 0
  const stoja = garaz + bezMaszynisty + bezPunktow
  if (stoja) return {co: 'pojazdy', garaz, bezMaszynisty, bezPunktow, ile: jeden * stoja, na: 'godzina'}
  const wolne = vehicleLimit(p.level) - [...g.world.taborOf(p.id)].length
  return wolne > 0 && jeden ? {co: 'miejsce', wolne, ile: jeden, na: 'godzina'} : null
}

/** Ile dałyby pieniądze, gdyby zarabiały tak, jak domy, które już stoją */
function kasa({g, p, stale, domy}: Sytuacja): Rada | null {
  const czynsz = totalIncome(g, p.id, usualIncome)
  if (!czynsz || p.money < Math.max(ZAPAS, czynsz * ZAPAS_MINUT)) return null
  let warte = 0
  let najdrozsza = 0
  for (const b of domy) {
    const type = czynny(b)
    warte += wartoscOf(type)
    najdrozsza = Math.max(najdrozsza, wartoscOf(type) / Math.ceil(type.size / PLOT) ** 2)
  }
  // Bez wolnej działki nie ma gdzie budować, a miliony nie zmieszczą się na trzech
  const kwota = Math.min(p.money, najdrozsza * (plotLimit(p.level) - countPlots(g, p.id)))
  if (!warte || kwota < ZAPAS) return null
  return {co: 'kasa', kwota, zaraz: kwota * Z_BUDOWY * stale, ile: ((kwota * czynsz) / warte) * Z_CZYNSZU * stale, na: 'godzina'}
}

/** Cel z głównej listy, a po niej ten z trzech, któremu najmniej brakuje do końca */
function najblizszyCel(p: Player): {text: Msg; count: number; brakuje: number; punkty: number} | null {
  const goal = GOALS[p.goal]
  if (goal)
    return {text: msg(goal.text), count: goal.count, brakuje: goal.count - (p.stats[goal.stat] ?? 0), punkty: (p.goal + 1) * GOAL_XP}
  const zostalo = (c: CelWReku): number => Math.max(0, Math.ceil(c.ile - (p.stats[c.stat] ?? 0)))
  const c = [...(p.cele?.teraz ?? [])].sort((a, b) => zostalo(a) / a.ile - zostalo(b) / b.ile)[0]
  return c
    ? {text: tekstCelu(c), count: c.ile, brakuje: zostalo(c), punkty: nagroda(celDalej(c.id)?.duzy ? 'duzy' : 'zwykly', p.level).xp}
    : null
}

function cel({g, p, stale}: Sytuacja, zawsze: boolean): Rada | null {
  const c = najblizszyCel(p)
  if (!c || (!zawsze && c.brakuje > c.count * BLISKO)) return null
  const teraz = (traitOf(p.items, g.sessions.get(p.id)!.buffs, 'nauka', g.time) || stale) * (eventNow(g, 'kometa') ? 2 : 1)
  return {co: 'cel', cel: c.text, brakuje: c.brakuje, ile: c.punkty * teraz, na: 'raz'}
}

/** Abecadło: cel, linia, maszynista, dom */
function naPoczatek(s: Sytuacja): Rada[] {
  const {g, p, domy} = s
  const proste: Rada[] = []
  const tabor = [...g.world.taborOf(p.id)]
  if ((g.world.stops.get(p.id)?.size ?? 0) < 2 || !tabor.length) proste.push({co: 'linia', ile: 0, na: 'raz'})
  else if (tabor.some(t => !t.driver)) proste.push({co: 'maszynista', ile: 0, na: 'raz'})
  if (!domy.length) proste.push({co: 'dom', ile: 0, na: 'raz'})
  const teraz = cel(s, true)
  return [...(teraz ? [teraz] : []), ...proste]
}

function rady(s: Sytuacja): Rada[] {
  if (s.p.level <= POCZATEK_DO) return naPoczatek(s)
  const wszystkie = [...zakupy(s), szkola(s), pojazdy(s), kasa(s), cel(s, false)].filter((r): r is Rada => r !== null)
  const out = wszystkie.filter(r => r.ile >= 1 || r.co === 'pojazdy').sort((a, b) => b.ile - a.ile)
  // Komu niczego nie brakuje, temu zostaje następny cel, a komu brakuje wszystkiego, temu abecadło
  return (out.length ? out : naPoczatek(s)).slice(0, NAJWYZEJ_RAD)
}

/** Otwarty ekran pyta co kilka sekund, a szukanie miejsca na szkołę trochę trwa */
const WAZNE_MS = 3000
const policzone = new WeakMap<Player, {at: number; info: PoziomInfo}>()

export function poziomOf(g: Game, p: Player): PoziomInfo {
  const bylo = policzone.get(p)
  if (bylo && g.time - bylo.at < WAZNE_MS) return bylo.info
  const {godzina, minuty} = ostatniaGodzina(g, p)
  const tempo = tempoOf(godzina, minuty)
  const stale = perkOf(p.items, 'nauka')
  const s: Sytuacja = {
    g,
    p,
    godzina,
    minuty,
    // Zaraz po wejściu do gry wiadomo tylko tyle, ile przyniesie czynsz
    baza: Math.max(tempo ?? 0, totalIncome(g, p.id, usualIncome) * Z_CZYNSZU * stale),
    stale,
    domy: [...(g.world.estates.get(p.id) ?? [])].map(id => g.world.buildings.get(id)!).filter(b => tradeOf(czynny(b)))
  }
  const info: PoziomInfo = {godzina, minuty, razem: p.punkty ?? {}, tempo, mnozniki: mnozniki(g, p), rady: rady(s)}
  policzone.set(p, {at: g.time, info})
  return info
}
