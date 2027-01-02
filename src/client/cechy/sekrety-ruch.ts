import {pelnia, type Scenka, type ScenkaCo} from '../../shared/sekrety/scenki.ts'
import {Kadr, noweDeski, type Rysuj} from '../render/sekrety/deski.ts'
import {LUDZIE} from '../render/sekrety/ludzie.ts'
import {POCIAGI} from '../render/sekrety/pociagi.ts'
import {scena} from '../render/sekrety/podpowiedzi.ts'
import {POGODA, zgasTecze} from '../render/sekrety/pogoda.ts'
import {ZWIERZETA} from '../render/sekrety/zwierzeta.ts'
import type {NowaCecha} from './cecha.ts'

const GRAJ = {...POCIAGI, ...LUDZIE, ...ZWIERZETA, ...POGODA} satisfies Record<ScenkaCo, Rysuj>

/** Dalej i tak nic nie widać, a trwająca scenka czeka, aż ktoś do niej wróci */
const WIDAC = 42

/** Easter eggi z dziennika: serwer mówi, co i gdzie się dzieje, a tu widać resztę */
export const sekretyRuchu: NowaCecha = ({scene, view, self}) => {
  const deski = noweDeski(scene, view, self)
  const trwa = new Map<number, Kadr>()
  const zepsute = new Set<ScenkaCo>()
  zgasTecze(scene)

  return {
    effect(e) {
      if (e.t !== 'scenka') return
      const k = trwa.get(e.s.nr)
      if (k) k.s = e.s
      else trwa.set(e.s.nr, new Kadr(e.s as Scenka, deski))
    },

    update(f) {
      scena.zajete.clear()
      scena.ukryte.clear()
      scena.obrot.clear()
      scena.dyskoteka.clear()
      scena.skorki.length = 0
      f.stage.dome.full.value = pelnia(f.time) ? 1 : 0
      zgasTecze(scene)
      deski.rzeczy.begin()
      deski.zoo.begin()
      deski.osoby.begin(f.now)
      for (const [nr, k] of trwa) {
        if (k.s.do <= f.time) {
          trwa.delete(nr)
          continue
        }
        k.f = f
        if (f.time < k.s.od || zepsute.has(k.s.co) || Math.hypot(k.s.x - f.x, k.s.y - f.y) > WIDAC) continue
        try {
          GRAJ[k.s.co](k)
        } catch (error) {
          // Jeden żart nie może zabrać obrazu całej grze
          zepsute.add(k.s.co)
          console.error(`[sekrety] ${k.s.co}`, error)
        }
      }
      deski.rzeczy.end()
      deski.zoo.end()
      deski.osoby.end(f.dt)
    }
  }
}
