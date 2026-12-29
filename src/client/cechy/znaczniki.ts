import {Group, Mesh, type Sprite} from 'three'
import type {Friend} from '../../shared/protocol.ts'
import {WORLD} from '../render/kit.ts'
import {label, setLabel, sizeLabel} from '../render/labels.ts'
import {flag} from '../render/models/trop.ts'
import {phone} from '../state.ts'
import {kolorZnajomego} from '../ui/znajomi.ts'
import {mojeMiejsce} from '../ui/pamiec.ts'
import {world} from '../world.ts'
import type {NowaCecha} from './cecha.ts'

/** Dalej świat się nie rysuje i chorągiewka wisiałaby w pustce */
const WIDAC = 80

/** Chorągiewki znajomych w świecie, w ich kolorze i z imieniem. Własną stawia kompas.ts. */
export const znaczniki: NowaCecha = ({scene}) => {
  const stoja = new Map<number, {grupa: Group; imie: Sprite}>()

  function postaw(z: Friend): {grupa: Group; imie: Sprite} {
    const plotno = new Mesh(flag(kolorZnajomego(z.id)).build(), WORLD)
    plotno.castShadow = true
    const imie = label(z.name, 'gracz')
    const grupa = new Group().add(plotno)
    scene.add(grupa, imie)
    return {grupa, imie}
  }

  return {
    update({now, grow}) {
      const tu = mojeMiejsce()
      const widac = new Set<number>()
      for (const z of phone.state?.friends ?? []) {
        if (!z.znak) continue
        const [x, y] = [z.znak.x + 0.5, z.znak.y + 0.5]
        const ile = Math.hypot(x - tu.x, y - tu.y)
        if (ile > WIDAC) continue
        widac.add(z.id)
        let s = stoja.get(z.id)
        if (!s) stoja.set(z.id, (s = postaw(z)))
        const duza = Math.max(1, grow, ile / 16)
        const h = world.ground(x, y)
        s.grupa.position.set(x, h, y)
        s.grupa.rotation.y = Math.sin(now / 700 + z.id) * 0.22
        s.grupa.scale.setScalar(duza)
        setLabel(s.imie, z.name, 'gracz')
        sizeLabel(s.imie, grow)
        s.imie.position.set(x, h + 2.05 * duza + 0.25 * grow, y)
      }
      for (const [id, {grupa, imie}] of stoja) {
        if (widac.has(id)) continue
        scene.remove(grupa, imie)
        ;(grupa.children[0] as Mesh).geometry.dispose()
        imie.material.dispose()
        stoja.delete(id)
      }
    }
  }
}
