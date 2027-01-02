import {expect, it} from 'vitest'
import {dowiezWszystko} from '../src/server/sim/transport.ts'
import {Store} from '../src/server/store.ts'
import type {Station, Train} from '../src/server/types.ts'
import {type Dir, DX, DY} from '../src/shared/geo.ts'
import {linia, statek, zatrudnij} from './promy-pomoc.ts'
import {Kraina, X, Y} from './surowce-pomoc.ts'

/** Tor od nabrzeża w głąb lądu, stacja przy wodzie i stacja na końcu */
function kolej(g: Kraina, port: Station): {morze: Station; koniec: Station; d: Dir} {
  const d = port.side
  const od = (n: number): [number, number] => [port.x - X + DX[d] * n, port.y - Y + DY[d] * n]
  g.tor([od(3), od(62)])
  return {morze: g.stop('Port', ...od(6), {axis: d}), koniec: g.stop('Koniec', ...od(56), {axis: d}), d}
}

function pociag(g: Kraina, a: Station, b: Station): Train {
  g.put(g.p, a.x, a.y)
  const t = g.world.trains.get(g.do(g.p, {t: 'kup-pociag', vehicle: 'sm42', station: a.id}).id!)!
  t.cars.push({type: 'towarowy-eaos'})
  g.zatrudnij(t, [a, b])
  return t
}

it('ruda jedzie pociągiem, statkiem i drugim pociągiem do huty bez żadnych ustawień, a restart w środku niczego nie gubi', () => {
  const store = new Store(':memory:')
  let g = new Kraina(5, store)
  const {p, stacje} = linia(g, 2, {seed: 5})
  const [portA, portB] = stacje as [Station, Station]
  const [a, b] = [kolej(g, portA), kolej(g, portB)]
  const obok = (s: Station, n: number): [number, number] => [
    s.x - X + (DX[(s.axis + 2) % 8] ?? 0) * n,
    s.y - Y + (DY[(s.axis + 2) % 8] ?? 0) * n
  ]
  g.budynek('odkrywka', ...obok(a.koniec, 3))
  const huta = g.budynek('huta', ...obok(b.koniec, 3))
  const hala = g.budynek('hala-magazyn', ...obok(b.koniec, -5))
  g.budynek('kopalnia', ...obok(b.koniec, 7))
  pociag(g, a.koniec, a.morze)
  pociag(g, b.morze, b.koniec)
  const kuter = statek(g, p, 'kuter', portA)
  zatrudnij(g, p, kuter, [portA, portB])

  // Ruda jest na morzu: teraz serwer pada
  expect(g.run(900, () => (kuter.kurs!.cars[0]!.load?.amount ?? 0) > 0 && kuter.kurs!.motion.v > 0)).toBe(true)
  const przed = g.razem('ruda')
  // To samo robi serwer, zanim się wyłączy: co niosą tragarze, tego w zapisie świata nie ma
  dowiezWszystko(g.game)
  g.world.save()
  const {now} = g
  g = new Kraina(5, store)
  g.now = now
  expect(g.razem('ruda')).toBeCloseTo(przed, 0)

  const hutaPo = g.world.buildings.get(huta.id)!
  const halaPo = g.world.buildings.get(hala.id)!
  expect(g.run(1500, () => (hutaPo.stock.ruda ?? 0) > 10)).toBe(true)
  expect(g.run(900, () => (halaPo.stock.stal ?? 0) > 20)).toBe(true)
  // Płaci dopiero huta, i to za całą drogę: ostatni pociąg wiezie rudę, która ma za sobą morze
  const zarobki = [...g.world.pojazdy()].map(t => [t.layer, t.earned] as const)
  expect(zarobki.some(([, zl]) => zl > 0)).toBe(true)
  expect(g.p.stats.towary).toBeGreaterThan(20)
})
