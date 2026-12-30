import {describe, expect, it} from 'vitest'
import {chunkAt} from '../src/shared/geo.ts'
import {stepIndustry} from '../src/server/sim/industry.ts'
import {stanSurowcow} from '../src/server/sim/klopoty.ts'
import {okolicaOf, siecOf} from '../src/server/sim/wezel.ts'
import {Kraina} from './surowce-pomoc.ts'

/** Linie obok siebie: dwie kopalnie, magazyn w połowie drogi i huta na końcu */
function zaglebie(linii: number): Kraina {
  const g = new Kraina()
  for (let i = 0; i < linii; i++) {
    const y = i * 14
    g.tor([
      [0, y],
      [120, y]
    ])
    const [a, m, b] = [g.stop(`A${i}`, 6, y), g.stop(`M${i}`, 60, y), g.stop(`B${i}`, 114, y)]
    g.budynek('odkrywka', 6, y + 3)
    g.budynek('kopalnia', 9, y + 3)
    g.budynek('hala-magazyn', 60, y + 3)
    g.budynek('huta', 114, y + 3)
    g.zatrudnij(g.towarowy(8, y, 3), [a, m, b])
  }
  return g
}

describe('wielkie zagłębie', () => {
  it('towar rusza się co sekundę, a budynek idzie w sieć dopiero, gdy sterta widocznie urośnie', () => {
    const g = zaglebie(3)
    // Ktoś ogląda całą okolicę
    for (const b of g.world.buildings.values()) g.game.watched.set(chunkAt(b.x, b.y), 1)
    g.run(60)
    g.sent.length = 0
    const [hala] = [...g.world.sklady].map(id => g.world.buildings.get(id)!)
    const ruda = hala!.stock.ruda ?? 0
    hala!.stock.ruda = ruda + 400
    g.run(120)
    const razy = g.events('budynek').filter(([, b]) => b.id === hala!.id).length
    expect(razy).toBeGreaterThanOrEqual(1)
    // Dwanaście spojrzeń w dwie minuty, a nie sto dwadzieścia
    expect(razy).toBeLessThanOrEqual(12)
    // Zakład nie ma czego pokazać na mapie, więc sam z siebie nie wysyła nic
    const zaklady = new Set([...g.world.industry])
    expect(g.events('budynek').filter(([, b]) => zaklady.has(b.id))).toEqual([])
    // Przejechane pola są sprawą serwera
    expect(g.events('stacja').some(([, s]) => 'droga' in s)).toBe(false)
  })

  it('mapa węzłów i kursów powstaje raz, a nie co takt, i odświeża się po każdej zmianie', () => {
    const g = zaglebie(2)
    g.run(5)
    const [okolica, siec] = [okolicaOf(g.game), siecOf(g.game, g.p.id)]
    g.run(20)
    expect(okolicaOf(g.game)).toBe(okolica)
    expect(siecOf(g.game, g.p.id)).toBe(siec)
    g.budynek('huta', 60, -4)
    expect(okolicaOf(g.game)).not.toBe(okolica)
    const nowa = siecOf(g.game, g.p.id)
    const [t] = [...g.world.trains.values()]
    g.do(g.p, {t: 'zwolnij', train: t!.id})
    g.run(1)
    expect(siecOf(g.game, g.p.id)).not.toBe(nowa)
  })

  it('kilkaset zakładów liczy się w ułamku taktu', () => {
    const g = zaglebie(60)
    g.run(10)
    const czas = (co: () => void): number => {
      // Najlepsza z prób, bo cudzy proces potrafi zabrać rdzeń w połowie
      let best = Infinity
      for (let i = 0; i < 10; i++) {
        const od = performance.now()
        co()
        best = Math.min(best, performance.now() - od)
      }
      return best
    }
    expect(g.world.industry.size).toBeGreaterThanOrEqual(180)
    expect(czas(() => stepIndustry(g.game, 1))).toBeLessThan(25)
    expect(czas(() => stanSurowcow(g.game, g.p))).toBeLessThan(120)
  }, 60_000)
})
