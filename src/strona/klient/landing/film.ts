import type {Gosc, Odpowiedz} from './opowiesc.ts'
import type {DoWatku, ZWatku} from './pracownik.ts'
import type {Ekran, Wiesc} from './rezyser.ts'

/** Zdalne sterowanie obrazem: strona mówi, co widać, a rysuje wątek albo, gdy się nie da, sama strona */
export interface Film {
  wiesci(lista: Wiesc[]): void
  mysz(x: number, y: number): void
  gosc(zmiana: Partial<Gosc>): void
  rozmiar(): void
}
export interface Sluchacz {
  /** Scena ma już co pokazać aż do miejsca `doKad` */
  gotowe(id: string, doKad: number): void
  odpowiedz(w: Odpowiedz): void
}

const ekran = (): Ekran => {
  const telefon = Math.min(innerWidth, innerHeight) < 600
  const {width, height} = document.querySelector('.ekran')!.getBoundingClientRect()
  // Na zwykłym monitorze liczy się gęściej, niż widać, bo to wygładza krawędzie. Powyżej trzech milionów pikseli karta tylko się poci.
  const gestosc = Math.min(telefon ? 1.5 : 2, devicePixelRatio * 1.5, Math.sqrt(3.2e6 / (width * height)))
  return {szer: Math.round(width), wys: Math.round(height), gestosc}
}

export function film(rozdzialy: ReadonlyMap<string, HTMLElement>, sluchacz: Sluchacz): Promise<Film> {
  const plotna = [...rozdzialy].map(([id, gdzie]): [string, HTMLCanvasElement] => {
    const c = document.createElement('canvas')
    c.setAttribute('aria-hidden', 'true')
    gdzie.append(c)
    return [id, c]
  })
  const naStronie = async (): Promise<Film> => {
    const {tutaj} = await import('./tutaj.ts')
    const r = tutaj(ekran(), plotna, sluchacz)
    return {
      wiesci: lista => lista.forEach(w => r.wiesc(w)),
      mysz: (x, y) => r.mysz(x, y),
      gosc: zmiana => r.gosc(zmiana),
      rozmiar: () => r.rozmiar(ekran())
    }
  }
  if (!('transferControlToOffscreen' in HTMLCanvasElement.prototype)) return naStronie()
  return new Promise((ok, zle) => {
    const watek = new Worker(new URL('./pracownik.ts', import.meta.url), {type: 'module'})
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
      if (data.co === 'gotowe') return sluchacz.gotowe(data.id, data.doKad)
      if (data.co === 'odpowiedz') return sluchacz.odpowiedz(data.tresc)
      if (data.co === 'webgl' && data.jest) return oddajPlotna()
      watek.terminate()
      if (data.co === 'webgl') ok(naStronie())
      else zle(new Error('Karta graficzna tego nie udźwignie'))
    }
    watek.onerror = () => zle(new Error('Wątek z obrazem nie ruszył'))
  })
}
