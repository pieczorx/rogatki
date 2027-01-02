import type {Gdzie, Nowosc} from '../../shared/nowosci/index.ts'
import {distance} from '../../shared/geo.ts'
import {plotAt} from '../../shared/ziemia.ts'
import {openPanel, type Panel, ui} from '../state.ts'
import {world} from '../world.ts'
import {polka, wez, wybrane, zamkniete} from './narzedzia.ts'
import {obejrzane, obok, pokazywana} from './nowosci.ts'
import {mojePociagi} from './pamiec.ts'
import {skroty, uzyj} from './skroty.ts'

/** Panele, które otwierają się z każdego miejsca, bo nie mówią o jednej wskazanej rzeczy */
const WSZEDZIE = [
  'pociagi',
  'budynki',
  'mapa',
  'taxi',
  'surowce',
  'sklepy',
  'postac',
  'ranking',
  'cele',
  'poziom',
  'ustawienia',
  'zlecenia',
  'album',
  'sekrety',
  'garaz',
  'kalendarz',
  'auta',
  'telefon',
  'plecak',
  'kompas',
  'ozdoby',
  'statki',
  'misje',
  'konto',
  'reklamy',
  'prywatnosc',
  'drogi',
  'mosty',
  'przystanki',
  'bilet'
] as const satisfies readonly Panel['kind'][]
const wszedzie: ReadonlySet<string> = new Set(WSZEDZIE)

function najblizszy<T extends {x: number; y: number}>(rzeczy: Iterable<T>, pasuje: (rzecz: T) => boolean): T | null {
  const {x, y} = ui.me!
  let best: T | null = null
  for (const r of rzeczy) if (pasuje(r) && (!best || distance(r.x, r.y, x, y) < distance(best.x, best.y, x, y))) best = r
  return best
}

/** Panel jednej rzeczy otwiera się na najbliższej własnej; null, gdy nic takiego nie ma w okolicy */
function panelRzeczy(kind: string): Panel | null {
  const moja = <T extends {owner: number | null}>(r: T): boolean => r.owner === ui.me!.id
  switch (kind) {
    case 'stacja': {
      const s = najblizszy(world.stations.values(), moja)
      return s && {kind, id: s.id}
    }
    case 'sklep': {
      const s = najblizszy(world.stations.values(), one => moja(one) && one.layer === 'rail')
      return s && {kind, station: s.id}
    }
    case 'miasto': {
      const m = najblizszy(world.towns.values(), () => true)
      return m && {kind, id: m.id}
    }
    case 'budynek': {
      const b = najblizszy(world.buildings.values(), moja)
      return b && {kind, id: b.id}
    }
    case 'przejazd': {
      const p = najblizszy(world.crossings.values(), moja)
      return p && {kind, x: p.x, y: p.y}
    }
    case 'dzialka':
      return {kind, plot: plotAt(Math.floor(ui.me!.x), Math.floor(ui.me!.y))}
    default:
      return null
  }
}

/** Pierwszy własny pojazd, a gdy stoi za daleko, żeby go było widać, wie o nim serwer. Bez pojazdu zostaje lista. */
async function pokazPociag(): Promise<void> {
  const t = [...world.trains.values()].find(one => one.owner === ui.me!.id) ?? (await mojePociagi())?.find(one => !one.garaz)
  openPanel(t ? {kind: 'pociag', id: t.id} : {kind: 'pociagi'})
}

function otworz(g: Gdzie): (() => void) | null {
  if ('przycisk' in g) {
    const n = polka().find(one => one.id === g.przycisk)
    if (n) return zamkniete(n) ? null : () => wybrane() !== n.id && wez(n)
    const s = skroty().find(one => one.id === g.przycisk)
    return s ? () => uzyj(s) : null
  }
  if ('rzecz' in g) return g.rzecz.startsWith('budynek:') ? () => openPanel({kind: 'budynki'}) : null
  if (g.panel === 'pociag') return () => void pokazPociag()
  const panel = wszedzie.has(g.panel) ? ({kind: g.panel} as Panel) : panelRzeczy(g.panel)
  return panel && (() => openPanel(panel))
}

/** Otwiera pierwsze miejsce, w którym nowość da się teraz zobaczyć. Null, gdy trzeba do niej dojść w świecie. */
export function pokazNowosc(n: Nowosc): (() => void) | null {
  for (const g of n.gdzie) {
    const idz = otworz(g)
    if (idz)
      return () => {
        pokazywana.value = n
        idz()
        // Przycisk bez panelu, na przykład gesty, nie ma gdzie pokazać karty
        if (!ui.panel && !ui.tool) {
          pokazywana.value = null
          obok.value = n
          obejrzane([n.id])
        }
      }
  }
  return null
}
