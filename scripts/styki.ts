/**
 * Tablica styków: wszystko, co w grze łączy się z drogą, położone obok siebie na płaskiej łące. Robi z tego świat dla makiety.
 *
 *   node scripts/styki.ts                       wszystkie arkusze, wieś i miasto
 *   node scripts/styki.ts drogi                 jeden arkusz
 *   node scripts/zdjecie.mjs "dane=styki-drogi&x=30&y=15&odleglosc=40&nachylenie=80" styki.png
 *
 * Pliki trafiają do .podglad, a z końcówką -miasto stoją w miejscowości, więc mają krawężniki i chodniki.
 */
import {raise} from '../tests/pomoc.ts'
import {mkdirSync, writeFileSync} from 'node:fs'
import {chunkKey, type Dir, dirTo, DX, DY, opposite, type Point, tileKey, toChunk} from '../src/shared/geo.ts'
import {CAR_ROADS, ROADS, scina, WALKWAYS} from '../src/shared/drogi.ts'
import {trackLimits} from '../src/shared/balance.ts'
import {BRIDGES} from '../src/shared/catalog/mosty.ts'
import {PRZEKROJE} from '../src/shared/pasy.ts'
import {wPoprzek} from '../src/shared/przejazdy.ts'
import {planujTramwaj} from '../src/shared/tramwaj.ts'
import {plotAt} from '../src/shared/ziemia.ts'
import type {Action} from '../src/shared/protocol.ts'
import {obrotyNaSkos} from '../src/shared/naSkosie.ts'
import {Terrain} from '../src/shared/worldgen.ts'
import {nawierzchnia, type Ulice, ulice} from '../tests/ulice.ts'

interface Arkusz {
  w: number
  h: number
  uklad(m: Ulice, stol: Stol): void
}
/** Kładzie pola wprost do świata, bo narzędzie gry nie zamieni lepszej nawierzchni na gorszą */
interface Stol {
  linia(kind: number, ...punkty: [number, number][]): void
  /** Droga położona narzędziem gry; gdy gra odmówi, wypisuje dlaczego */
  droga(przekroj: number | string, kind: string, ...punkty: [number, number][]): void
  tor(layer: 'rail' | 'tram', ...punkty: [number, number][]): void
  woda(x0: number, y0: number, x1: number, y1: number): void
  las(x0: number, y0: number, x1: number, y1: number): void
  /** Każda inna czynność gry; miejsce w polach arkusza dodaje się samo */
  rob(akcja: Action & {x: number; y: number}): void
  /** Gotowy budynek, od razu z materiałami */
  dom(type: string, x: number, y: number, turn: number): void
  /** Most na wschód od pierwszego pola wody */
  most(id: string, x: number, y: number, n: number): void
}

const id = (key: number | string): number => (typeof key === 'number' ? key : key === '' ? 0 : PRZEKROJE.find(p => p.key === key)!.id)
const auta = CAR_ROADS.map(r => r.id)
const piesze = WALKWAYS.map(r => r.id)
const MOSTY = [...BRIDGES.values()].filter(b => b.carries.includes('auto') || b.carries.includes('pieszo'))

const ARKUSZE: Record<string, Arkusz> = {
  /** Każda nawierzchnia dla aut z każdą inną, na wprost */
  drogi: {
    w: auta.length * 6 + 2,
    h: auta.length * 2,
    uklad: (_, s) =>
      auta.forEach((a, y) => {
        auta.forEach((b, i) => {
          s.linia(a, [i * 6, y * 2], [i * 6 + 2, y * 2])
          s.linia(b, [i * 6 + 3, y * 2], [i * 6 + 5, y * 2])
          s.linia(-1, [i * 6 + 2, y * 2], [i * 6 + 3, y * 2])
          if (i) s.linia(-1, [i * 6 - 1, y * 2], [i * 6, y * 2])
        })
      })
  },
  /** Boczna droga dochodzi do przelotowej, a z drugiej strony krzyżuje się z nią */
  odnogi: {
    w: auta.length * 5,
    h: auta.length * 6,
    uklad: (_, s) =>
      auta.forEach((a, k) => {
        const y = k * 6 + 3
        s.linia(a, [0, y], [auta.length * 5 - 1, y])
        auta.forEach((b, i) => {
          const x = i * 5 + 2
          s.linia(b, [x, y - 2], [x, y - 1])
          s.linia(-1, [x, y - 1], [x, y])
          if (i % 2) return
          s.linia(b, [x, y + 1], [x, y + 2])
          s.linia(-1, [x, y], [x, y + 1])
        })
      })
  },
  /** Chodnik z chodnikiem: na wprost, w bok i jako plac */
  chodniki: {
    w: piesze.length * 6 + 2,
    h: piesze.length * 4,
    uklad: (_, s) =>
      piesze.forEach((a, k) => {
        const y = k * 4 + 1
        piesze.forEach((b, i) => {
          s.linia(a, [i * 6, y], [i * 6 + 2, y])
          s.linia(b, [i * 6 + 3, y], [i * 6 + 5, y])
          s.linia(-1, [i * 6 + 2, y], [i * 6 + 3, y])
          if (i) s.linia(-1, [i * 6 - 1, y], [i * 6, y])
          s.linia(b, [i * 6 + 1, y + 1], [i * 6 + 1, y + 2])
          s.linia(-1, [i * 6 + 1, y], [i * 6 + 1, y + 1])
        })
      })
  },
  /** Chodnik dochodzi do każdej drogi z boku i kończy ją na wprost */
  przejscia: {
    w: piesze.length * 7 + 4,
    h: auta.length * 5,
    uklad: (_, s) =>
      auta.forEach((a, k) => {
        const y = k * 5 + 2
        s.linia(a, [0, y], [piesze.length * 7 - 1, y])
        piesze.forEach((b, i) => {
          const x = i * 7 + 2
          s.linia(b, [x, y - 2], [x, y - 1])
          s.linia(-1, [x, y - 1], [x, y])
          s.linia(b, [x + 3, y + 1], [x + 3, y + 2])
          s.linia(-1, [x + 3, y], [x + 3, y + 1])
        })
        s.linia(piesze[k % piesze.length]!, [piesze.length * 7, y], [piesze.length * 7 + 3, y])
        s.linia(-1, [piesze.length * 7 - 1, y], [piesze.length * 7, y])
      })
  },
  /** Zwykła droga przechodzi w każdy przekrój i z powrotem, a potem w następny przekrój wprost */
  przekroje: {
    w: 74,
    h: PRZEKROJE.length * 8,
    uklad: (_, s) =>
      PRZEKROJE.forEach((p, k) => {
        const y = k * 8 + 3
        const kind = p.roads.includes('asfalt') ? 'asfalt' : p.roads.at(-1)!
        const next = PRZEKROJE.find((q, i) => i > k && q.roads.includes(kind)) ?? PRZEKROJE.find(q => q.roads.includes(kind) && q !== p)!
        s.droga(0, kind, [0, y], [9, y])
        s.droga(p.id, kind, [9, y], [24, y])
        s.droga(next.id, kind, [24, y], [40, y])
        s.droga(0, kind, [40, y], [50, y])
        s.droga(p.id, kind, [55, y], [70, y])
        s.droga(0, 'polna', [70, y], [73, y])
      })
  },
  /** Aleje, w które z boku wchodzą zwykłe drogi i chodniki */
  wloty: {
    w: 60,
    h: PRZEKROJE.length * 12,
    uklad: (_, s) =>
      PRZEKROJE.forEach((p, k) => {
        const y = k * 12 + 5
        const kind = p.roads.includes('asfalt') ? 'asfalt' : p.roads.at(-1)!
        s.droga(p.id, kind, [0, y], [59, y])
        s.droga(0, 'polna', [8, y - 5], [8, y])
        s.droga(0, 'asfalt', [18, y - 5], [18, y + 5])
        s.droga('2+2', 'asfalt', [30, y - 5], [30, y + 5])
        s.droga(0, 'plytki', [42, y - 5], [42, y])
        s.droga(0, 'deptak', [50, y + 5], [50, y])
      })
  },
  /** Skosy: zakręt, widełki, skrzyżowanie i zmiana nawierzchni na skosie */
  skosy: {
    w: 60,
    h: 10 * 12,
    uklad: (_, s) =>
      auta.forEach((a, k) => {
        const y = k * 12
        const b = ROADS[auta[(k + 1) % auta.length]!]!.key
        const key = ROADS[a]!.key
        s.droga(0, key, [0, y + 1], [4, y + 1], [12, y + 9], [18, y + 9])
        s.droga(0, key, [18, y + 2], [22, y + 2], [26, y + 6])
        s.linia(nawierzchnia(b), [27, y + 7], [29, y + 9], [34, y + 9])
        s.linia(-1, [26, y + 6], [27, y + 7])
        s.droga(0, key, [36, y + 9], [44, y + 1], [50, y + 1])
        s.droga(0, b, [36, y + 1], [44, y + 9])
        s.droga(0, 'plytki', [52, y + 1], [54, y + 1], [58, y + 5], [58, y + 9])
      })
  },
  /** Przejazdy: kolej i tramwaj na wprost i na skos, przez zwykłą drogę, przez każdy przekrój i przez drogę na skos */
  przejazdy: {
    w: 76,
    h: (PRZEKROJE.length + 3) * 12,
    uklad: (m, s) => {
      const drogi: [number, string][] = [
        [0, 'polna'],
        [0, 'asfalt'],
        ...PRZEKROJE.map((p): [number, string] => [p.id, p.roads.includes('asfalt') ? 'asfalt' : p.roads.at(-1)!])
      ]
      drogi.forEach(([id, kind], k) => {
        const y = k * 12 + 5
        s.droga(id, kind, [0, y], [66, y])
        s.tor('rail', [6, y - 5], [6, y + 5])
        s.tor('rail', [14, y - 5], [24, y + 5])
        s.tor('rail', [36, y - 5], [26, y + 5])
        s.tor('tram', [40, y - 5], [40, y + 5])
        s.tor('tram', [44, y - 5], [54, y + 5])
        s.tor('tram', [66, y - 5], [56, y + 5])
      })
      const y = drogi.length * 12
      s.droga(0, 'asfalt', [0, y], [10, y + 10])
      s.tor('rail', [0, y + 5], [10, y + 5])
      s.droga(0, 'asfalt', [14, y], [24, y + 10])
      s.tor('rail', [24, y], [14, y + 10])
      s.droga(0, 'asfalt', [28, y], [38, y + 10])
      s.tor('tram', [28, y + 5], [38, y + 5])
      s.droga(0, 'asfalt', [42, y], [52, y + 10])
      s.tor('tram', [52, y], [42, y + 10])
      // Na zmianę pełne rogatki, półrogatki i same światła
      for (const c of m.g.world.crossings.values()) {
        c.category = (['A', 'B', 'C'] as const)[Math.floor(c.y / 12) % 3]!
        // Tam, gdzie ktoś utknął, rogatki leżą
        if (c.x % 2 || wPoprzek(m.g.world, c.x, c.y)?.skraj === 0) continue
        m.g.world.obstacles.set(tileKey(c.x, c.y), {x: c.x, y: c.y, kind: 'auto', variant: c.x, nerve: 2, until: 1e9, by: null})
      }
    }
  },
  /** Każdy przekrój na skos: esy, zakręt ze strony na stronę, ślepy koniec, skrzyżowanie między skosami i tory w poprzek */
  ukosy: {
    w: 100,
    h: PRZEKROJE.length * 26,
    uklad: (_, s) =>
      PRZEKROJE.forEach((p, k) => {
        const y = k * 26 + 3
        const kind = p.roads.includes('asfalt') ? 'asfalt' : p.roads.at(-1)!
        s.droga(p.id, kind, [0, y + 16], [8, y + 16], [20, y + 4], [32, y + 4], [44, y + 16], [52, y + 16])
        s.droga(0, 'asfalt', [26, y - 2], [26, y + 14])
        s.tor('rail', [14, y], [14, y + 20])
        s.tor('tram', [38, y], [38, y + 20])
        s.droga(p.id, kind, [58, y + 20], [58, y + 14], [68, y + 4], [78, y + 4])
        s.droga(p.id, kind, [82, y + 16], [88, y + 16], [96, y + 8])
      })
  },
  /** Aleje z torowiskiem: tory na prostej, na skosie i na łuku, przecznica, przejazd kolejowy i zwykła ulica na końcu */
  aleje: {
    w: 76,
    h: 4 * 28,
    uklad: (m, s) =>
      PRZEKROJE.filter(p => p.srodek === 'torowisko').forEach((p, k) => {
        const y = k * 28 + 18
        s.droga(p.id, 'asfalt', [4, y], [18, y], [28, y - 10], [60, y - 10], [60, y + 6])
        s.droga(0, 'asfalt', [0, y], [4, y])
        s.droga(0, 'asfalt', [38, y - 17], [38, y - 3])
        s.tor('rail', [48, y - 17], [48, y - 2])
        const plan = planujTramwaj(m.g.world, {x: 10, y: 4 + y}, {x: 64, y: 8 + y}, trackLimits(30), p.wide % 2 === 0)
        if (!plan || plan.ciasno) console.log(`  aleje: ${p.key} nie mieści torów`)
        for (const {path} of plan?.tory ?? []) s.tor('tram', ...path.map((q): [number, number] => [q.x - 4, q.y - 4]))
        // Krowa na torze tramwajowym
        const [x, z] = [34, y - 6]
        m.g.world.obstacles.set(tileKey(x, z), {x, y: z, kind: 'krowa', variant: 0, nerve: 3, until: 1e9, by: null})
      })
  },
  /** Drogi przez las: pobocze przy prostej, na skosie, na skrzyżowaniu i przy alei, a przy ścieżce drzewa stoją jak stały */
  las: {
    w: 60,
    h: 50,
    uklad: (_, s) => {
      s.las(0, 0, 60, 50)
      s.droga(0, 'asfalt', [0, 4], [16, 4], [24, 12], [40, 12])
      s.droga(0, 'polna', [8, 4], [8, 20])
      s.droga(0, 'plytki', [30, 12], [30, 2])
      s.droga('2+2', 'asfalt', [0, 26], [14, 26], [26, 38], [44, 38])
      s.droga('2+2-bariera', 'ekspresowka', [40, 26], [58, 26])
    }
  },
  /** Końce autostrad i ekspresówek: w każdą drogę, w siebie nawzajem i w skrzyżowanie, a do tego wlot z boku */
  autostrady: {
    w: 66,
    h: 8 * 12,
    uklad: (_, s) =>
      (
        [
          [0, 'asfalt', '2+2-bariera', 'autostrada', 0, 'asfalt'],
          [0, 'polna', '2+2-bariera', 'ekspresowka', '2+2', 'asfalt'],
          ['2+2', 'asfalt', '2+2-bariera', 'autostrada', '2+2-bariera', 'ekspresowka'],
          [0, 'ekspresowka', '3+3-bariera', 'autostrada', '2+2-bariera', 'autostrada'],
          ['2+2-bariera', 'autostrada', '4+4-bariera', 'autostrada', 0, 'asfalt'],
          [0, 'asfalt', 0, 'autostrada', 0, 'asfalt'],
          ['3+3', 'asfalt', '3+3-bariera', 'autostrada', '2+1', 'asfalt'],
          ['2+2-bariera', 'autostrada', '2+2-bariera', 'autostrada', '2+2-bariera', 'autostrada']
        ] as [number | string, string, number | string, string, number | string, string][]
      ).forEach(([a, x, b, y, c, z], k) => {
        const o = k * 12 + 5
        s.droga(a, x, [0, o], [20, o])
        s.droga(c, z, [46, o], [65, o])
        s.droga(b, y, [20, o], [46, o])
        if (k < 7) return
        // Autostrada między skrzyżowaniami i z jednym wlotem w środku
        s.droga(0, 'asfalt', [12, o - 5], [12, o + 5])
        s.droga(0, 'asfalt', [32, o + 6], [32, o])
        s.droga('2+2', 'asfalt', [54, o - 5], [54, o + 5])
      })
  },
  /** Rzeka przez całą łąkę i autostrada, która do niej dochodzi: do podglądu mostów i estakady z `narzedzie=` w makiecie */
  przeprawy: {
    w: 60,
    h: 50,
    uklad: (_, s) => {
      s.woda(24, -4, 27, 54)
      s.droga('2+2-bariera', 'autostrada', [0, 10], [14, 10])
      s.droga(0, 'asfalt', [8, 24], [23, 24])
      s.droga(0, 'asfalt', [14, 34], [14, 24])
    }
  },
  /** Przystanie i dworce z drogą do każdej: z rampą dla aut i bez niej, w asfalcie, kostce i polnej */
  porty: {
    w: 84,
    h: 40,
    uklad: (_, s) => {
      s.woda(-4, 22, 90, 50)
      for (const [i, [type, kind, deep, przekroj]] of (
        [
          ['woda-rampa', 'asfalt', 1, 0],
          ['woda-przeprawa', 'asfalt', 2, 0],
          ['woda-terminal', 'kostka', 2, 0],
          ['woda-baza', 'asfalt', 3, '2+2'],
          ['woda-dworzec', 'asfalt', 3, 0],
          ['woda-rampa', 'polna', 1, 0],
          ['woda-keja', 'kamienna', 2, 0]
        ] as [string, string, number, number | string][]
      ).entries()) {
        const x = 5 + i * 12
        s.rob({t: 'stacja', layer: 'woda', x, y: 22, axis: 2, type})
        s.droga(przekroj, kind, [x, 4], [x, 21 - deep])
      }
    }
  },
  /** Domy, sklepy i wieżowiec przodem do drogi na skos, po obu jej stronach, a obok zwykła ulica do porównania */
  naskos: {
    w: 44,
    h: 30,
    uklad: (_, s) => {
      s.droga(0, 'asfalt', [2, 2], [22, 22], [40, 22])
      for (const [i, type] of ['chalupa', 'kostkaprl', 'goralski', 'ksiegarnia', 'kamlodzka', 'holenderski', 'drapacz'].entries())
        s.dom(type, 6 + i * 2, 4 + i * 2, 4)
      s.rob({t: 'budynek', type: 'chalupa', x: 4, y: 2, turn: 4})
      for (const [i, type] of ['blizniak', 'szeregowiec', 'cukiernia', 'slomiany', 'zegarmistrz', 'kamwarszawska'].entries())
        s.dom(type, 4 + i, 6 + i, 6)
      for (const [i, type] of ['chalupa', 'kostkaprl', 'ksiegarnia', 'goralski'].entries()) s.dom(type, 27 + i * 2, 21, 0)
    }
  },
  /** To samo przy alei: domy wszędzie, gdzie gra pozwala stanąć frontem do skosu */
  naskosAleja: {
    w: 40,
    h: 40,
    uklad: (m, s) => {
      s.droga('2+2', 'asfalt', [2, 6], [8, 6], [30, 28], [38, 28])
      const typy = ['chalupa', 'ksiegarnia', 'kamlodzka', 'goralski', 'cukiernia']
      let i = 0
      for (let x = 0; x < 40; x++)
        for (let y = 0; y < 40; y++) {
          const {world} = m.g
          if (world.road(x + 4, y + 4) || scina(world, x + 4, y + 4)) continue
          const [turn] = obrotyNaSkos(world, x + 4, y + 4)
          if (turn !== undefined) s.dom(typy[i++ % typy.length]!, x, y, turn)
        }
    }
  },
  /** Mosty: każda nawierzchnia wjeżdża na most, a z drugiej strony czeka inna; po drodze chodniki na kładkach */
  mosty: {
    w: 60,
    h: Math.ceil(MOSTY.length / 2) * 8,
    uklad: (m, s) =>
      MOSTY.forEach((b, i) => {
        const [x, y] = [(i % 2) * 30, Math.floor(i / 2) * 8 + 3]
        const n = Math.max(b.min ?? 1, Math.min(4, b.max))
        const auto = b.carries.includes('auto')
        const kinds = auto ? auta : piesze
        const [a, c] = [ROADS[kinds[i % kinds.length]!]!.key, ROADS[kinds[(i + 1) % kinds.length]!]!.key]
        s.woda(x + 10, y - 3, x + 9 + n, y + 4)
        s.most(b.id, x + 10, y, n)
        // Kładka ma własne deski, więc chodnik kończy się na brzegu
        s.droga(0, a, [x, y], [x + (auto ? 10 + n : 9), y])
        s.droga(0, c, [x + 10 + n + Number(auto), y], [x + 20 + n, y])
        if (auto) s.linia(-1, [x + 10 + n, y], [x + 11 + n, y])
      })
  }
}

function zbuduj(nazwa: string, {w, h, uklad}: Arkusz, miasto: boolean): void {
  const m = ulice(Math.max(w, h) + 12)
  const {world, game} = m.g
  const [ox, oy] = [4, 4]
  const woda: [number, number, number, number][] = []
  const las: typeof woda = []
  const lezy = (list: typeof woda, x: number, y: number): boolean => list.some(([a, b, c, d]) => x >= a && y >= b && x <= c && y <= d)
  world.kind = (x, y) => (lezy(woda, x, y) ? Terrain.RIVER : lezy(las, x, y) ? Terrain.FOREST : Terrain.GRASS)
  world.towns.clear()
  world.plots.clear()
  const trasa = (punkty: [number, number][]): Point[] => {
    const out: Point[] = [{x: ox + punkty[0]![0], y: oy + punkty[0]![1]}]
    for (const [tx, ty] of punkty.slice(1)) {
      let {x, y} = out.at(-1)!
      while (x !== ox + tx || y !== oy + ty) out.push({x: (x += Math.sign(ox + tx - x)), y: (y += Math.sign(oy + ty - y))})
    }
    return out
  }
  uklad(m, {
    linia(kind, ...punkty) {
      const pola = trasa(punkty)
      pola.forEach((q, i) => {
        if (kind >= 0) world.setTile('surface', q.x, q.y, kind)
        if (!i) return
        const p = pola[i - 1]!
        const d = dirTo(p.x, p.y, q.x, q.y) as Dir
        world.link('road', p.x, p.y, d)
        world.link('road', p.x + DX[d], p.y + DY[d], opposite(d))
      })
    },
    droga(przekroj, kind, ...punkty) {
      const pola = trasa(punkty)
      const mid = pola[pola.length >> 1]!
      m.g.put(m.p, mid.x, mid.y)
      const wynik = game.act(m.p.id, {t: 'droga', path: pola.map(q => [q.x, q.y]), kind: nawierzchnia(kind), przekroj: id(przekroj)})
      if (!wynik.ok) console.log(`  ${nazwa}: ${kind} ${przekroj} ${JSON.stringify(punkty)}: ${JSON.stringify(wynik.error)}`)
    },
    tor(layer, ...punkty) {
      const pola = trasa(punkty)
      const mid = pola[pola.length >> 1]!
      m.g.put(m.p, mid.x, mid.y)
      const wynik = game.act(m.p.id, {t: 'tor', layer, path: pola.map(q => [q.x, q.y])})
      if (!wynik.ok) console.log(`  ${nazwa}: ${layer} ${JSON.stringify(punkty)}: ${JSON.stringify(wynik.error)}`)
    },
    rob(akcja) {
      const [x, y] = [ox + akcja.x, oy + akcja.y]
      m.g.put(m.p, x, y)
      const wynik = game.act(m.p.id, {...akcja, x, y} as Action)
      if (!wynik.ok) console.log(`  ${nazwa}: ${JSON.stringify(akcja)}: ${JSON.stringify(wynik.error)}`)
    },
    dom(type, x, y, turn) {
      try {
        raise(m.g, m.p, type, {x: ox + x, y: oy + y}, turn)
      } catch (e) {
        console.log(`  ${nazwa}: ${type} [${x}, ${y}]: ${String(e)}`)
      }
    },
    most(type, x, y, n) {
      m.g.put(m.p, ox + x, oy + y)
      const wynik = game.act(m.p.id, {t: 'most', type, x: ox + x, y: oy + y, dir: 2, n})
      if (!wynik.ok) console.log(`  ${nazwa}: most ${type}: ${JSON.stringify(wynik.error)}`)
    },
    woda: (x0, y0, x1, y1) => void woda.push([ox + x0, oy + y0, ox + x1, oy + y1]),
    las: (x0, y0, x1, y1) => void las.push([ox + x0, oy + y0, ox + x1, oy + y1])
  })
  const chunks = []
  for (let cx = -1; cx <= toChunk(w + ox) + 1; cx++)
    for (let cy = -1; cy <= toChunk(h + oy) + 1; cy++) {
      const c = game.chunkInfo(chunkKey(cx, cy))
      // Miejscowość zajmuje wszystko albo nic: ta sama droga ma wtedy krawężniki albo pobocze
      const plots = new Set<number>()
      if (miasto) for (let i = 0; i < 32; i++) for (let j = 0; j < 32; j++) plots.add(plotAt(cx * 32 + i, cy * 32 + j))
      // Warstwa to widok na bufor, a zapis potrzebuje samych bajtów
      for (const layer of ['rail', 'tram', 'road', 'wire', 'surface', 'pasy'] as const) if (c[layer]) c[layer] = new Uint8Array(c[layer])
      chunks.push({...c, plots: [...plots].map(p => [p, 1]), parcels: [], players: []})
    }
  const plain = (_key: string, value: unknown): unknown =>
    value instanceof Uint8Array || value instanceof Uint16Array
      ? {b64: Buffer.from(value.buffer, value.byteOffset, value.byteLength).toString('base64')}
      : value
  const towns = miasto ? [{id: 1, name: 'Styki', x: -500, y: -500, population: 1200, owner: null, ownerName: null}] : []
  const data = {seed: 7, plasko: true, woda, las, center: {x: ox + w / 2, y: oy + h / 2}, me: m.p.id, towns, chunks, motions: []}
  mkdirSync('.podglad', {recursive: true})
  writeFileSync(`.podglad/styki-${nazwa}${miasto ? '-miasto' : ''}.json`, JSON.stringify(data, plain))
  console.log(`styki-${nazwa}${miasto ? '-miasto' : ''}: ${w}x${h}`)
}

const chce = process.argv.slice(2)
for (const [nazwa, arkusz] of Object.entries(ARKUSZE))
  if (!chce.length || chce.includes(nazwa)) for (const miasto of [false, true]) zbuduj(nazwa, arkusz, miasto)
