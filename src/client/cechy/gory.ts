import {Mesh} from 'three'
import {chunkAt, type Point} from '../../shared/geo.ts'
import {tr} from '../../shared/i18n/tlumacz.ts'
import {hash} from '../../shared/random.ts'
import {isRock} from '../../shared/worldgen.ts'
import {tempoNaZboczu} from '../../shared/gory.ts'
import {WALK_SPEED} from '../../shared/balance.ts'
import {metry, type Szczyt} from '../../shared/szczyty.ts'
import {Shape, WORLD} from '../render/kit.ts'
import * as M from '../render/models/gory.ts'
import {toast, ui} from '../state.ts'
import {type Szlak, szlaki} from '../szlaki.ts'
import {world} from '../world.ts'
import type {NowaCecha} from './cecha.ts'

/** Tak daleko od środka obrazu widać kamienie i kopczyki */
const SEEN = 84
/** Kopczyk stoi co tyle pól szlaku */
const CAIRN = 4
/** Od takiej stromizny kamień by się nie utrzymał i wchodzi się po klamrach */
const CLIFF = 1.7
/** Co ile pól skały jest klamra */
const GRIP = 0.17

/** Łamana ze ściętymi rogami, żeby szlak nie skręcał po kratce */
function gentle(points: readonly Point[]): Point[] {
  let out = [...points]
  for (let k = 0; k < 2 && out.length > 2; k++)
    out = [
      out[0]!,
      ...out.slice(1).flatMap((b, i) => {
        const a = out[i]!
        const at = (t: number): Point => ({x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t})
        return [at(0.25), at(0.75)]
      }),
      out.at(-1)!
    ]
  return out
}

/** Punkty co `gap` pól wzdłuż łamanej, razem z kierunkiem */
function* along(points: readonly Point[], gap: number): Generator<Point & {a: number}> {
  let left = gap / 2
  for (let i = 1; i < points.length; i++) {
    const [a, b] = [points[i - 1]!, points[i]!]
    const far = Math.hypot(b.x - a.x, b.y - a.y)
    for (; left < far; left += gap)
      yield {x: a.x + ((b.x - a.x) * left) / far, y: a.y + ((b.y - a.y) * left) / far, a: Math.atan2(b.y - a.y, b.x - a.x)}
    left -= far
  }
}

const level = (x: number, y: number): number => world.surfaceLevel(x, y)
const lowest = (x: number, y: number, r: number): number => Math.min(level(x - r, y), level(x + r, y), level(x, y - r), level(x, y + r))

/** Ile minut idzie się tym szlakiem pod górę */
function minutes(path: readonly Point[]): number {
  let time = 0
  for (let i = path.length - 1; i > 0; i--) {
    const [a, b] = [path[i]!, path[i - 1]!]
    const far = Math.hypot(b.x - a.x, b.y - a.y) || 1
    time += far / (WALK_SPEED * tempoNaZboczu(world, a.x + 0.5, a.y + 0.5, (b.x - a.x) / far, (b.y - a.y) / far, true))
  }
  return Math.max(1, Math.round(time / 60))
}

/** Nachylenie narysowanego zbocza w tym punkcie: ile w górę na jedno pole w każdą stronę */
function slopeAt(x: number, y: number): [number, number] {
  const e = 0.05
  return [(level(x + e, y) - level(x - e, y)) / (2 * e), (level(x, y + e) - level(x, y - e)) / (2 * e)]
}

/** Strome kawałki szlaku, a na każdym klamry co krok, mierzone po skale, a nie po mapie */
function climbs(path: readonly Point[]): M.Uchwyt[][] {
  const out: M.Uchwyt[][] = []
  let run: M.Uchwyt[] = []
  let left = 0
  let last: {x: number; y: number; h: number} | null = null
  const close = (): void => {
    if (run.length > 2) out.push(run)
    run = []
    last = null
    left = 0
  }
  for (const {x, y} of along(path, 0.03)) {
    const [gx, gy] = slopeAt(x, y)
    const steep = Math.hypot(gx, gy)
    if (steep < CLIFF) {
      close()
      continue
    }
    const h = level(x, y)
    if (last) {
      const far = Math.hypot(x - last.x, y - last.y, h - last.h)
      for (; left < far; left += GRIP) {
        const t = left / far
        run.push([
          [last.x + (x - last.x) * t, last.h + (h - last.h) * t, last.y + (y - last.y) * t],
          [-gx / steep, -gy / steep]
        ])
      }
      left -= far
    }
    last = {x, y, h}
  }
  close()
  return out
}

/** Szlak w układzie szczytu: daleko od środka świata same współrzędne zjadłyby dokładność */
function build({szczyt, pola}: Szlak): Shape {
  const s = new Shape()
  const put = (what: Shape, x: number, y: number, z: number, spin: number): void => void s.add(what, x - szczyt.x, y, z - szczyt.y, spin)
  const path = gentle((pola ?? []).map(p => ({x: p.x + 0.5, y: p.y + 0.5})))
  const [near] = path
  // Drzwi schroniska i tabliczka na krzyżu patrzą na tego, kto wchodzi
  const face = near ? Math.atan2(near.x - szczyt.x, near.y - szczyt.y) : 0
  const cross = szczyt.typ === 'krzyz'
  put(cross ? M.krzyz(szczyt) : M.schronisko(szczyt), szczyt.x, level(szczyt.x, szczyt.y) - (cross ? 0.02 : 0.1), szczyt.y, face)
  const onRock = (p: Point): boolean => isRock(world.kind(Math.floor(p.x), Math.floor(p.y)))
  for (const p of along(path, 0.36)) {
    if (!onRock(p) || Math.hypot(p.x - szczyt.x, p.y - szczyt.y) < 0.75) continue
    const h = hash(Math.round(p.x * 8), Math.round(p.y * 8), 4)
    const side = ((h & 7) / 7 - 0.5) * 0.12
    const [x, y] = [p.x - Math.sin(p.a) * side, p.y + Math.cos(p.a) * side]
    if (Math.hypot(...slopeAt(x, y)) < CLIFF) put(M.stopien(h), x, level(x, y) + 0.01, y, -p.a + Math.PI / 2)
  }
  for (const grips of climbs(path))
    M.lancuch(
      s,
      grips.map(([[x, y, z], out]) => [[x - szczyt.x, y, z - szczyt.y], out])
    )
  let n = 0
  for (const p of along(path, CAIRN)) {
    const side = n++ % 2 ? 0.36 : -0.36
    const [x, y] = [p.x - Math.sin(p.a) * side, p.y + Math.cos(p.a) * side]
    if (onRock({x, y}) && Math.hypot(x - szczyt.x, y - szczyt.y) > 1 && Math.hypot(...slopeAt(x, y)) < CLIFF)
      put(M.kopczyk(hash(Math.round(x), Math.round(y), 6) & 255), x, lowest(x, y, 0.1), y, -p.a)
  }
  const foot = pola?.at(-1)
  const before = pola?.at(-2)
  if (
    foot &&
    before &&
    !world.blocked(foot.x, foot.y) &&
    !world.road(foot.x, foot.y) &&
    !world.rail(foot.x, foot.y) &&
    !world.tram(foot.x, foot.y)
  ) {
    const a = Math.atan2(before.y - foot.y, before.x - foot.x)
    const [x, y] = [foot.x + 0.5 - Math.sin(a) * 0.32, foot.y + 0.5 + Math.cos(a) * 0.32]
    put(M.drogowskaz(szczyt, minutes(pola!)), x, level(x, y), y, -a)
  }
  return s
}
/** Góry: szlaki ze znakami, krzyże i schroniska. Rysuje je z ziarna każdy u siebie, a o nagrodzie decyduje serwer. */
export const gory: NowaCecha = ({scene, view, self}) => {
  const shown = new Map<number, {mesh: Mesh; szlak: Szlak}>()
  const stale = new Set<number>()
  let checked = 0
  let greeted = 0

  // Budowa na szlaku albo nowy kawałek mapy zmienia wysokości pod kamieniami
  world.on('chunk', c => {
    for (const {szlak} of shown.values()) if (touches(szlak, c.key)) stale.add(szlak.szczyt.id)
  })
  world.on('tiles', tiles => {
    for (const {szlak} of shown.values())
      if (tiles.some(t => szlak.pola?.some(p => Math.abs(p.x - t.x) < 2 && Math.abs(p.y - t.y) < 2))) stale.add(szlak.szczyt.id)
  })

  const drop = (id: number): void => {
    const s = shown.get(id)
    if (!s) return
    scene.remove(s.mesh)
    s.mesh.geometry.dispose()
    shown.delete(id)
  }

  return {
    update(f) {
      const {focus} = view.stage
      const fresh = szlaki.update(focus.x, focus.z)
      if (fresh?.pola) view.ground.regrow([...fresh.pola, fresh.szczyt])
      if (f.now - checked < 250) return
      checked = f.now
      for (const [id, {szlak}] of shown) if (szlaki.all.get(id) !== szlak || far(szlak.szczyt) > SEEN + 12) drop(id)
      const next = [...szlaki.all.values()]
        .filter(s => s.pola && (!shown.has(s.szczyt.id) || stale.has(s.szczyt.id)) && far(s.szczyt) < SEEN && ready(s))
        .toSorted((a, b) => far(a.szczyt) - far(b.szczyt))[0]
      // Jedna góra naraz, bo model schroniska to kilka milisekund
      if (next) {
        drop(next.szczyt.id)
        stale.delete(next.szczyt.id)
        const mesh = new Mesh(build(next).build(), WORLD)
        mesh.castShadow = mesh.receiveShadow = true
        mesh.position.set(next.szczyt.x, 0, next.szczyt.y)
        mesh.updateMatrix()
        mesh.matrixAutoUpdate = false
        mesh.name = 'gory'
        scene.add(mesh)
        shown.set(next.szczyt.id, {mesh, szlak: next})
      }
      if (ui.me && ui.me.riding === null) greet()
    }
  }

  function far(s: Szczyt): number {
    return Math.hypot(s.x - view.stage.focus.x, s.y - view.stage.focus.z)
  }

  /** Przy drogowskazie góra się przedstawia, ale tylko komuś, kto jeszcze na niej nie był */
  function greet(): void {
    for (const {szczyt: s, pola} of szlaki.all.values()) {
      const foot = pola?.at(-1)
      if (!foot || s.id === greeted || ui.me!.szczyty?.includes(s.id)) continue
      if (Math.hypot(foot.x + 0.5 - self.x, foot.y + 0.5 - self.y) > 1.8) continue
      greeted = s.id
      toast(tr('{nazwa}, {m} m. Na górę prowadzi biało-czerwony szlak.', {nazwa: tr(s.name), m: metry(s.high)}), 'info')
    }
  }
}

const touches = ({szczyt, pola}: Szlak, key: number): boolean =>
  chunkAt(szczyt.x, szczyt.y) === key || (pola ?? []).some(p => chunkAt(p.x, p.y) === key)
/** Kamienie kładzie się na narysowanym zboczu, więc najpierw musi ono być */
const ready = ({szczyt, pola}: Szlak): boolean =>
  world.relief(szczyt.x + 0.01, szczyt.y + 0.01) !== null &&
  pola!.every(p => world.chunks.has(chunkAt(p.x, p.y)) && (!isRock(world.kind(p.x, p.y)) || world.relief(p.x + 0.5, p.y + 0.5) !== null))
