import {reactive} from 'vue'
import {canUse, COW_COST, type Tool, TOOL_LEVEL} from '../../shared/balance.ts'
import {buildingType} from '../../shared/catalog/buildings.ts'
import {pierwszy, STOPS} from '../../shared/catalog/przystanki.ts'
import {ozdobaType} from '../../shared/catalog/ozdoby.ts'
import {bridgeType} from '../../shared/catalog/mosty.ts'
import {wiaduktType} from '../../shared/catalog/wiadukty.ts'
import {GOODS} from '../../shared/catalog/types.ts'
import {roadType} from '../../shared/drogi.ts'
import {przekroj} from '../../shared/pasy.ts'
import type {Layer} from '../../shared/rail.ts'
import {typWezla} from '../../shared/wezly.ts'
import {tr} from '../../shared/i18n/tlumacz.ts'
import {zajezdnia} from '../../shared/zajezdnie.ts'
import {odkryte} from '../odkrywanie.ts'
import {type BuildTool, openPanel, type Panel, toast, torowisko, ui, useTool} from '../state.ts'
import {cenaBudynku} from './budynki.ts'

/** Szuflady na półce. Kolejność tutaj to kolejność na ekranie. */
export type Grupa = 'kolej' | 'drogi' | 'miasto'
export const GRUPY: Readonly<Record<Grupa, {nazwa: string; ikona: string}>> = {
  kolej: {nazwa: tr('Kolej', undefined, 'półka'), ikona: 'tory'},
  drogi: {nazwa: tr('Drogi', undefined, 'półka'), ikona: 'droga'},
  miasto: {nazwa: tr('Miasto', undefined, 'półka'), ikona: 'budynki'}
}

/** Narzędzie z paska: albo trafia do ręki, albo otwiera panel */
export interface Narzedzie {
  id: string
  nazwa: string
  ikona: string
  /** Szuflada, w której leży na pełnej półce; bez niej stoi zawsze na wierzchu */
  grupa?: Grupa
  klawisz?: string
  blokada?: Tool
  reka?: BuildTool
  panel?: Panel
}

/** Pierwsze dziewięć odpowiada klawiszom z game.ts (BELT). Kontekst półka jest dla nazw, które po angielsku wyszłyby poza przycisk. */
export const NARZEDZIA: readonly Narzedzie[] = [
  {id: 'tory', nazwa: tr('Tory'), ikona: 'tory', grupa: 'kolej', klawisz: '1', reka: {kind: 'tor', layer: 'rail'}},
  {id: 'stacja', nazwa: tr('Przystanek'), ikona: 'stacja', grupa: 'kolej', klawisz: '2', reka: {kind: 'stacja', layer: 'rail'}},
  {id: 'budynki', nazwa: tr('Budynki'), ikona: 'budynki', grupa: 'miasto', klawisz: '3', panel: {kind: 'budynki'}},
  {id: 'dzialka', nazwa: tr('Ziemia'), ikona: 'granica', grupa: 'miasto', klawisz: '0', reka: {kind: 'dzialka'}},
  {id: 'droga', nazwa: tr('Droga'), ikona: 'droga', grupa: 'drogi', klawisz: '4', panel: {kind: 'drogi'}},
  {id: 'most', nazwa: tr('Most'), ikona: 'most', grupa: 'drogi', klawisz: '5', panel: {kind: 'mosty'}},
  {id: 'ozdoby', nazwa: tr('Drobiazgi'), ikona: 'latarnia', grupa: 'miasto', panel: {kind: 'ozdoby'}},
  {id: 'semafor', nazwa: tr('Semafor'), ikona: 'semafor', grupa: 'kolej', reka: {kind: 'semafor'}},
  {id: 'znak', nazwa: tr('Kierunek', undefined, 'półka'), ikona: 'znak', grupa: 'kolej', reka: {kind: 'semafor', strzalka: true}},
  {id: 'mijanka', nazwa: tr('Mijanka', undefined, 'półka'), ikona: 'mijanka', grupa: 'kolej', reka: {kind: 'mijanka'}},
  {
    id: 'tramwaj',
    nazwa: tr('Tramwaj'),
    ikona: 'tramwaj',
    grupa: 'drogi',
    klawisz: '6',
    blokada: 'tramwaj',
    reka: {kind: 'tor', layer: 'tram'}
  },
  {id: 'autobus', nazwa: tr('Autobus'), ikona: 'autobus', grupa: 'drogi', klawisz: '7', reka: {kind: 'stacja', layer: 'bus'}},
  {id: 'tasma', nazwa: tr('Taśma', undefined, 'półka'), ikona: 'tasma', grupa: 'drogi', reka: {kind: 'tasma'}},
  {id: 'prom', nazwa: tr('Prom', undefined, 'półka'), ikona: 'prom', grupa: 'drogi', reka: {kind: 'stacja', layer: 'woda'}},
  {
    id: 'trakcja',
    nazwa: tr('Trakcja', undefined, 'półka'),
    ikona: 'trakcja',
    grupa: 'kolej',
    klawisz: '8',
    blokada: 'trakcja',
    reka: {kind: 'trakcja'}
  },
  {id: 'burz', nazwa: tr('Burzenie'), ikona: 'burz', klawisz: '9', reka: {kind: 'burz'}},
  {id: 'krowa', nazwa: tr('Krowa'), ikona: 'krowa', grupa: 'kolej', reka: {kind: 'krowa'}},
  {id: 'pociagi', nazwa: tr('Pojazdy'), ikona: 'pojazdy', panel: {kind: 'pociagi'}},
  {id: 'surowce', nazwa: tr('Surowce'), ikona: 'towary', klawisz: 'I', panel: {kind: 'surowce'}},
  {id: 'mapa', nazwa: tr('Mapa'), ikona: 'mapa', klawisz: 'M', panel: {kind: 'mapa'}}
]

/** Półka rośnie razem z graczem: na początku stoją na niej trzy rzeczy */
export const polka = (): readonly Narzedzie[] => NARZEDZIA.filter(n => odkryte(n.id, ui.me))

/** Tyle narzędzi stoi luzem. Cała nauka mieści się poniżej, więc samouczek pokazuje palcem samo narzędzie, a nie szufladę. */
export const LUZEM = 9

export interface Szuflada {
  id: Grupa
  nazwa: string
  ikona: string
  w: readonly Narzedzie[]
}

/** Która szuflada jest wysunięta. Pamięta się przez całą grę, bo kto buduje tory, ten zwykle buduje je dalej. */
export const szuflady = reactive({otwarta: null as Grupa | null})

export const wSzufladach = (lista: readonly Narzedzie[]): boolean => lista.length > LUZEM

/** Pełna półka: najpierw szuflady, potem to, co zawsze ma być pod ręką. Szuflada z jedną rzeczą to po prostu ta rzecz. */
export function ulozPolke(lista: readonly Narzedzie[]): readonly (Narzedzie | Szuflada)[] {
  if (!wSzufladach(lista)) return lista
  const pelne = (Object.keys(GRUPY) as Grupa[]).flatMap((id): (Narzedzie | Szuflada)[] => {
    const w = lista.filter(n => n.grupa === id)
    return w.length > 1 ? [{id, ...GRUPY[id], w}] : w
  })
  return [...pelne, ...lista.filter(n => !n.grupa)]
}

/** Poziom, który odblokuje narzędzie, albo null, gdy już wolno */
export const zamkniete = (n: Narzedzie): number | null =>
  n.blokada && !canUse(n.blokada, ui.me?.level ?? 1) ? TOOL_LEVEL[n.blokada] : null

/** Przystanek na ulicy, druty i zajezdnie: wszystko to siedzi pod przyciskiem autobusu */
export const doAutobusow = (t: BuildTool): boolean =>
  t.kind === 'siec' ||
  (t.kind === 'stacja' && t.layer === 'bus') ||
  (t.kind === 'budynek' && (zajezdnia(t.type)?.klasy.includes('autobus') ?? false))

/** Który przycisk paska świeci się dla tego, co jest w ręku albo na ekranie */
export function wybrane(): string | null {
  const t = ui.tool
  if (!t) return ui.panel ? (NARZEDZIA.find(n => n.panel?.kind === ui.panel!.kind)?.id ?? null) : null
  if (doAutobusow(t)) return 'autobus'
  if (t.kind === 'stacja' && t.layer === 'woda') return 'prom'
  if (t.kind === 'budynek') return 'budynki'
  if (t.kind === 'ozdoba') return 'ozdoby'
  if (t.kind === 'wezel' || t.kind === 'myto') return 'droga'
  if (t.kind === 'semafor' && t.strzalka) return 'znak'
  if (t.kind === 'wiadukt') return 'most'
  if ((t.kind === 'tor' || t.kind === 'stacja') && t.layer === 'tram') return 'tramwaj'
  return t.kind === 'tor' ? 'tory' : t.kind
}

export function wez(n: Narzedzie): void {
  const poziom = zamkniete(n)
  if (poziom) {
    toast(tr('Od poziomu {n}', {n: poziom}))
    return
  }
  if (wybrane() === n.id) {
    if (ui.tool) useTool(null)
    else openPanel(null)
  } else if (n.reka) {
    useTool({...n.reka})
  } else if (n.panel) {
    openPanel({...n.panel} as Panel)
  }
}

export interface Opis {
  nazwa: string
  ikona: string
  /** Co zrobić teraz, jednym zdaniem */
  krok: string
  /** Cena znana, zanim gracz cokolwiek wskaże */
  cena?: number
}

const IKONA_LINII: Record<Layer, string> = {rail: 'stacja', tram: 'tramwaj', bus: 'autobus', woda: 'prom'}

/** Trasa ma początek i koniec, więc druga podpowiedź pojawia się po pierwszym kliknięciu */
const linia = (poczatek: string, koniec: string): string => (ui.plan?.started ? koniec : poczatek)

/** Co mam w ręku i co z tym zrobić */
export function opisNarzedzia(t: BuildTool): Opis {
  switch (t.kind) {
    case 'tor':
      return t.layer === 'tram'
        ? {
            nazwa:
              torowisko.gotowe === 'petla'
                ? tr('Pętla tramwajowa')
                : torowisko.gotowe === 'zajezdnia'
                  ? tr('Zajezdnia tramwajowa')
                  : tr('Tory tramwajowe'),
            ikona: 'tramwaj',
            krok:
              torowisko.gotowe === 'petla'
                ? tr('Wskaż ślepy koniec toru. Tramwaj zawróci tu bez przesiadki motorniczego.')
                : torowisko.gotowe === 'zajezdnia'
                  ? tr('Wskaż ślepy koniec toru. Trzy tory pod dachem i tańsi motorniczowie w okolicy.')
                  : linia(
                      tr('Wskaż początek na ulicy albo w polu'),
                      torowisko.obok
                        ? tr('Prowadź wzdłuż ulicy. Własne torowisko omija korki.')
                        : tr('Prowadź ulicą, tory same trzymają się jezdni')
                    )
          }
        : {nazwa: tr('Tory'), ikona: 'tory', krok: linia(tr('Wskaż początek torów'), tr('Wskaż koniec torów'))}
    case 'stacja': {
      const kind = STOPS.get(t.type ?? '') ?? pierwszy(t.layer)
      const krok =
        t.layer === 'bus'
          ? tr('Wskaż miejsce przy ulicy blisko domów. Autobus stanie po obu stronach.')
          : t.layer === 'woda'
            ? kind.auta
              ? tr('Wskaż brzeg blisko domów i doprowadź drogę pod samą rampę.')
              : tr('Wskaż brzeg blisko domów. Pomost wejdzie w wodę sam.')
            : kind.uklad
              ? tr('Wskaż prosty tor albo puste pole. Drugi tor położy się sam.')
              : kind.long > 3
                ? tr('Wskaż prosty tor albo puste pole. Peron zajmie {n} {n|pole|pola|pól}.', {n: kind.long})
                : t.layer === 'tram'
                  ? tr('Wskaż miejsce blisko domów, choćby na ulicy. Trzy pola toru są w zestawie.')
                  : tr('Wskaż miejsce blisko domów. Trzy pola toru są w zestawie.')
      const nazwa = kind.dawny && t.layer === 'tram' ? tr('Przystanek tramwajowy') : tr(kind.name)
      return {nazwa, ikona: IKONA_LINII[t.layer], krok, cena: kind.price}
    }
    case 'trakcja':
      return {nazwa: tr('Trakcja'), ikona: 'trakcja', krok: linia(tr('Wskaż początek drutu nad torem'), tr('Wskaż koniec drutu nad torem'))}
    case 'siec':
      return {
        nazwa: tr('Sieć trolejbusowa'),
        ikona: 'siec',
        krok: linia(tr('Wskaż ulicę, nad którą zaczną się druty'), tr('Prowadź ulicą aż do ostatniego przystanku'))
      }
    case 'tasma':
      return {
        nazwa: tr('Taśma'),
        ikona: 'tasma',
        krok:
          t.z === undefined
            ? linia(tr('Wskaż budynek, z którego ma wyjeżdżać towar'), tr('Wskaż budynek, do którego ma dojechać'))
            : tr('Wskaż budynek, do którego ma dojechać')
      }
    case 'droga':
      if (roadType(t.road).foot)
        return {
          nazwa: tr(roadType(t.road).name),
          ikona: 'droga',
          krok: linia(tr('Wskaż początek chodnika'), tr('Wskaż koniec chodnika'))
        }
      return {
        nazwa: tr((t.przekroj ? przekroj(t.przekroj) : undefined)?.name ?? roadType(t.road).name),
        ikona: 'droga',
        krok: linia(tr('Wskaż początek drogi'), tr('Wskaż koniec drogi'))
      }
    case 'wezel': {
      const w = typWezla(t.type)!
      const krok =
        w.grupa === 'estakada'
          ? linia(tr('Wskaż, gdzie zacznie się najazd'), tr('Wskaż, gdzie skończy się zjazd'))
          : w.grupa === 'rondo'
            ? tr('Wskaż skrzyżowanie albo puste pole')
            : tr('Wskaż środek. Drogi obok podłączą się same.')
      return {nazwa: tr(w.name), ikona: 'droga', krok}
    }
    case 'myto':
      return {nazwa: tr('Bramki'), ikona: 'bramki', krok: tr('Wskaż prosty kawałek swojej autostrady albo ekspresówki')}
    case 'most':
      return {
        nazwa: tr(bridgeType(t.type).name),
        ikona: 'most',
        krok: t.span ? tr('Tutaj albo wskaż inną wodę') : tr('Wskaż wodę albo przeciągnij od brzegu do brzegu')
      }
    case 'wiadukt':
      return {
        nazwa: tr(wiaduktType(t.type).name),
        ikona: 'most',
        krok: ui.plan?.started ? tr('Puść tam, gdzie ma się skończyć druga rampa') : tr('Wskaż tor, drogę albo wodę, nad którą ma stanąć')
      }
    case 'dzialka':
      return {nazwa: tr('Kupno ziemi'), ikona: 'granica', krok: tr('Wskaż działkę. Przy rynku drożej, za to do ludzi bliżej.')}
    case 'semafor':
      if (t.strzalka)
        return {
          nazwa: tr('Znak kierunku'),
          ikona: 'znak',
          krok: tr('Wskaż tor między zwrotnicami. Pociągi z maszynistą pojadą nim tylko w stronę strzałki.')
        }
      return {nazwa: tr('Semafor'), ikona: 'semafor', krok: tr('Wskaż tor. Patrzą na niego pociągi jadące zgodnie ze strzałką.')}
    case 'mijanka':
      return {nazwa: tr('Mijanka'), ikona: 'mijanka', krok: tr('Wskaż prosty kawałek toru. Pociągi miną się tu same.')}
    case 'burz':
      return {
        nazwa: tr('Burzenie'),
        ikona: 'burz',
        krok: linia(tr('Wskaż, co ma zniknąć. Połowa ceny wraca.'), tr('Wskaż koniec albo kliknij to samo pole jeszcze raz'))
      }
    case 'krowa':
      return {nazwa: tr('Krowa'), ikona: 'krowa', krok: tr('Wskaż tor, na którym stanie'), cena: COW_COST}

    case 'ozdoba': {
      const o = ozdobaType(t.type)
      return {
        nazwa: tr(o.name),
        ikona: 'budynki',
        krok: t.baner
          ? tr('Wskaż miejsce na swojej działce albo na poboczu przy niej.')
          : o.ciag
            ? tr('Wskaż początek, a potem koniec. Można też przeciągnąć.')
            : o.nad
              ? tr(o.nad === 'tor' ? 'Wskaż prosty tor przy swojej działce' : 'Wskaż prostą ulicę przy swojej działce')
              : tr('Wskaż miejsce'),
        cena: o.price
      }
    }
    case 'budynek': {
      const b = buildingType(t.type)
      const krok = zajezdnia(t.type)?.stanowiska.length
        ? tr('Postaw ją przy samej ulicy, placem do jezdni.')
        : b.deposit
          ? tr('Wskaż złoże: {co}', {co: tr(GOODS[b.deposit].name).toLowerCase()})
          : b.naMorzu
            ? tr('Wskaż miejsce na pełnym morzu, z dala od brzegu.')
            : b.nearWater
              ? tr('Wskaż miejsce nad wodą. Ziemia dolicza się sama.')
              : b.onWater
                ? tr('Pierwszym polem dotknij brzegu, resztą wejdź w wodę.')
                : tr('Wskaż miejsce. Ziemia dolicza się sama.')
      return {nazwa: tr(b.name), ikona: 'budynki', krok, cena: cenaBudynku(b)}
    }
  }
}
