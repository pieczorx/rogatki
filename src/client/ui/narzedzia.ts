import {canUse, COW_COST, FOUND_COST, stationCost, type Tool, TOOL_LEVEL} from '../../shared/balance.ts'
import {buildingType} from '../../shared/catalog/buildings.ts'
import {bridgeType} from '../../shared/catalog/mosty.ts'
import {GOODS} from '../../shared/catalog/types.ts'
import {roadType} from '../../shared/drogi.ts'
import {type BuildTool, openPanel, type Panel, ui, useTool} from '../state.ts'

/** Narzędzie z paska: albo trafia do ręki, albo otwiera panel */
export interface Narzedzie {
  id: string
  nazwa: string
  ikona: string
  klawisz?: string
  blokada?: Tool
  reka?: BuildTool
  panel?: Panel
}

/** Pierwsze dziewięć odpowiada klawiszom z game.ts (BELT) */
export const NARZEDZIA: readonly Narzedzie[] = [
  {id: 'tory', nazwa: 'Tory', ikona: 'tory', klawisz: '1', reka: {kind: 'tor', layer: 'rail'}},
  {id: 'stacja', nazwa: 'Stacja', ikona: 'stacja', klawisz: '2', reka: {kind: 'stacja', layer: 'rail'}},
  {id: 'budynki', nazwa: 'Budynki', ikona: 'budynki', klawisz: '3', panel: {kind: 'budynki'}},
  {id: 'droga', nazwa: 'Droga', ikona: 'droga', klawisz: '4', panel: {kind: 'drogi'}},
  {id: 'most', nazwa: 'Most', ikona: 'most', panel: {kind: 'mosty'}},
  {id: 'dzialka', nazwa: 'Działka', ikona: 'granica', reka: {kind: 'dzialka'}},
  {id: 'semafor', nazwa: 'Semafor', ikona: 'semafor', reka: {kind: 'semafor'}},
  {id: 'mijanka', nazwa: 'Mijanka', ikona: 'mijanka', reka: {kind: 'mijanka'}},
  {id: 'miasto', nazwa: 'Miasto', ikona: 'miasto', klawisz: '5', blokada: 'miasto', reka: {kind: 'miasto'}},
  {id: 'tramwaj', nazwa: 'Tramwaj', ikona: 'tramwaj', klawisz: '6', blokada: 'tramwaj', reka: {kind: 'tor', layer: 'tram'}},
  {id: 'trakcja', nazwa: 'Trakcja', ikona: 'trakcja', klawisz: '8', blokada: 'trakcja', reka: {kind: 'trakcja'}},
  {id: 'burz', nazwa: 'Burzenie', ikona: 'burz', klawisz: '9', reka: {kind: 'burz'}},
  {id: 'krowa', nazwa: 'Krowa', ikona: 'krowa', reka: {kind: 'krowa'}},
  {id: 'pociagi', nazwa: 'Pociągi', ikona: 'pociagi', panel: {kind: 'pociagi'}},
  {id: 'mapa', nazwa: 'Mapa', ikona: 'mapa', klawisz: 'M', panel: {kind: 'mapa'}}
]

/** Poziom, który odblokuje narzędzie, albo null, gdy już wolno */
export const zamkniete = (n: Narzedzie): number | null =>
  n.blokada && !canUse(n.blokada, ui.me?.level ?? 1) ? TOOL_LEVEL[n.blokada] : null

/** Który przycisk paska świeci się dla tego, co jest w ręku albo na ekranie */
export function wybrane(): string | null {
  const t = ui.tool
  if (!t) return ui.panel ? (NARZEDZIA.find(n => n.panel?.kind === ui.panel!.kind)?.id ?? null) : null
  if (t.kind === 'budynek') return 'budynki'
  if (t.kind === 'dzialki') return 'miasto'
  if ((t.kind === 'tor' || t.kind === 'stacja') && t.layer === 'tram') return 'tramwaj'
  return t.kind === 'tor' ? 'tory' : t.kind
}

export function wez(n: Narzedzie): void {
  if (zamkniete(n)) return
  if (wybrane() === n.id && ui.tool?.kind !== 'dzialki') {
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

const linia = (co: string): string => (ui.plan?.started ? `Wskaż koniec ${co}` : `Wskaż początek ${co}`)

/** Co mam w ręku i co z tym zrobić */
export function opisNarzedzia(t: BuildTool): Opis {
  switch (t.kind) {
    case 'tor':
      return t.layer === 'tram'
        ? {nazwa: 'Tory tramwajowe', ikona: 'tramwaj', krok: linia('torów')}
        : {nazwa: 'Tory', ikona: 'tory', krok: linia('torów')}
    case 'stacja':
      return t.layer === 'tram'
        ? {nazwa: 'Przystanek tramwajowy', ikona: 'tramwaj', krok: 'Wskaż prosty tor blisko domów', cena: stationCost(1)}
        : {nazwa: 'Stacja', ikona: 'stacja', krok: 'Wskaż prosty tor blisko domów', cena: stationCost(1)}
    case 'trakcja':
      return {nazwa: 'Trakcja', ikona: 'trakcja', krok: linia('drutu nad torem')}
    case 'droga':
      return {nazwa: roadType(t.road).name, ikona: 'droga', krok: linia('drogi')}
    case 'most':
      return {nazwa: bridgeType(t.type).name, ikona: 'most', krok: t.span ? 'Tutaj albo wskaż inną wodę' : 'Wskaż wodę między brzegami'}
    case 'dzialka':
      return {nazwa: 'Kupno działki', ikona: 'granica', krok: 'Wskaż działkę'}
    case 'semafor':
      return {nazwa: 'Semafor', ikona: 'semafor', krok: 'Wskaż tor. Patrzą na niego pociągi jadące zgodnie ze strzałką.'}
    case 'mijanka':
      return {nazwa: 'Mijanka', ikona: 'mijanka', krok: 'Wskaż prosty kawałek toru. Pociągi miną się tu same.'}
    case 'burz':
      return {nazwa: 'Burzenie', ikona: 'burz', krok: 'Wskaż, co ma zniknąć. Połowa ceny wraca.'}
    case 'krowa':
      return {nazwa: 'Krowa', ikona: 'krowa', krok: 'Wskaż tor, na którym stanie', cena: COW_COST}
    case 'miasto':
      return {nazwa: 'Nowe miasto', ikona: 'miasto', krok: 'Wskaż miejsce na rynek, z dala od wsi', cena: FOUND_COST}
    case 'dzialki':
      return {nazwa: 'Granice miasta', ikona: 'granica', krok: 'Wskaż działkę tuż za granicą'}
    case 'budynek': {
      const b = buildingType(t.type)
      const krok = b.deposit
        ? `Wskaż złoże: ${GOODS[b.deposit].name.toLowerCase()}`
        : b.nearWater
          ? 'Wskaż miejsce w swoim mieście, nad wodą'
          : 'Wskaż miejsce w swoim mieście'
      return {nazwa: b.name, ikona: 'budynki', krok, cena: b.price ?? 0}
    }
  }
}
