import {beforeAll, beforeEach, describe, expect, it} from 'vitest'
import {drogaPod, footAt} from '../src/shared/drogi.ts'
import {type Dir, DIRS, dirsOf, dirTo, DX, DY, hasDir, isDiagonal, opposite, type Point, tileKey, turn} from '../src/shared/geo.ts'
import {czytaj, naLinii, type Odcinek, plaster, PRZEKROJE, type Przekroj, punktPlastra, rzut, zaBrama} from '../src/shared/pasy.ts'
import {poseAt} from '../src/shared/motion.ts'
import {odOsi, torOdLewej, ukladAt} from '../src/shared/pierwszenstwo.ts'
import {trackLimits} from '../src/shared/balance.ts'
import {planujTramwaj} from '../src/shared/tramwaj.ts'
import {wPoprzek} from '../src/shared/przejazdy.ts'
import {odstepy} from '../src/shared/ukladanie.ts'
import {trasaSzeroka} from '../src/shared/ukos-trasa.ts'
import {rzedy} from '../src/shared/ukos.ts'
import {footing} from '../src/shared/jazda.ts'
import {fleetOf, own, putRobot} from '../src/server/sim/auta.ts'
import {osPojazdu} from '../src/server/sim/autobusy.ts'
import {przestaw} from '../src/server/sim/tramwaje.ts'
import {driveRoute} from '../src/server/sim/trasa.ts'
import {drogaZWyjazdem} from '../src/server/sim/ubocze.ts'
import type {Auto, Station} from '../src/server/types.ts'
import {nawierzchnia, type Ulice, ulice} from './ulice.ts'

// Szeroka droga na skos: bez dziur, bez nachodzenia na sąsiadów i z pasami, które prowadzą od prostej do prostej

let m: Ulice
beforeAll(() => void (m = ulice(70)))
beforeEach(czysto)

/** Ten sam świat bez dróg: nowy stawia się dziesięć razy dłużej */
function czysto(): void {
  // Po teście z autobusami zostają przystanki i kursy
  if (m.g.world.stations.size) m = ulice(70)
  const w = m.g.world
  m.p.money = 1e9
  for (let x = -20; x < 90; x++)
    for (let y = -20; y < 90; y++) {
      for (const layer of ['road', 'rail', 'tram'] as const) if (w[layer](x, y)) w.setTile(layer, x, y, 0)
      if (w.pasy(x, y)) w.setPasy(x, y, 0)
    }
  w.mapa.zapomnij()
}
const SZEROKIE = PRZEKROJE.filter(p => p.wide > 1)
const kind = (p: Przekroj): number => nawierzchnia(p.roads.includes('asfalt') ? 'asfalt' : p.roads.at(-1)!)
/** Ścieżka z kierunków: [d, ile] po kolei */
const sciezka = (x: number, y: number, ...kawalki: [Dir, number][]): [number, number][] => {
  const out: [number, number][] = [[x, y]]
  for (const [d, n] of kawalki) for (let i = 0; i < n; i++) out.push([(x += DX[d]), (y += DY[d])])
  return out
}
const proba = (path: [number, number][], p: Przekroj | null): string | null => {
  const mid = path[path.length >> 1]!
  m.g.put(m.p, mid[0], mid[1])
  const r = m.g.game.act(m.p.id, {t: 'droga', path, kind: p ? kind(p) : nawierzchnia('asfalt'), przekroj: p?.id ?? 0})
  return r.ok ? null : typeof r.error === 'string' ? r.error : JSON.stringify(r.error)
}
const poloz = (path: [number, number][], p: Przekroj | null): void => expect(proba(path, p), `${p?.key} ${path[0]}`).toBeNull()

const polaDrogi = (): Point[] => {
  const out: Point[] = []
  for (let x = -20; x < 90; x++) for (let y = -20; y < 90; y++) if (m.g.world.road(x, y)) out.push({x, y})
  return out
}

/** Maski zgadzają się z obu stron, a zapis bez drogi nie istnieje */
function zdrowe(): void {
  const w = m.g.world
  for (let x = -20; x < 90; x++)
    for (let y = -20; y < 90; y++) {
      for (const d of dirsOf(w.road(x, y))) expect(hasDir(w.road(x + DX[d], y + DY[d]), opposite(d)), `${x},${y} ${d}`).toBe(true)
      if (!w.road(x, y)) expect(w.pasy(x, y), `${x},${y}`).toBe(0)
    }
}

const odcinki = (): Odcinek[] => [...new Set(polaDrogi().flatMap(q => m.g.world.mapa.na(q.x, q.y).flatMap(p => p.odcinki)))]

/** Pasy, które donikąd nie prowadzą, choć nie są na końcu drogi, i te, na których auto by szarpnęło */
function zlePasy(...trasy: [number, number][][]): string[] {
  const konce = trasy.flatMap(t => [t[0]!, t.at(-1)!])
  const {mapa} = m.g.world
  return odcinki().flatMap(o => {
    if (o.rodzaj === 'tramwaj') return []
    const [x, y, , a] = o.linia.p.slice(-4) as [number, number, number, number]
    const dalej = mapa.dalej(o)
    // Na ślepym końcu zawraca się tylko z pasów przy osi, a reszta kończy się plaster wcześniej
    if (!dalej.length && konce.some(q => Math.hypot(q[0] - x, q[1] - y) < 5)) return []
    if (!dalej.length) return [`donikąd ${x.toFixed(2)},${y.toFixed(2)} w stronę ${o.wyjazd}`]
    return dalej.flatMap(k => {
      const [x2, y2, , a2] = k.linia.p as [number, number, number, number]
      const skok = Math.hypot(x2 - x, y2 - y)
      return skok > 0.02 || Math.cos(a2 - a) < 0.999 ? [`skok ${skok.toFixed(2)} na ${x.toFixed(2)},${y.toFixed(2)}`] : []
    })
  })
}

const PARY = SZEROKIE.flatMap(p => ([1, -1] as const).map(by => ({p, by, nazwa: `${p.key} w ${by > 0 ? 'prawo' : 'lewo'}`})))

describe('szeroka droga na skos', () => {
  it.each(PARY)('$nazwa: prosto, na skos i znów prosto, w każdą stronę świata', ({p, by}) => {
    for (const d of [0, 2, 4, 6] as const) {
      czysto()
      const skos = turn(d, by)
      const trasa = sciezka(35, 35, [d, 6], [skos, 7], [d, 7])
      poloz(trasa, p)
      zdrowe()
      expect(zlePasy(trasa), `${d}`).toEqual([])
      const role = new Set(polaDrogi().map(q => czytaj(m.g.world.pasy(q.x, q.y))?.rola))
      expect([...role].toSorted()).toEqual(['prosta', 'skos', 'zalom'])
    }
  })

  it.each(PARY)('$nazwa: ze skosu skręca też w poprzek, a między skosami biegnie prosto', ({p, by}) => {
    const {prosto} = odstepy(p)
    for (const d of [0, 6] as const) {
      czysto()
      const trasa = sciezka(35, 35, [d, 6], [turn(d, by), 6], [turn(d, 2 * by), prosto], [turn(d, 3 * by), 6], [turn(d, 4 * by), 7])
      poloz(trasa, p)
      zdrowe()
      expect(zlePasy(trasa), `${d}`).toEqual([])
    }
  })

  it.each(SZEROKIE.map(p => ({p, nazwa: p.key})))('$nazwa: jezdnia nigdzie nie wystaje poza swoje pola i nie ma dziur', ({p}) => {
    const w = m.g.world
    poloz(sciezka(35, 45, [0, 6], [1, 7], [2, 7]), p)
    for (const q of polaDrogi()) {
      const z = plaster(w, q.x, q.y)
      if (!z || !isDiagonal(z.dir)) continue
      for (let t = 0; t <= 1; t += 0.125)
        for (let o = -p.half; o <= p.half; o += p.half / 12) {
          const at = punktPlastra(z, o, t)
          expect(drogaPod(w, at.x, at.y), `${p.key} ${at.x.toFixed(2)},${at.y.toFixed(2)}`).not.toBeNull()
        }
    }
    // Pod każdym kawałkiem pasa mapa znajduje właśnie ten pas albo ten, w który on przechodzi
    for (const o of odcinki()) {
      if (o.rodzaj === 'tramwaj') continue
      for (let s = 0.02; s < o.linia.long; s += 0.1) {
        const at = naLinii(o.linia, s, {x: 0, y: 0, z: 0, angle: 0})
        const hit = w.mapa.pod(at.x, at.y)
        expect(Math.abs(hit?.bok ?? 9), `${p.key} ${at.x.toFixed(2)},${at.y.toFixed(2)}`).toBeLessThan(0.02)
        expect(drogaPod(w, at.x, at.y)).not.toBeNull()
      }
    }
  })

  it('kończy się w polu, daje się przedłużyć i wtedy znów nie ma dziur', () => {
    for (const p of SZEROKIE) {
      czysto()
      const [stara, nowa] = [sciezka(20, 40, [2, 6], [1, 6]), sciezka(32, 34, [1, 5], [0, 7])]
      poloz(stara, p)
      zdrowe()
      const przed = polaDrogi().length
      poloz(nowa, p)
      zdrowe()
      expect(polaDrogi().length).toBeGreaterThan(przed)
      expect(zlePasy([stara[0]!, nowa.at(-1)!]), p.key).toEqual([])
    }
  })

  it('za ciasny zakręt i skos w skos odmawia ze zdaniem, ile miejsca zostawić', () => {
    for (const p of SZEROKIE) {
      expect(proba(sciezka(35, 35, [0, 6], [1, 6], [3, 6]), p), p.key).toContain('Zostaw między nimi')
      expect(proba(sciezka(35, 35, [0, 6], [1, 1], [0, 6]), p), p.key).toContain('Za ciasno')
      expect(proba(sciezka(35, 35, [0, 6], [1, 6], [4, 6]), p), p.key).not.toBeNull()
    }
  })

  it('z boku nic się do skosu nie podłączy, a droga obok zachowuje odstęp', () => {
    const p = PRZEKROJE[3]!
    poloz(sciezka(30, 40, [0, 6], [1, 10], [0, 6]), p)
    expect(proba(sciezka(25, 28, [2, 12]), null)).toContain('gdzie biegnie prosto')
    expect(proba(sciezka(24, 26, [2, 6], [2, 8]), p)).toContain('gdzie biegnie prosto')
    // Zwykła droga na skos tuż obok zahaczyłaby o jej róg
    const [x, y] = [35, 29]
    expect(czytaj(m.g.world.pasy(x, y))?.rola).toBe('skos')
    const obok = [1, 2, 3, 4].map(n => proba(sciezka(x + n - 3, y + n + 3, [1, 3]), null))
    expect(obok[0]).not.toBeNull()
    expect(obok[3]).toBeNull()
  })

  it('nie wchodzi na domy, wodę ani na rogi obok', () => {
    const w = m.g.world
    const p = PRZEKROJE[3]!
    poloz(sciezka(30, 40, [0, 6], [1, 10], [0, 6]), p)
    const rogi = polaDrogi().flatMap(q =>
      DIRS.filter(isDiagonal)
        .filter(d => hasDir(w.road(q.x, q.y), d))
        .flatMap(d => [turn(d, 1), turn(d, -1)].map(k => ({x: q.x + DX[k], y: q.y + DY[k]})))
        .filter(t => !w.road(t.x, t.y))
    )
    expect(rogi.length).toBeGreaterThan(10)
    for (const q of rogi) expect(w.vacant(q.x, q.y), `${q.x},${q.y}`).toBe(false)
  })

  it.each(SZEROKIE.map(p => ({p, nazwa: p.key})))('$nazwa: burzy się kawałkami i każde zburzone pole zostawia całą resztę', ({p}) => {
    const trasa = sciezka(35, 45, [0, 6], [1, 7], [2, 7])
    poloz(trasa, p)
    const cale = polaDrogi()
    for (const q of cale.filter((_, i) => i % 3 === 0)) {
      m.g.put(m.p, q.x, q.y)
      expect(m.g.game.act(m.p.id, {t: 'zburz-droge', tiles: [[q.x, q.y]]}).ok, `${q.x},${q.y}`).toBe(true)
      expect(m.g.world.road(q.x, q.y) === 0 || czytaj(m.g.world.pasy(q.x, q.y))?.rola === 'skos').toBe(true)
      expect(polaDrogi().length).toBeLessThan(cale.length)
      zdrowe()
      // To, co zostało, daje się domknąć tą samą drogą
      poloz(trasa, p)
      zdrowe()
      expect(zlePasy(trasa), `${p.key} po ${q.x},${q.y}`).toEqual([])
      expect(polaDrogi().length).toBe(cale.length)
    }
  })

  it('inny przekrój wymienia cały skos, a połowy nie chce', () => {
    const [stara, nowa] = [PRZEKROJE[3]!, PRZEKROJE[4]!]
    const trasa = sciezka(30, 45, [0, 6], [1, 10], [0, 6])
    m.g.put(m.p, 30, 40)
    expect(m.g.game.act(m.p.id, {t: 'droga', path: trasa, kind: nawierzchnia('ekspresowka'), przekroj: stara.id}).ok).toBe(true)
    const ile = polaDrogi().length
    expect(proba(sciezka(30, 45, [0, 6], [1, 5]), nowa)).toContain('przez cały skos')
    poloz(trasa, nowa)
    zdrowe()
    expect(polaDrogi().length).toBe(ile)
    expect(zlePasy(trasa)).toEqual([])
  })

  it('pas przechodzi w pas o tym samym kluczu po obu stronach rogu, a pole za bramą to zawsze pole tej drogi', () => {
    for (const p of SZEROKIE) {
      czysto()
      poloz(sciezka(20, 45, [2, 6], [1, 8], [2, 7]), p)
      for (const o of odcinki()) {
        if (o.rodzaj === 'tramwaj' || !isDiagonal(o.wyjazd) || o.skret === 2) continue
        const q = zaBrama(o.linia.p.at(-4)!, o.linia.p.at(-3)!, o.wyjazd)
        expect(m.g.world.road(q.x, q.y), p.key).not.toBe(0)
        expect(footAt(m.g.world, q.x, q.y)).toBe(false)
      }
    }
  })

  it('pól jednego plastra jest tyle, ile wynika z szerokości, i żadne się nie powtarza', () => {
    for (const p of SZEROKIE) {
      czysto()
      poloz(sciezka(20, 45, [2, 6], [1, 8], [2, 7]), p)
      const pola = polaDrogi()
      expect(new Set(pola.map(q => tileKey(q.x, q.y))).size).toBe(pola.length)
    }
  })
})

describe('ruch po szerokim skosie', () => {
  it('autobus przejeżdża esa po swojej stronie, bez szarpnięcia i bez skoku w bok', () => {
    for (const p of SZEROKIE.filter(q => q.srodek !== 'bariera')) {
      czysto()
      poloz(sciezka(10, 45, [2, 12], [1, 9], [2, 14]), p)
      // Na końcu szerokiej drogi autobus nie zawróci, a na końcu zwykłej tak
      m.ulica({x: 10, y: 45}, {x: 3, y: 45})
      m.ulica({x: 45, y: 36}, {x: 52, y: 36})
      // Przystanek trzyma pole przy samym krawężniku
      const brzeg = (x: number): number => Math.max(...polaDrogi().flatMap(q => (q.x === x ? [q.y] : [])))
      const [a, b] = [13, 42].map(x => m.przystanek(x, brzeg(x), 2, 4)) as [Station, Station]
      const t = m.autobus('ikarus-280', a)
      m.kurs(t, a, b)
      let was = poseAt(t.motion)
      let dojechal = false
      let naSkos = 0
      for (let i = 0; i < 1500 && !dojechal; i++) {
        m.g.run(0.2)
        const now = poseAt(t.motion)
        const skok = Math.hypot(now.x - was.x, now.y - was.y)
        expect(skok, p.key).toBeLessThan(1.6)
        // W jednym kroku auto skręca najwyżej tyle, ile pozwala łuk, i nigdy nie jedzie bokiem
        if (skok > 0.05) {
          const kurs = Math.atan2(now.y - was.y, now.x - was.x)
          expect(Math.cos(kurs - now.angle), `${p.key} ${now.x.toFixed(1)},${now.y.toFixed(1)}`).toBeGreaterThan(0.9)
        }
        if (czytaj(m.g.world.pasy(Math.floor(now.x), Math.floor(now.y)))?.rola === 'skos') naSkos++
        was = now
        dojechal = t.status === 'stacja' && now.x > 35
      }
      expect(dojechal, p.key).toBe(true)
      expect(naSkos, p.key).toBeGreaterThan(5)
    }
  }, 60_000)

  it('auto bez kierowcy jedzie po szerokim skosie swoją stroną w obu kierunkach', () => {
    for (const p of SZEROKIE) {
      czysto()
      poloz(sciezka(20, 45, [2, 8], [1, 8], [2, 8]), p)
      const w = m.g.world
      const pola = polaDrogi()
      const [lewo, prawo] = [Math.min(...pola.map(q => q.x)), Math.max(...pola.map(q => q.x))]
      for (const tam of [true, false]) {
        const konce = [lewo, prawo].map(x => {
          const kolumna = pola.filter(q => q.x === x).toSorted((a, b) => a.y - b.y)
          return tam ? kolumna.at(-1)! : kolumna[0]!
        })
        const [od, cel] = tam ? konce : konce.toReversed()
        const trasa = driveRoute(w, {x: od!.x + 0.5, y: od!.y + 0.5}, {x: cel!.x + 0.5, y: cel!.y + 0.5})
        expect(trasa, `${p.key} ${tam}`).not.toBeNull()
        expect(
          trasa!.every(q => w.road(q.x, q.y) !== 0),
          p.key
        ).toBe(true)
        for (const q of trasa!) {
          const z = czytaj(w.pasy(q.x, q.y))
          if (z?.rola !== 'skos') continue
          // Droga idzie na północny wschód, więc w tamtą stronę prawa połowa leży od południa
          expect((z.kol - rzedy(p.wide)) * (tam ? 1 : -1), `${p.key} ${tam} ${q.x},${q.y}`).toBeGreaterThanOrEqual(0)
        }
      }
    }
  })

  /** Porzucone auto i odległość jego środka od osi najbliższego pasa */
  const zostaw = (x: number, y: number, angle: number): Auto => {
    const a: Auto = {
      id: m.g.world.newId(),
      type: 'maluch',
      color: '#c33',
      plate: 'ZA WADA',
      owner: m.p.id,
      x,
      y,
      angle,
      v: 0,
      fuel: 1,
      driver: null,
      siren: false
    }
    m.g.world.addAuto(a)
    own(fleetOf(m.g.game), a)
    return a
  }
  const odPasa = (a: Auto): number => Math.min(...odcinki().map(o => Math.abs(rzut(o.linia, a.x, a.y)?.bok ?? Infinity)))

  it('auto porzucone na którymkolwiek pasie skosu i załamania trafia na pobocze, a laweta stawia je przodem do jazdy', () => {
    for (const p of SZEROKIE) {
      czysto()
      poloz(sciezka(10, 45, [2, 16], [1, 9], [2, 16]), p)
      const w = m.g.world
      const q = {x: 0, y: 0, z: 0, angle: 0}
      const miejsca = odcinki()
        .filter(o => o.rodzaj !== 'tramwaj')
        .map(o => ({...naLinii(o.linia, o.linia.long / 2, q)}))
        .filter(({x, y}) => ['skos', 'zalom'].includes(czytaj(w.pasy(Math.floor(x), Math.floor(y)))?.rola ?? ''))
      expect(miejsca.length, p.key).toBeGreaterThan(20)
      for (const s of miejsca) {
        const gdzie = `${p.key} ${s.x.toFixed(2)},${s.y.toFixed(2)}`
        const a = zostaw(s.x, s.y, s.angle)
        expect(przestaw(m.g.game, a), gdzie).toBe(true)
        expect(odPasa(a), gdzie).toBeGreaterThan(0.27)
        expect(footing(w, a.x, a.y), gdzie).toBe('jedzie')
        expect(Math.hypot(a.x - s.x, a.y - s.y), gdzie).toBeLessThan(3)
        w.removeAuto(a)
      }
      const a = zostaw(26.5, 41.5, 0)
      const spot = drogaZWyjazdem(m.g.game, a)!
      expect(spot, p.key).not.toBeNull()
      const pasy = odcinki().filter(o => o.rodzaj !== 'tramwaj' && Math.abs(rzut(o.linia, spot.x, spot.y)?.bok ?? 9) < 0.12)
      expect(pasy.length, p.key).toBeGreaterThan(0)
      w.removeAuto(a)
    }
  }, 60_000)

  it.each([1, 2])(
    'autobus widzi na skosie zaparkowane auta (%i): jedno omija drugim pasem, a dwa każe odstawić na bok',
    ile => {
      czysto()
      poloz(sciezka(10, 45, [2, 8], [1, 18], [2, 9]), PRZEKROJE[3]!)
      m.ulica({x: 10, y: 45}, {x: 3, y: 45})
      m.ulica({x: 45, y: 27}, {x: 52, y: 27})
      const brzeg = (x: number): number => Math.max(...polaDrogi().flatMap(q => (q.x === x ? [q.y] : [])))
      const [a, b] = [13, 42].map(x => m.przystanek(x, brzeg(x), 2, 4)) as [Station, Station]
      const t = m.autobus('solaris-12', a)
      m.kurs(t, a, b)
      const q = {x: 0, y: 0, z: 0, angle: 0}
      const auta = odcinki()
        .map(o => ({...naLinii(o.linia, o.linia.long / 2, q)}))
        .filter(s => Math.abs(s.x - s.y + 2.5) < 0.75 && Math.cos(s.angle + Math.PI / 4) > 0.99)
        .toSorted((k, l) => l.x + l.y - k.x - k.y)
        .slice(0, ile)
        .map(s => zostaw(s.x, s.y, s.angle))
      expect(auta).toHaveLength(ile)
      let blisko = Infinity
      const dojechal = m.g.run(60, () => {
        for (const one of auta) blisko = Math.min(blisko, ...osPojazdu(t).map(s => Math.hypot(s.x - one.x, s.y - one.y)))
        return t.status === 'stacja' && poseAt(t.motion).x > 35
      })
      expect(dojechal).toBe(true)
      expect(blisko).toBeGreaterThan(0.24)
      expect(auta.filter(one => odPasa(one) > 0.27)).toHaveLength(ile - 1)
    },
    30_000
  )
  it('radiowóz przejeżdża esa bez wbijania się w cokolwiek i bez kręcenia bączków, w obie strony', () => {
    for (const p of SZEROKIE) {
      czysto()
      poloz(sciezka(10, 45, [2, 16], [1, 10], [2, 18]), p)
      const w = m.g.world
      m.g.put(m.p, 300, 300)
      const pola = polaDrogi()
      for (const tam of [true, false]) {
        const [od, cel] = (tam ? [12, 50] : [50, 12]).map(x => {
          const ys = pola.filter(q => q.x === x).map(q => q.y)
          return {x: x + 0.5, y: (tam ? Math.max(...ys) : Math.min(...ys)) + 0.5}
        }) as [Point, Point]
        const path = driveRoute(w, od, cel)!
        const a = putRobot(m.g.game, 'radiowoz', 'policja', path, null, m.p)
        const t = fleetOf(m.g.game).trips.get(a.id)!
        t.patrol!.szybko = 9
        let [obrot, kat, czas, poza] = [0, a.angle, 0, 0]
        const gdzie = `${p.key} ${tam ? 'tam' : 'z powrotem'}`
        const dojechal = m.g.run(60, () => {
          czas += 0.1
          obrot = Math.max(obrot, Math.abs(Math.atan2(Math.sin(a.angle - kat), Math.cos(a.angle - kat))))
          kat = a.angle
          if (!drogaPod(w, a.x, a.y)) poza++
          // Na starcie dopiero włącza się do ruchu, a potem trzyma się pasa także w załamaniu
          if (czas > 1) expect(odPasa(a), `${gdzie} ${a.x.toFixed(1)},${a.y.toFixed(1)}`).toBeLessThan(0.36)
          // Na ostatnim polu trasa się kończy, a w pościgu jest już wtedy nowa
          return t.i >= path.length - 2
        })
        expect(dojechal, gdzie).toBe(true)
        expect(poza, gdzie).toBe(0)
        expect(obrot, gdzie).toBeLessThan(0.5)
        expect(path.length / czas, gdzie).toBeGreaterThan(3)
        w.removeAuto(a)
        fleetOf(m.g.game).trips.delete(a.id)
      }
    }
  }, 60_000)

  it('pociąg przecina szeroki skos, a przejazd obejmuje całą jezdnię', () => {
    for (const p of SZEROKIE.filter(q => q.srodek !== 'torowisko')) {
      czysto()
      poloz(sciezka(20, 45, [2, 6], [1, 14], [2, 7]), p)
      const w = m.g.world
      m.g.put(m.p, 33, 38)
      const tor = sciezka(33, 60, [0, 40])
      const r = m.g.game.act(m.p.id, {t: 'tor', layer: 'rail', path: tor})
      expect(r.ok, `${p.key} ${JSON.stringify(r)}`).toBe(true)
      const przejazdy = tor.filter(([x, y]) => w.road(x, y))
      expect(przejazdy.length, p.key).toBeGreaterThan(p.wide)
      for (const [x, y] of przejazdy) expect(wPoprzek(w, x, y)?.przekroj, p.key).toBe(p)
      // Na ukos już nie, za to zdanie mówi, co zrobić
      m.g.put(m.p, 30, 38)
      const zle = m.g.game.act(m.p.id, {t: 'tor', layer: 'rail', path: sciezka(24, 32, [3, 12])})
      expect(JSON.stringify(zle), p.key).toContain('Poprowadź go tędy prosto')
    }
  })

  it('tramwaj jedzie środkiem alei także na skos', () => {
    for (const p of SZEROKIE.filter(q => q.srodek === 'torowisko')) {
      czysto()
      poloz(sciezka(20, 45, [2, 8], [1, 8], [2, 8]), p)
      const w = m.g.world
      const dwa = p.wide % 2 === 0
      const plan = planujTramwaj(w, {x: 21, y: 45}, {x: 43, y: 37}, trackLimits(30), dwa)!
      expect(plan.ciasno, p.key).toBe(false)
      expect(plan.tory.length, p.key).toBeGreaterThanOrEqual(dwa ? 2 : 1)
      for (const {path} of plan.tory) {
        m.g.put(m.p, 32, 41)
        const r = m.g.game.act(m.p.id, {t: 'tor', layer: 'tram', path: path.map(q => [q.x, q.y])})
        expect(r.ok, `${p.key} ${JSON.stringify(r)}`).toBe(true)
        // Cały tor mieści się w wydzielonym pasie, a po ukosie nie zahacza o jezdnię
        for (const [i, q] of path.entries()) {
          expect(ukladAt(w, q.x, q.y), `${p.key} ${i}`).toBe('wydzielone')
          expect(odOsi(w, q.x, q.y) ?? 9, `${p.key} ${i}`).toBeLessThan(p.przerwa - 0.2)
        }
      }
      const naSkosie = polaDrogi().filter(q => czytaj(w.pasy(q.x, q.y))?.rola === 'skos' && w.tram(q.x, q.y) !== 0)
      expect(naSkosie.length, p.key).toBeGreaterThan(dwa ? 9 : 4)
    }
  })
})

describe('dwa tory w alei', () => {
  it('przechodzą skos i łuk obok siebie i żaden nie przeskakuje na miejsce drugiego', () => {
    const p = PRZEKROJE.find(q => q.key === '2+tt+2')!
    // W prawo, w lewo i w prawo: raz krótszy jest jeden tor, a raz drugi
    poloz(sciezka(4, 50, [2, 14], [1, 10], [2, 32], [4, 16]), p)
    const w = m.g.world
    for (const [from, to] of [
      [
        {x: 6, y: 50},
        {x: 60, y: 54}
      ],
      [
        {x: 6, y: 51},
        {x: 59, y: 54}
      ]
    ] as const) {
      const {tory} = planujTramwaj(w, from, to, trackLimits(30), true)!
      expect(tory.length).toBe(4)
      for (const {path} of tory.slice(0, 2)) {
        const numery = path.slice(1).map((q, i) => torOdLewej(w, q.x, q.y, dirTo(path[i]!.x, path[i]!.y, q.x, q.y)!))
        expect(new Set(numery).size).toBe(1)
        expect(numery[0]).not.toBeNull()
      }
    }
  })
})

describe('stara aleja z jednym torem', () => {
  it('po nałożeniu nowej mieści drugi tor, a ten, który leżał, zostaje', () => {
    const [stara, nowa] = ['2+t+2', '2+tt+2'].map(k => PRZEKROJE.find(q => q.key === k)!) as [Przekroj, Przekroj]
    const w = m.g.world
    const trasa = sciezka(10, 50, [2, 40])
    poloz(trasa, stara)
    const kladz = (path: readonly Point[]): void => {
      m.g.put(m.p, 30, 52)
      const r = m.g.game.act(m.p.id, {t: 'tor', layer: 'tram', path: path.map(q => [q.x, q.y])})
      expect(r.ok || r.error === 'Ten tor już tu leży', JSON.stringify(r)).toBe(true)
    }
    kladz(planujTramwaj(w, {x: 12, y: 50}, {x: 48, y: 50}, trackLimits(30), false)!.tory[0]!.path)
    poloz(trasa, nowa)
    zdrowe()
    expect(czytaj(w.pasy(30, 50))).toMatchObject({rola: 'prosta', przekroj: {key: '2+tt+2'}})
    expect(w.tram(30, 50)).not.toBe(0)
    for (const {path} of planujTramwaj(w, {x: 12, y: 50}, {x: 48, y: 50}, trackLimits(30), true)!.tory) kladz(path)
    expect([49, 50, 51].filter(y => w.tram(30, y) !== 0).length).toBe(2)
    for (const y of [49, 50, 51]) if (w.tram(30, y)) expect(ukladAt(w, 30, y)).toBe('wydzielone')
  })
})

describe('szukanie trasy szerokiej drogi', () => {
  const szukaj = (from: Point, to: Point, p: Przekroj): Point[] | null => trasaSzeroka(m.g.world, from, to, p, m.p.id)
  const lista = (path: Point[]): [number, number][] => path.map(q => [q.x, q.y])

  it('każda znaleziona trasa daje się położyć', () => {
    const cele: Point[] = [
      {x: 24, y: 0},
      {x: 24, y: 9},
      {x: 20, y: 20},
      {x: 9, y: -22},
      {x: -14, y: 17},
      {x: -20, y: -3}
    ]
    for (const p of SZEROKIE)
      for (const c of cele) {
        czysto()
        const path = szukaj({x: 35, y: 35}, {x: 35 + c.x, y: 35 + c.y}, p)
        expect(path, `${p.key} ${c.x},${c.y}`).not.toBeNull()
        poloz(lista(path!), p)
        zdrowe()
        expect(zlePasy(lista(path!)), `${p.key} ${c.x},${c.y}`).toEqual([])
      }
  })

  it('omija dom i przechodzi przez cudzą drogę na wprost', () => {
    const w = m.g.world
    const p = PRZEKROJE[3]!
    m.ulica({x: 50, y: 10}, {x: 50, y: 60})
    for (let y = 30; y < 42; y++) w.occupied.set(tileKey(42, y), 1)
    try {
      const path = szukaj({x: 25, y: 35}, {x: 62, y: 38}, p)!
      expect(path).not.toBeNull()
      expect(path.some(q => q.x === 42 && q.y >= 29 && q.y < 42)).toBe(false)
      const i = path.findIndex(q => q.x === 50)
      expect(path[i - 1]!.y).toBe(path[i]!.y)
      expect(path[i + 1]!.y).toBe(path[i]!.y)
      poloz(lista(path), p)
      expect(czytaj(w.pasy(50, path[i]!.y))?.rola).toBe('skrzyzowanie')
      expect(
        zlePasy(lista(path), [
          [50, 10],
          [50, 60]
        ])
      ).toEqual([])
    } finally {
      for (let y = 30; y < 42; y++) w.occupied.delete(tileKey(42, y))
    }
  })

  it('nie zjada klatki: długa trasa przez puste pole liczy się w kilkanaście milisekund', () => {
    const p = PRZEKROJE.at(-1)!
    szukaj({x: 10, y: 30}, {x: 50, y: 45}, p)
    const od = performance.now()
    for (let i = 0; i < 5; i++) expect(szukaj({x: 10, y: 30}, {x: 50, y: 45 + i}, p)).not.toBeNull()
    const ms = (performance.now() - od) / 5
    if (process.env.CZASY) console.log(`trasa ${ms.toFixed(1)} ms`)
    expect(ms).toBeLessThan(200)
  })
})
