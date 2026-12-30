import {Color} from 'three'
import {consistOf} from '../../shared/consist.ts'
import {carAt, carMask} from '../../shared/drogi.ts'
import {countDirs, type Dir, DX, DY, hasDir, opposite, type Point, SIDES, tileKey} from '../../shared/geo.ts'
import {posesBehind, segmentLength} from '../../shared/motion.ts'
import type {Plyta, Swiatlo} from '../../shared/pasy.ts'
import {type Kreska, kreska, PETLA, skrzyzowania, stajePrzyPrzystanku, swiatlo, Wezwania, zeSwiatlami} from '../../shared/pierwszenstwo.ts'
import {polaDrugiego, polaToru} from '../../shared/przystanki.ts'
import {blizniak} from '../../shared/tramwaj.ts'
import {gora} from '../../shared/wiadukty.ts'
import {world} from '../world.ts'

/**
 * Auta z tła wiedzą, że tramwaj jest cięższy. Tu liczy się, gdzie i kiedy będzie, a traffic.ts pyta, czy wolno wjechać,
 * czy zjechać na krawężnik i jakie światło widać po tym, jak tramwaj wezwał sobie zielone.
 */

const CO_ILE = 0.1
const DALEKO = 60
/** Tyle sekund przed tramwajem nikt rozsądny nie wjeżdża na tory */
const ZAPAS = 3.2
/** A tyle zostawia sobie ten, kto „jeszcze zdąży” */
const NA_STYK = 1.3
/** Tyle sekund naprzód wiadomo, gdzie będzie; szerokie skrzyżowanie przejeżdża się właśnie tak długo */
const PROGNOZA = 9
/** Jadący przed tramwajem uciekają, a gdy jest tuż za nimi, zjeżdżają na krawężnik */
const UCIEKA = 5
const ZJEZDZA = 2.4
/** Pół tramwaju i pół auta: dalej w bok mijają się bez dotykania */
const MIJANKA = 0.36
const DZWONEK_MS = 2500

interface Skladzik {
  id: number
  length: number
  /** Kolejne punkty składu: x, y */
  body: number[]
  x: number
  y: number
}

function przystanki(fx: number, fy: number): Set<number> {
  const out = new Set<number>()
  for (const s of world.stations.values()) {
    if (!s.waski || s.layer !== 'tram' || Math.abs(s.x - fx) > DALEKO || Math.abs(s.y - fy) > DALEKO) continue
    const twin = blizniak(world, s)
    for (const p of [...polaToru(s), ...(twin ? polaDrugiego(s, twin) : [])]) out.add(tileKey(p.x, p.y))
  }
  return out
}

class Ustepowanie {
  readonly #calls = new Wezwania()
  /** Za ile sekund tramwaj wjedzie na pole; zero, gdy już na nim jest */
  readonly #eta = new Map<number, number>()
  readonly #bells = new Map<number, number>()
  readonly #loud = new Set<number>()
  readonly #near: Skladzik[] = []
  /** Pola, na których tramwaj właśnie stoi */
  readonly #stands = new Set<number>()
  /** Pola przystanków na chodniku: ludzie wsiadają prosto z krawężnika, więc nikt na niego nie wjeżdża */
  #stops: ReadonlySet<number> = new Set()
  #stopsAt = 0
  #next = 0
  #time = 0

  /** Co klatkę; liczy dziesięć razy na sekundę, bo tyle wystarcza nawet najszybszemu tramwajowi */
  update(time: number, clock: number, fx: number, fy: number): void {
    this.#time = time
    if (clock < this.#next && this.#next - clock <= CO_ILE) return
    this.#next = clock + CO_ILE
    this.#eta.clear()
    this.#loud.clear()
    this.#stands.clear()
    this.#near.length = 0
    if (Math.abs(clock - this.#stopsAt) > 1) {
      this.#stopsAt = clock
      this.#stops = przystanki(fx, fy)
    }
    for (const {id, motion: m} of world.moving.values()) {
      const info = world.trains.get(id)
      if (info?.layer !== 'tram' || Math.abs(m.x - fx) > DALEKO * 3 || Math.abs(m.y - fy) > DALEKO * 3) continue
      const {length} = consistOf(info.cars, 'tram')
      // Kto jedzie wiaduktem, temu nikt na dole nie ustępuje
      const poses = posesBehind(m, length, 0.3).filter(p => world.wiadukty.poziom('tram', p.x, p.y, p.angle) === null)
      const head = poses[0]
      if (!head) continue
      if (Math.hypot(head.x - fx, head.y - fy) > DALEKO) continue
      const bell = (this.#bells.get(id) ?? 0) > performance.now()
      this.#near.push({id, length, body: poses.flatMap(p => [p.x, p.y]), x: head.x, y: head.y})
      for (const p of poses) {
        this.#note(Math.floor(p.x), Math.floor(p.y), 0, bell)
        if (m.v < 0.05) this.#stands.add(tileKey(Math.floor(p.x), Math.floor(p.y)))
      }
      const lit = (x: number, y: number): Point | null => zeSwiatlami(world.mapa, x, y)
      for (const s of skrzyzowania(m, length, PETLA, lit)) this.#calls.prosi(s.x, s.y, id, s.z, s.na, time)
      if (m.v <= 0 && m.target <= 0) continue
      // Ruszający z przystanku rozpędza się, zanim dojedzie
      const v = Math.max(m.v, Math.min(m.target, m.v + 1), 1.2)
      let {x, y} = m
      let far = -m.d
      for (let i = 0; i < m.seg; i++) {
        x += DX[m.dirs[i]!]
        y += DY[m.dirs[i]!]
      }
      for (let i = m.seg; i <= m.dirs.length && far / v < PROGNOZA; i++) {
        if (!gora(world.wiadukt(x, y), 'tram', m.dirs[i] ?? m.dirs[i - 1]!)) this.#note(x, y, Math.max(0, far) / v, bell)
        far += segmentLength(m, i)
        const d = m.dirs[i]
        if (d === undefined) break
        x += DX[d]
        y += DY[d]
      }
    }
    if (Math.random() < 0.01) this.#calls.sprzataj(time)
  }

  #note(x: number, y: number, eta: number, bell: boolean): void {
    const key = tileKey(x, y)
    if (eta < (this.#eta.get(key) ?? Infinity)) this.#eta.set(key, eta)
    if (bell) this.#loud.add(key)
  }

  /** Tramwaj zadzwonił: kto stoi mu na drodze, ten nagle znajduje miejsce */
  dzwonek(train: number): void {
    this.#bells.set(train, performance.now() + DZWONEK_MS)
  }

  /** Za ile sekund tramwaj tu będzie, jeśli już zaraz */
  #zaraz(key: number): number | undefined {
    const eta = this.#eta.get(key)
    return eta !== undefined && eta < UCIEKA ? eta : undefined
  }

  /** W okolicy nie ma żadnego jadącego tramwaju */
  get cisza(): boolean {
    return this.#eta.size === 0
  }

  /** Czy na tym polu za chwilę będzie tramwaj; nowe auto się tu nie pojawi */
  zajete(x: number, y: number): boolean {
    return this.#zaraz(tileKey(x, y)) !== undefined
  }

  /** Czy kto przecina tory na tym polu i zjedzie z nich za `za` sekund, zrobi to przed tramwajem */
  zdazy(x: number, y: number, za: number, smialy: number): boolean {
    const eta = this.#eta.get(tileKey(x, y))
    return eta === undefined || eta > za + (smialy > 0.86 ? 0.5 : 1.5)
  }

  /** Czy auto z pola (x, y) ma poczekać, zanim wjedzie na (nx, ny). `smialy` to 0-1, najśmielsi jadą na styk. */
  czeka(x: number, y: number, nx: number, ny: number, smialy: number): boolean {
    const key = tileKey(nx, ny)
    const eta = this.#zaraz(key)
    if (eta === undefined) return false
    const here = world.naZiemi('tram', x, y) ? this.#zaraz(tileKey(x, y)) : undefined
    if (this.#stops.has(key) && (here === undefined || eta < here)) {
      const stoi = this.#stands.has(key)
      if (stajePrzyPrzystanku({wyspa: false, tramwaj: stoi ? 'stoi' : 'dojezdza', ludzie: stoi}) === 'stoi') return true
    }
    // Kto już jedzie przed tramwajem, ten nie staje mu na środku, tylko ucieka albo zjeżdża na bok.
    // Jadący z przeciwka zjeżdża jeszcze przed skrzyżowaniem, bo na nim nie ma krawężnika.
    if (here !== undefined) return eta < here && eta < ZAPAS && countDirs(carMask(world, nx, ny)) > 2
    return eta < (smialy > 0.86 ? NA_STYK : ZAPAS)
  }

  /** Co ma zrobić auto, które jest na torach: nic, uciekać do przodu czy zjechać na krawężnik */
  rada(x: number, y: number): 'jedz' | 'uciekaj' | 'zjedz' {
    const key = tileKey(x, y)
    const eta = this.#zaraz(key)
    if (eta === undefined || !world.naZiemi('tram', x, y)) return 'jedz'
    if (this.#stops.has(key)) return 'uciekaj'
    return eta < (this.#loud.has(key) ? ZJEZDZA + 1 : ZJEZDZA) ? 'zjedz' : 'uciekaj'
  }

  /** Ile miejsca od środka auta do najbliższego tramwaju przed maską */
  miejsce(px: number, py: number, angle: number): number {
    let best = Infinity
    const [c, n] = [Math.cos(angle), Math.sin(angle)]
    for (const t of this.#near) {
      if (Math.abs(t.x - px) + Math.abs(t.y - py) > t.length * 1.5 + 4) continue
      const {body} = t
      for (let i = 0; i < body.length; i += 2) {
        const [dx, dy] = [body[i]! - px, body[i + 1]! - py]
        const ahead = dx * c + dy * n
        if (ahead > 0 && ahead < best && ahead < 3 && Math.abs(dy * c - dx * n) < MIJANKA) best = ahead
      }
    }
    return best - 0.2
  }

  /** Światło dla aut, razem z tym, co zmienił tramwaj */
  swiatlo(x: number, y: number, d: Dir, time: number): Swiatlo {
    const at = zeSwiatlami(world.mapa, x, y)
    return at ? swiatlo(at.x, at.y, d, time, this.#calls.at(at.x, at.y, time)) : 'zielone'
  }

  /** Sygnalizatory dla tramwaju przy tym skrzyżowaniu: białe kreski zamiast kolorów. Na szerokim tor wchodzi środkiem boku. */
  kreski({x, y, w, h}: Pick<Plyta, 'x' | 'y' | 'w' | 'h'>): {d: Dir; stan: Kreska}[] {
    return SIDES.flatMap(d => {
      const from = opposite(d)
      const wchodzi = Array.from({length: DX[from] ? h : w}, (_, i): [number, number] =>
        DX[from] ? [from === 2 ? x + w - 1 : x, y + i] : [x + i, from === 4 ? y + h - 1 : y]
      ).some(([tx, ty]) => hasDir(world.naZiemi('tram', tx, ty), from) && carAt(world, tx + DX[from], ty + DY[from]))
      return wchodzi ? [{d, stan: kreska(x, y, d, this.#time, this.#calls.at(x, y, this.#time))}] : []
    })
  }
}

export const ustepowanie = new Ustepowanie()

const PUSZKA = new Color('#0a0b10')
const BIEL = new Color('#ffffff')

/** Rysuje kreskę na skrzynce pod zwykłym sygnalizatorem: pionowa znaczy jazdę, pozioma stój */
export function rysujKreske(
  add: (x: number, y: number, z: number, angle: number, w: number, h: number, d: number, color: Color) => void,
  px: number,
  py: number,
  pz: number,
  d: Dir,
  stan: Kreska,
  blink: boolean
): void {
  const thin = 0.02
  const box = (up: number, wide: number, tall: number, out: number, color: Color): void =>
    add(px - DX[d] * out, py + up, pz - DY[d] * out, 0, DX[d] ? thin : wide, tall, DX[d] ? wide : thin, color)
  box(0.455, 0.07, 0.07, 0.02, PUSZKA)
  if (stan === 'jedz' || (stan === 'zaraz-stoj' && blink)) box(0.455, 0.013, 0.05, 0.026, BIEL)
  else if (stan !== 'zaraz-stoj') box(0.455, 0.05, 0.013, 0.026, BIEL)
  if (stan === 'zaraz-jedz') box(0.476, 0.013, 0.013, 0.026, BIEL)
}
