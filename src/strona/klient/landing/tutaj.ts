import type {Gotowe} from './film.ts'
import {type Budowa, type Ekran, Rezyser} from './rezyser.ts'

/** Odwrót dla przeglądarek bez WebGL w wątku: ten sam reżyser rysuje na stronie, a rozdziały dostają kopię obrazu */
export function tutaj(
  sceny: Readonly<Record<string, Budowa>>,
  ekran: Ekran,
  plotna: readonly [string, HTMLCanvasElement][],
  gotowe: Gotowe
): Rezyser {
  const zrodlo = document.createElement('canvas')
  const rezyser = new Rezyser(zrodlo, ekran, gotowe)
  for (const [id, canvas] of plotna) {
    const c = canvas.getContext('2d', {alpha: false})!
    rezyser.dodaj(id, sceny[id]!, {
      pokaz: z => {
        if (canvas.width !== z.width || canvas.height !== z.height) Object.assign(canvas, {width: z.width, height: z.height})
        c.drawImage(z, 0, 0)
      }
    })
  }
  return rezyser
}
