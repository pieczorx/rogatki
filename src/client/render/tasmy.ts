import {BufferAttribute, Mesh} from 'three'
import {GOODS} from '../../shared/catalog/types.ts'
import {CHUNK, type Dir, dirsOf, DX, DY, hasDir, opposite, SIDES} from '../../shared/geo.ts'
import {ramiona} from '../../shared/poleTasmy.ts'
import {type Podloze, podlozeTasmy} from '../../shared/tasmy.ts'
import {type Przeplyw, type TasmaInfo, TEMPO_TASMY} from '../../shared/transport.ts'
import {type ClientChunk, world} from '../world.ts'
import {Batch, type NaRaty} from './batch.ts'
import type {Built} from './ground.ts'
import {Shape, type Vec, worldMaterial} from './kit.ts'
import type {Lamp} from './lamps.ts'
import {levelOf} from './line.ts'
import {guma, kapturShape, KIERUNEK, OSLONA, portalShape, tasmaShape, type Uklad, W_KANALE, wykroj, WYSOKO} from './models/tasmy.ts'
import type {P2} from './models/ukos.ts'
import {zapowiedz} from './shadery.ts'

// Taśmy kawałka mapy. Stelaż, krata, kaptury i portale to zwykła nieruchoma siatka, a guma ma własny shader, w którym jadą
// strzałki. Pojemniki rysuje `pojemniki.ts` i bierze stąd kształt pola, żeby jechały dokładnie po gumie.

/** Pole taśmy tak, jak je widać: na czym leży, dokąd się rozchodzi i jak wysoko jest przy każdej krawędzi */
export interface PoleTasm {
  podloze: Podloze
  /** Połączenia razem z bramkami */
  mask: number
  level: number
  /** O ile krawędź w danym kierunku jest wyżej niż środek */
  rise: readonly number[]
  /** Strony, w które taśma z trawy schodzi pod kratę chodnika */
  zjazdy: number
  /** Strony, przy których stoi kaptur albo portal, więc pojemnik znika, zanim dojedzie do krawędzi */
  oslony: number
}

const przy = (x: number, y: number): Podloze => podlozeTasmy(world, x, y)

export function poleTasm(t: TasmaInfo): PoleTasm {
  const {x, y} = t
  const podloze = przy(x, y)
  const mask = ramiona(t)
  const level = levelOf(x, y)
  const rise = [0, 0, 0, 0, 0, 0, 0, 0]
  let [zjazdy, oslony] = [0, 0]
  for (const b of t.bramki ?? []) oslony |= 1 << b.dir
  for (const d of dirsOf(mask)) {
    if (hasDir(oslony, d)) continue
    const [nx, ny] = [x + DX[d], y + DY[d]]
    rise[d] = (levelOf(nx, ny) - level) / 2
    const tam = przy(nx, ny)
    if (podloze !== 'przepust' && tam === 'przepust') oslony |= 1 << d
    else if (podloze === 'ziemia' && tam === 'krata') zjazdy |= 1 << d
  }
  return {podloze, mask, level, rise, zjazdy, oslony}
}

const ZJAZD_OD = 0.2
/** Tyle zostaje z wysokości taśmy na samej krawędzi chodnika */
const DOLEM = W_KANALE / WYSOKO

/** Poziom gruntu pod taśmą w punkcie (u, v) od środka pola */
export const gruntTasmy = ({level, rise}: PoleTasm, u: number, v: number): number =>
  level + 2 * (Math.abs(u) * rise[u > 0 ? 2 : 6]! + Math.abs(v) * rise[v > 0 ? 4 : 0]!)

/** Jaka część wysokości stelaża zostaje w tym punkcie: na zjeździe pod chodnik taśma wpuszcza się w ziemię */
export function zostajeTasmy({zjazdy}: PoleTasm, u: number, v: number): number {
  if (!zjazdy) return 1
  let k = 1
  for (const d of SIDES) {
    if (!hasDir(zjazdy, d)) continue
    const p = u * DX[d] + v * DY[d]
    if (p > ZJAZD_OD) k = Math.min(k, 1 - ((p - ZJAZD_OD) / (0.5 - ZJAZD_OD)) * (1 - DOLEM))
  }
  return k
}

// --- Jadąca guma ---

/** Strzałek na jedno pole; musi być całkowite, żeby na krawędziach pól się nie rwały */
const STRZALEK = 4
/** Po tylu milisekundach wzór wygląda tak samo */
const OKRES_MS = 1000 / (TEMPO_TASMY * STRZALEK)
const faza = {value: 0}
/** Zegar serwera, ten sam, po którym jadą pojemniki: dzięki temu stoją na gumie, a nie ślizgają się po niej */
export const przesunGume = (time: number): void => void (faza.value = (time % OKRES_MS) / OKRES_MS)

export const GUMOWY = worldMaterial()
const swiat = GUMOWY.onBeforeCompile
GUMOWY.onBeforeCompile = (shader, renderer) => {
  swiat.call(GUMOWY, shader, renderer)
  shader.uniforms.uFaza = faza
  shader.vertexShader = shader.vertexShader
    .replace('#include <common>', '#include <common>\nattribute vec2 pas;\nvarying vec2 vPas;')
    .replace('#include <begin_vertex>', '#include <begin_vertex>\nvPas = pas;')
  shader.fragmentShader = shader.fragmentShader
    .replace('#include <common>', '#include <common>\nvarying vec2 vPas;\nuniform float uFaza;')
    .replace(
      '#include <color_fragment>',
      /* glsl */ `#include <color_fragment>
float wzdluz = vPas.x * ${STRZALEK}.0 + abs(vPas.y) * 0.62;
float ostro = max(fwidth(wzdluz), 0.001);
float gdzie = fract(wzdluz - uFaza);
float strzalka = smoothstep(0.0, ostro, gdzie) * (1.0 - smoothstep(0.3, 0.3 + ostro, gdzie));
// Z daleka strzałki zlewają się w równy szary, zamiast migotać
strzalka = mix(strzalka, 0.3, clamp(ostro * 1.6 - 0.5, 0.0, 1.0)) * (1.0 - smoothstep(0.8, 0.86, abs(vPas.y)));
diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.36, 0.39, 0.44), strzalka * 0.8);`
    )
}
GUMOWY.customProgramCacheKey = () => 'swiat3d-guma'
zapowiedz('guma', GUMOWY)

const CZARNA = '#2b2f37'

/** Zbiera gumę całego kawałka: zwykły kształt, a obok niego miejsce na pasie dla każdego wierzchołka */
class Guma {
  readonly s = new Shape().look({season: 'czysty'})
  readonly pas: number[] = []

  quad(a: Vec, b: Vec, c: Vec, d: Vec, u0: number, u1: number): void {
    this.s.quad(a, b, c, d, CZARNA)
    this.pas.push(u0, -1, u0, 1, u1, 1, u0, -1, u1, 1, u1, -1)
  }

  mesh(): Mesh | null {
    if (!this.s.vertices) return null
    const g = this.s.build()
    g.setAttribute('pas', new BufferAttribute(new Float32Array(this.pas), 2))
    g.computeBoundingBox()
    const mesh = new Mesh(g, GUMOWY)
    mesh.matrixAutoUpdate = false
    mesh.receiveShadow = true
    return mesh
  }
}

// --- Składanie pola ---

/** O ile ćwierci w prawo leży ta strona od wschodu, w który patrzą modele */
const cwierci = (d: Dir): number => ((d + 6) % 8) / 2

/** Jaki model i o ile ćwierci obrócony pasuje do tych ramion */
export function ukladTasmy(mask: number): {uklad: Uklad; n: number} {
  const dirs = SIDES.filter(d => hasDir(mask, d))
  if (dirs.length === 4) return {uklad: 'krzyz', n: 0}
  // Model rozjazdu nie ma ramienia na północ
  if (dirs.length === 3) return {uklad: 'te', n: (cwierci(SIDES.find(d => !hasDir(mask, d))!) + 1) % 4}
  if (dirs.length === 1) return {uklad: 'koniec', n: cwierci(dirs[0]!)}
  if (!dirs.length) return {uklad: 'prosta', n: 0}
  const [a, b] = dirs as [Dir, Dir]
  if (opposite(a) === b) return {uklad: 'prosta', n: cwierci(a) % 2}
  return {uklad: 'zakret', n: b - a === 2 ? cwierci(a) : cwierci(b)}
}

/** Co wyciąć z chodnika na tym polu, licząc od środka pola; null, gdy nie ma tu kanału */
export function kanalNa(x: number, y: number): P2[][] | null {
  const t = world.tasma(x, y)
  if (!t || przy(x, y) !== 'krata') return null
  const {uklad, n} = ukladTasmy(ramiona(t))
  return wykroj(uklad, n)
}

/** Obrót modelu, w którym wschód przechodzi na `n`-tą stronę w prawo */
const obrot = (n: number): number => (-n * Math.PI) / 2
/** Ten sam obrót, ale w całych liczbach, bo sąsiednie pola muszą się zejść co do ostatniego bitu */
const cwierc = (x: number, z: number, n: number): [number, number] => (n === 0 ? [x, z] : n === 1 ? [-z, x] : n === 2 ? [-x, -z] : [z, -x])

/** Model obrócony i dociągnięty do zbocza albo do zjazdu pod chodnik */
function dopasuj(model: Shape, p: PoleTasm, x: number, y: number, n: number): Shape {
  const s = new Shape().add(model, 0, 0, 0, obrot(n))
  const {position: q} = s
  for (let i = 0; i < q.length; i += 3) {
    const [u, v] = [q[i]!, q[i + 2]!]
    const up = q[i + 1]!
    q[i] = x + 0.5 + u
    q[i + 1] = gruntTasmy(p, u, v) + (up > 0 ? up * zostajeTasmy(p, u, v) : up)
    q[i + 2] = y + 0.5 + v
  }
  return s
}

const jeden = (p: Przeplyw | undefined): string | undefined => (p?.towary?.length === 1 ? GOODS[p.towary[0]!].color : undefined)

function polozGume(g: Guma, p: PoleTasm, x: number, y: number, uklad: Uklad, n: number): void {
  const wysoko = p.podloze === 'krata' ? W_KANALE : WYSOKO
  const na = ([a, , b]: Vec): Vec => {
    const [u, v] = cwierc(a, b, n)
    return [x + 0.5 + u, gruntTasmy(p, u, v) + wysoko * zostajeTasmy(p, u, v), y + 0.5 + v]
  }
  for (const {a, b, c, d, u0, u1} of guma(uklad)) g.quad(na(a), na(b), na(c), na(d), u0, u1)
}

/** Rękaw portalu sięga w głąb budynku, a na peronie zostaje przy krawędzi, bo tam chodzą ludzie */
const REKAW = {budynek: 0.24, peron: 0.06} as const

/** Taśmy jednego kawałka razem z kratami, kapturami i portalami */
export function* tasmyLayer(c: ClientChunk): NaRaty<Built> {
  if (!world.tasmy.size) return {geometry: null}
  const batch = new Batch()
  const g = new Guma()
  const lamps: Lamp[] = []
  let any = false
  for (let i = 0; i < CHUNK * CHUNK; i++) {
    const [x, y] = [c.cx * CHUNK + (i % CHUNK), c.cy * CHUNK + Math.floor(i / CHUNK)]
    const t = world.tasma(x, y)
    if (!t) continue
    any = true
    yield
    const p = poleTasm(t)
    const [cx, cz] = [x + 0.5, y + 0.5]
    if (p.podloze !== 'przepust') {
      const {uklad, n} = ukladTasmy(p.mask)
      const model = tasmaShape(uklad, p.podloze === 'krata')
      if (p.zjazdy || p.rise.some(r => Math.abs(r) > 0.002)) batch.add(dopasuj(model, p, x, y, n), 0, 0, 0)
      else batch.add(model, cx, p.level, cz, obrot(n))
      polozGume(g, p, x, y, uklad, n)
    }
    for (const d of dirsOf(p.oslony)) {
      const n = cwierci(d)
      const b = t.bramki?.find(one => one.dir === d)
      if (!b) {
        batch.add(kapturShape(p.podloze === 'krata'), cx, p.level, cz, obrot(n))
        continue
      }
      const sciana = world.stationOn(x + DX[d], y + DY[d]) ? REKAW.peron : REKAW.budynek
      batch.add(
        portalShape({
          wy: b.wy !== undefined,
          we: b.we !== undefined,
          barwaWy: jeden(b.wy),
          barwaWe: jeden(b.we),
          nisko: p.podloze !== 'ziemia',
          rekaw: sciana,
          plytki: p.podloze === 'przepust'
        }),
        cx,
        p.level,
        cz,
        obrot(n)
      )
      lamps.push({
        x: cx + DX[d] * OSLONA,
        y: p.level + 0.4,
        z: cz + DY[d] * OSLONA,
        r: 1.1,
        color: b.wy ? KIERUNEK.wy : KIERUNEK.we,
        power: 0.35
      })
    }
  }
  if (!any) return {geometry: null}
  const geometry = yield* batch.naRaty()
  const mesh = g.mesh()
  return {geometry, lamps, extra: mesh ? [mesh] : []}
}
