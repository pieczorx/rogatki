import {sequence} from '../../../shared/random.ts'
import type {Gosc} from './gosc.ts'
import {type Budowa, type Ekran, Rezyser, type Wiesc} from './rezyser.ts'

/** Rozmowa strony z wątkiem, w którym powstaje obraz */
export type DoWatku =
  | {co: 'start'; ekran: Ekran; plotna: [id: string, canvas: OffscreenCanvas][]}
  | {co: 'ekran'; ekran: Ekran}
  | {co: 'mysz'; x: number; y: number}
  | {co: 'gosc'; zmiana: Partial<Gosc>}
  | {co: 'wiesci'; lista: Wiesc[]}
export type ZWatku = {co: 'gotowe'; id: string} | {co: 'webgl'; jest: boolean} | {co: 'brak'}

/** Cała praca wątku. Każda strona ze scenami ma własny plik wątku, bo ładuje tylko swoje. */
export function watek(sceny: Readonly<Record<string, Budowa>>): void {
  const odpowiedz = (w: ZWatku): void => (self as unknown as {postMessage: (w: ZWatku) => void}).postMessage(w)
  let rezyser: Rezyser | null = null

  self.onmessage = ({data}: MessageEvent<DoWatku>) => {
    switch (data.co) {
      case 'start':
        try {
          // Ten sam los co przy robieniu plakatów: pierwsza klatka wygląda dokładnie jak obrazek pod nią
          Math.random = sequence(7)
          rezyser = new Rezyser(new OffscreenCanvas(1, 1), data.ekran, id => odpowiedz({co: 'gotowe', id}))
          for (const [id, canvas] of data.plotna) {
            const obraz = canvas.getContext('bitmaprenderer')
            if (!obraz) throw new Error('Przeglądarka nie umie podać obrazu z wątku')
            rezyser.dodaj(id, sceny[id]!, {pokaz: z => obraz.transferFromImageBitmap((z as OffscreenCanvas).transferToImageBitmap())})
          }
        } catch {
          rezyser = null
          odpowiedz({co: 'brak'})
        }
        break
      case 'ekran':
        rezyser?.rozmiar(data.ekran)
        break
      case 'mysz':
        rezyser?.mysz(data.x, data.y)
        break
      case 'gosc':
        rezyser?.gosc(data.zmiana)
        break
      case 'wiesci':
        for (const w of data.lista) rezyser?.wiesc(w)
    }
  }

  // Sprawdzamy tutaj, bo na stronie samo pytanie o kartę graficzną zacinało przewijanie
  const proba = new OffscreenCanvas(1, 1).getContext('webgl2')
  odpowiedz({co: 'webgl', jest: proba !== null})
  proba?.getExtension('WEBGL_lose_context')?.loseContext()
}
