import type {Body, DriveView, Rig} from './jazda.ts'

/** Pień wysokiego drzewa: środek i promień w polach */
export interface Pien {
  readonly x: number
  readonly y: number
  readonly r: number
}

/** Kto trafił pniem w ten kawałek zderzaka licząc od środka, ten się odbija; dalej auto się ześlizguje */
const CZOLEM = 0.5

/**
 * Wyjmuje auto z drzew i mówi, z jaką prędkością w nie weszło. Las nie jest ścianą: między pniami się jedzie, a kto zahaczy
 * o drzewo rogiem, tego zderzak zsuwa na bok. Pnie podaje ten, kto je rysuje, więc auto nie zatrzyma się na niczym, czego
 * nie widać. `most` to najdalsze przesunięcie w tej klatce.
 */
export function odPni(r: Rig, body: Body, view: Pick<DriveView, 'pnie'>, wolno: (x: number, y: number) => boolean, most: number): number {
  if (!view.pnie) return 0
  let hit = 0
  const [tx, ty] = [Math.floor(r.x), Math.floor(r.y)]
  for (let dy = -1; dy <= 1; dy++)
    for (let dx = -1; dx <= 1; dx++)
      for (const p of view.pnie(tx + dx, ty + dy) ?? []) {
        const [c, s] = [Math.cos(r.angle), Math.sin(r.angle)]
        const [gx, gy] = [p.x - r.x, p.y - r.y]
        const [wzdluz, wbok] = [gx * c + gy * s, gy * c - gx * s]
        const przod = wzdluz > 0 ? body.front + p.r - wzdluz : wzdluz - body.back + p.r
        const bok = body.half + p.r - Math.abs(wbok)
        if (przod <= 0 || bok <= 0) continue
        const przesun = (wzdluzO: number, wbokO: number): void => {
          const [nx, ny] = [r.x + c * wzdluzO - s * wbokO, r.y + s * wzdluzO + c * wbokO]
          if (wolno(nx, ny)) [r.x, r.y] = [nx, ny]
        }
        const strona = wbok < 0 ? 1 : -1
        if (przod >= bok) {
          // Pień przy drzwiach: auto ociera się o niego i jedzie dalej
          przesun(0, strona * Math.min(bok + 1e-4, most))
          r.side *= 0.5
          continue
        }
        const przodem = wzdluz > 0 ? 1 : -1
        const speed = Math.max(0, r.v * przodem)
        const skraj = Math.abs(wbok) / (body.half + p.r)
        przesun(-przodem * Math.min(przod + 1e-4, most), 0)
        if (skraj < CZOLEM) {
          hit = Math.max(hit, speed)
          if (speed) r.v *= -0.22
          continue
        }
        // Zahaczony sam róg: drzewo obraca auto od siebie i przepuszcza
        hit = Math.max(hit, speed * (1 - skraj))
        przesun(0, strona * Math.min(bok + 1e-4, most * 0.7))
        r.angle += strona * przodem * Math.min(0.03, speed * 0.012)
        if (speed) r.v *= 0.94
      }
  return hit
}
