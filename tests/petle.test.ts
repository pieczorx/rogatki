import {describe, expect, it} from 'vitest'
import type {Station, Train} from '../src/server/types.ts'
import {type Dir, type Point, tileKey} from '../src/shared/geo.ts'
import {say} from '../src/shared/i18n/tlumacz.ts'
import {trackLimits} from '../src/shared/balance.ts'
import {headingAt, headTile} from '../src/shared/motion.ts'
import {planLoop} from '../src/shared/semafory.ts'
import {specOf} from '../src/server/sim/trains.ts'
import {Plac} from './plac.ts'

const DIESEL = 'sa133'

/**
 * Kształty, które gracze naprawdę budują: peron z torami po obu stronach, tory pociągnięte dalej i spięte w pętlę.
 * Pociąg ma jechać do przodu, a zawracać tylko tam, gdzie naprawdę nie ma jak objechać.
 */

interface Jazda {
  nawroty: number
  wizyty: Map<number, number>
  kraksy: number
  /** Ile razy czoło przejechało przez pole w danym kierunku: `klucz * 8 + kierunek` */
  ruch: Map<number, number>
}

/** Jeździ `s` sekund i liczy postoje, zmiany kabiny i to, którędy kto jechał */
function jezdzi(g: Plac, pociagi: readonly Train[], s: number): Jazda {
  const out: Jazda = {nawroty: 0, wizyty: new Map(), kraksy: 0, ruch: new Map()}
  const byl = new Map<Train, {x: number; y: number; d: Dir | null; status: string}>()
  g.run(s, () => {
    for (const t of pociagi) {
      const {x, y} = headTile(t.motion)
      const d = headingAt(t.motion, t.motion.seg)
      const old = byl.get(t)
      if (t.status === 'zderzenie' && old?.status !== 'zderzenie') out.kraksy++
      if (t.status === 'stacja' && old?.status !== 'stacja') out.wizyty.set(t.id, (out.wizyty.get(t.id) ?? 0) + 1)
      // Czoło, które przeskoczyło na drugi koniec składu
      if (old && Math.max(Math.abs(old.x - x), Math.abs(old.y - y)) > 2) out.nawroty++
      if (d !== null && (old?.x !== x || old.y !== y)) {
        const key = tileKey(x, y) * 8 + d
        out.ruch.set(key, (out.ruch.get(key) ?? 0) + 1)
      }
      byl.set(t, {x, y, d, status: t.status})
    }
  })
  return out
}

const razem = (j: Jazda): number => [...j.wizyty.values()].reduce((a, b) => a + b, 0)
const przez = (j: Jazda, p: Point, d: Dir): number => j.ruch.get(tileKey(p.x, p.y) * 8 + d) ?? 0

describe('pętla zamiast zawracania', () => {
  it('na wahadle z pętlą na jednym końcu pociąg objeżdża ją, a zawraca tylko na ślepym', () => {
    const g = new Plac()
    g.tor([
      [0, 0],
      [100, 0]
    ])
    g.tor([
      [100, 0],
      [104, 0],
      [106, 2],
      [106, 6],
      [104, 8],
      [98, 8],
      [96, 6],
      [96, 4],
      [92, 0]
    ])
    const [a, b] = [g.stop('A', 6), g.stop('B', 80)]
    const t = g.pociag(DIESEL, 12)
    g.zatrudnij(t, [b, a], 'wahadlo')
    const j = jezdzi(g, [t], 400)
    const [naA, naB] = [Math.floor(razem(j) / 2), Math.ceil(razem(j) / 2)]
    expect(razem(j)).toBeGreaterThan(12)
    // Raz na obieg, na ślepym końcu przy A, a przy B ani razu
    expect(Math.abs(j.nawroty - naA)).toBeLessThanOrEqual(1)
    expect(naB).toBeGreaterThan(0)
  })

  it('z pętlami na obu końcach nie zawraca wcale', () => {
    const g = new Plac()
    g.tor([
      [10, 0],
      [100, 0],
      [104, 4],
      [104, 6],
      [100, 10],
      [96, 6],
      [96, 4],
      [92, 0]
    ])
    g.tor([
      [10, 0],
      [6, 4],
      [6, 6],
      [10, 10],
      [14, 6],
      [14, 4],
      [18, 0]
    ])
    const [a, b] = [g.stop('A', 30), g.stop('B', 80)]
    const t = g.pociag(DIESEL, 40)
    g.zatrudnij(t, [b, a], 'wahadlo')
    const j = jezdzi(g, [t], 400)
    expect(razem(j)).toBeGreaterThan(12)
    expect(j.nawroty).toBe(0)
  })

  it('peron z torami po obu stronach spiętymi w pętlę: trzy pociągi jadą w kółko, każdy kierunek swoim torem', () => {
    const g = new Plac()
    // Dwa tory przez całą linię, na obu końcach zawijas
    const gora = g.tor([
      [10, 0],
      [110, 0]
    ])
    const dol = g.tor([
      [110, 2],
      [10, 2]
    ])
    g.tor([
      [110, 0],
      [113, 0],
      [114, 1],
      [113, 2],
      [110, 2]
    ])
    g.tor([
      [10, 2],
      [7, 2],
      [6, 1],
      [7, 0],
      [10, 0]
    ])
    const [a, b] = ['A', 'B'].map((name, i) => Object.assign(g.stop(name, i ? 95 : 25), {type: 'rail-wyspa', side: 4 as Dir})) as [
      Station,
      Station
    ]
    const pociagi = [20, 45, 70].map((x, i) => g.pociag(DIESEL, x, 0, {name: `P${i}`}))
    for (const t of pociagi) g.zatrudnij(t, [b, a], 'wahadlo')
    const j = jezdzi(g, pociagi, 900)
    expect(j.kraksy).toBe(0)
    expect(j.nawroty).toBeLessThanOrEqual(1)
    expect(Math.min(...j.wizyty.values())).toBeGreaterThan(20)
    // W połowie drogi każdym torem jedzie się tylko w jedną stronę
    for (const tor of [gora, dol]) {
      const p = tor[50]!
      const [tam, zPowrotem] = [przez(j, p, 2), przez(j, p, 6)]
      expect(Math.min(tam, zPowrotem)).toBeLessThanOrEqual(1)
      expect(Math.max(tam, zPowrotem)).toBeGreaterThan(15)
    }
  })

  it('pociąg ustawiony na kole tyłem też jedzie przed siebie, dopóki to nie jest absurdalnie daleko', () => {
    const g = new Plac()
    g.tor([
      [4, 0],
      [60, 0],
      [64, 4],
      [64, 16],
      [60, 20],
      [4, 20],
      [0, 16],
      [0, 4],
      [4, 0]
    ])
    const [a, b] = [g.stop('A', 20), g.stop('B', 44, 20)]
    const t = g.pociag(DIESEL, 30)
    g.zatrudnij(t, [a, b])
    const j = jezdzi(g, [t], 300)
    expect(razem(j)).toBeGreaterThan(8)
    expect(j.nawroty).toBeLessThanOrEqual(1)
  })
})

describe('ciasno, ale bez kraks', () => {
  it('na krętym kole nikt nie wjeżdża w tył komuś, kto stoi albo zwalnia za zakrętem', () => {
    const g = new Plac()
    g.tor([
      [4, 0],
      [30, 0],
      [34, 4],
      [34, 8],
      [38, 12],
      [60, 12],
      [64, 16],
      [64, 24],
      [60, 28],
      [30, 28],
      [26, 24],
      [22, 24],
      [18, 28],
      [4, 28],
      [0, 24],
      [0, 4],
      [4, 0]
    ])
    // Przystanki tuż za łukami: kto za nimi staje, tego widać dopiero z bliska
    const [a, b] = [g.stop('A', 8), g.stop('B', 54, 28)]
    const pociagi = [DIESEL, 'drezyna', DIESEL, 'su160'].map((type, i) => g.pociag(type, 9 + i * 6, 0, {name: `P${i}`}))
    for (const t of pociagi) g.zatrudnij(t, [b, a])
    const j = jezdzi(g, pociagi, 900)
    expect(j.kraksy).toBe(0)
    expect(Math.min(...j.wizyty.values())).toBeGreaterThan(12)
  })

  it('sześć tramwajów na dwóch torach z pętlami na końcach jeździ kwadrans bez kraksy i bez cofania', () => {
    const g = new Plac()
    const tram = {layer: 'tram' as const, drut: true}
    const gora = g.tor(
      [
        [10, 0],
        [120, 0]
      ],
      tram
    )
    const dol = g.tor(
      [
        [120, 1],
        [10, 1]
      ],
      tram
    )
    g.tor(
      [
        [120, 0],
        [124, 0],
        [127, 3],
        [127, 5],
        [125, 7],
        [123, 5],
        [123, 4],
        [120, 1]
      ],
      tram
    )
    g.tor(
      [
        [10, 1],
        [6, 1],
        [3, -2],
        [3, -4],
        [5, -6],
        [7, -4],
        [7, -3],
        [10, 0]
      ],
      tram
    )
    // Rozjazdy w środku kuszą, żeby wjechać na tor, którym inni jadą naprzeciw
    for (const x of [40, 85])
      g.tor(
        [
          [x, 0],
          [x + 1, 1]
        ],
        tram
      )
    const stops = [20, 55, 95].map((x, i) => g.stop(`T${i}`, x, 0, {layer: 'tram'}))
    const wozy = [18, 32, 46, 64, 78, 104].map((x, i) => g.pociag('lodz-swing', x, 0, {layer: 'tram', name: `T${i}`}))
    for (const t of wozy) g.zatrudnij(t, stops, 'wahadlo')
    const j = jezdzi(g, wozy, 900)
    expect(j.kraksy).toBe(0)
    expect(j.nawroty).toBeLessThanOrEqual(2)
    expect(Math.min(...j.wizyty.values())).toBeGreaterThan(12)
    for (const tor of [gora, dol]) {
      const p = tor[60]!
      const [tam, zPowrotem] = [przez(j, p, 2), przez(j, p, 6)]
      expect(Math.min(tam, zPowrotem)).toBeLessThanOrEqual(2)
    }
  })
})

describe('jeden tor i mijanki, bez ani jednego semafora', () => {
  it('trzy pociągi na linii z dwiema mijankami jeżdżą kwadrans bez kraksy i bez stania nos w nos', () => {
    const g = new Plac()
    g.tor([
      [0, 0],
      [240, 0]
    ])
    for (const x of [70, 150])
      g.tor([
        [x, 0],
        [x + 1, 1],
        [x + 24, 1],
        [x + 25, 0]
      ])
    // Na końcach drugi peron obok: tam też trzeba się minąć
    for (const x of [2, 214])
      g.tor([
        [x, 0],
        [x + 1, 1],
        [x + 22, 1],
        [x + 23, 0]
      ])
    const [a, b] = [g.stop('A', 12), g.stop('B', 228)]
    const pociagi = [30, 110, 190].map((x, i) => g.pociag(DIESEL, x, 0, {name: `P${i}`}))
    for (const t of pociagi) g.zatrudnij(t, [b, a], 'wahadlo')
    const slowa = new Map<string, number>()
    let cofki = 0
    const byly = new Set<Train>()
    const j = jezdzi(g, pociagi, 60)
    expect(j.kraksy).toBe(0)
    g.run(840, () => {
      for (const t of pociagi) {
        const s = say(g.game.trainInfo(t).powod?.text ?? '')
        const ustepuje = s.startsWith('Ustępuje: cofa')
        if (ustepuje && !byly.has(t)) cofki++
        if (ustepuje) byly.add(t)
        else byly.delete(t)
        if (s) slowa.set(s, (slowa.get(s) ?? 0) + 1)
        expect(t.status).not.toBe('zderzenie')
      }
    })
    // Cofać musieli się najwyżej na początku
    expect(cofki).toBeLessThanOrEqual(3)
  })

  it('nowa mijanka od razu ma tyle pól, ile potrzebuje najdłuższy skład tej linii', () => {
    const g = new Plac()
    const tor = g.tor([
      [0, 0],
      [200, 0]
    ])
    const [a, b] = [g.stop('A', 8), g.stop('B', 190)]
    const srodek = tor[100]!
    const pol = (): number => g.do(g.p, {t: 'jaka-mijanka', layer: 'rail', ...srodek}).pol!
    // Bez pociągów nie ma do czego mierzyć
    expect(pol()).toBe(0)
    const t = g.pociag(DIESEL, 24)
    t.cars.push(...Array.from({length: 7}, () => ({type: 'wagon-111a'})))
    g.zatrudnij(t, [b, a])
    const trzeba = pol()
    expect(trzeba).toBeGreaterThan(specOf(t).length)
    const zwykla = planLoop(g.world, 'rail', srodek.x, srodek.y, trackLimits(30))
    const dluga = planLoop(g.world, 'rail', srodek.x, srodek.y, trackLimits(30), trzeba)
    if (!('pol' in zwykla) || !('pol' in dluga)) throw new Error('Mijanka się nie zmieściła')
    expect(zwykla.pol).toBeLessThan(trzeba)
    expect(dluga.pol).toBeGreaterThanOrEqual(trzeba)
    // Poza linią nikt o nic nie prosi
    expect(g.do(g.p, {t: 'jaka-mijanka', layer: 'tram', ...srodek}).pol).toBe(0)
  })

  it('gdy skład nie mieści się na mijance, gra mówi, ile pól ma, ile trzeba i gdzie to jest', () => {
    const g = new Plac()
    g.tor([
      [0, 0],
      [160, 0]
    ])
    const bok = g.tor([
      [76, 0],
      [77, 1],
      [81, 1],
      [82, 0]
    ])
    const [a, b] = [g.stop('A', 8), g.stop('B', 150)]
    const [t, o] = [g.pociag(DIESEL, 20), g.pociag(DIESEL, 138, 0, {name: 'Drugi'})]
    for (const q of [t, o]) q.cars.push(...Array.from({length: 4}, () => ({type: 'wagon-111a'})))
    g.zatrudnij(t, [b, a])
    g.zatrudnij(o, [a, b])
    const slowa = new Set<string>()
    let gdzie: Point | null = null
    g.run(120, () => {
      for (const q of [t, o]) {
        const p = g.game.trainInfo(q).powod
        if (!p) continue
        const s = say(p.text)
        slowa.add(s)
        if (s.includes('mijanka jest za krótka')) gdzie = {x: p.x, y: p.y}
      }
    })
    const zdanie = [...slowa].find(s => s.includes('mijanka jest za krótka'))
    expect(zdanie).toMatch(/^Czeka, bo mijanka jest za krótka: ma \d+ pól, a najdłuższy skład tej linii potrzebuje \d+\. Wydłuż ją\.$/)
    const [ma, trzeba] = zdanie!.match(/\d+/g)!.map(Number)
    expect(ma).toBeLessThan(trzeba!)
    expect(gdzie).not.toBeNull()
    expect(Math.abs(gdzie!.x - bok[3]!.x)).toBeLessThan(8)
  })
})
