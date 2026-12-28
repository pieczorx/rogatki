import {Mesh, type Sprite} from 'three'
import {buildingType} from '../../shared/catalog/buildings.ts'
import type {Point} from '../../shared/geo.ts'
import {tr} from '../../shared/i18n/tlumacz.ts'
import {carsAt, farFrom, isSalon} from '../../shared/jazda.ts'
import type {BuildingInfo, PlaceInfo} from '../../shared/protocol.ts'
import {SERVICES} from '../../shared/serwis.ts'
import {audio} from '../audio/audio.ts'
import {Shape, WORLD} from '../render/kit.ts'
import {label, setLabel, sizeLabel} from '../render/labels.ts'
import {acted, openPanel, type Panel, type Prompt, toast, ui, wheel} from '../state.ts'
import {sprawy} from '../misje.ts'
import {DROGOWSKAZ, drogowskaz} from '../ui/drogowskaz.ts'
import {mojeMiejsce} from '../ui/pamiec.ts'
import {world} from '../world.ts'
import type {NowaCecha} from './cecha.ts'

/** Tak blisko ściany pojawia się zaproszenie; auto staje dalej, bo ma maskę */
const DRZWI = {pieszo: 2.4, autem: 3.4}
/** Dalej świat się nie rysuje i znacznik wisiałby w pustce */
const WIDAC = 80
const TURKUS = '#1c8f96'
const TURKUS_J = '#46c8c6'

/** Ostrzem w +X, leży przy nogach. Żółte prowadzą do zleceń, więc ta jest turkusowa. */
function strzalka(): Shape {
  return new Shape().look({season: 'czysty', neon: 0.5}).prism(
    [
      [0.42, 0],
      [-0.14, -0.26],
      [-0.03, 0],
      [-0.14, 0.26]
    ],
    0,
    0.07,
    TURKUS,
    {top: TURKUS_J, bottom: true}
  )
}

/** Wielki palec z nieba: tu */
function znacznik(): Shape {
  const s = new Shape().look({season: 'czysty', neon: 0.5})
  s.cylinder(0, 0, 0, 0.02, 0.42, TURKUS_J, {sides: 6, r2: 0.4, top: TURKUS_J})
  return s.cylinder(0, 0.42, 0, 0.17, 0.4, TURKUS, {sides: 6, top: TURKUS_J})
}

const jest = (type: string): boolean => isSalon(buildingType(type)) || Object.hasOwn(SERVICES, type)

/** Drzwi salonów i warsztatów oraz strzałka, która prowadzi do najbliższego */
export const salony: NowaCecha = ({scene, self}) => {
  const arrow = new Mesh(strzalka().build(), WORLD)
  const mark = new Mesh(znacznik().build(), WORLD)
  let sign: Sprite | null = null
  arrow.visible = mark.visible = false
  scene.add(arrow, mark)
  acted(a => {
    if (a.t === 'serwis') audio.play('kasa', {volume: 0.8})
    else if (a.t === 'probna') audio.play('dzwonek-sklepu', {volume: 0.7})
  })

  const panelOf = (b: BuildingInfo): Panel => ({kind: Object.hasOwn(SERVICES, b.type) ? 'serwis' : 'salon', id: b.id})
  const reach = (): number => (ui.me?.auto == null ? DRZWI.pieszo : DRZWI.autem)
  const far = (b: BuildingInfo, p: Point): number => farFrom(buildingType(b.type), b, p.x, p.y)

  function near(): BuildingInfo | null {
    let best: BuildingInfo | null = null
    let least = reach()
    for (const b of world.buildings.values()) {
      if (Math.abs(b.x - self.x) > 12 || Math.abs(b.y - self.y) > 12 || !jest(b.type)) continue
      const d = far(b, self)
      if (d > least) continue
      least = d
      best = b
    }
    return best
  }

  function lead(cel: PlaceInfo, now: number, grow: number): void {
    const {x: px, y: py} = mojeMiejsce()
    const {size, name} = buildingType(cel.type)
    const ile = Math.hypot(cel.x - px, cel.y - py)
    if (ile < size / 2 + DRZWI.pieszo) {
      drogowskaz.cel = null
      audio.play('ui-klik')
      toast(tr('Na miejscu: {co}', {co: tr(name)}), 'dobrze')
      return
    }
    if (ile < WIDAC) {
      const k = Math.max(1, grow, ile / 18)
      const h = world.ground(cel.x, cel.y) + 1.25 + size * 0.2
      mark.visible = true
      mark.position.set(cel.x, h + Math.sin(now / 260) * 0.12 * k, cel.y)
      mark.rotation.y = now / 900
      mark.scale.setScalar(k)
      sign ??= label(tr(name), 'oferta')
      if (!sign.parent) scene.add(sign)
      setLabel(sign, tr(name), 'oferta')
      sizeLabel(sign, Math.max(1, grow))
      sign.position.set(cel.x, h + 1.15 * k, cel.y)
    }
    if (ui.me?.riding != null || sprawy.cel !== DROGOWSKAZ) return
    const kat = Math.atan2(cel.y - py, cel.x - px)
    // Z oczu ziemię pod nogami widać dopiero kawałek dalej, a wokół auta trzeba objechać maskę
    const r = (ui.view === 'oczy' || ui.me?.auto != null ? 2.6 : 1.7) + Math.sin(now / 200) * 0.07
    const [ax, ay] = [px + Math.cos(kat) * r, py + Math.sin(kat) * r]
    arrow.visible = true
    arrow.position.set(ax, Math.max(-0.1, world.ground(ax, ay)) + 0.17, ay)
    arrow.rotation.y = -kat
  }

  return {
    offers() {
      const {me} = ui
      if (!me || me.riding !== null || me.trial || ui.tool || (me.auto !== null && (wheel.auto?.speed ?? 0) > 0.4)) return []
      const b = near()
      if (!b) return []
      const service = Object.hasOwn(SERVICES, b.type) ? SERVICES[b.type]! : null
      const text = service ? tr(service.name) : carsAt(b.type).length ? tr('Kup auto') : tr('Kup pojazd')
      const icon = service ? (service.paints ? 'farba' : 'narzedzia') : carsAt(b.type).length ? 'auto' : 'hulajnoga'
      return [{id: `kram-salon${b.id}`, icon, text, run: () => openPanel(panelOf(b))}] satisfies Prompt[]
    },

    update(f) {
      const {cel} = drogowskaz
      arrow.visible = mark.visible = false
      if (cel && ui.me) lead(cel, f.now, f.grow)
      if (sign) sign.visible = mark.visible
    },

    /** Kliknięcie w salon, przy którym się stoi, działa jak podpowiedź */
    select(at) {
      if (ui.me?.riding != null || ui.me?.trial) return false
      for (const b of world.buildings.values()) {
        if (!jest(b.type) || far(b, at) > 0 || far(b, self) > reach()) continue
        openPanel(panelOf(b))
        return true
      }
      return false
    }
  }
}
