import {reactive, watch} from 'vue'
import {krokTeraz} from '../../shared/misje.ts'
import {buildingType} from '../../shared/catalog/buildings.ts'
import {coPrzecina} from '../../shared/przejazdy.ts'
import {typWezla} from '../../shared/wezly.ts'
import {trwajace} from '../misje.ts'
import {party} from '../party.ts'
import {profile} from '../profile.ts'
import {type Panel, torowisko, tory, ui} from '../state.ts'
import {world} from '../world.ts'
import {wybrane} from './narzedzia.ts'
import {czekaTu} from './nowosci.ts'
import {OBJASNIENIA, type Objasnienie} from './objasnienia.ts'

/** Co jest teraz w ręku, od najdokładniejszego: rondo jest też drogą, a zajezdnia tramwajem */
function wRece(): string[] {
  const t = ui.tool
  if (!t) return []
  const out = [`narzedzie:${wybrane()}`]
  if (t.kind === 'tor' && t.layer === 'rail' && tory.para) out.unshift('narzedzie:dwa-tory')
  if (t.kind === 'wiadukt' || ui.plan?.nad) out.unshift('narzedzie:wiadukt')
  if (ui.plan?.error) out.unshift(`blad:${ui.plan.error}`)
  if (t.kind === 'tor' && t.layer === 'tram' && torowisko.gotowe) out.unshift(`narzedzie:${torowisko.gotowe}`)
  if (t.kind === 'siec') out.unshift('narzedzie:siec')
  if (t.kind === 'wezel') out.unshift(`narzedzie:${typWezla(t.type)?.grupa}`)
  if (t.kind === 'budynek') {
    const {deposit, materials} = buildingType(t.type)
    out.unshift(
      `narzedzie:budynek:${t.type}`,
      ...(deposit ? ['narzedzie:zloze'] : []),
      ...(Object.keys(materials ?? {}).length ? ['narzedzie:materialy'] : [])
    )
  }
  return out
}

/** Rzeczy, które dzieją się bez narzędzia i bez panelu */
const naZewnatrz = (): string[] => [
  ...(party.rod ? ['wedka'] : []),
  ...trwajace().flatMap(m => {
    const k = krokTeraz(m)
    return k?.warunek === 'razem' && k.co === 'gest' ? ['misja:gest-razem'] : []
  })
]

export const tematDla = (miejsca: readonly string[]): Objasnienie | null => {
  for (const gdzie of miejsca) {
    const o = OBJASNIENIA.find(one => (one.gdzie as readonly string[]).includes(gdzie))
    if (o) return o
  }
  return null
}

export const tematNarzedzia = (): Objasnienie | null => tematDla(wRece())
/** Przejazd tramwaju to ten sam panel co kolejowy, ale nikt tam nie utyka, więc objaśnienie jest inne */
const miejscePanelu = (p: Panel): string =>
  p.kind === 'przejazd' && coPrzecina(world, p.x, p.y)?.layer === 'tram' ? 'panel:przejazd-tramwaju' : `panel:${p.kind}`
export const tematPanelu = (): Objasnienie | null => (ui.panel ? tematDla([miejscePanelu(ui.panel)]) : null)
export const tematObok = (): Objasnienie | null => (ui.panel || ui.tool ? null : tematDla(naZewnatrz()))

/** Jedna otwarta karta naraz */
export const jak = reactive({otwarte: null as string | null})

export function przelacz(o: Objasnienie): void {
  jak.otwarte = jak.otwarte === o.id ? null : o.id
  if (!profile.wiem.includes(o.id)) profile.wiem.push(o.id)
}

/** Pierwszy raz karta otwiera się sama. Nowość ma pierwszeństwo, bo dwóch kart naraz nikt by nie przeczytał. */
export function pilnujJak(): void {
  watch(
    () => tematPanelu() ?? tematNarzedzia() ?? tematObok(),
    o => {
      if (jak.otwarte !== o?.id) jak.otwarte = null
      if (!o?.samo || ui.drive || profile.wiem.includes(o.id) || !o.samo()) return
      if (czekaTu([ui.panel ? `panel:${ui.panel.kind}` : `przycisk:${wybrane()}`]).length) return
      przelacz(o)
    },
    {immediate: true}
  )
  // Pierwsze kliknięcie na mapie mówi, że już wiadomo, o co chodzi
  watch(
    () => ui.plan?.started,
    zaczete => {
      if (zaczete) jak.otwarte = null
    }
  )
}
