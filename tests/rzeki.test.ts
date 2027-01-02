import {beforeAll, describe, expect, it, vi} from 'vitest'
import {ruchOf} from '../src/server/sim/ruchwodny.ts'
import {mooringNear} from '../src/server/sim/statki.ts'
import type {Player, Statek, Station} from '../src/server/types.ts'
import {STATKI, statekType} from '../src/shared/catalog/statki.ts'
import {bridgeType} from '../src/shared/catalog/mosty.ts'
import {glebokosc, NA_POLE, nieSzoruje, RZEKA_MAX, rzekaDla} from '../src/shared/glebokosc.ts'
import {say} from '../src/shared/i18n/tlumacz.ts'
import {sequence} from '../src/shared/random.ts'
import {isBuildable, Terrain} from '../src/shared/worldgen.ts'
import {przeplyniePod} from '../src/shared/przejscie.ts'
import {airOf, gdziePlywa} from '../src/shared/zegluga.ts'
import {TestGame} from './pomoc.ts'
import {statek} from './promy-pomoc.ts'
import {brzegi, drogaMiedzy, wynikMiedzy} from './woda.ts'

// Trasy liczą się na raty według prawdziwego zegara, a wynik ma być za każdym razem ten sam
beforeAll(() => void vi.spyOn(performance, 'now').mockReturnValue(0))

/** Prosta rzeka, jezioro albo morze w pasie `szer` pól; reszta to łąka */
const pas = (szer: number, kind: Terrain = Terrain.RIVER, licznik = {n: 0}) => ({
  kind: (_x: number, y: number): Terrain => (licznik.n++, y >= 0 && y < szer ? kind : Terrain.GRASS)
})

interface Przeprawa {
  x: number
  /** Pierwszy i ostatni rząd wody */
  y: number
  n: number
}
/** Miejsca, w których rzeka ma dokładnie `szer` pól od brzegu do brzegu */
function* przeprawy(g: TestGame, szer: number, seed: number): Generator<Przeprawa> {
  const los = sequence(seed)
  // Sam teren, bez wczytywania kawałków mapy z wioskami
  const {gen} = g.world
  for (let i = 0; i < 500_000; i++) {
    const [x, y] = [Math.floor((los() - 0.5) * 3000), Math.floor((los() - 0.5) * 3000)]
    if (gen.kind(x, y) !== Terrain.RIVER || !isBuildable(gen.kind(x, y - 1)) || !isBuildable(gen.kind(x, y + szer))) continue
    if (Array.from({length: szer}, (_, k) => gen.kind(x, y + k)).every(k => k === Terrain.RIVER)) yield {x, y, n: szer}
  }
}

/** Dwie przystanie naprzeciw siebie; null, gdy gra którejś odmówi */
function naprzeciw(g: TestGame, p: Player, {x, y, n}: Przeprawa, type: string): Station[] | null {
  const out: Station[] = []
  for (const [stoje, na] of [
    [y - 1, y],
    [y + n, y + n - 1]
  ] as const) {
    g.put(p, x, stoje)
    const r = g.game.act(p.id, {t: 'stacja', layer: 'woda', x, y: na, type})
    if (!r.ok) return null
    out.push(g.world.stations.get(r.id!)!)
  }
  return out
}

/** Ile razy statek dobił do kolejnej przystani w `minut` minut; null, gdy nie ma go gdzie zwodować albo nie ma trasy */
function rejsy(g: TestGame, p: Player, stacje: readonly Station[], type: string, minut: number): number | null {
  const [a] = stacje
  const at = mooringNear(g.game, {x: a!.x + 0.5, y: a!.y + 0.5}, statekType(type), 25)
  if (!at) return null
  const s: Statek = statek(g, p, type, a!)
  Object.assign(s, at)
  const {id} = g.do(p, {t: 'kapitan', statek: s.id})
  if (!g.game.act(p.id, {t: 'zatrudnij', train: id!, stops: stacje.map(o => o.id), tryb: 'wahadlo'}).ok) return null
  let [ile, przy] = [0, null as number | null]
  g.run(minut * 60, () => {
    const k = ruchOf(g.game).kursy.get(s.id)!
    if (k.przy === null || k.przy === przy) return
    ile++
    przy = k.przy
  })
  return ile
}

function bogacz(g: TestGame): Player {
  const p = g.join('ala')
  p.level = 40
  p.money = 1e9
  return p
}

describe('głębokość rzek', () => {
  it('każde pole szerokości to pół metra, aż do sześciu', () => {
    for (let szer = 1; szer <= 16; szer++)
      for (let y = 0; y < szer; y++) expect(glebokosc(pas(szer), 40, y), `${szer} pól`).toBe(Math.min(RZEKA_MAX, szer * NA_POLE))
    expect(glebokosc(pas(5), 40, 5)).toBe(0)
  })

  it('jezioro i morze są głębokie od razu, a dalej od brzegu jeszcze głębsze', () => {
    const [jezioro, morze] = [pas(30, Terrain.LAKE), pas(60, Terrain.OCEAN)]
    expect(glebokosc(jezioro, 5, 0)).toBe(4)
    expect(glebokosc(jezioro, 5, 14)).toBe(RZEKA_MAX)
    expect(glebokosc(morze, 5, 0)).toBe(10)
    expect(glebokosc(morze, 5, 12)).toBeGreaterThan(20)
    expect(glebokosc(morze, 5, 30)).toBe(40)
  })

  it('raz zmierzone dno jest zapamiętane', () => {
    const licznik = {n: 0}
    const rzeka = pas(9, Terrain.RIVER, licznik)
    const mierz = (): void => {
      for (let x = 0; x < 32; x++) for (let y = 0; y < 9; y++) glebokosc(rzeka, x, y)
    }
    mierz()
    licznik.n = 0
    mierz()
    expect(licznik.n).toBe(0)
  })

  it('pojedynczy głaz nie robi płycizny w środku nurtu', () => {
    const rzeka = pas(10)
    const zGlazem = {kind: (x: number, y: number): Terrain => (x === 40 && y === 5 ? Terrain.GRASS : rzeka.kind(x, y))}
    for (let x = 36; x <= 44; x++)
      for (let y = 0; y < 10; y++) expect(glebokosc(zGlazem, x, y), `${x} ${y}`).toBe(x === 40 && y === 5 ? 0 : 5)
  })

  it('w świecie serwer i przeglądarka liczą to samo, a dno opada stopniowo', () => {
    const {world: w} = new TestGame(undefined, 5)
    const sam = {kind: (x: number, y: number) => w.gen.kind(x, y)}
    const los = sequence(9)
    let [rzek, sasiadow, progow] = [0, 0, 0]
    for (let i = 0; i < 300_000 && rzek < 600; i++) {
      const [x, y] = [Math.floor((los() - 0.5) * 3000), Math.floor((los() - 0.5) * 3000)]
      if (sam.kind(x, y) !== Terrain.RIVER) continue
      // Świat wczytuje kawałki mapy z wioskami, więc jego pyta się rzadziej
      if (++rzek % 20 === 0) expect(glebokosc(w, x, y)).toBe(glebokosc(sam, x, y))
      for (const [u, v] of [
        [x + 1, y],
        [x, y + 1]
      ] as const) {
        if (sam.kind(u, v) !== Terrain.RIVER) continue
        sasiadow++
        if (Math.abs(glebokosc(sam, x, y) - glebokosc(sam, u, v)) > 1.5) progow++
      }
    }
    expect(rzek).toBe(600)
    // Próg jest tylko tam, gdzie wąska odnoga wpada do szerokiej rzeki
    expect(progow / sasiadow).toBeLessThan(0.05)
  })

  it('kajak wpłynie wszędzie, barka na szersze rzeki, a olbrzymy zostają na morzu', () => {
    const pola = (id: string): number | null => rzekaDla(statekType(id))
    expect(pola('kajak')).toBe(1)
    expect(pola('korbowy')).toBe(2)
    // Płytki, ale szeroki: na strumyku osiadłby na obu brzegach naraz
    expect(pola('poduszkowiec')).toBe(2)
    expect(pola('poducha')).toBe(4)
    expect(pola('przeprawa')).toBe(2)
    expect(pola('barka')).toBe(3)
    expect(pola('prom')).toBe(5)
    expect(pola('kontenerowiec')).toBeNull()
    expect(say(gdziePlywa(statekType('barka')))).toBe('Rzeki od 3 pól szerokości, jeziora i morze')
    for (const t of STATKI.values()) {
      expect(t.zanurzenie, t.id).toBeGreaterThan(0)
      // Na środek jeziora nie wejdą tylko ci, którzy nie wejdą też na rzekę
      expect(nieSzoruje(pas(40, Terrain.LAKE), t, 5, 20), t.id).toBe(rzekaDla(t) !== null)
      expect(nieSzoruje(pas(60, Terrain.OCEAN), t, 5, 20), t.id).toBe(true)
    }
  })

  it('pod mostem mieści się to, co niskie, a zwodzony wpuszcza też wysokich', () => {
    const most = (type: string, n: number) => ({type, x: 0, y: 0, dir: 2 as const, n})
    const kladka = most('kladka', bridgeType('kladka').min + 1)
    expect(przeplyniePod(statekType('kajak'), kladka)).toBe(true)
    expect(przeplyniePod(statekType('dar'), kladka)).toBe(false)
    const klapa = most('zwodzony', bridgeType('zwodzony').max)
    const prom = statekType('prom')
    expect(airOf(prom)).toBeGreaterThan(1)
    expect(przeplyniePod(prom, klapa)).toBe(true)
  })
})

describe('przystanie na rzece', () => {
  it('przeprawa w poprzek rzeki: przystanie stają naprzeciw siebie, a małe promy kursują między nimi', () => {
    const g = new TestGame(undefined, 3)
    const p = bogacz(g)
    const miejsca = przeprawy(g, 7, 3)
    for (const type of ['korbowy', 'pychowka', 'przeprawa', 'splaw']) {
      // Każdy ma przeprawę dla siebie, a na zbyt powyginany brzeg wolno mu nie podpłynąć
      let [ile, prob] = [null as number | null, 0]
      while (ile === null && prob++ < 6) {
        const gdzie = miejsca.next().value!
        const stacje = naprzeciw(g, p, gdzie, 'woda-rampa')
        if (stacje) ile = rejsy(g, p, stacje, type, 2)
      }
      expect(ile, type).toBeGreaterThanOrEqual(5)
    }
  })

  it('nabrzeże towarowe i kontenerowe stają na rzece, a barka kursuje między nimi i małym pomostem', () => {
    const g = new TestGame(undefined, 21)
    const p = bogacz(g)
    const najlepiej = {nabrzeze: 0, kontenery: 0}
    for (const [klucz, type] of [
      ['nabrzeze', 'woda-nabrzeze'],
      ['kontenery', 'woda-kontenery']
    ] as const) {
      let prob = 0
      for (const gdzie of przeprawy(g, 9, 21)) {
        if (prob++ > 40 || najlepiej[klucz] >= 4) break
        const stacje = naprzeciw(g, p, gdzie, type)
        if (stacje) najlepiej[klucz] = Math.max(najlepiej[klucz], rejsy(g, p, stacje, 'barka', 3) ?? 0)
      }
    }
    expect(najlepiej.nabrzeze).toBeGreaterThanOrEqual(4)
    expect(najlepiej.kontenery).toBeGreaterThanOrEqual(4)
  })

  it('za duży statek dowiaduje się w liczbach, ile wody brakuje', () => {
    const powody = [5].map(seed => {
      const g = new TestGame(undefined, seed)
      const [a, b] = brzegi(g, 2, {seed, typ: 'flisak', jezioro: false})
      expect(drogaMiedzy(g, 'flisak', a!, b!)).not.toBeNull()
      const {droga, brak} = wynikMiedzy(g, 'perlowka', a!, b!)
      expect(droga).toBeNull()
      return say(brak!.text)
    })
    expect(powody.join()).toMatch(/Za płytko: woda ma tu \d(,\d)? m, a ten statek potrzebuje 3,2 m\./)
  })
})
