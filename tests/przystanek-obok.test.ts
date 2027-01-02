import {afterEach, describe, expect, it, vi} from 'vitest'
import {drugaStrona, przystanekObok} from '../src/client/przystanekObok.ts'
import {world} from '../src/client/world.ts'
import {REACH} from '../src/shared/balance.ts'
import {poseAt} from '../src/shared/motion.ts'
import {PRZEKROJE} from '../src/shared/pasy.ts'
import {naPrzeciw} from '../src/shared/przystanki.ts'
import {ulice} from './ulice.ts'

afterEach(() => {
  vi.restoreAllMocks()
  world.stations.clear()
})

describe('przystanek z obu stron ulicy', () => {
  it('przy każdej szerokości drogi autobus kupi się z jednego i z drugiego chodnika, i staje po tej stronie', () => {
    let szerokie = 0
    for (const przekroj of PRZEKROJE.filter(k => k.pasy.some(o => o.way === -1) && k.pasy.some(o => o.way === 1))) {
      const m = ulice()
      // Droga szybkiego ruchu potrzebuje innej nawierzchni, a przystanków i tak przy niej nie ma
      if (!przekroj.roads.includes('asfalt')) continue
      m.ulica({x: 5, y: 20}, {x: 45, y: 20}, przekroj.id)
      szerokie += Number(przekroj.wide > 3)
      const kolumny = Array.from({length: 24}, (_, i) => 10 + i).filter(y => m.g.world.road(20, y))
      const s = m.przystanek(20, Math.max(...kolumny), 2, 4)
      const twin = naPrzeciw(m.g.world, s)
      vi.spyOn(world, 'pasy').mockImplementation((x, y) => m.g.world.pasy(x, y))
      world.stations.clear()
      world.stations.set(s.id, m.g.game.stationInfo(s))
      const [gora, dol] = [Math.min(...kolumny) - 0.6, Math.max(...kolumny) + 1.6]
      for (const y of [gora, dol]) {
        expect([przekroj.key, przystanekObok(20.5, y, REACH + 0.6)?.id]).toEqual([przekroj.key, s.id])
        m.g.put(m.p, 20, Math.floor(y))
        const {id} = m.g.do(m.p, {t: 'kup-pociag', vehicle: 'ikarus-280', station: s.id})
        const t = m.g.world.trains.get(id!)!

        // Każdy jedzie prawą stroną, więc z górnego chodnika na zachód, a z dolnego na wschód
        expect([przekroj.key, poseAt(t.motion).y < (gora + dol) / 2]).toEqual([przekroj.key, y === gora])
      }
      if (twin && twin.y !== s.y) expect(drugaStrona(twin)?.id).toBe(s.id)
      expect(przystanekObok(20.5, gora - 9, REACH + 0.6)).toBeNull()
      vi.restoreAllMocks()
    }
    expect(szerokie).toBeGreaterThan(0)
  })
})
