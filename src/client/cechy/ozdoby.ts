import {Color, Ray, Vector3} from 'three'
import {ozdobaType} from '../../shared/catalog/ozdoby.ts'
import type {Point} from '../../shared/geo.ts'
import {tr} from '../../shared/i18n/tlumacz.ts'
import {onOwnLand} from '../../shared/ozdoby.ts'
import {blaskAt} from '../../shared/swiatlo.ts'
import {podglad} from '../plany/ozdoby.ts'
import {lamps} from '../render/lamps.ts'
import {ozdobaModel} from '../render/models/ozdoby/index.ts'
import {Ozdoby, type Postawiona} from '../render/ozdoby.ts'
import {openPanel, type Prompt, serverNow, ui} from '../state.ts'
import {world} from '../world.ts'
import type {NowaCecha} from './cecha.ts'

/** Tak blisko trzeba stanąć, żeby gra zaproponowała przestawienie lampki */
const NEAR = 1.1
/** Tyle obok rzeczy wolno kliknąć: palec jest grubszy od lampki */
const FINGER = matchMedia('(pointer: coarse)').matches ? 0.3 : 0.17

const ray = new Ray()
const toThing = new Vector3()

export const ozdoby: NowaCecha = ({scene, view, self}) => {
  const layer = new Ozdoby(scene)
  const mine = (s: Postawiona): boolean => s.o.owner === ui.me?.id || onOwnLand(world, ui.me?.id ?? -1, s.o.x, s.o.y)

  /** Własna rzecz albo dowolny baner na linii od oka do klikniętego miejsca: wysoką latarnię klika się w klosz, a nie w ziemię pod nią */
  const under = (at: Point): Postawiona | null => {
    const eye = view.stage.camera.position
    ray.origin.copy(eye)
    ray.direction.set(at.x, world.ground(at.x, at.y), at.y).sub(eye).normalize()
    let best: Postawiona | null = null
    let near = Infinity
    for (const s of layer.shown) {
      const reach = FINGER + Math.max(s.type.solid ?? 0, s.type.wide ?? 0)
      // Dalej niż kliknięty grunt o tyle, ile ma cień najwyższej latarni
      if (Math.hypot(s.poza.x - at.x, s.poza.z - at.y) > 3 + reach || !(mine(s) || s.o.image)) continue
      for (let k = 0; k <= 4; k++) {
        const off = ray.distanceToPoint(toThing.set(s.poza.x, s.poza.y + (s.tall * k) / 4, s.poza.z)) - reach
        if (off < 0 && off < near) {
          near = off
          best = s
        }
      }
    }
    return best
  }

  const preview = {x: 0, z: 0, y: 0, r: 0, color: '#ffffff', power: 0, live: new Color()}

  return {
    update(f) {
      layer.update(f)
      const p = ui.tool?.kind === 'ozdoba' ? podglad.now : null
      const light = p && ozdobaType(p.type).light
      if (!p || !light) return
      // Światło z ręki pokazuje, jak będzie, zanim ktokolwiek za to zapłaci
      const model = ozdobaModel(p.type)
      const b = model.bulbs[0]
      const [cos, sin] = [Math.cos(p.poza.turn), Math.sin(p.poza.turn)]
      const k = blaskAt(p.effect, serverNow() / 1000, 0, false)
      preview.live.set(p.color)
      if (k.hue !== null) preview.live.setHSL(k.hue, 1, 0.56)
      lamps.flash({
        ...preview,
        x: p.poza.x + (b ? b.x * cos + b.z * sin : 0),
        y: p.poza.y + (b?.y ?? 0.3),
        z: p.poza.z + (b ? -b.x * sin + b.z * cos : 0),
        r: light.r,
        power: light.power * k.k,
        halo: b?.halo ?? 0.5,
        ...(light.cone && {angle: Math.atan2(cos, sin), cone: light.cone})
      })
    },
    select(at) {
      const s = under(at)
      if (!s) return false
      openPanel({kind: s.type.image ? 'baner' : 'ozdoba', id: s.o.id})
      return true
    },
    offers() {
      if (ui.tool || ui.me?.riding != null || ui.me?.auto != null) return []
      let best: Postawiona | null = null
      let near = NEAR
      for (const s of layer.shown) {
        const d = Math.hypot(s.poza.x - self.x, s.poza.z - self.y)
        if (d >= near || (s.o.owner !== ui.me?.id && !s.o.image)) continue
        near = d
        best = s
      }
      if (!best) return []
      const {id, type, owner} = best.o
      const {image} = best.type
      const prompt: Prompt = {
        id: `ozdoba${id}`,
        icon: image ? 'oko' : best.type.light ? 'zarowka' : 'olowek',
        text: tr(owner === ui.me?.id ? 'Zmień: {co}' : 'Obejrzyj: {co}', {co: tr(ozdobaType(type).name)}),
        run: () => openPanel({kind: image ? 'baner' : 'ozdoba', id})
      }
      return [prompt]
    }
  }
}
