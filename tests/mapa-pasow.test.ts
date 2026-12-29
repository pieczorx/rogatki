import {expect, it} from 'vitest'
import {type Point, tileKey} from '../src/shared/geo.ts'
import {miejscaPrzystanku, Nawigacja, type Trasa} from '../src/shared/nawigacja.ts'
import {MapaPasow, type Odcinek, type Plyta, type Slad} from '../src/shared/pasy.ts'
import {pick, sequence} from '../src/shared/random.ts'
import {typWezla} from '../src/shared/wezly.ts'
import {losoweMiasto, nawierzchnia} from './ulice.ts'

const opis = (list: readonly Plyta[]): string =>
  JSON.stringify(list.map(p => [p.rodzaj, p.x, p.y, p.w, p.h, p.odcinki.map(o => [o.od, o.do, o.skret, o.stop, o.linia.p])]))
const opisTrasy = (t: Trasa | null): string => (t ? `${t.long.toFixed(3)} ${t.odc.map(o => `${o.od}:${o.do}`).join()}` : 'brak')

it('mapa pasów i drogi autobusów pamiętają tylko to, co nadal jest prawdą, choć miasto ciągle ktoś przebudowuje', () => {
  let [zmienione, zPamieci] = [0, 0]
  const odpowiedzi = new Set<boolean>()
  for (const seed of [3, 8, 21]) {
    const {g, p, przystanki} = losoweMiasto(seed, 5)
    const w = g.world
    const r = sequence(seed)
    const n = (max: number): number => Math.floor(r() * max)
    const nawi = new Nawigacja(w)
    /** Świat z tymi samymi drogami, ale bez żadnej pamięci */
    const swiezy = (): Nawigacja =>
      new Nawigacja({
        road: (x, y) => w.road(x, y),
        rail: (x, y) => w.rail(x, y),
        tram: (x, y) => w.tram(x, y),
        surface: (x, y) => w.surface(x, y),
        pasy: (x, y) => w.pasy(x, y),
        people: (x, y) => w.people(x, y),
        wezly: (x, y) => w.wezly(x, y),
        porty: (x, y, d) => w.porty(x, y, d),
        spis: w.spis,
        get mapa() {
          return mapa
        }
      })
    let mapa = new MapaPasow(w)
    const znane = new Map<string, {trasa: string; slad: Slad}>()
    for (let i = 0; i < 45; i++) {
      const at: Point = {x: n(60), y: n(60)}
      const [dx, dy] = pick(
        [
          [1, 0],
          [0, 1],
          [1, 1]
        ] as const,
        r
      )
      const path = Array.from({length: 4 + n(10)}, (_, k): [number, number] => [at.x + dx * k, at.y + dy * k])
      const co = n(4)
      g.put(p, at.x, at.y)
      g.game.act(
        p.id,
        co === 0
          ? {t: 'zburz-droge', tiles: path}
          : co === 1
            ? {t: 'wezel', type: typWezla('rondo')!.id, ...at, turn: 0, n: 0, przekroj: 0, kind: nawierzchnia('asfalt')}
            : {t: 'droga', path, kind: nawierzchnia(pick(['asfalt', 'bruk'], r)), przekroj: pick([0, 0, 4], r)}
      )
      mapa = new MapaPasow(w)
      for (let k = 0; k < 60; k++) {
        const [x, y] = [n(70) - 4, n(70) - 4]
        expect(opis(w.mapa.na(x, y)), `${seed} ${i} ${x} ${y}`).toBe(opis(mapa.na(x, y)))
      }
      const nowa = swiezy()
      for (let k = 0; k < 8; k++) {
        const [a, b] = [przystanki[k % 4]!, przystanki[4 + n(6)]!]
        const start = (m: MapaPasow): Odcinek | undefined => miejscaPrzystanku(m, a)[0]?.o
        const [o, o2] = [start(w.mapa), start(mapa)]
        if (!o || !o2) continue
        const key = `${tileKey(a.x, a.y)} ${o.od} ${o.do} ${b.id}`
        const teraz = opisTrasy(nowa.trasa(o2, 0, miejscaPrzystanku(mapa, b)))
        const pasy = mapa.ziemia(a.x, a.y)!.odcinki.filter(q => q.rodzaj !== 'tramwaj')
        const most = 20 + n(120)
        const raty = nawi.dojedzie(pasy, miejscaPrzystanku(w.mapa, b), most)
        let jest = raty.next()
        while (!jest.done) jest = raty.next()
        expect(jest.value, `${seed} ${i} ${k}`).toBe(
          pasy.some(q => nowa.trasa(q, 0, miejscaPrzystanku(mapa, b), Infinity, Infinity, most))
        )
        odpowiedzi.add(jest.value)
        const stara = znane.get(key)
        if (stara?.slad.aktualny) {
          zPamieci++
          expect(stara.trasa).toBe(teraz)
          continue
        }
        const {wynik, slad} = w.mapa.sledz(() => opisTrasy(nawi.trasa(o, 0, miejscaPrzystanku(w.mapa, b))))
        expect(wynik).toBe(teraz)
        if (stara && stara.trasa !== wynik) zmienione++
        znane.set(key, {trasa: wynik, slad})
      }
    }
  }
  expect(zmienione).toBeGreaterThan(5)
  expect(zPamieci).toBeGreaterThan(20)
  expect(odpowiedzi.size).toBe(2)
})
