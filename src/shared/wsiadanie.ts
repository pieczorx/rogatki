import {DX, DY, type Point} from './geo.ts'
import {stopTypeOf} from './catalog/przystanki.ts'
import {postoje, type Stojacy} from './przystanki.ts'

/**
 * Gracz jako pasażer: gdzie się staje, żeby wsiąść, i ile trwa odliczanie. Serwer i klient mają te same liczby,
 * bo klient odlicza, a serwer trzyma przez ten czas drzwi.
 */

/** Tyle trzeba postać bez ruchu, żeby gra uznała, że ktoś czeka, a nie przechodzi */
export const CZEKA_MS = 1200
/** Od przyjazdu do wejścia do środka: dość, żeby zdążyć odmówić */
export const ODLICZANIE_MS = 3000
/** Na tyle maszynista przytrzyma drzwi: odliczanie i droga polecenia przez sieć */
export const DRZWI_MS = ODLICZANIE_MS + 1500
/** Częściej ten sam człowiek drzwi nie przytrzyma, więc nikt nie zatrzyma w ten sposób cudzej linii */
export const DRZWI_CO_MS = 12_000

/** Od osi toru do pasa dla czekających; na chodniku i na wysepce jest go mniej */
const [NA_PERONIE, NA_CHODNIKU] = [0.56, 0.42]

/** Punkt na pasie dla czekających: po której stronie i ile pól od środka przystanku, wzdłuż toru */
export function naPasie(view: Parameters<typeof postoje>[0], s: Stojacy, strona: 0 | 1, wzdluz: number): Point | null {
  if (s.layer === 'woda') return {x: s.x + 0.5 + DX[s.side] * NA_PERONIE, y: s.y + 0.5 + DY[s.side] * NA_PERONIE}
  const p = postoje(view, s).find(o => o.strona === strona)
  if (!p) return null
  const long = Math.hypot(DX[s.side], DY[s.side])
  const daleko = ((s.waski || s.layer === 'bus' || (strona && s.layer === 'tram') ? NA_CHODNIKU : NA_PERONIE) * (strona ? -1 : 1)) / long
  // Dalej niż do końca peronu stałoby się już na trawie
  const pol = Math.max(0, stopTypeOf(s).long / 2 - 0.35)
  // Na skos drugi tor jest przesunięty o pół pola, a peron stoi tam, gdzie pierwszy
  const obok = ((p.x - s.x) * DX[s.axis] + (p.y - s.y) * DY[s.axis]) / long
  const i = (Math.max(-pol, Math.min(pol, wzdluz)) - obok) / long
  return {x: p.x + 0.5 + DX[s.axis] * i + DX[s.side] * daleko, y: p.y + 0.5 + DY[s.axis] * i + DY[s.side] * daleko}
}
