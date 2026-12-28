import {Color, InstancedMesh, Matrix4, Quaternion, Vector3} from 'three'
import {type Dir, DX, DY} from '../../shared/geo.ts'
import {audio} from '../audio/audio.ts'
import {Shape, WORLD} from '../render/kit.ts'
import type {NowaCecha} from './cecha.ts'

const MOST = 90
const WATER = -0.22
/** Po tylu sekundach patyki odpływają z obrazu */
const LIFE = 5
const BARK = ['#8a6a48', '#7a5b3c', '#997850', '#b98a55'].map(c => new Color(c))
const SPLASH = ['#ffffff', '#cfeaf4', '#8fcbe0'] as const

interface Stick {
  at: Vector3
  way: Vector3
  axis: Vector3
  turn: number
  spin: number
  long: number
  age: number
  tone: Color
}

/** Mostek z patyków rozpada się na kawałki, które lecą w górę, wpadają do wody i odpływają */
export const mosty: NowaCecha = ({scene, view}) => {
  const sticks: Stick[] = []
  let mesh: InstancedMesh | null = null
  const matrix = new Matrix4()
  const quaternion = new Quaternion()
  const size = new Vector3()

  const open = (): InstancedMesh => {
    if (mesh) return mesh
    mesh = new InstancedMesh(new Shape().box(0, -0.5, 0, 1, 1, 1, '#ffffff', {bottom: true}).build(), WORLD, MOST)
    mesh.castShadow = true
    mesh.frustumCulled = false
    mesh.setColorAt(0, BARK[0]!)
    scene.add(mesh)
    return mesh
  }

  const splash = (x: number, y: number, big: boolean): void => {
    view.puffs.burst(x, WATER + 0.05, y, big ? 26 : 5, big ? 1.5 : 0.7, SPLASH, {
      size: big ? 0.11 : 0.06,
      grow: 0.8,
      vy: big ? 3.6 : 1.7,
      fall: 8,
      life: big ? 1 : 0.6
    })
    if (big) view.puffs.burst(x, WATER + 0.04, y, 10, 1.3, ['#ffffff'], {size: 0.16, grow: 2.2, vy: 0.2, life: 0.7})
  }

  const snap = (x: number, y: number, dir: Dir, n: number): void => {
    open()
    const steep = Math.atan2(-DY[dir], DX[dir])
    for (let i = 0; i < n * 12 && sticks.length < MOST; i++) {
      const along = -0.5 + Math.random() * n
      const side = Math.random() - 0.5
      sticks.push({
        at: new Vector3(x + 0.5 + DX[dir] * along - DY[dir] * side * 0.4, 0.1, y + 0.5 + DY[dir] * along + DX[dir] * side * 0.4),
        way: new Vector3(
          side * 2.2 * -DY[dir] + (Math.random() - 0.5),
          1.4 + Math.random() * 2.6,
          side * 2.2 * DX[dir] + (Math.random() - 0.5)
        ),
        axis: new Vector3(Math.random() - 0.5, 1, Math.random() - 0.5).normalize(),
        turn: steep + (i % 3 ? Math.PI / 2 : 0),
        spin: (Math.random() - 0.5) * 14,
        long: 0.22 + Math.random() * 0.34,
        age: 0,
        tone: BARK[i % BARK.length]!
      })
    }
    audio.at('zburz', x, y)
  }

  return {
    effect(e) {
      if (e.t === 'trzask') snap(e.x, e.y, e.dir, e.n)
      else if (e.t === 'chlup') {
        splash(e.x, e.y, true)
        audio.at('plusk', e.x, e.y, {delay: 180})
      }
    },
    update({dt}) {
      if (!mesh) return
      let count = 0
      for (let i = sticks.length - 1; i >= 0; i--) {
        const s = sticks[i]!
        s.age += dt
        if (s.age > LIFE) {
          sticks.splice(i, 1)
          continue
        }
        const wet = s.at.y <= WATER && s.way.y <= 0
        if (wet) {
          if (s.spin > 1 || s.spin < -1) splash(s.at.x, s.at.z, false)
          s.at.y = WATER + Math.sin(s.age * 3 + s.long * 20) * 0.012
          s.way.multiplyScalar(Math.max(0, 1 - dt * 2.5))
          s.way.y = 0
          s.spin = Math.sign(s.spin) * 0.3
          s.axis.set(0, 1, 0)
        } else s.way.y -= 9 * dt
        s.at.addScaledVector(s.way, dt)
        s.turn += s.spin * dt
        const k = Math.min(1, (LIFE - s.age) / 0.8)
        matrix.compose(s.at, quaternion.setFromAxisAngle(s.axis, s.turn), size.set(s.long * k, 0.03 * k, 0.035 * k))
        mesh.setMatrixAt(count, matrix)
        mesh.setColorAt(count++, s.tone)
      }
      mesh.count = count
      mesh.visible = count > 0
      mesh.instanceMatrix.needsUpdate = true
      if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true
    }
  }
}
