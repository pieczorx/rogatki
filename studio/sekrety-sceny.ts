import {act} from '../src/server/actions.ts'
import {fleetOf, getIn, getOut, own, showAuto} from '../src/server/sim/auta.ts'
import {wymusSekret} from '../src/server/sim/sekrety-swiat.ts'
import {showBridge} from '../src/server/do/mosty.ts'
import {changeOzdoba} from '../src/server/do/ozdoby.ts'
import type {Game} from '../src/server/game.ts'
import {kursStatku} from '../src/server/sim/promy.ts'
import {wolaj} from '../src/server/sim/ruchwodny.ts'
import {getOn} from '../src/server/sim/statki.ts'
import type {Auto, Bridge, Building, Player, Station, Statek, Train} from '../src/server/types.ts'
import {buildingType} from '../src/shared/catalog/buildings.ts'
import {statekType} from '../src/shared/catalog/statki.ts'
import {chunkAt, type Dir} from '../src/shared/geo.ts'
import {isHuman} from '../src/shared/characters.ts'
import {DEFAULT_HUMAN} from '../src/shared/ludzie.ts'
import {isSekret} from '../src/shared/sekrety/index.ts'
import {szkicNaMapie, typWezla} from '../src/shared/wezly.ts'
import {roadType, ROADS} from '../src/shared/drogi.ts'
import {isWater, Terrain} from '../src/shared/worldgen.ts'

/** Ustawia na łące to, czego potrzebuje easter egg, i stawia obok gracza. Oddaje miejsce, na które warto patrzeć. */
type Scena = (p: Player) => {x: number; y: number}

export function sceny(g: Game): {SCENY: Record<string, Scena>; wymus: (co: string, p: Player) => boolean; krok: () => void} {
  const w = g.world
  const ruchy: (() => void)[] = []
  const zajete: {x: number; y: number; r: number}[] = []
  const miasto = w.towns.get(w.spawnTown!)!

  /** Równa łąka o boku 2r, jak najbliżej startu i z dala od innych scen */
  function laka(r = 9): {x: number; y: number} {
    for (let R = 20; R < 400; R += 3)
      for (let a = 0; a < Math.PI * 2; a += 12 / R) {
        const [cx, cy] = [Math.round(miasto.x + Math.cos(a) * R), Math.round(miasto.y + Math.sin(a) * R)]
        if (zajete.some(z => Math.hypot(z.x - cx, z.y - cy) < z.r + r + 12)) continue
        let ok = true
        const h0 = w.gen.height(cx, cy)
        for (let x = cx - r; ok && x <= cx + r; x += 1)
          for (let y = cy - r; ok && y <= cy + r; y += 1)
            ok =
              w.kind(x, y) === Terrain.GRASS &&
              !w.blocked(x, y) &&
              !w.road(x, y) &&
              !w.rail(x, y) &&
              !w.tram(x, y) &&
              Math.abs(w.gen.height(x, y) - h0) < 0.35
        if (!ok) continue
        zajete.push({x: cx, y: cy, r})
        return {x: cx, y: cy}
      }
    throw new Error('Nie ma równej łąki')
  }

  function dom(type: string, x: number, y: number, more: Partial<Building> = {}): Building {
    const b: Building = {id: w.newId(), type, x, y, turn: 0, town: null, owner: null, stock: {}, staff: 0, ...more}
    w.addBuilding(b)
    g.out.chunk(chunkAt(x, y), 'budynek', g.buildingInfo(b))
    return b
  }

  function auto(type: string, x: number, y: number, angle = 0, more: Partial<Auto> = {}): Auto {
    const a: Auto = {
      id: w.newId(),
      type,
      color: '#d8322a',
      plate: 'KR OWA 1',
      owner: 0,
      x,
      y,
      angle,
      v: 0,
      fuel: 1,
      driver: null,
      siren: false,
      ...more
    }
    w.addAuto(a)
    own(fleetOf(g), a)
    showAuto(g, a)
    return a
  }

  let nr = 0
  let nrLoko = 0
  const lokomotywy = ['ol49', 'px48', 'ty2', 'en57']
  function bot(x: number, y: number): Player {
    const p = g.join(`bot-${++nr}`, {name: `Bot ${nr}`, look: {...DEFAULT_HUMAN, skin: nr % 6, hair: 'brak', wear: {}}} as never)
    g.enter(p)
    g.teleport(p, x, y)
    return p
  }
  const czapka = (p: Player, glowa: string): void => {
    if (!isHuman(p.look)) return
    p.look = {...p.look, wear: {...p.look.wear, glowa}}
    g.showPlayer(p)
  }
  /** Jeździ autem tam, gdzie każe funkcja czasu */
  function jedzie(a: Auto, gdzie: (s: number) => {x: number; y: number; angle: number; v: number}): void {
    const od = g.time
    ruchy.push(() => {
      const at = gdzie((g.time - od) / 1000)
      a.angle = at.angle
      a.v = at.v
      w.moveAuto(a, at.x, at.y)
      for (const s of g.sessions.values()) if (s.player.auto === a.id) g.carry(s.player, at.x, at.y)
      g.autosMoved.add(a)
    })
  }
  const stan = (p: Player, x: number, y: number): {x: number; y: number} => {
    if (p.auto !== null) getOut(g, p)
    // Bez słupa światła nad pierwszym celem
    p.goal = 10_000
    delete p.cel
    g.tell(p, {goal: p.goal})
    g.teleport(p, x, y)
    // Nieodkryta mapa zasłaniałaby zdjęcie
    for (let dx = -2; dx <= 2; dx++)
      for (let dy = -2; dy <= 2; dy++) {
        g.carry(p, x + dx * 9, y + dy * 9)
        g.explore(p, true)
      }
    g.teleport(p, x, y)
    return {x, y}
  }

  const nawierzchnia = (key: string): number => [0, 1, 2, 3, 4, 5, 6, 7, 8, 9].find(i => roadType(i).key === key)!
  /** Kładzie ulicę zwykłym narzędziem gry, prosto od punktu do punktu */
  function ulica(p: Player, x0: number, y0: number, x1: number, y1: number, kind = 'asfalt'): void {
    Object.assign(p, {money: 1e9, level: 90})
    const path: [number, number][] = [[x0, y0]]
    for (let [x, y] = [x0, y0]; x !== x1 || y !== y1;) path.push([(x += Math.sign(x1 - x)), (y += Math.sign(y1 - y))])
    g.teleport(p, (x0 + x1) / 2, (y0 + y1) / 2)
    const r = act(g, p, {t: 'droga', path, kind: nawierzchnia(kind), przekroj: 0} as never)
    if (!r.ok) console.log('ulica', r)
  }
  /** Linia z dwiema stacjami i pociągami, prosto na mapie */
  function tor(
    p: Player,
    x: number,
    y: number,
    n: number,
    pociagi: readonly {type: string; name?: string}[],
    nazwa = 'Łąka'
  ): {stacje: Station[]; pociagi: Train[]} {
    for (let i = 0; i < n; i++) w.link('rail', x + i, y, 2)
    const tiles = Array.from({length: n + 1}, (_, i) => ({x: x + i, y}))
    for (const q of tiles) w.setTrackOwner(q.x, q.y, p.id)
    g.network.joined('rail', tiles)
    const stacje = [3, n - 3].map((i): Station => {
      const s = {
        id: w.newId(),
        name: nazwa,
        layer: 'rail' as const,
        x: x + i,
        y,
        axis: 2 as Dir,
        side: 0 as Dir,
        level: 1,
        owner: p.id,
        town: null,
        waiting: {'1': 8},
        cargo: {}
      }
      w.addStation(s as never)
      return s as never
    })
    const sklady = pociagi.map(({type, name}, i): Train => {
      const t = {
        id: w.newId(),
        name: name ?? 'Pokaz',
        owner: p.id,
        layer: 'rail',
        cars: type.split('+').map(type => ({type})),
        motion: {x: x + 9 + i * 12, y, dirs: Array(6).fill(6), seg: 5, d: 0.5, v: 0, target: 0, acc: 1, brake: 3},
        groups: [],
        driver: {kind: 'maszynista', name: 'Zdzisław'},
        throttle: 1,
        steer: 0,
        stops: stacje.map(s => s.id),
        next: 0,
        route: [],
        status: 'stacja',
        waitUntil: 0,
        earned: 0
      } as unknown as Train
      w.addTrain(t)
      return t
    })
    return {stacje, pociagi: sklady}
  }
  /** Najbliższa woda podanego rodzaju z brzegiem, na którym da się stanąć */
  function nadWoda(rodzaj: number, r = 2): {woda: {x: number; y: number}; brzeg: {x: number; y: number}} {
    for (let R = 5; R < 500; R += 2)
      for (let a = 0; a < Math.PI * 2; a += 2 / R) {
        const [x, y] = [Math.round(miasto.x + Math.cos(a) * R), Math.round(miasto.y + Math.sin(a) * R)]
        if (w.kind(x, y) !== rodzaj) continue
        let ok = true
        for (let dx = -r; ok && dx <= r; dx++) for (let dy = -r; ok && dy <= r; dy++) ok = w.kind(x + dx, y + dy) === rodzaj
        if (!ok) continue
        for (const [dx, dy] of [
          [0, 1],
          [1, 0],
          [0, -1],
          [-1, 0]
        ] as const)
          for (let k = r; k < r + 5; k++) {
            const q = {x: x + dx * k + 0.5, y: y + dy * k + 0.5}
            if (w.kind(Math.floor(q.x), Math.floor(q.y)) === Terrain.GRASS && g.canStand(q.x, q.y))
              return {woda: {x: x + 0.5, y: y + 0.5}, brzeg: q}
          }
      }
    throw new Error('Nie ma wody')
  }
  function statek(type: string, name: string, x: number, y: number, angle = 0): Statek {
    const s = {id: w.newId(), type, name, color: '', owner: 0, x, y, angle, v: 0, fuel: 1, sail: 0, helm: null} as Statek
    w.addStatek(s)
    return s
  }

  /** Rzeka na trzy pola z równymi brzegami, przez którą da się postawić most zwodzony */
  function brod(): {x: number; y: number; dir: Dir} {
    for (let R = 12; R < 500; R += 2)
      for (let a = 0; a < Math.PI * 2; a += 8 / R) {
        const [x, y] = [Math.round(miasto.x + Math.cos(a) * R), Math.round(miasto.y + Math.sin(a) * R)]
        for (const dir of [2, 4] as const) {
          const [dx, dy] = dir === 2 ? [1, 0] : [0, 1]
          const suche = (i: number): boolean => w.kind(x + dx * i, y + dy * i) > Terrain.RIVER && w.gen.height(x + dx * i, y + dy * i) < 0.8
          const wolne = (i: number): boolean => !w.road(x + dx * i, y + dy * i) && !w.bridgeInfo(x + dx * i, y + dy * i)
          let ok = true
          for (let i = -4; ok && i < 7; i++) ok = wolne(i) && (i < 0 || i > 2 ? suche(i) : isWater(w.kind(x + dx * i, y + dy * i)))
          if (ok) return {x, y, dir}
        }
      }
    throw new Error('Nie ma wąskiej rzeki')
  }

  const SCENY: Record<string, Scena> = {
    /** Dzwonek, most w górę i w dół w kółko; gracz i boty stoją na przęśle */
    klapa(p) {
      const {x, y, dir} = brod()
      const [dx, dy] = dir === 2 ? [1, 0] : [0, 1]
      const b: Bridge = {id: w.newId(), type: 'zwodzony', owner: p.id, x, y, dir, n: 3}
      w.addBridge(b)
      for (let i = -4; i < 7; i++) {
        const maska = (i > -4 ? 1 << ((dir + 4) % 8) : 0) | (i < 6 ? 1 << dir : 0)
        w.setTile('road', x + dx * i, y + dy * i, maska)
        w.setTile('surface', x + dx * i, y + dy * i, ROADS.find(r => r.key === 'asfalt')!.id)
      }
      showBridge(g, b)
      const c = {x: x + 0.5 + dx, y: y + 0.5 + dy}
      for (let i = 0; i < 3; i++) bot(c.x + dx * 0.3 * (i - 1) + dy * 0.2, c.y + dy * 0.3 * (i - 1) + dx * 0.2)
      const s = statek('kuter', 'Balbina', c.x + dy * 4, c.y + dx * 4)
      const od = g.time + 3000
      ruchy.push(() => {
        const t = (g.time - od) % 40_000
        if (t >= 0 && t < 18_000) wolaj(g, b, s)
      })
      stan(p, c.x - dx * 0.2, c.y - dy * 0.2)
      return c
    },
    /** Za sterem poduszkowca, dziobem do plaży: W wyjeżdża na brzeg */
    plaza(p) {
      const {woda, brzeg} = nadWoda(Terrain.LAKE, 4)
      const s = statek('poduszkowiec', 'Jasiek', woda.x, woda.y, Math.atan2(brzeg.y - woda.y, brzeg.x - woda.x))
      Object.assign(s, {owner: p.id, color: statekType(s.type).colors[1]!})
      stan(p, brzeg.x, brzeg.y)
      getOn(g, p, s)
      return s
    },
    /** Pełny prom przy brzegu, a za nim parowiec do połowy i prawie pusty wielki prom */
    tlok(p) {
      const {woda, brzeg} = nadWoda(Terrain.LAKE, 9)
      const a = Math.atan2(brzeg.y - woda.y, brzeg.x - woda.x)
      const [dx, dy] = [Math.cos(a), Math.sin(a)]
      for (const [type, ile, dalej, bok] of [
        ['prom', 40, 4, 0],
        ['wapur', 75, 0, 3],
        ['fiord', 9, -4, -3]
      ] as const) {
        const s = statek(type, type, woda.x + dx * dalej - dy * bok, woda.y + dy * dalej + dx * bok, a + Math.PI / 2)
        Object.assign(s, {owner: p.id, color: statekType(type).colors[0]!})
        const t = kursStatku(g, s)
        t.driver = {kind: 'maszynista', name: 'Zdzisław'}
        t.groups = [{from: 0, to: miasto.id, count: ile}]
      }
      // Gracz pływa między nimi, żeby wszystkie były w kadrze
      stan(p, woda.x - dy * 1.2, woda.y + dx * 1.2)
      return woda
    },
    syrenka(p) {
      const {woda, brzeg} = nadWoda(Terrain.LAKE, 4)
      dom('syrenka', Math.floor(brzeg.x), Math.floor(brzeg.y))
      statek('kuter', 'Balbina', woda.x, woda.y)
      stan(p, brzeg.x + 2.5, brzeg.y + 1.5)
      return {x: brzeg.x, y: brzeg.y}
    },
    rondo(p) {
      const at = laka(14)
      Object.assign(p, {money: 1e9, level: 90})
      const type = typWezla('rondo')!
      const s = szkicNaMapie({type: type.id, turn: 0, n: 0, przekroj: 0})
      g.teleport(p, at.x, at.y)
      const r = act(g, p, {
        t: 'wezel',
        type: type.id,
        x: at.x - Math.floor(s.w / 2),
        y: at.y - Math.floor(s.h / 2),
        turn: 0,
        n: 0,
        przekroj: 0,
        kind: nawierzchnia('asfalt')
      } as never)
      if (!r.ok) console.log('rondo', r)
      for (const [dx, dy] of [
        [1, 0],
        [-1, 0],
        [0, 1],
        [0, -1]
      ] as const)
        ulica(p, at.x + dx * 2, at.y + dy * 2, at.x + dx * 13, at.y + dy * 13)
      return stan(p, at.x + 3.5, at.y + 4)
    },
    'salut-strazy'(p) {
      const at = laka(14)
      ulica(p, at.x - 13, at.y, at.x + 13, at.y)
      ulica(p, at.x, at.y - 13, at.x, at.y + 13)
      const b = bot(at.x, at.y + 2)
      const a = auto('strazak', at.x - 12, at.y + 0.64, 0, {siren: true})
      getIn(g, b, a)
      a.siren = true
      jedzie(a, s => {
        const u = (s * 0.9) % 24
        return {x: at.x - 12 + u, y: at.y + 0.64, angle: 0, v: 0.9}
      })
      return stan(p, at.x + 2, at.y + 3)
    },
    pacholek(p) {
      const at = laka(14)
      ulica(p, at.x - 13, at.y, at.x + 13, at.y)
      ulica(p, at.x - 13, at.y - 9, at.x - 13, at.y)
      ulica(p, at.x + 13, at.y - 9, at.x + 13, at.y)
      ulica(p, at.x - 13, at.y - 9, at.x + 13, at.y - 9)
      czapka(p, 'hat:pacholek')
      return stan(p, at.x + 2, at.y + 0.72)
    },
    kapiel(p) {
      const at = laka(7)
      auto('wanna', at.x, at.y, 0.4)
      return stan(p, at.x + 1, at.y + 1.3)
    },
    meleks(p) {
      const at = laka(15)
      ulica(p, at.x - 14, at.y, at.x + 14, at.y, 'ekspresowka')
      const b = bot(at.x, at.y + 2)
      const a = auto('meleks', at.x - 12, at.y + 0.64)
      getIn(g, b, a)
      jedzie(a, s => {
        const u = (s * 1.3) % 27
        return {x: at.x - 13 + u, y: at.y + 0.64, angle: 0, v: 1.3}
      })
      return stan(p, at.x + 3, at.y + 2.5)
    },
    pobudka(p) {
      const at = laka(12)
      ulica(p, at.x - 11, at.y, at.x + 11, at.y)
      for (let i = -3; i <= 3; i++)
        dom(['blok', 'chalupa', 'kamienica'][(i + 3) % 3]!, at.x + i * 3, at.y - 2 - (((i + 3) % 3) % 2), {people: 4} as never)
      const b = bot(at.x, at.y + 2)
      const a = auto('smieciarka', at.x, at.y + 0.64)
      getIn(g, b, a)
      return stan(p, at.x + 1, at.y + 2.5)
    },
    nalesnik(p) {
      const at = laka(7)
      auto('walec', at.x, at.y, 0.3)
      return stan(p, at.x + 1, at.y + 1.6)
    },
    cukiernia(p) {
      const at = laka(7)
      auto('radiowoz', at.x, at.y + 2, 0.1, {siren: true})
      dom('cukiernia', at.x, at.y - 1)
      return stan(p, at.x + 1, at.y + 3.4)
    },
    lodowka(p) {
      const {brzeg} = nadWoda(Terrain.RIVER, 0)
      return stan(p, brzeg.x, brzeg.y)
    },
    potwor(p) {
      const {brzeg} = nadWoda(Terrain.LAKE, 5)
      return stan(p, brzeg.x, brzeg.y)
    },
    lowisko(p) {
      const {brzeg} = nadWoda(Terrain.LAKE, 3)
      return stan(p, brzeg.x, brzeg.y)
    },
    tor(p) {
      const at = laka(16)
      tor(p, at.x - 15, at.y, 30, [{type: 'sa103'}])
      return stan(p, at.x, at.y + 2.2)
    },
    bilet87(p) {
      const at = laka(16)
      const {pociagi} = tor(p, at.x - 15, at.y, 30, [{type: 'sa103'}])
      stan(p, at.x - 6, at.y + 1.6)
      p.fish.bilet = 1
      p.riding = pociagi[0]!.id
      g.showPlayer(p)
      g.tell(p, {riding: p.riding, fish: p.fish} as never)
      return {x: at.x - 6, y: at.y}
    },
    bileciki(p) {
      const at = laka(16)
      tor(p, at.x - 15, at.y, 30, [{type: 'sa103'}])
      czapka(p, 'hat:konduktor')
      return stan(p, at.x - 10.5, at.y - 1)
    },
    semafor(p) {
      const at = laka(16)
      tor(p, at.x - 15, at.y, 30, [{type: 'sa103'}])
      czapka(p, 'hat:semafor')
      return stan(p, at.x, at.y + 1.3)
    },
    krowy(p) {
      const at = laka(10)
      czapka(p, 'hat:wianek')
      return stan(p, at.x, at.y)
    },
    garnek(p) {
      const at = laka(5)
      czapka(p, 'hat:garnek')
      return stan(p, at.x, at.y)
    },
    piskle(p) {
      const at = laka(5)
      czapka(p, 'hat:gniazdo')
      return stan(p, at.x, at.y)
    },
    szczeka(p) {
      const at = laka(7)
      dom('chalupa', at.x, at.y - 1, {people: 3} as never)
      p.pocket.szczeka = 1
      return stan(p, at.x + 1.2, at.y + 1.8)
    },
    dywan(p) {
      const at = laka(7)
      dom('kino', at.x, at.y - 1)
      p.gear = 'traktorek'
      g.showPlayer(p)
      return stan(p, at.x + 1, at.y + 1.7)
    },
    /** Pociąg stoi i czeka, aż fotograf skończy; za każdym razem inna lokomotywa */
    postoj(p) {
      const at = laka(16)
      const {pociagi} = tor(p, at.x - 15, at.y, 30, [{type: lokomotywy[nrLoko++ % lokomotywy.length]!, name: 'Ciuchcia'}])
      const t = pociagi[0]!
      Object.assign(t.motion, {x: at.x + 1, v: 0})
      t.stops = []
      w.moveTrain?.(t)
      return stan(p, at.x - 1, at.y + 1.5)
    },
    ciuchcia(p) {
      const at = laka(16)
      tor(p, at.x - 15, at.y, 30, [
        {type: 'ty2', name: 'Ciuchcia'},
        {type: 'sa103', name: 'Choo-choo'}
      ])
      return stan(p, at.x - 2, at.y + 2.4)
    },
    opozniony(p) {
      const at = laka(16)
      tor(p, at.x - 15, at.y, 30, [{type: 'sa103', name: 'Opóźniony'}])
      return stan(p, at.x - 11, at.y + 2)
    },
    koluszki(p) {
      const at = laka(16)
      tor(p, at.x - 15, at.y, 30, [{type: 'sa103'}], 'Koluszki')
      return stan(p, at.x - 11, at.y + 2)
    },
    filar(p) {
      const at = laka(16)
      tor(p, at.x - 15, at.y, 30, [{type: 'sa103'}], '9 i 3/4')
      return stan(p, at.x - 10.5, at.y - 1.6)
    },
    maluch(p) {
      const at = laka(7)
      const b = bot(at.x, at.y + 1)
      const a = auto('maluch', at.x, at.y, 0.4)
      setTimeout(() => getIn(g, b, a), 7000)
      return stan(p, at.x + 1, at.y + 1.5)
    },
    firanka(p) {
      const at = laka(7)
      dom('chalupa', at.x, at.y)
      return stan(p, at.x + 0.5, at.y + 1.45)
    },
    kamienica(p) {
      const at = laka(7)
      dom('kamienica', at.x, at.y)
      return stan(p, at.x + 0.5, at.y + 1.45)
    },
    pole(p) {
      const at = laka(5)
      return stan(p, at.x, at.y)
    },
    liczby(p) {
      const at = laka(5)
      stan(p, at.x, at.y)
      p.money = 1_234_560
      g.tell(p, {money: p.money})
      setTimeout(() => g.earn(p, 7), 5500)
      return at
    },
    siodemki(p) {
      const at = laka(5)
      stan(p, at.x, at.y)
      p.money = 7_777_700
      g.tell(p, {money: p.money})
      setTimeout(() => g.earn(p, 77), 5500)
      return at
    },
    semafory(p) {
      const at = laka(16)
      tor(p, at.x - 15, at.y, 30, [{type: 'ty2'}])
      w.addSignal({id: w.newId(), x: at.x, y: at.y, dir: 2, owner: p.id, red: false} as never)
      w.addSignal({id: w.newId(), x: at.x + 2, y: at.y, dir: 6, owner: p.id, red: true} as never)
      return stan(p, at.x + 1, at.y + 2)
    },
    peron(p) {
      const at = laka(16)
      tor(p, at.x - 15, at.y, 30, [{type: 'sa103'}])
      return stan(p, at.x - 11, at.y - 1.7)
    },
    /** To samo, ale kamera patrzy na peron, na którym staje pociąg */
    peron2(p) {
      const at = laka(16)
      tor(p, at.x - 15, at.y, 30, [{type: 'sa103'}])
      stan(p, at.x - 11, at.y + 1.6)
      return {x: at.x - 12, y: at.y}
    },
    zwierzeta(p) {
      for (let R = 5; R < 400; R += 3)
        for (let a = 0; a < 6.28; a += 3 / R) {
          const [x, y] = [Math.round(miasto.x + Math.cos(a) * R), Math.round(miasto.y + Math.sin(a) * R)]
          if (w.kind(x, y) === Terrain.GRASS && w.gen.seed && zajete.every(z => Math.hypot(z.x - x, z.y - y) > 30)) {
            zajete.push({x, y, r: 2})
            return stan(p, x, y)
          }
        }
      return null as never
    },
    gitara(p) {
      const at = laka(6)
      const ognisko = {id: w.newId(), type: 'ognisko', x: at.x, y: at.y, turn: 0, owner: p.id} as never
      w.addOzdoba(ognisko)
      changeOzdoba(g, ognisko, {})
      bot(at.x + 1.3, at.y + 0.3)
      bot(at.x - 1.2, at.y + 0.5)
      bot(at.x + 0.2, at.y - 1.3)
      return stan(p, at.x - 0.2, at.y + 1.5)
    },
    dyskoteka(p) {
      const at = laka(6)
      const boty = [0, 1, 2, 3].map(i => bot(at.x + Math.cos(i * 1.57) * 1.2, at.y + Math.sin(i * 1.57) * 1.2))
      stan(p, at.x, at.y + 0.1)
      for (let k = 0; k < 4; k++) setTimeout(() => [...boty, p].forEach(o => act(g, o, {t: 'gest', gesture: 'tanczy'})), 4500 + k * 7000)
      return at
    },
    czapki(p) {
      const at = laka(6)
      czapka(bot(at.x + 1, at.y), 'hat:kogut')
      czapka(bot(at.x - 1, at.y + 0.2), 'hat:kogut')
      czapka(p, 'hat:kogut')
      return stan(p, at.x, at.y + 0.6)
    },
    serduszka(p) {
      const at = laka(16)
      const a = tor(p, at.x - 15, at.y, 30, [{type: 'sa103'}])
      for (let i = 0; i < 30; i++) w.link('rail', at.x - 15 + i, at.y + 2, 2)
      const b = bot(at.x, at.y + 3)
      stan(p, at.x, at.y + 1)
      p.riding = a.pociagi[0]!.id
      g.showPlayer(p)
      g.tell(p, {riding: p.riding} as never)
      const c = {
        ...a.pociagi[0]!,
        id: w.newId(),
        motion: {...a.pociagi[0]!.motion, x: at.x - 5, y: at.y + 2, dirs: Array(6).fill(2)},
        groups: [],
        stops: [],
        route: []
      } as Train
      w.addTrain(c)
      b.riding = c.id
      g.showPlayer(b)
      setTimeout(() => {
        c.motion.v = a.pociagi[0]!.motion.v = 2
        act(g, b, {t: 'gest', gesture: 'macha'})
        act(g, p, {t: 'gest', gesture: 'macha'})
      }, 5000)
      return {x: at.x - 3, y: at.y + 1}
    },
    titanic(p) {
      const {woda, brzeg} = nadWoda(Terrain.LAKE, 4)
      statek('titanik', 'Titanic', woda.x, woda.y, 0.3)
      return stan(p, brzeg.x, brzeg.y)
    },
    wieza(p) {
      const at = laka()
      dom('piza', at.x, at.y)
      stan(p, at.x - 0.4, at.y + 1.5)
      return {x: at.x + 1.5, y: at.y + 1.5}
    },
    lwiorybka(p) {
      const at = laka()
      dom('merlion', at.x, at.y)
      stan(p, at.x + 1.6, at.y + 4)
      return {x: at.x + 1, y: at.y + 2}
    },
    poklon(p) {
      const at = laka()
      dom('pierog', at.x, at.y)
      stan(p, at.x + 2, at.y + 5.4)
      czapka(p, 'hat:pierog')
      return {x: at.x + 2, y: at.y + 3}
    },
    prawko(p) {
      const at = laka(16)
      dom('pekin', at.x - 4, at.y - 4)
      const b = bot(at.x, at.y + 8)
      const a = auto('maluch', at.x + 0.5, at.y + 9)
      getIn(g, b, a)
      jedzie(a, s => {
        const k = s * 0.55
        return {x: at.x + 0.5 + Math.sin(k) * 7.5, y: at.y + 0.5 + Math.cos(k) * 7.5, angle: -k, v: 4}
      })
      return stan(p, at.x + 2, at.y + 10)
    },
    szkielet(p) {
      const at = laka(12)
      dom('muzeumdinozaurow', at.x, at.y)
      return stan(p, at.x + 1.5, at.y + 6)
    },
    grzyby(p) {
      const at = laka()
      dom('atomowka', at.x, at.y)
      return stan(p, at.x + 1.5, at.y + 5)
    },
    klauni(p) {
      const at = laka()
      dom('cyrk', at.x, at.y)
      const a = auto('maluch', at.x + 1, at.y + 5, 0)
      const b = bot(at.x + 1, at.y + 6)
      getIn(g, b, a)
      setTimeout(() => getOut(g, b), 2500)
      stan(p, at.x - 1.5, at.y + 7)
      return {x: at.x + 1, y: at.y + 4}
    },
    escape(p) {
      const at = laka()
      dom('escape', at.x, at.y)
      stan(p, at.x + 1.5, at.y + 3)
      return {x: at.x + 0.5, y: at.y + 1}
    },
    szyldy(p) {
      const at = laka()
      dom('pub', at.x, at.y)
      dom('barmleczny', at.x + 1, at.y)
      stan(p, at.x + 1, at.y + 3.5)
      return {x: at.x + 1, y: at.y + 1}
    }
  }

  return {
    SCENY,
    wymus: (co, p) => isSekret(co) && wymusSekret(g, co, p),
    krok: () => ruchy.forEach(r => r())
  }
}

export const poleBudynku = (type: string): number => buildingType(type).size
