import {onBeforeUnmount, onMounted, reactive, shallowRef} from 'vue'
import {gotowy} from '../../shared/budowy.ts'
import {autoType} from '../../shared/catalog/auta.ts'
import {buildingType, type BuildingType} from '../../shared/catalog/buildings.ts'
import {GOODS, type Goods} from '../../shared/catalog/types.ts'
import {bagRoom, isRegional, loadOf, TRUNK_REACH} from '../../shared/handel.ts'
import {say, tr} from '../../shared/i18n/tlumacz.ts'
import type {BuildingInfo, StationInfo, TrainInfo} from '../../shared/protocol.ts'
import {
  bierzeTowar,
  BUDULEC,
  limitOf,
  miejsceNa,
  NIE_Z_HURTOWNI,
  type StanMagazynu,
  type StanSurowcow,
  type StanZakladu,
  type Zastoj
} from '../../shared/surowce.ts'
import {odstep, polaBudynku, polaRampy, PROMIEN_TRAGARZA} from '../../shared/transport.ts'
import {zHurtowni, zMagazynu} from '../../shared/zamawianie.ts'
import {actions, openPanel, serverNow, ui} from '../state.ts'
import {polaczenia, polaMiejsca, rampyBlisko, wPromieniu} from '../transport.ts'
import {world} from '../world.ts'
import {mojeMiejsce, znaneStacje} from './pamiec.ts'
import {odleglosc} from './slowa.ts'

/** Wszystko, co panele wiedzą o magazynach, zakładach i dostawach gracza. Jedno pytanie do serwera służy wszystkim naraz. */
export const surowce = shallowRef<StanSurowcow | null>(null)

export async function odswiezSurowce(): Promise<void> {
  // Cicho: to odświeżanie w tle, a odmowę widać po tym, że lista stoi pusta
  const wynik = await actions.act({t: 'surowce'})
  if (wynik.ok) surowce.value = wynik.surowce ?? {magazyny: [], zaklady: [], dostawy: []}
}

const CO_ILE = 3000
/** Pyta, dopóki panel jest otwarty. Wołać w `setup`. */
export function sledzSurowce(): void {
  let zegar = 0
  onMounted(() => {
    void odswiezSurowce()
    zegar = window.setInterval(() => void odswiezSurowce(), CO_ILE)
  })
  onBeforeUnmount(() => clearInterval(zegar))
}

/** Panel pamięta, gdzie się skończyło, a inne panele otwierają go od razu na właściwej karcie */
export type Karta = 'magazyny' | 'zaklady' | 'dostawy' | 'skad'
export const widok = reactive({
  karta: 'magazyny' as Karta,
  zamow: null as {do: number; goods: Goods | null} | null,
  /** O jaki towar pyta karta „Skąd to jest” */
  skad: null as Goods | null,
  otwarty: null as number | null
})

export function pokazSurowce(karta: Karta, zamow: typeof widok.zamow = null): void {
  widok.karta = karta
  widok.zamow = zamow
  openPanel({kind: 'surowce'})
}

/** Otwiera metryczkę tego towaru */
export function pokazSkad(g: Goods): void {
  widok.skad = g
  pokazSurowce('skad')
}

// --- Słowa ---

/** Dopełniacz, do zdań „Brakuje rudy” */
const CZEGO: Record<Goods, string> = {
  drewno: tr('drewna', undefined, 'czego'),
  wegiel: tr('węgla', undefined, 'czego'),
  ruda: tr('rudy', undefined, 'czego'),
  zboze: tr('zboża', undefined, 'czego'),
  bursztyn: tr('bursztynu', undefined, 'czego'),
  meble: tr('mebli', undefined, 'czego'),
  stal: tr('stali', undefined, 'czego'),
  pierogi: tr('pierogów', undefined, 'czego'),
  bizuteria: tr('biżuterii', undefined, 'czego'),
  deski: tr('desek', undefined, 'czego'),
  cegly: tr('cegieł', undefined, 'czego'),
  maszyny: tr('maszyn', undefined, 'czego'),
  ropa: tr('ropy', undefined, 'czego'),
  paliwo: tr('paliwa', undefined, 'czego'),
  ryby: tr('ryb', undefined, 'czego'),
  paprykarz: tr('paprykarzu', undefined, 'czego'),
  miod: tr('miodu', undefined, 'czego'),
  borowiki: tr('borowików', undefined, 'czego'),
  jagody: tr('jagód', undefined, 'czego'),
  zurawina: tr('żurawiny', undefined, 'czego'),
  wrzos: tr('wrzosu', undefined, 'czego'),
  lawenda: tr('lawendy', undefined, 'czego'),
  slonecznik: tr('słonecznika', undefined, 'czego'),
  kawa: tr('kawy', undefined, 'czego'),
  szklo: tr('szkła', undefined, 'czego'),
  marmur: tr('marmuru', undefined, 'czego'),
  futra: tr('kożuchów', undefined, 'czego'),
  bale: tr('bali świerkowych', undefined, 'czego'),
  lod: tr('lodu z lodowca', undefined, 'czego'),
  kakao: tr('kakao', undefined, 'czego'),
  bambus: tr('bambusu', undefined, 'czego'),
  herbata: tr('herbaty', undefined, 'czego'),
  obsydian: tr('obsydianu', undefined, 'czego'),
  sol: tr('soli', undefined, 'czego'),
  kokosy: tr('kokosów', undefined, 'czego'),
  dynie: tr('dyń', undefined, 'czego')
}
export const brakuje = (g: Goods): string => tr('Brakuje {czego}', {czego: CZEGO[g]})
export const nazwaTowaru = (g: Goods): string => tr(GOODS[g].name)

/**
 * Najpierw to, z czego stoi większość budynków, a towary krain na końcu. Do budulca też się liczą, ale potrzebuje ich mało kto,
 * a gracz, który otwiera hałdę, chce zamówić węgiel.
 */
const kolejnosc = (g: Goods): number => (isRegional(g) ? 2 : BUDULEC.has(g) ? 0 : 1)

// --- Co jest i gdzie ---

type Stan = Partial<Record<Goods, number>>
export const pozycje = (stan: Stan): {g: Goods; n: number}[] =>
  (Object.entries(stan) as [Goods, number][]).filter(([, n]) => n >= 1).map(([g, n]) => ({g, n: Math.floor(n)}))

/** Skład podręczny i magazyny razem. Najpierw to, z czego się buduje, bo po to się tu zagląda. */
export function mojeTowary(): {g: Goods; n: number}[] {
  const razem: Stan = {...ui.me?.depot}
  for (const {g, n} of pozycje(ui.me?.zapasy ?? {})) razem[g] = (razem[g] ?? 0) + n
  return pozycje(razem).sort((a, b) => kolejnosc(a.g) - kolejnosc(b.g) || b.n - a.n)
}

export const doMnie = (p: {x: number; y: number}): number => {
  const tu = mojeMiejsce()
  return Math.hypot(p.x - tu.x, p.y - tu.y)
}

/** Ile jeszcze wejdzie do plecaka, wózka i bagażnika własnego auta, które stoi obok */
export function miejsceWPlecaku(): number {
  const tu = mojeMiejsce()
  let bagaznik = 0
  for (const a of world.autos.values())
    if (a.info.owner === ui.me?.id && Math.hypot(a.x - tu.x, a.y - tu.y) <= TRUNK_REACH)
      bagaznik = Math.max(bagaznik, autoType(a.info.type).trunk)
  return Math.max(0, bagRoom(ui.me?.items ?? {}, bagaznik) - loadOf(ui.me?.bag ?? {}))
}

/** Ile tego towaru dopiero jedzie do tego magazynu */
export const jedzie = (id: number, g: Goods): number =>
  (surowce.value?.dostawy ?? []).reduce((sum, d) => sum + (d.do === id && d.goods === g ? d.n : 0), 0)
/** Ile jeszcze można zamówić, żeby po przyjeździe wszystko się zmieściło */
export const wolneNa = (m: StanMagazynu, g: Goods): number =>
  Math.max(0, Math.floor(limitOf(buildingType(m.type), g, m.ustaw[g]) - (m.stan[g] ?? 0) - jedzie(m.id, g)))

/** Wszystkie towary gry: budulec na przedzie */
export const TOWARY: readonly Goods[] = (Object.keys(GOODS) as Goods[]).sort((a, b) => kolejnosc(a) - kolejnosc(b))
/** Co ten budynek przyjmie, w tej samej kolejności */
export const przyjmuje = (type: BuildingType): Goods[] => TOWARY.filter(g => miejsceNa(type, g))
/** Zbiorniki na ropę i paliwo niczego nie zamówią, bo te dwa towary wożą tylko własne kursy */
export const zamawia = ({type}: Pick<StanMagazynu, 'type'>): boolean => przyjmuje(buildingType(type)).some(g => !NIE_Z_HURTOWNI.has(g))

export interface Oferta {
  /** Numer magazynu, z którego przyjedzie; null = hurtownia */
  z: number | null
  type: string | null
  nazwa: string
  n: number
  koszt: number
  czas: number
}

/** Ile z tego magazynu można wziąć na budowę: bez tego, co hurtownia przywiozła dla zakładu obok */
export const naszych = (m: Pick<StanMagazynu, 'stan' | 'naZaklady'>, g: Goods): number =>
  Math.max(0, Math.floor((m.stan[g] ?? 0) - (m.naZaklady?.[g] ?? 0)))

/**
 * Skąd da się przywieźć ten towar, od najtańszego za sztukę. Magazyn oddaje najwyżej tyle, ile ma, a hurtownia wozi tylko
 * to, co zużyje zakład obok tego magazynu, więc lista bywa pusta.
 */
export function oferty(cel: StanMagazynu, g: Goods, n: number): Oferta[] {
  if (NIE_Z_HURTOWNI.has(g)) return []
  const inne = (surowce.value?.magazyny ?? [])
    .filter(m => m.id !== cel.id && (m.stan[g] ?? 0) >= 1)
    .map((m): Oferta => {
      const ile = Math.min(n, Math.floor(m.stan[g]!))
      const {koszt, czas: trwa} = zMagazynu(ile, Math.hypot(m.x - cel.x, m.y - cel.y))
      return {z: m.id, type: m.type, nazwa: m.nazwa, n: ile, koszt, czas: trwa}
    })
  const zGor = (): Oferta => {
    const {koszt, czas: trwa} = zHurtowni(g, n, cel.daleko?.[g])
    return {z: null, type: null, nazwa: tr('Hurtownia za górami'), n, koszt, czas: trwa}
  }
  return [...inne, ...(cel.hurt?.includes(g) ? [zGor()] : [])].sort((a, b) => a.koszt / a.n - b.koszt / b.n).slice(0, 4)
}

// --- Co jest z czym połączone ---

/** Zakład albo magazyn, czyli budynek, przez który przechodzi towar */
export const maTowar = ({magazyn, makes, needs}: BuildingType): boolean => !!magazyn || !!makes || !!needs?.length

/** Przystanki, z którymi ten magazyn łączą tragarze albo taśma; serwer zna też te, których stąd nie widać */
const przystankiMagazynu = (id: number): readonly number[] => surowce.value?.magazyny.find(m => m.id === id)?.przystanki ?? []

/**
 * Moje zakłady i magazyny, z którymi ten przystanek łączą tragarze albo taśma: `do` biorą z rampy, a `z` na nią sypią.
 * O magazynach mówi też serwer, ale bez kierunku, więc taki liczy się w obie strony.
 */
export function obokRampy(s: Pick<StationInfo, 'id'>, strona?: 'do' | 'z'): BuildingInfo[] {
  const {z, do: dokad} = polaczenia(s.id)
  return [...world.buildings.values()].filter(
    b =>
      b.owner === ui.me?.id &&
      gotowy(b) &&
      maTowar(buildingType(b.type)) &&
      ((strona !== 'z' && dokad.has(b.id)) || (strona !== 'do' && z.has(b.id)) || przystankiMagazynu(b.id).includes(s.id))
  )
}
/** Przystanki z rampą, na które towar stąd trafia albo mógłby trafić: połączone i te w promieniu tragarzy */
export function rampyObok(b: BuildingInfo): StationInfo[] {
  const {z, do: dokad} = polaczenia(b.id)
  const polaczone = [...new Set([...dokad, ...z, ...przystankiMagazynu(b.id)])].flatMap(id => world.stations.get(id) ?? [])
  return [...new Set([...polaczone, ...rampyBlisko(b, b.id)])]
}

const bierze = (type: BuildingType, g: Goods): boolean => !!type.needs?.includes(g) || miejsceNa(type, g) > 0
/** Do kogo ten towar trafi z rampy bez pociągu: najpierw zakład, potem magazyn */
export const odbiorcaObok = (obok: readonly BuildingInfo[], g: Goods): BuildingType | undefined => {
  const typy = obok.map(b => buildingType(b.type)).filter(t => bierze(t, g))
  return typy.find(t => t.needs?.includes(g)) ?? typy[0]
}

/**
 * Dokąd wagon wiezie ten towar: najbliższy przystanek kursu, który go przyjmuje i z którego towar trafi do mojego zakładu albo
 * magazynu. Gdy nikogo tam jeszcze nie podłączono, to taki, przy którym tragarze mieliby komu go zanieść.
 */
export function dokadTowar({stops, next}: Pick<TrainInfo, 'stops' | 'next'>, g: Goods): number | null {
  const chetni = [...(surowce.value?.zaklady ?? []), ...(surowce.value?.magazyny ?? [])].filter(b => bierze(buildingType(b.type), g))
  const znane = znaneStacje()
  const odmowy = surowce.value?.odmowy
  const poKolei = stops
    .map((_, i) => stops[(next + i) % stops.length]!)
    .filter(id => bierzeTowar(world.stations.get(id) ?? {nieBierze: odmowy?.[id]}, g))
  const polaczony = (id: number): boolean => {
    const {do: dokad} = polaczenia(id)
    return chetni.some(b => dokad.has(b.id) || przystankiMagazynu(b.id).includes(id))
  }
  const blisko = (id: number): boolean => {
    const s = world.stations.get(id)
    const z = znane.get(id)
    // Daleka stacja nie ma tu kształtu peronu, więc wystarcza jej środek i pół budynku zapasu
    return chetni.some(b =>
      s
        ? odstep(polaBudynku(b), polaRampy(s)) <= PROMIEN_TRAGARZA
        : !!z && Math.hypot(b.x - z.x, b.y - z.y) <= PROMIEN_TRAGARZA + buildingType(b.type).size
    )
  }
  return poKolei.find(polaczony) ?? poKolei.find(blisko) ?? null
}

/** Co utknęło na tej rampie albo w tym pojeździe i dlaczego; mówi to serwer, bo tylko on zna wszystkie kursy */
export const zastoj = (co: Zastoj['co'], id: number, g: Goods): Zastoj | undefined =>
  surowce.value?.zastoje?.find(z => z.co === co && z.id === id && z.goods === g)
/** Zdanie serwera zaczyna się od nazwy towaru, a tu nazwa stoi już wiersz wyżej */
export function czemuUtknal(z: Zastoj): string {
  const zdanie = say(z.powod)
  const nazwa = `${nazwaTowaru(z.goods)}: `
  if (!zdanie.startsWith(nazwa)) return zdanie
  const reszta = zdanie.slice(nazwa.length)
  return reszta.charAt(0).toLocaleUpperCase() + reszta.slice(1)
}

/** Magazyn, z którego tragarze dojdą do zakładu, a hurtownia dowozi do niego jego surowiec. Dwa pola zapasu na szerokość budynków. */
const OBOK = PROMIEN_TRAGARZA + 2
const magazynObok = (z: StanZakladu, g: Goods): StanMagazynu | undefined =>
  surowce.value?.magazyny.find(m => m.hurt?.includes(g) && Math.hypot(m.x - z.x, m.y - z.y) <= OBOK)

export interface Klopot {
  tekst: string
  /** Co z tym zrobić, jednym zdaniem */
  rada: string
  guzik?: {napis: string; ikona: string; run: () => void}
}

/**
 * Serwer zna wszystkie kursy i kopalnie, więc jego rada jest dokładniejsza. Jego pierwsze zdanie mówi, co się stało, a reszta,
 * co z tym zrobić. Krótki tytuł zostaje nasz, bo „Brakuje rudy” czyta się od razu.
 */
export function klopotSlownie(z: StanZakladu): Klopot | null {
  const k = opisKlopotu(z)
  if (!k || !z.klopot?.powod) return k
  const [, ...rada] = say(z.klopot.powod).split(/(?<=\.) /)
  const {stacja} = z.klopot
  // Magazyn ani nowy kurs nic tu nie pomogą: wystarczy kliknąć w panelu przystanku, o ile stoi w okolicy
  const guzik =
    stacja !== undefined && world.stations.has(stacja)
      ? {guzik: {napis: tr('Otwórz przystanek'), ikona: 'stacja', run: () => openPanel({kind: 'stacja', id: stacja})}}
      : undefined
  return rada.length ? {...k, rada: rada.join(' '), ...guzik} : k
}
function opisKlopotu(z: StanZakladu): Klopot | null {
  const {klopot} = z
  if (!klopot) return null
  switch (klopot.rodzaj) {
    case 'brak-surowca': {
      const g = klopot.goods
      const tekst = g ? brakuje(g) : tr('Brakuje surowca')
      if (g && NIE_Z_HURTOWNI.has(g))
        return {
          tekst,
          rada: tr('Tego nikt nie przywiezie na zamówienie: dowieź to własnym kursem.'),
          guzik: {napis: tr('Skąd to wziąć'), ikona: 'zloze', run: () => openPanel({kind: 'budynki', grupa: 'morze'})}
        }
      const obok = g && magazynObok(z, g)
      return obok
        ? {
            tekst,
            rada: tr('Zamów do magazynu obok. Do zakładu doniosą tragarze albo dowiezie taśma.'),
            guzik: {napis: tr('Zamów'), ikona: 'towary', run: () => pokazSurowce('magazyny', {do: obok.id, goods: g})}
          }
        : {
            tekst,
            rada: tr('Przywieź koleją albo postaw obok magazyn i zamów.'),
            guzik: {napis: tr('Postaw magazyn'), ikona: 'towary', run: () => openPanel({kind: 'budynki', grupa: 'magazyn'})}
          }
    }
    case 'pelno':
      return {
        tekst: tr('Plac jest pełny'),
        rada: tr('Postaw obok magazyn albo puść stąd pociąg z wagonami.'),
        guzik: {napis: tr('Postaw magazyn'), ikona: 'towary', run: () => openPanel({kind: 'budynki', grupa: 'magazyn'})}
      }
    case 'brak-ludzi':
      return {
        tekst: tr('Brakuje rąk do pracy'),
        rada: tr('Dowieź ludzi albo postaw w pobliżu domy.'),
        guzik: {napis: tr('Postaw domy'), ikona: 'dom', run: () => openPanel({kind: 'budynki', grupa: 'dom'})}
      }
    case 'bez-przystanku': {
      const g = klopot.goods
      const k = {
        tekst: g && buildingType(z.type).needs?.includes(g) ? brakuje(g) : tr('Nie ma jak stąd wywieźć'),
        rada: tr('Postaw najdalej {n} pól stąd przystanek z rampą albo magazyn i podłącz go.', {n: PROMIEN_TRAGARZA})
      }
      const pola = polaMiejsca(z.id)
      // Dalekiego zakładu stąd nie widać, ale jego panel i tak powie, czego brakuje
      if (pola.length && !wPromieniu(pola, z.id, buildingType(z.type).naMorzu).length)
        return {...k, guzik: {napis: tr('Postaw rampę'), ikona: 'stacja', run: () => openPanel({kind: 'przystanki', layer: 'rail'})}}
      // W panelu tego zakładu przycisk otwierałby to, co już widać: „Transport” stoi zaraz pod spodem
      return ui.panel?.kind === 'budynek' && ui.panel.id === z.id
        ? k
        : {...k, guzik: {napis: tr('Podłącz'), ikona: 'tragarz', run: () => openPanel({kind: 'budynek', id: z.id})}}
    }
  }
}

/** Gdzie to stoi: miejscowość i odległość ode mnie */
export const gdzieStoi = (p: {x: number; y: number; nazwa: string}): string => {
  const far = doMnie(p)
  return far < 2 ? p.nazwa : `${p.nazwa}, ${odleglosc(far)}`
}

export const postepDostawy = (d: {wyjazd: number; przyjazd: number}, at = serverNow()): number =>
  Math.min(1, Math.max(0, (at - d.wyjazd) / Math.max(1, d.przyjazd - d.wyjazd)))
