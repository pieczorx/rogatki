import {tr} from '../../shared/i18n/tlumacz.ts'
import {pastGate, ringMs, type Wisi, zostalo} from '../../shared/zwodzone.ts'
import {audio} from '../audio/audio.ts'
import {serverNow, ui, wheel} from '../state.ts'
import {klapa as stan} from '../ui/klapa.ts'
import {world} from '../world.ts'
import type {NowaCecha} from './cecha.ts'

/** Co krzyczy ten, kto nie zdążył zejść. Wszyscy w pobliżu słyszą to samo. */
const OKRZYKI = [
  tr('To nie tak miało być!'),
  tr('Halo? Ja tylko przechodzę!'),
  tr('To nie był budzik?!'),
  tr('Winda w cenie mostu!'),
  tr('Mamo, patrz, bez nóg na ziemi!'),
  tr('Nie patrzę w dół. Patrzę w dół!')
]
const ULGA = [tr('Ziemia! Nareszcie coś płaskiego.'), tr('Jeszcze raz?'), tr('Nogi, dobrze was widzieć.')]
/** Tak daleko słychać i widać, że ktoś wisi */
const SLYCHAC = 24
/** Przęsło trzeszczy pod ciężarem co tyle sekund */
const TRZESZCZY = 2.7

/**
 * Most zwodzony od strony pieszego: odliczanie przed podniesieniem i wiszenie na krawędzi, gdy ktoś go nie posłuchał.
 * O tym, kto wisi, decyduje serwer (`server/sim/zwisanie.ts`), a tu tylko nie chodzi się nogami i patrzy z góry.
 */
export const klapa: NowaCecha = ({view, self}) => {
  const wisza = new Map<number, Wisi>()
  let trzeszczy = 0

  /** Most, na którym gracz właśnie stoi albo którym jedzie, i to, ile sekund dzwonka zostało */
  const podNogami = (): {sekund: number; czesc: number} | null => {
    const me = ui.me
    if (!me || me.statek !== null || self.z) return null
    for (const [dx, dy] of [
      [0, 0],
      [0.3, 0],
      [-0.3, 0],
      [0, 0.3],
      [0, -0.3]
    ] as const) {
      const b = world.bridgeInfo(Math.floor(self.x + dx), Math.floor(self.y + dy))
      if (!b?.lift || pastGate(b, self.x, self.y) <= 0) continue
      const s = zostalo(b, serverNow())
      return s === null ? null : {sekund: s, czesc: 1 - (s * 1000) / ringMs(b.n)}
    }
    return null
  }

  return {
    move(_, move) {
      if (!ui.me?.wisi) return false
      // Nogami można przebierać do woli, tylko nie ma po czym
      view.people.szarpie = Math.min(1, Math.hypot(move.x, move.y))
      return true
    },

    seat() {
      const oczy = ui.me?.wisi ? view.people.zwis : null
      return oczy && {x: oczy.x, y: oczy.z, z: oczy.y, angle: 0, pitch: 0, roll: 0, back: [1.7, 0.32], chodzi: true, v: 0}
    },

    update({dt}) {
      const me = ui.me
      if (me?.wisi) {
        if (stan.stan !== 'wisi') Object.assign(stan, {stan: 'wisi', od: performance.now()})
      } else {
        const pod = podNogami()
        const pieszo = me?.auto === null && me.riding === null
        // Pasażer i tak nic nie poradzi, więc pali się to tylko temu, kto prowadzi
        stan.stan = pod ? (pieszo ? 'zejdz' : wheel.auto || ui.drive ? 'zjedz' : null) : null
        if (pod) Object.assign(stan, {sekund: Math.ceil(pod.sekund), czesc: pod.czesc})
      }

      let blisko: {x: number; y: number} | null = null
      for (const w of world.players.values()) {
        const {id, wisi} = w.info
        const byl = wisza.get(id)
        if (wisi && Math.hypot(w.x - self.x, w.y - self.y) < SLYCHAC) blisko = w
        if (wisi && byl === undefined) {
          wisza.set(id, wisi)
          if (Math.hypot(w.x - self.x, w.y - self.y) > SLYCHAC) continue
          audio.at('rzut', w.x, w.y, {rate: 0.8})
          audio.at('krok-deski', w.x, w.y, {delay: 380, rate: 0.7})
          // Każdy w rzędzie co innego i po kolei, bo naraz nic by się nie dało przeczytać
          krzyczy(id, OKRZYKI[(wisi.most + wisi.m) % OKRZYKI.length]!, 700 + (wisi.m % 8) * 850)
        } else if (!wisi && byl !== undefined) {
          wisza.delete(id)
          if (world.bridges.get(byl.most)?.lift || Math.hypot(w.x - self.x, w.y - self.y) > SLYCHAC) continue
          audio.at('krok-deski', w.x, w.y)
          audio.at('krok-deski', w.x, w.y, {delay: 420, rate: 1.1})
          krzyczy(id, ULGA[(byl.most + byl.m) % ULGA.length]!, 700 + (byl.m % 8) * 700)
        }
      }
      for (const id of wisza.keys()) if (!world.players.has(id)) wisza.delete(id)
      if (!blisko) return
      trzeszczy += dt
      if (trzeszczy < TRZESZCZY) return
      trzeszczy = Math.random() * 0.9
      audio.at('most', blisko.x, blisko.y, {rate: 0.75, volume: 0.5})
    }
  }

  /** Dymek jedzie razem z głową */
  function krzyczy(id: number, text: string, po: number): void {
    window.setTimeout(() => {
      const gdzie = (): {x: number; y: number; z: number} | undefined => {
        const p = view.people.gdzie(id)
        return p ? {x: p.x, y: p.y + 0.62, z: p.z} : undefined
      }
      const at = gdzie()
      if (at) view.floats.add(at.x, at.y, at.z, text, 'krzyk', {life: 2.8, rise: 0.1, follow: () => gdzie() ?? at})
    }, po)
  }
}
