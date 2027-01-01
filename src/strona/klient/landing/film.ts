import type {Gosc} from './gosc.ts'
import type {Budowa, Ekran, Wiesc} from './rezyser.ts'
import type {DoWatku, ZWatku} from './watek.ts'

/** Zdalne sterowanie obrazem: strona mówi, co widać, a rysuje wątek albo, gdy się nie da, sama strona */
export interface Film {
  wiesci(lista: Wiesc[]): void
  mysz(x: number, y: number): void
  gosc(zmiana: Partial<Gosc>): void
  rozmiar(): void
}
/** Skąd strona bierze swoje sceny: z własnego wątku, a bez niego prosto do siebie */
export interface Zrodlo {
  watek: () => Worker
  sceny: () => Promise<Readonly<Record<string, Budowa>>>
}
/** Woła, gdy scena ma już co pokazać */
export type Gotowe = (id: string) => void

const ekran = (): Ekran => {
  const telefon = Math.min(innerWidth, innerHeight) < 600
  const {width, height} = document.querySelector('.ekran')!.getBoundingClientRect()
  // Na zwykłym monitorze liczy się gęściej, niż widać, bo to wygładza krawędzie. Powyżej trzech milionów pikseli karta tylko się poci.
  const gestosc = Math.min(telefon ? 1.5 : 2, devicePixelRatio * 1.5, Math.sqrt(3.2e6 / (width * height)))
  return {szer: Math.round(width), wys: Math.round(height), gestosc}
}

export function film(rozdzialy: ReadonlyMap<string, HTMLElement>, zrodlo: Zrodlo, gotowe: Gotowe): Promise<Film> {
  const plotna = [...rozdzialy].map(([id, gdzie]): [string, HTMLCanvasElement] => {
    const c = document.createElement('canvas')
    c.setAttribute('aria-hidden', 'true')
    gdzie.append(c)
    return [id, c]
  })
  const naStronie = async (): Promise<Film> => {
    const [{tutaj}, sceny] = await Promise.all([import('./tutaj.ts'), zrodlo.sceny()])
    const r = tutaj(sceny, ekran(), plotna, gotowe)
    return {
      wiesci: lista => lista.forEach(w => r.wiesc(w)),
      mysz: (x, y) => r.mysz(x, y),
      gosc: zmiana => r.gosc(zmiana),
      rozmiar: () => r.rozmiar(ekran())
    }
  }
  if (!('transferControlToOffscreen' in HTMLCanvasElement.prototype)) return naStronie()
  return new Promise((ok, zle) => {
    const watek = zrodlo.watek()
    const wyslij = (w: DoWatku, oddaj: Transferable[] = []): void => watek.postMessage(w, oddaj)
    const oddajPlotna = (): void => {
      const gotowePlotna = plotna.map(([id, c]): [string, OffscreenCanvas] => [id, c.transferControlToOffscreen()])
      wyslij(
        {co: 'start', ekran: ekran(), plotna: gotowePlotna},
        gotowePlotna.map(([, c]) => c)
      )
      ok({
        wiesci: lista => wyslij({co: 'wiesci', lista}),
        mysz: (x, y) => wyslij({co: 'mysz', x, y}),
        gosc: zmiana => wyslij({co: 'gosc', zmiana}),
        rozmiar: () => wyslij({co: 'ekran', ekran: ekran()})
      })
    }
    watek.onmessage = ({data}: MessageEvent<ZWatku>) => {
      if (data.co === 'gotowe') return gotowe(data.id)
      if (data.co === 'webgl' && data.jest) return oddajPlotna()
      watek.terminate()
      if (data.co === 'webgl') ok(naStronie())
      else zle(new Error('Karta graficzna tego nie udźwignie'))
    }
    watek.onerror = () => zle(new Error('Wątek z obrazem nie ruszył'))
  })
}
