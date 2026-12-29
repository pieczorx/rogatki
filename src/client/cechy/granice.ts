import {BufferAttribute, BufferGeometry, DoubleSide, Mesh, MeshBasicMaterial} from 'three'
import {PLOT} from '../../shared/balance.ts'
import {tileKey, tileOf} from '../../shared/geo.ts'
import {isWater} from '../../shared/worldgen.ts'
import {rgb} from '../render/kit.ts'
import {ui} from '../state.ts'
import {world} from '../world.ts'
import type {NowaCecha} from './cecha.ts'

/** Tyle działek w każdą stronę od środka obrazu; dalej granicę widać na mapie */
const REACH = 22
const LINE = rgb('#8dffc0')
/** Granica między dwiema miejscowościami: żadna nie jest ważniejsza, więc kreska jest dwukolorowa */
const SHARED = rgb('#ffd98a')

/** Przy budowaniu widać, dokąd sięga każda miejscowość: przerywana kreska po ziemi */
export const granice: NowaCecha = ({scene}) => {
  const mesh = new Mesh(
    new BufferGeometry(),
    new MeshBasicMaterial({vertexColors: true, transparent: true, opacity: 0.85, depthWrite: false, side: DoubleSide, fog: true})
  )
  mesh.renderOrder = 3
  mesh.visible = false
  scene.add(mesh)
  let stale = true
  let from = {x: NaN, y: NaN}
  for (const name of ['plots', 'chunk', 'chunk-gone'] as const) world.on(name, () => (stale = true))

  function rebuild(x: number, y: number): void {
    const position: number[] = []
    const color: number[] = []
    const at = (px: number, py: number): void => {
      const wet = isWater(world.kind(Math.floor(px), Math.floor(py)))
      position.push(px, (wet ? 0 : Math.max(0, world.ground(px, py))) + 0.09, py)
    }
    const [cx, cy] = [Math.floor(x / PLOT), Math.floor(y / PLOT)]
    for (const [plot, town] of world.plots) {
      const p = tileOf(plot)
      if (Math.abs(p.x - cx) > REACH || Math.abs(p.y - cy) > REACH) continue
      for (const [dx, dy, ax, ay, bx, by] of [
        [0, -1, 0, 0, 1, 0],
        [1, 0, 1, 0, 1, 1],
        [0, 1, 1, 1, 0, 1],
        [-1, 0, 0, 1, 0, 0]
      ] as const) {
        const other = world.plots.get(tileKey(p.x + dx, p.y + dy))
        // Wspólny odcinek rysuje ta miejscowość, która ma mniejszy numer
        if (other === town || (other !== undefined && other < town)) continue
        const [ux, uy] = [bx - ax, by - ay]
        const [x0, y0] = [(p.x + ax) * PLOT, (p.y + ay) * PLOT]
        for (let i = 0; i < PLOT; i++) {
          const [sx, sy] = [x0 + ux * (i + 0.16), y0 + uy * (i + 0.16)]
          const [ex, ey] = [x0 + ux * (i + 0.84), y0 + uy * (i + 0.84)]
          const w = 0.07
          for (const [px, py] of [
            [sx + dx * w, sy + dy * w],
            [ex + dx * w, ey + dy * w],
            [ex - dx * w, ey - dy * w],
            [sx + dx * w, sy + dy * w],
            [ex - dx * w, ey - dy * w],
            [sx - dx * w, sy - dy * w]
          ] as const)
            at(px, py)
          const tone = other !== undefined && i % 2 ? SHARED : LINE
          for (let k = 0; k < 6; k++) color.push(...tone)
        }
      }
    }
    mesh.geometry.dispose()
    mesh.geometry = new BufferGeometry()
      .setAttribute('position', new BufferAttribute(new Float32Array(position), 3))
      .setAttribute('color', new BufferAttribute(new Float32Array(color), 3))
  }

  return {
    update({x, y}) {
      mesh.visible = ui.tool !== null && ui.tool.kind !== 'burz' && ui.tool.kind !== 'trakcja' && ui.tool.kind !== 'siec'
      if (!mesh.visible || (!stale && Math.hypot(x - from.x, y - from.y) < 16)) return
      stale = false
      from = {x, y}
      rebuild(x, y)
    }
  }
}
