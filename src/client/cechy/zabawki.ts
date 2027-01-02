import {type BufferGeometry, InstancedMesh, Matrix4, Mesh, Quaternion, type Scene, Vector3} from 'three'
import {weatherIn} from '../../shared/biomy.ts'
import {ITEMS} from '../../shared/catalog/rzeczy.ts'
import type {GestureId} from '../../shared/characters.ts'
import {weatherNow} from '../../shared/events.ts'
import {tr} from '../../shared/i18n/tlumacz.ts'
import type {Effect} from '../../shared/protocol.ts'
import {PERSON_TALL} from '../../shared/skala.ts'
import {DIG_REACH} from '../../shared/zakopane.ts'
import {audio} from '../audio/audio.ts'
import type {Diorama} from '../render/diorama.ts'
import {type Shape, WORLD} from '../render/kit.ts'
import {lamps} from '../render/lamps.ts'
import {nutka, serce} from '../render/models/budynki/uslugi/klocki.ts'
import {itemShape} from '../render/models/rzeczy.ts'
import {plaska} from '../render/models/rzeczy-nowe/klocki.ts'
import {dron, dywan} from '../render/models/rzeczy-nowe/zabawki.ts'
import type {Puffs} from '../render/puffs.ts'
import {act, ui} from '../state.ts'
import {type Walker, world} from '../world.ts'
import type {NowaCecha} from './cecha.ts'

const {cos, sin, PI, random, hypot} = Math
const TECZA = ['#e2453c', '#ffc83d', '#45a772', '#3f9fc7', '#ef8f9f', '#8c4fc0'] as const
const BANKI = ['#d8f3ff', '#f0dcff', '#dcffe9', '#fff1d6'] as const
const PIANA = ['#ffffff', '#eef4f8', '#e2f0fb'] as const
const BANKNOTY = ['#8fc79a', '#6fae7e', '#b8dcb4'] as const

/** Skala modelu, który na półce ma pół pola, gdy trafia do świata obok postaci */
const DUZE = 1.7
const RAZ_W_TANIEC = 4

type Uzyto = Extract<Effect, {t: 'uzyto'}>

// --- Serca i nuty ---

interface Znak {
  x: number
  y: number
  z: number
  vx: number
  vy: number
  vz: number
  wiek: number
  zyje: number
  duzy: number
}
const NAJWIECEJ = 60
const UP = new Vector3(0, 1, 0)

/** Unoszą się i znikają; jedna siatka na wszystkie kopie */
export class Znaki {
  readonly #siatka: InstancedMesh
  readonly #lista: Znak[] = []
  readonly #macierz = new Matrix4()
  readonly #obrot = new Quaternion()
  readonly #miejsce = new Vector3()
  readonly #skala = new Vector3()

  constructor(scene: Scene, shape: Shape) {
    this.#siatka = new InstancedMesh(shape.build(), WORLD, NAJWIECEJ)
    this.#siatka.frustumCulled = false
    this.#siatka.visible = false
    scene.add(this.#siatka)
  }

  dodaj(x: number, y: number, z: number, sila: number, duzy = 1): void {
    if (this.#lista.length >= NAJWIECEJ) this.#lista.shift()
    const a = random() * PI * 2
    this.#lista.push({
      x,
      y,
      z,
      vx: cos(a) * sila,
      vz: sin(a) * sila,
      vy: 0.7 + random() * 0.6,
      wiek: 0,
      zyje: 1.6 + random() * 0.8,
      duzy
    })
  }

  update(dt: number, turned: number): void {
    const lista = this.#lista
    let n = 0
    for (let i = lista.length - 1; i >= 0; i--) {
      const z = lista[i]!
      z.wiek += dt
      if (z.wiek >= z.zyje) {
        lista.splice(i, 1)
        continue
      }
      z.x += z.vx * dt
      z.y += z.vy * dt
      z.z += z.vz * dt
      const t = z.wiek / z.zyje
      this.#macierz.compose(
        this.#miejsce.set(z.x, z.y, z.z),
        this.#obrot.setFromAxisAngle(UP, -turned + sin(z.wiek * 4 + z.zyje * 9) * 0.5),
        this.#skala.setScalar(z.duzy * Math.min(1, z.wiek * 7, (1 - t) * 3))
      )
      this.#siatka.setMatrixAt(n++, this.#macierz)
    }
    this.#siatka.count = n
    this.#siatka.visible = n > 0
    if (n) this.#siatka.instanceMatrix.needsUpdate = true
  }
}

// --- Pokazy ---

/** Gdzie jest ten, kto to uruchomił; idzie razem z nim */
interface Przy {
  id: number
  x: number
  y: number
  /** Ziemia pod nogami */
  h: number
  /** W którą stronę patrzy: +X to 0 */
  kat: number
  w: Walker | undefined
}

interface Scena {
  view: Diorama
  puffs: Puffs
  serca: Znaki
  nuty: Znaki
  postaw: (id: string) => Mesh
  zdejmij: (mesh: Mesh) => void
}

interface Pokaz {
  /** Ile sekund trwa */
  s: number
  step?: (dt: number, wiek: number, przy: Przy) => void
  end?: () => void
}

/** Równy strumień: `n` razy na sekundę, choćby klatki szły nierówno */
export function kran(n: number, run: () => void): (dt: number) => void {
  let zapas = 0
  return dt => {
    for (zapas = Math.min(6, zapas + dt * n); zapas >= 1; zapas--) run()
  }
}

const gest = (player: number, gesture: GestureId): void => world.emit('effect', {t: 'gest', player, gesture})
/** Wchodzi, trwa i schodzi, żeby nic nie pojawiało się znikąd */
export const wzrost = (wiek: number, s: number): number => Math.max(0.001, Math.min(1, wiek * 4, (s - wiek) * 3))

function tancz(przy: Przy): void {
  for (const w of world.players.values())
    if (w.info.riding === null && w.info.auto == null && !w.moving && hypot(w.x - przy.x, w.y - przy.y) < 6) gest(w.info.id, 'tanczy')
}

/** Kolorowe plamy krążące po ziemi; w dzień ich nie widać, więc lecą też iskry */
export function dyskoteka(przy: Pick<Przy, 'x' | 'y'>, wiek: number, r: number): void {
  for (let i = 0; i < 6; i++) {
    const a = wiek * 1.4 + (i / 6) * PI * 2
    const d = r * (0.7 + sin(wiek * 2 + i * 2) * 0.3)
    lamps.flash({x: przy.x + cos(a) * d, z: przy.y + sin(a) * d, r: 1.7, color: TECZA[i]!, power: 2})
  }
}

const konfetti = (s: Scena, x: number, h: number, y: number, n: number, vy = 4.4): void =>
  s.puffs.burst(x, h, y, n, 2.3, TECZA, {size: 0.09, grow: 1, vy, fall: 5, life: 1.9})

/** Kto właśnie coś uruchomił i co z tego widać. Wszyscy obok oglądają to samo. */
export const POKAZY: Record<string, (s: Scena, e: Uzyto, przy: Przy) => Pokaz | void> = {
  serpentyny: (s, _, p) => {
    s.puffs.burst(p.x, p.h + 0.6, p.y, 44, 2.1, TECZA, {kind: 'lisc', size: 0.22, grow: 1, vy: 3.8, fall: 3.2, life: 2.4})
    audio.at('rzut', p.x, p.y)
  },
  'zimne-ognie': s => {
    const syp = (p: Przy): void =>
      s.puffs.burst(p.x + cos(p.kat) * 0.25, p.h + PERSON_TALL * 0.9, p.y + sin(p.kat) * 0.25, 1, 1.5, ['#fff6cf', '#ffd76a'], {
        kind: 'iskra',
        size: 0.13,
        vy: 1.3,
        fall: 3,
        life: 0.5
      })
    let przy!: Przy
    const lej = kran(55, () => syp(przy))
    return {
      s: 7,
      step(dt, wiek, p) {
        przy = p
        lej(dt)
        lamps.flash({x: p.x, z: p.y, r: 2.6 + sin(wiek * 31) * 0.3, color: '#ffe6a0', power: 1.8})
      }
    }
  },
  petarda: (s, e, p) => ({
    s: 0.7,
    step: kran(30, () => s.puffs.add(p.x, p.h + 0.12, p.y, {kind: 'iskra', color: '#ffd76a', size: 0.08, vy: 1.2, life: 0.3})),
    end() {
      audio.at('fajerwerk', e.x, e.y)
      konfetti(s, e.x, p.h + 0.3, e.y, 70, 5.6)
      s.puffs.burst(e.x, p.h + 0.4, e.y, 14, 3.4, ['#fff3c4', '#ffd76a'], {kind: 'iskra', size: 0.16, vy: 2, life: 0.4})
      s.puffs.burst(e.x, p.h + 0.3, e.y, 9, 1.3, ['#f4f4f8', '#d8dce4'], {size: 0.26, grow: 2.4, vy: 0.8})
    }
  }),
  'swieca-dymna': (s, e) => {
    const h = world.ground(e.x, e.y)
    const barwa = TECZA[Math.floor(Math.abs(e.x * 7 + e.y * 13)) % 6]!
    return {
      s: 8,
      step: kran(20, () =>
        s.puffs.add(e.x, h + 0.15, e.y, {
          color: barwa,
          size: 0.2,
          grow: 2.3,
          vx: (random() - 0.5) * 1.7,
          vz: (random() - 0.5) * 1.7,
          vy: 0.9 + random() * 0.6,
          life: 2.6
        })
      )
    }
  },
  lampion: (s, e) => {
    const mesh = s.postaw('lampion')
    const h = world.ground(e.x, e.y) + PERSON_TALL
    return {
      s: 16,
      step(_, wiek) {
        const y = h + wiek * 0.75
        mesh.position.set(e.x + sin(wiek * 0.7) * 0.4 + wiek * 0.12, y, e.y + cos(wiek * 0.5) * 0.3)
        mesh.rotation.y = wiek * 0.4
        mesh.scale.setScalar(0.7 * wzrost(wiek, 16))
        lamps.flash({x: mesh.position.x, z: mesh.position.z, r: 2.8, color: '#ffb35a', power: 1.6 * Math.max(0, 1 - wiek / 14)})
      },
      end: () => s.zdejmij(mesh)
    }
  },
  'trabka-imprezowa': (s, _, p) => {
    audio.at('trabka-elektryk', p.x, p.y, {rate: 1.8, volume: 0.6})
    konfetti(s, p.x + cos(p.kat) * 0.4, p.h + PERSON_TALL, p.y + sin(p.kat) * 0.4, 22, 2.6)
  },
  poduszka: (s, _, p) => {
    audio.at('klakson', p.x, p.y, {rate: 0.42, volume: 0.8})
    s.puffs.burst(p.x, p.h + 0.2, p.y, 14, 1.1, ['#b8cf6a', '#9cb85a', '#d3e08a'], {size: 0.2, grow: 2.4, vy: 0.6, life: 1.5})
    s.view.people.crowd.react('krzyk', p.x, p.y)
  },
  kurczak: (s, _, p) => {
    audio.at('kaczka', p.x, p.y, {rate: 1.9})
    s.puffs.burst(p.x, p.h + PERSON_TALL, p.y, 12, 0.9, ['#ffe06a', '#fff3b0'], {
      kind: 'lisc',
      size: 0.13,
      grow: 1,
      vy: 1.6,
      fall: 2,
      life: 1.4
    })
  },
  'pistolet-wodny': s => {
    let przy!: Przy
    const lej = kran(45, () =>
      s.puffs.add(przy.x + cos(przy.kat) * 0.25, przy.h + PERSON_TALL * 0.75, przy.y + sin(przy.kat) * 0.25, {
        color: random() < 0.5 ? '#6cc7f0' : '#c4ecff',
        size: 0.14,
        grow: 1.2,
        vx: cos(przy.kat + (random() - 0.5) * 0.16) * 5.2,
        vz: sin(przy.kat + (random() - 0.5) * 0.16) * 5.2,
        vy: 1.5 + random() * 0.4,
        fall: 6,
        life: 0.62,
        drift: 0
      })
    )
    return {
      s: 1.1,
      step(dt, wiek, p) {
        if (wiek === 0) audio.at('plusk', p.x, p.y, {rate: 1.5, volume: 0.5})
        przy = p
        lej(dt)
      }
    }
  },
  serduszkomat: (s, _, p) => {
    for (let i = 0; i < 14; i++) s.serca.dodaj(p.x, p.h + PERSON_TALL * 0.9, p.y, 0.4 + random() * 0.5, 0.4 + random() * 0.4)
    audio.at('zbierz', p.x, p.y, {volume: 0.7})
  },
  aparat: (s, _, p) => {
    audio.at('aparat', p.x, p.y)
    const [x, h, y] = [p.x + cos(p.kat) * 0.3, p.h + PERSON_TALL * 0.8, p.y + sin(p.kat) * 0.3]
    s.puffs.burst(x, h, y, 18, 4, ['#ffffff', '#f4faff'], {kind: 'iskra', size: 0.2, vy: 1, life: 0.22})
    return {s: 0.25, step: (_dt, wiek) => lamps.flash({x, z: y, r: 9, color: '#f0f6ff', power: 5 * (1 - wiek * 4)})}
  },
  'maszyna-banki': s => {
    let przy!: Przy
    const lej = kran(20, () =>
      s.puffs.add(przy.x, przy.h + 0.45, przy.y, {
        color: BANKI[Math.floor(random() * 4)]!,
        size: 0.11 + random() * 0.09,
        grow: 1.3,
        vx: (random() - 0.5) * 1.5,
        vz: (random() - 0.5) * 1.5,
        vy: 0.6 + random() * 0.6,
        life: 3.6
      })
    )
    return {
      s: 7,
      step(dt, _, p) {
        przy = p
        lej(dt)
      }
    }
  },
  'kula-disco': s => {
    const mesh = s.postaw('kula-disco')
    let przy!: Przy
    const lej = kran(14, () => {
      const a = random() * PI * 2
      s.puffs.add(przy.x + cos(a) * 1.3, przy.h + 0.2, przy.y + sin(a) * 1.3, {
        kind: 'iskra',
        color: TECZA[Math.floor(random() * 6)]!,
        size: 0.13,
        vy: 0.5,
        life: 0.6
      })
    })
    return {
      s: 25,
      step(dt, wiek, p) {
        przy = p
        mesh.position.set(p.x, p.h + PERSON_TALL + 0.35 + sin(wiek * 2) * 0.04, p.y)
        mesh.rotation.y = wiek * 1.6
        mesh.scale.setScalar(0.75 * wzrost(wiek, 25))
        dyskoteka(p, wiek, 2)
        lej(dt)
      },
      end: () => s.zdejmij(mesh)
    }
  },
  glosnik: (s, e, p) => {
    const mesh = s.postaw('glosnik')
    const [x, y] = [e.x + 0.55, e.y - 0.1]
    const h = world.ground(x, y)
    const gra = audio.disco(x, y)
    const nuta = kran(3, () => s.nuty.dodaj(x, h + 0.7, y, 0.45, 0.8 + random() * 0.5))
    const scena: Przy = {...p, x, y, h}
    let taniec = 0
    return {
      s: 30,
      step(dt, wiek) {
        if (wiek >= taniec) {
          tancz(scena)
          taniec += RAZ_W_TANIEC
        }
        // Bas porusza całym pudłem, 128 uderzeń na minutę
        const bas = Math.abs(sin(wiek * (128 / 60) * PI))
        mesh.position.set(x, h + bas * 0.03, y)
        mesh.scale.setScalar(0.85 * wzrost(wiek, 30) * (1 + bas * 0.06))
        nuta(dt)
        dyskoteka(scena, wiek, 2.4)
        gra.set({x, y})
      },
      end() {
        gra.stop(500)
        s.zdejmij(mesh)
      }
    }
  },
  'armatka-piana': (s, _, przy) => {
    audio.at('sniezka', przy.x, przy.y)
    s.view.people.crowd.react('krzyk', przy.x, przy.y)
    const lej = kran(34, () => {
      const [a, v] = [random() * PI * 2, 0.8 + random() * 2.6]
      const x = przy.x + cos(a) * v * 0.3
      const y = przy.y + sin(a) * v * 0.3
      s.puffs.add(x, przy.h + 0.25, y, {
        color: PIANA[Math.floor(random() * 3)]!,
        size: 0.26 + random() * 0.14,
        grow: 1.7,
        vx: cos(a) * v,
        vz: sin(a) * v,
        vy: 0.25,
        life: 3.4,
        drift: 0.5
      })
    })
    return {s: 4, step: lej}
  },
  dron: s => {
    const mesh = s.postaw('dron')
    let gra: ReturnType<typeof audio.loop> | null = null
    return {
      s: 30,
      step(_, wiek, p) {
        const a = wiek * 0.9
        const x = p.x + cos(a) * 0.9
        const y = p.y + sin(a) * 0.9
        mesh.position.set(x, p.h + 1.25 * wzrost(wiek, 30) + sin(wiek * 2.6) * 0.07, y)
        mesh.rotation.set(0.12, -a, 0.08)
        mesh.scale.setScalar(0.9)
        gra ??= audio.loop('silnik-elektryczny', {x, y, rate: 2.1, volume: 0.5})
        gra.set({x, y})
        lamps.flash({x, z: y, r: 1.8, color: sin(wiek * 7) > 0 ? '#ff5a4a' : '#8affb0', power: 1.4})
      },
      end() {
        gra?.stop(300)
        s.zdejmij(mesh)
      }
    }
  },
  dywan: (s, e, p) => {
    const mesh = s.postaw('dywan')
    const {lifted} = s.view.people
    audio.at('rzut', p.x, p.y, {rate: 0.7})
    const smuga = kran(12, () =>
      s.puffs.add(mesh.position.x, mesh.position.y, mesh.position.z, {kind: 'iskra', color: '#ffe08a', size: 0.09, vy: -0.2, life: 0.7})
    )
    return {
      s: 25,
      step(dt, wiek, {x, y, h, kat, w}) {
        // Nad wodą i w pociągu dywan nie ma nic do roboty
        const leci = w !== undefined && w.info.riding === null && w.info.auto == null && !world.swims(x, y)
        const wys = leci ? 0.3 * wzrost(wiek, 25) + sin(wiek * 3) * 0.03 : 0
        lifted.set(e.player, wys)
        mesh.visible = leci
        mesh.position.set(x, h + wys - 0.19, y)
        mesh.rotation.y = -kat
        mesh.scale.setScalar(1.25 * wzrost(wiek, 25))
        if (leci) smuga(dt)
      },
      end() {
        lifted.delete(e.player)
        s.zdejmij(mesh)
      }
    }
  },
  'armatka-kasa': s => {
    let przy!: Przy
    const lej = kran(26, () =>
      s.puffs.burst(przy.x, przy.h + PERSON_TALL, przy.y, 1, 1.9, [BANKNOTY[Math.floor(random() * 3)]!], {
        kind: 'lisc',
        size: 0.26,
        grow: 1,
        vy: 4.2,
        fall: 3,
        life: 2.8
      })
    )
    return {
      s: 4,
      step(dt, wiek, p) {
        if (wiek === 0) audio.at('kasa', p.x, p.y)
        przy = p
        lej(dt)
      }
    }
  },
  'kiszony-sledz': (s, _, przy) => {
    audio.at('smiech', przy.x, przy.y)
    s.view.people.crowd.react('krzyk', przy.x, przy.y)
    const lej = kran(12, () =>
      s.puffs.burst(przy.x, przy.h + 0.3, przy.y, 1, 1.6, ['#9ccc3a', '#c3d86a', '#7fa83a'], {
        size: 0.2,
        grow: 2.4,
        vy: 0.5,
        life: 2.4
      })
    )
    return {s: 4, step: lej}
  },
  'szampan-butelka': (s, _, p) => {
    audio.at('fajerwerk', p.x, p.y, {rate: 1.9, volume: 0.4})
    s.puffs.burst(p.x, p.h + PERSON_TALL, p.y, 26, 1.2, ['#fff6cf', '#ffe08a', '#ffffff'], {size: 0.1, grow: 1.3, vy: 4, fall: 6, life: 1})
  },
  namiot: (s, e) => {
    const mesh = s.postaw('namiot')
    const [x, y] = [e.x, e.y - 0.75]
    mesh.position.set(x, world.ground(x, y), y)
    let chrap = 0
    return {
      s: 14,
      step(_, wiek) {
        mesh.scale.setScalar(DUZE * wzrost(wiek, 14))
        lamps.flash({x, z: y + 0.3, r: 2, color: '#ffc46a', power: 1.1})
        if (wiek < chrap || ui.me?.id !== e.player) return
        chrap += RAZ_W_TANIEC
        gest(e.player, 'spi')
      },
      end: () => s.zdejmij(mesh)
    }
  },
  lina: (s, _, p) => {
    audio.at('plusk', p.x, p.y)
    s.puffs.burst(p.x, p.h + 0.3, p.y, 18, 1.5, ['#8fd4f0', '#d8f3ff'], {size: 0.09, grow: 1, vy: 2.4, fall: 6, life: 0.8})
  },
  wykrywacz: (s, {cel, player}, p) => {
    if (!cel) return
    const [dx, dy] = [cel.x + 0.5 - p.x, cel.y + 0.5 - p.y]
    const far = hypot(dx, dy)
    if (far <= DIG_REACH + 0.6) {
      const [x, y] = [cel.x + 0.5, cel.y + 0.5]
      const h = world.ground(x, y)
      s.puffs.burst(x, h + 0.1, y, 26, 1.4, ['#8a6038', '#6b4a2a', '#a87a4a'], {size: 0.13, grow: 1, vy: 3, fall: 8, life: 0.9})
      s.puffs.burst(x, h + 0.3, y, 14, 1, ['#ffd24a', '#fff3b0'], {kind: 'iskra', size: 0.14, vy: 2.6, fall: 2, life: 0.9})
      audio.at('zbierz', x, y)
      return
    }
    // Tylko ten, kto trzyma wykrywacz, widzi, w którą stronę ciągnie
    if (player !== ui.me?.id) return
    const [kx, ky] = [dx / far, dy / far]
    const blisko = Math.max(0, 1 - far / 50)
    for (let i = 0; i < 3; i++) audio.play('ui-klik', {delay: i * (260 - blisko * 170), rate: 1.2 + blisko * 1.2})
    return {
      s: 1.5,
      step: kran(16, () =>
        s.puffs.add(p.x + kx * 0.4, p.h + 0.35, p.y + ky * 0.4, {
          kind: 'iskra',
          color: '#ffd24a',
          size: 0.17,
          vx: kx * 4,
          vz: ky * 4,
          vy: 0.15,
          life: 0.8
        })
      )
    }
  }
}

/** W świecie lecą bez tego, co na półce stoi obok nich: bez dzbanka, chmurek i pilota */
const BEZ_DODATKOW: Record<string, () => Shape> = {dron, dywan}
/** Przy takiej ulewie albo śnieżycy parasol się otwiera */
const PADA = 0.25
/** Z oczu widać tylko to, co przed nosem, więc własny pokaz zaczyna się o tyle pól dalej */
const PRZED_NOSEM = 2.2
/** Te trzyma się w ręku albo pod stopami i one zostają przy właścicielu */
const W_REKU: ReadonlySet<string> = new Set(['zimne-ognie', 'pistolet-wodny', 'aparat', 'dywan', 'wykrywacz'])
/** Tyle ms po odpoczynku gra podpowiada, że tę samą rzecz można uruchomić znowu */
const PAMIEC = 90_000

/** Zabawki i sprzęt, których działanie trwa: widać je u wszystkich obok */
export const zabawki: NowaCecha = ({scene, view, self}) => {
  const ksztalty = new Map<string, BufferGeometry>()
  const postaw = (id: string): Mesh => {
    let g = ksztalty.get(id)
    if (!g) ksztalty.set(id, (g = (BEZ_DODATKOW[id]?.() ?? itemShape(id)).build()))
    const mesh = new Mesh(g, WORLD)
    mesh.castShadow = true
    mesh.scale.setScalar(0.001)
    scene.add(mesh)
    return mesh
  }
  const zdejmij = (mesh: Mesh): void => void scene.remove(mesh)
  const scena: Scena = {
    view,
    puffs: view.puffs,
    serca: new Znaki(scene, plaska(serce(0.13), 0.06, '#f0406a', '#b8204a', 0.6)),
    nuty: new Znaki(scene, nutka(0.34, '#ff7ab8')),
    postaw,
    zdejmij
  }

  const trwa: {pokaz: Pokaz; wiek: number; przy: Przy; co: string}[] = []
  const parasole = new Map<number, {mesh: Mesh; otwarty: number}>()
  let pada = false
  let sprawdz = 0
  let ostatnia: {id: string; od: number} | null = null

  function idz(p: Przy, co: string): void {
    const w = (p.w = world.players.get(p.id))
    if (!w) return
    p.x = w.x
    p.y = w.y
    p.kat = PI / 2 - view.people.yawOf(p.id)
    if (p.id === ui.me?.id && view.people.inside > 0.5 && !W_REKU.has(co)) {
      p.x += cos(p.kat) * PRZED_NOSEM
      p.y += sin(p.kat) * PRZED_NOSEM
    }
    p.h = world.ground(p.x, p.y)
  }

  function parasol(dt: number, now: number, time: number): void {
    if (now > sprawdz) {
      sprawdz = now + 1000
      const {rain, snowfall} = weatherIn(world.biome(Math.floor(self.x), Math.floor(self.y)), weatherNow(time))
      pada = Math.max(rain, snowfall) > PADA
    }
    for (const [id, p] of parasole) {
      if (world.players.get(id)?.info.parasol && p.otwarty > 0) continue
      zdejmij(p.mesh)
      parasole.delete(id)
    }
    for (const [id, w] of world.players) {
      if (!w.info.parasol) continue
      let p = parasole.get(id)
      if (!p) {
        if (!pada) continue
        parasole.set(id, (p = {mesh: postaw('parasol-groszki'), otwarty: 0}))
      }
      const {info, x, y} = w
      const wolny = info.riding === null && info.auto == null && info.statek == null && !world.swims(x, y)
      p.otwarty = Math.min(1, p.otwarty + (pada ? dt : -dt) * 3)
      const yaw = view.people.yawOf(id)
      p.mesh.visible = wolny && !(id === ui.me?.id && view.people.inside > 0.5)
      p.mesh.position.set(x + cos(yaw) * 0.07, world.ground(x, y) + PERSON_TALL * 0.7, y - sin(yaw) * 0.07)
      p.mesh.rotation.set(0.1, yaw, 0)
      p.mesh.scale.set(0.6 * Math.max(0.15, p.otwarty), 0.6, 0.6 * Math.max(0.15, p.otwarty))
    }
  }

  return {
    offers() {
      const {me} = ui
      const now = performance.now()
      if (!ostatnia || !me?.items[ostatnia.id] || now < ostatnia.od || now > ostatnia.od + PAMIEC) return []
      if (ui.tool || me.riding !== null || me.auto !== null || me.statek != null) return []
      const {id} = ostatnia
      return [
        {
          id: 'zabawka',
          icon: 'prezent',
          text: tr('Jeszcze raz: {co}', {co: tr(ITEMS.get(id)!.name)}),
          run: () => void act({t: 'uzyj', item: id})
        }
      ]
    },

    effect(e) {
      if (e.t !== 'uzyto') return
      const co = ITEMS.get(e.item)?.co
      if (co !== undefined && e.player === ui.me?.id) ostatnia = {id: e.item, od: performance.now() + co * 1000}
      const przy: Przy = {id: e.player, x: e.x, y: e.y, h: world.ground(e.x, e.y), kat: PI / 2, w: undefined}
      idz(przy, e.item)
      const pokaz = Object.hasOwn(POKAZY, e.item) ? POKAZY[e.item]!(scena, {...e, x: przy.x, y: przy.y}, przy) : undefined
      if (!pokaz) return
      // Druga taka sama rzecz tej samej osoby zastępuje pierwszą
      const dawny = trwa.findIndex(t => t.przy.id === e.player && t.co === e.item)
      if (dawny >= 0) trwa.splice(dawny, 1)[0]!.pokaz.end?.()
      trwa.push({pokaz, wiek: 0, przy, co: e.item})
    },

    update(f) {
      for (let i = trwa.length - 1; i >= 0; i--) {
        const t = trwa[i]!
        idz(t.przy, t.co)
        t.pokaz.step?.(f.dt, t.wiek, t.przy)
        t.wiek += f.dt
        if (t.wiek < t.pokaz.s) continue
        trwa.splice(i, 1)
        t.pokaz.end?.()
      }
      view.puffs.eye.copy(f.stage.camera.position)
      scena.serca.update(f.dt, f.stage.turned)
      scena.nuty.update(f.dt, f.stage.turned)
      parasol(f.dt, f.now, f.time)
    }
  }
}
