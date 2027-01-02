import {chunkAt} from '../../shared/geo.ts'
import {roadType} from '../../shared/drogi.ts'
import {tr} from '../../shared/i18n/tlumacz.ts'
import {kierunekPlacu, srodekPlacu, zPlacu} from '../../shared/myto.ts'
import {MYTO_NA_START} from '../../shared/oplaty.ts'
import {kat} from '../../shared/pasy.ts'
import {placNa, przekrojWezla, type Wezel} from '../../shared/wezly.ts'
import type {ClientChunk} from '../world.ts'
import {asphalt, type Kartka} from './jezdnie.ts'
import {type DrogaDoMyta, modelMyta, obrazMyta} from './models/myto.ts'
import {lookOf} from './models/nawierzchnie.ts'
import type {Shape} from './kit.ts'

/** Cena, która wisi na tablicy */
export const cenaMyta = (w: Pick<Wezel, 'myto'>): number => w.myto?.zl ?? MYTO_NA_START

/** Obrót modelu: jego X patrzy wtedy w kierunku placu */
export const obrotModelu = (w: Pick<Wezel, 'turn'>): number => -kat(kierunekPlacu(w))

/** Zwykła droga ma szerokość od nawierzchni, a szeroka od przekroju */
function drogaPrzed({przekroj, kind}: Pick<Wezel, 'przekroj' | 'kind'>): DrogaDoMyta {
  const p = przekroj ? przekrojWezla(przekroj)! : null
  return {half: p ? p.half : lookOf(kind).half, asfalt: asphalt(roadType(kind), false), awaryjny: !!p?.awaryjny}
}

export const modelBramek = (w: Pick<Wezel, 'przekroj' | 'kind' | 'myto'>): Shape =>
  modelMyta(placNa(w), drogaPrzed(w), cenaMyta(w), tr('GRATIS'))

export const obrazBramek = (przekroj: number, kind: number): Shape =>
  obrazMyta(placNa({przekroj}), drogaPrzed({przekroj, kind}), MYTO_NA_START, tr('GRATIS'))

/** Dokłada plac do warstwy ulic; rysuje go w całości ten kawałek mapy, w którym leży jego środek */
export function rysujMyto(k: Kartka, c: ClientChunk, w: Wezel): void {
  const pl = placNa(w)
  const {x, y} = srodekPlacu(pl, w)
  if (chunkAt(Math.floor(x), Math.floor(y)) !== c.key) return
  k.batch.add(modelBramek(w), x, 0, y, obrotModelu(w))
  for (const p of pl.pasy) {
    const at = zPlacu(pl, w, 0, p.o)
    k.lamps.push({x: at.x, z: at.y, r: 1.5, color: '#ffe7b0', power: 1.3, y: 0.9})
  }
  // Blask tablicy pada na jezdnię przed bramkami
  for (const way of [-1, 1] as const)
    if (pl.pasy.some(p => p.way === way)) {
      const at = zPlacu(pl, w, -way * 1.7, 0)
      k.lamps.push({x: at.x, z: at.y, r: 2.4, color: '#ffc94a', power: 0.7, y: 1.5})
    }
}
