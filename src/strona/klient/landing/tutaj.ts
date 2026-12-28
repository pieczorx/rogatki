import type {Sluchacz} from './film.ts'
import {type Ekran, Rezyser} from './rezyser.ts'
import {SCENY} from './sceny.ts'

/** Odwrót dla przeglądarek bez WebGL w wątku: ten sam reżyser rysuje na stronie, a rozdziały dostają kopię obrazu */
export function tutaj(ekran: Ekran, plotna: readonly [string, HTMLCanvasElement][], {gotowe, odpowiedz}: Sluchacz): Rezyser {
  const zrodlo = document.createElement('canvas')
  const rezyser = new Rezyser(zrodlo, ekran, gotowe, odpowiedz)
  for (const [id, canvas] of plotna) {
    const c = canvas.getContext('2d', {alpha: false})!
    rezyser.dodaj(id, SCENY[id]!, {
      pokaz: z => {
        if (canvas.width !== z.width || canvas.height !== z.height) Object.assign(canvas, {width: z.width, height: z.height})
        c.drawImage(z, 0, 0)
      }
    })
  }
  return rezyser
}
