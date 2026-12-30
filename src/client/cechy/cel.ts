import {
  AdditiveBlending,
  type BufferGeometry,
  Color,
  CylinderGeometry,
  DoubleSide,
  Float32BufferAttribute,
  InstancedMesh,
  Matrix4,
  Mesh,
  MeshBasicMaterial,
  Quaternion,
  type Sprite,
  Vector3
} from 'three'
import {watch} from 'vue'
import {BUILD_RANGE, REACH} from '../../shared/balance.ts'
import {distance, DX, DY, turn} from '../../shared/geo.ts'
import {tr} from '../../shared/i18n/tlumacz.ts'
import {type Miejsce as Stop, platformSide} from '../../shared/miasta.ts'
import {affordable, doCelu, firstHome, gapOf, goalSpot, leftToPay, targetOf} from '../doCelu.ts'
import {Shape, WORLD, worldMaterial} from '../render/kit.ts'
import {label, setLabel, sizeLabel} from '../render/labels.ts'
import {stationShape} from '../render/models/index.ts'
import {GHOST_OK} from '../render/overlay.ts'
import {levelOf} from '../render/tracks.ts'
import {sprawy} from '../misje.ts'
import {act, type Prompt, toast, ui, useTool} from '../state.ts'
import {world} from '../world.ts'
import type {NowaCecha} from './cecha.ts'

const YELLOW = '#ffd92e'
const DARK = '#1a2c4d'
/** Bliżej strzałka tylko by przeszkadzała: cel widać */
const CLOSE = 5
const MOST_PLATES = 200
const UP = new Vector3(0, 1, 0)

/** Gruba strzałka leżąca przy nogach, z ciemnym brzegiem, żeby było ją widać i na śniegu, i na piasku */
function arrowShape(): Shape {
  const s = new Shape().look({season: 'czysty', neon: 0.6})
  for (const [grow, y, color] of [
    [0.05, 0, DARK],
    [0, 0.03, YELLOW]
  ] as const) {
    s.quad([-0.09 - grow, y, 0.3 + grow], [0.09 + grow, y, 0.3 + grow], [0.09 + grow, y, -0.02], [-0.09 - grow, y, -0.02], color)
    s.tri([-0.25 - grow * 1.8, y, 0 + grow], [0.25 + grow * 1.8, y, 0 + grow], [0, y, -0.36 - grow * 1.9], color)
  }
  return s
}

/** Pinezka nad celem: z daleka widać ją ponad dachami */
function pinShape(): Shape {
  const s = new Shape().look({season: 'czysty', neon: 0.7})
  s.cylinder(0, 0, 0, 0.02, 0.5, YELLOW, {r2: 0.34, sides: 6})
  s.cylinder(0, 0.5, 0, 0.34, 0.24, '#fff3b0', {r2: 0.16, sides: 6})
  return s
}

/** Słup światła, który u góry się rozpływa */
function beamGeometry(): BufferGeometry {
  const g = new CylinderGeometry(0.42, 0.3, 15, 10, 6, true).translate(0, 7.5, 0)
  const at = g.getAttribute('position')
  const color = new Color(YELLOW)
  const colors: number[] = []
  for (let i = 0; i < at.count; i++) {
    const k = Math.max(0, 1 - at.getY(i) / 15) ** 1.4 * 0.62
    colors.push(color.r * k, color.g * k, color.b * k)
  }
  return g.setAttribute('color', new Float32BufferAttribute(colors, 3))
}

/** Strzałka i znaczniki bieżącego celu, a na początku gry duchy dwóch przystanków i trasa między nimi */
export const cel: NowaCecha = ({scene, view, self}) => {
  // Pierwszy krok gry bywa za ścianą domu, a strzałka schowana w cudzej kuchni nie prowadzi nikogo
  const przezWszystko = worldMaterial()
  przezWszystko.depthTest = false
  const arrow = new Mesh(arrowShape().build(), przezWszystko)
  const pin = new Mesh(pinShape().build(), WORLD)
  const beam = new Mesh(
    beamGeometry(),
    new MeshBasicMaterial({
      vertexColors: true,
      transparent: true,
      blending: AdditiveBlending,
      depthWrite: false,
      side: DoubleSide,
      fog: false
    })
  )
  beam.renderOrder = 3
  const plates = new InstancedMesh(
    new Shape().tri([-0.2, 0, 0.14], [0.2, 0, 0.14], [0, 0, -0.2], YELLOW).build(),
    new MeshBasicMaterial({color: YELLOW, transparent: true, opacity: 0.85, depthWrite: false, side: DoubleSide}),
    MOST_PLATES
  )
  plates.frustumCulled = false
  plates.count = 0
  const ghosts = [0, 1].map(() => {
    const body = new Mesh(stationShape('rail-1', 1).build(), GHOST_OK)
    const sign: Sprite = label('', 'oferta')
    body.visible = sign.visible = false
    scene.add(body, sign)
    return {body, sign}
  })
  scene.add(arrow, pin, beam, plates)
  arrow.visible = pin.visible = beam.visible = false

  let next = 0
  let stale = true
  for (const name of ['tiles', 'chunk', 'station', 'station-gone'] as const) world.on(name, () => (stale = true))
  watch([() => ui.me?.trasa, () => ui.me?.goal], () => {
    stale = true
    next = 0
  })

  /** Strzałki po ziemi tam, gdzie brakuje szyn: widać całą drogę, zanim się ją kupi */
  function layPlates(): void {
    const trasa = ui.me?.trasa
    let n = 0
    if (trasa) {
      const matrix = new Matrix4()
      const spin = new Quaternion()
      const size = new Vector3(1, 1, 1)
      const place = new Vector3()
      // Kto postawił już oba przystanki, kładzie od tego, przy którym stoi, i tam patrzą strzałki
      const gap = goalSpot() === 'tor' ? gapOf(trasa, self) : trasa.path
      for (let i = 0; i < gap.length && n < MOST_PLATES; i++) {
        const [x, y] = gap[i]!
        const [a, b] = [gap[Math.max(0, i - 1)]!, gap[Math.min(gap.length - 1, i + 1)]!]
        if (world.rail(x, y) || !world.chunks.size) continue
        spin.setFromAxisAngle(UP, Math.atan2(-(b[0] - a[0]), -(b[1] - a[1])))
        plates.setMatrixAt(n++, matrix.compose(place.set(x + 0.5, Math.max(0, world.ground(x + 0.5, y + 0.5)) + 0.09, y + 0.5), spin, size))
      }
    }
    plates.count = n
    plates.instanceMatrix.needsUpdate = true
  }

  function showGhosts(grow: number, now: number): void {
    const trasa = ui.me?.trasa
    for (const [i, {body, sign}] of ghosts.entries()) {
      const m = trasa && [trasa.a, trasa.b][i]
      const seen = !!m && m.stop === undefined && distance(m.x, m.y, self.x, self.y) < 90
      body.visible = sign.visible = seen
      if (!seen) continue
      const side = platformSide(world, m.x, m.y, m.axis) ?? turn(m.axis, 2)
      const h = Math.max(0, levelOf(m.x, m.y))
      body.position.set(m.x + 0.5, h + 0.04 + Math.abs(Math.sin(now / 600)) * 0.05, m.y + 0.5)
      body.rotation.y = Math.atan2(DX[side], DY[side])
      const text = tr('{n}. {miasto}: {cena:zl}', {n: i + 1, miasto: m.town, cena: m.cost})
      setLabel(sign, text, 'oferta')
      sizeLabel(sign, grow * 1.1)
      sign.position.set(m.x + 0.5, h + 1.5 + grow * 0.4, m.y + 0.5)
    }
  }

  const offerStop = (m: Stop): Prompt => {
    const {x, y, axis, cost} = m
    const lack = cost - (ui.me?.money ?? 0)
    return lack > 0
      ? {
          id: 'cel',
          icon: 'stacja',
          text: tr('Na przystanek brakuje {ile:zl}', {ile: lack}),
          run: () => toast(tr('Najszybciej płacą ci z wykrzyknikiem nad głową. Kram skupi też, co leży w trawie.'))
        }
      : {
          id: 'cel',
          icon: 'stacja',
          text: tr('Postaw przystanek · {cena:zl}', {cena: cost}),
          run: () => void act({t: 'stacja', layer: 'rail', x, y, axis})
        }
  }

  const offers = (): Prompt[] => {
    const {me} = ui
    if (!me || ui.tool || me.riding !== null || me.auto !== null) return []
    // Z wody serwer nie pozwala budować, a przycisk, który tylko odmawia, zatrzymywał na pierwszych szynach
    if (world.swims(self.x, self.y, self.z)) return []
    const spot = goalSpot()
    const at = doCelu.at
    if (spot === 'przystanek' && at?.stop && distance(at.x, at.y, self.x, self.y) < 9) return [offerStop(at.stop)]
    if (spot === 'dzialka' && at && distance(at.x, at.y, self.x, self.y) < 8) {
      const home = firstHome()
      return [
        {id: 'cel', icon: 'budynki', text: tr('Postaw tu: {co}', {co: tr(home.name)}), run: () => useTool({kind: 'budynek', type: home.id})}
      ]
    }
    if (spot !== 'tor' || !me.trasa || !at || distance(at.x, at.y, self.x, self.y) > 12) return []
    const part = affordable(me.trasa, self, BUILD_RANGE - REACH)
    if (part)
      return [
        {
          id: 'cel',
          icon: 'tory',
          text: tr('Połóż {n} {n|pole|pola|pól} toru · {cena:zl}', {n: part.added, cena: part.cost}),
          run: () => void act({t: 'tor', layer: 'rail', path: part.path})
        }
      ]
    const lack = leftToPay(me.trasa) - me.money
    return [
      {
        id: 'cel',
        icon: 'tory',
        text: lack > 0 ? tr('Na tor brakuje {ile:zl}', {ile: lack}) : tr('Na dalszy tor trzeba zarobić'),
        run: () => toast(tr('Najszybciej płacą ci z wykrzyknikiem nad głową. Kram skupi też, co leży w trawie.'))
      }
    ]
  }

  function train(): {x: number; y: number} | null {
    for (const t of world.trains.values()) {
      if (t.owner !== ui.me?.id) continue
      const spot = view.trains.spot(t.id)
      if (spot) return {x: spot.x, y: spot.y}
    }
    return null
  }

  return {
    offers,
    update({now, grow, stage}) {
      if (now > next) {
        next = now + 350
        const at = ui.me?.riding == null ? targetOf(self, view.finds.near(self.x, self.y, 60), train()) : null
        doCelu.at = at
        doCelu.far = at ? Math.round(distance(at.x + 0.5, at.y + 0.5, self.x, self.y)) : 0
        if (stale) {
          stale = false
          layPlates()
        }
      }
      showGhosts(grow, now)
      const {at} = doCelu
      const far = at ? distance(at.x + 0.5, at.y + 0.5, self.x, self.y) : 0
      beam.visible = pin.visible = at !== null && !ui.tool
      // Przy nogach leży jedna strzałka i cel gry bierze ją ostatni (docs/ZYCIE.md, Misje)
      arrow.visible = at !== null && sprawy.cel === null && far > CLOSE && !(ui.eyes && ui.view === 'oczy')
      if (!at) return
      const h = Math.max(0, world.ground(at.x + 0.5, at.y + 0.5))
      // Z daleka słup jest wyższy i grubszy, a przy samym celu znika, żeby nic nie zasłaniał
      const wide = Math.min(3, 0.7 + far / 40)
      beam.position.set(at.x + 0.5, h, at.y + 0.5)
      beam.scale.set(wide, Math.min(1.6, 0.35 + far / 30), wide)
      pin.position.set(at.x + 0.5, h + (at.stop ? 2.4 : 1.5) + Math.abs(Math.sin(now / 320)) * 0.3, at.y + 0.5)
      pin.rotation.y = now / 900
      pin.scale.setScalar(Math.min(2.6, 0.75 + far / 45) * Math.min(1.5, Math.max(1, stage.distance / 30)))
      if (!arrow.visible) return
      const angle = Math.atan2(at.y + 0.5 - self.y, at.x + 0.5 - self.x)
      const step = 1.15 + Math.sin(now / 260) * 0.09
      const [x, y] = [self.x + Math.cos(angle) * step, self.y + Math.sin(angle) * step]
      arrow.position.set(x, Math.max(0, world.ground(x, y)) + 0.12, y)
      arrow.rotation.y = -angle - Math.PI / 2
      arrow.scale.setScalar(Math.max(1, stage.distance / 26))
    }
  }
}
