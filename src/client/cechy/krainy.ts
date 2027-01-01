import {BIOME, BIOMES, type BiomeId} from '../../shared/biomy.ts'
import {yearAt} from '../../shared/climate.ts'
import {type Sight, sightType} from '../../shared/cudanatury.ts'
import {weatherNow} from '../../shared/events.ts'
import {tr} from '../../shared/i18n/tlumacz.ts'
import {hash} from '../../shared/random.ts'
import {settle} from '../render/klimat.ts'
import type {Puffs} from '../render/puffs.ts'
import {serverNow, toast, ui} from '../state.ts'
import {world} from '../world.ts'
import type {NowaCecha} from './cecha.ts'

/** Gejzer strzela co tyle, u wszystkich w tej samej chwili */
const GEYSER_MS = 26_000
const SPOUT_MS = 6500

/** Co gracz już widział, osobno dla każdego świata: napis ma być nagrodą za odkrycie, a nie tabliczką na granicy */
class Seen {
  readonly #all = new Set<string>()
  #seed = Number.NaN

  /** True tylko za pierwszym razem */
  first(id: string): boolean {
    const key = `wykolejka-krainy-${world.gen.seed}`
    if (this.#seed !== world.gen.seed) {
      this.#seed = world.gen.seed
      this.#all.clear()
      try {
        for (const v of JSON.parse(localStorage.getItem(key) ?? '[]') as string[]) this.#all.add(v)
      } catch {
        // Zablokowana pamięć: gracz zobaczy napis jeszcze raz i nic mu się nie stanie
      }
    }
    if (this.#all.has(id)) return false
    this.#all.add(id)
    try {
      localStorage.setItem(key, JSON.stringify([...this.#all]))
    } catch {
      // Tryb prywatny: pamiętamy do zamknięcia karty
    }
    return true
  }
}

const some = (n: number): number => (Math.random() - 0.5) * n

/** To, co w cudach natury się rusza: woda, para, dym i iskry */
function stir(s: Sight, puffs: Puffs, time: number, dt: number): void {
  const [x, z] = [s.x + 0.5, s.y + 0.5]
  /** Tyle kłębów na sekundę, niezależnie od liczby klatek */
  const rate = (n: number): boolean => Math.random() < n * dt
  switch (s.kind) {
    case 'gejzer': {
      const u = (time + (hash(s.x, s.y, 3) % GEYSER_MS)) % GEYSER_MS
      if (u > SPOUT_MS) {
        if (rate(1.6)) puffs.add(x + some(0.3), 0.75, z + some(0.3), {color: '#f2f7f9', size: 0.14, grow: 3, life: 2.4, vy: 0.5})
        return
      }
      const force = Math.sin((u / SPOUT_MS) * Math.PI) ** 0.5
      for (let i = 0; i < 2; i++)
        puffs.add(x + some(0.22), 0.8, z + some(0.22), {
          color: i ? '#ffffff' : '#c9ebf4',
          size: 0.2,
          grow: 1.9,
          life: 1.7,
          vx: some(0.9),
          vz: some(0.9),
          vy: 9.5 * force + some(1.4),
          fall: 9
        })
      if (rate(7))
        puffs.add(x + some(0.8), 3.6 * force + some(1.6), z + some(0.8), {color: '#f4f9fb', size: 0.5, grow: 2.6, life: 2.6, vy: 0.5})
      return
    }
    case 'wulkan':
      if (rate(4)) {
        const color = ['#5a5058', '#6e636a', '#453d44'][Math.floor(Math.random() * 3)]!
        puffs.add(x + some(1.2), 11.2, z + some(1.2), {color, size: 0.75, grow: 3, life: 5, vy: 1.5, vx: some(0.4), vz: some(0.4)})
      }
      if (rate(5))
        puffs.add(x + some(1), 11, z + some(1), {
          kind: 'iskra',
          color: '#ff9a2a',
          size: 0.12,
          life: 1.5,
          vx: some(3),
          vz: some(3),
          vy: 5 + some(2),
          fall: 7
        })
      return
    case 'wodospad':
      if (rate(9))
        puffs.add(x + some(1.9), 0.25, z - 0.9 + some(0.7), {
          color: '#eefafd',
          size: 0.24,
          grow: 2.6,
          life: 1.5,
          vy: 0.7,
          vx: some(0.8),
          vz: 0.3
        })
      return
    case 'zrodla':
      if (rate(4)) {
        const [dx, dz] = (
          [
            [-1.6, -1.5],
            [1.7, -1.3],
            [-1.9, 1.7],
            [0.9, 1.2]
          ] as const
        )[Math.floor(Math.random() * 4)]!
        puffs.add(x + dx + some(1.4), 0.4, z + dz + some(1.4), {color: '#fbfdfd', size: 0.18, grow: 3, life: 3, vy: 0.42})
      }
      return
    case 'meteoryt':
      if (rate(1.4))
        puffs.add(x + some(1.6), 0.9, z + some(1.6), {kind: 'iskra', color: '#8af5d0', size: 0.09, life: 2, vy: 0.9, drift: 0.2})
  }
}

/** Krainy z punktu widzenia gracza: klimat pod kamerą, napis przy odkryciu i życie w cudach natury */
export const krainy: NowaCecha = ({view, self}) => {
  const seen = new Seen()
  let checked = 0
  let near: Sight[] = []
  /** Kraina musi się utrzymać przez chwilę, inaczej spacer wzdłuż granicy sypałby napisami */
  let candidate: BiomeId | null = null
  let since = 0

  return {
    update(f) {
      const time = serverNow()
      const {focus, distance, inside} = view.stage
      settle(view.stage, focus.x, focus.z, f.dt, yearAt(time), weatherNow(time))
      if (f.now - checked > 700) {
        checked = f.now
        near = world.gen
          .sightsIn(focus.x - 60, focus.z - 60, focus.x + 60, focus.z + 60)
          .filter(s => world.explored.size === 0 || Math.hypot(s.x - focus.x, s.y - focus.z) < 60)
        ui.land = world.biome(Math.floor(self.x), Math.floor(self.y))
        if (ui.me) discover(f.now)
      }
      if (distance < 66 || inside > 0.5) for (const s of near) stir(s, view.puffs, time, Math.min(f.dt, 0.1))
    }
  }

  function discover(now: number): void {
    const [x, y] = [Math.floor(self.x), Math.floor(self.y)]
    const {a, t} = world.gen.blend(x, y)
    const id = ui.land
    if (id !== candidate) {
      candidate = id
      since = now
    }
    // Na samej granicy jeszcze nie wiadomo, gdzie się jest
    if (a >= 0 && t < 0.38 && now - since > 1300 && seen.first(id)) toast(`${tr(BIOMES[id])}. ${tr(BIOME[id].motto)}`, 'info')
    const sight = near.find(s => Math.hypot(s.x - x, s.y - y) < s.size / 2 + 9)
    if (sight && seen.first(sight.id))
      toast(tr('{co}: „{nazwa}”. Warto było.', {co: tr(sightType(sight.kind).what), nazwa: tr(sight.name)}), 'dobrze')
  }
}
