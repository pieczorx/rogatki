import {autoModel} from '../render/auta/index.ts'
import {Shape, shade, type Vec} from '../render/kit.ts'
import {carShape} from '../render/models/index.ts'
import {wykrzyknik} from '../render/models/misje.ts'
import {obrazOzdoby} from '../render/models/ozdoby/index.ts'
import {itemShape} from '../render/models/rzeczy.ts'
import {findShape} from '../render/models/skarby.ts'
import {beam, stick, turned} from '../render/models/tools.ts'
import {lejek, plonacaTeslunia} from '../render/models/zywioly.ts'
import {statekShape} from '../render/statki/index.ts'
import {towarWozka, wozek} from '../render/vehicles/wozki.ts'

/**
 * Trójwymiarowe ikony interfejsu: figurki z tych samych klocków co świat, na ściętej podstawce jak pionek z planszówki.
 * Każda ma być czytelna w 44 pikselach, więc jest uproszczona i ma przesadzone proporcje.
 */

const B = {
  trawa: '#7fae4a',
  ziemia: '#a9835a',
  asfalt: '#565c6e',
  beton: '#c4bcae',
  bruk: '#a8a2a4',
  drewno: '#8a5f3c',
  drewnoJ: '#c99a5f',
  stal: '#c9d2de',
  stalC: '#7f8b9c',
  grafit: '#3a4152',
  granat: '#24447c',
  zolty: '#ffc83d',
  zoltyC: '#e09a1c',
  czerwony: '#e2543c',
  bordo: '#a8382a',
  krem: '#fbf3df',
  tynk: '#f2dcae',
  zielen: '#45a772',
  niebo: '#6db7dc',
  okno: '#5f8fb5',
  pomarancz: '#ef8a3a',
  skora: '#f0c39a',
  roz: '#ef9aa2',
  fiolet: '#8c6bb8'
} as const

const nowy = (): Shape => new Shape().look({season: 'czysty'})

/** Ośmiokąt w planie: kwadrat ze ściętymi rogami */
const osmiokat = (w: number, d: number, f: number): [number, number][] => [
  [-w, -d + f],
  [-w, d - f],
  [-w + f, d],
  [w - f, d],
  [w, d - f],
  [w, -d + f],
  [w - f, -d],
  [-w + f, -d]
]

/** Podstawka: ziemia z boku, a na niej trawa, bruk albo asfalt. Wierzch jest na y = 0. */
export function podstawka(s: Shape, gora: string, w = 0.56, d = 0.56): Shape {
  s.prism(osmiokat(w, d, 0.16), -0.15, 0.1, shade(B.ziemia, 0.86), {bottom: true})
  return s.prism(osmiokat(w, d, 0.16), -0.05, 0.05, shade(gora, 0.86), {top: gora})
}

/** Stojąca płytka o dowolnym obrysie [x, w górę], punkty przeciwnie do ruchu wskazówek, przodem do +Z */
export function plytka(punkty: readonly (readonly [number, number])[], grub: number, bok: string, lico: string): Shape {
  const lezy = new Shape().look({season: 'czysty', gloss: 0.25}).prism(
    punkty.map(([x, y]) => [x, -y]),
    -grub / 2,
    grub,
    bok,
    {top: lico, bottom: true}
  )
  return turned(lezy, Math.PI / 2)
}

const gwiazda = (r: number, r2: number, n = 5): [number, number][] =>
  Array.from({length: n * 2}, (_, i) => {
    const a = (i / (n * 2)) * Math.PI * 2 + Math.PI / 2
    const k = i % 2 ? r2 : r
    return [Math.cos(a) * k, Math.sin(a) * k]
  })

/** Obrót figurek stojących przodem, żeby kamera widziała też grubość */
const SKOS = 0.36

/** Mysz z `client/mysz/strzalka.svg` postawiona na śniegu jak pomnik. Punkty są te same co na obrazku. */
function mysz(): Shape {
  const s = nowy()
  const plyta = (z: number, grub: number, bok: string, lico: string, ...p: [number, number][]): void => {
    const punkty = p.map(([x, y]): [number, number] => [(x - 11.5) * 0.046, (29.9 - y) * 0.046])
    s.add(plytka(punkty.reverse(), grub, bok, lico), 0, 0, z)
  }
  plyta(0, 0.2, '#101f3c', B.granat, [2, 0.2], [24.5, 17.4], [17.3, 18.2], [20.9, 25.5], [12.3, 29.9], [8.3, 22.2], [2.8, 27.5])
  plyta(0.11, 0.1, B.zoltyC, '#ffe394', [3.7, 3.2], [10.9, 18.3], [8.8, 19.4], [4.4, 23.7])
  plyta(0.11, 0.1, B.zoltyC, B.zolty, [3.7, 3.2], [20.3, 16], [14.5, 16.5], [10.9, 18.3])
  // Ogonek w paski jak ramię szlabanu
  const pas = (t: number, x: number, y: number): [number, number] => [x + 4.2 * t, y + 8.3 * t]
  for (let i = 0; i < 4; i++) {
    const [od, do_] = [i / 4, (i + 1) / 4]
    const kolor = i % 2 ? B.krem : B.czerwony
    plyta(0.1, 0.08, shade(kolor, 0.8), kolor, pas(od, 14.5, 16.5), pas(do_, 14.5, 16.5), pas(do_, 8.8, 19.4), pas(od, 8.8, 19.4))
  }
  return podstawka(nowy(), '#f4f7fb', 0.56, 0.4).add(s, 0, 0, 0, SKOS)
}

/** Celownik z widoku z oczu: romb w ośmiokątnym pierścieniu, na tym samym śniegu co mysz */
function celownik(): Shape {
  const s = nowy()
  const krag = (r: number): [number, number][] =>
    Array.from({length: 8}, (_, i) => [Math.cos(((i + 0.5) * Math.PI) / 4) * r, Math.sin(((i + 0.5) * Math.PI) / 4) * r])
  const romb = (r: number): [number, number][] => [
    [r, 0],
    [0, r],
    [-r, 0],
    [0, -r]
  ]
  s.add(plytka(krag(0.56), 0.18, '#101f3c', B.granat), 0, 0.53, 0)
  s.add(plytka(krag(0.47), 0.06, B.zoltyC, B.zolty), 0, 0.53, 0.09)
  s.add(plytka(krag(0.34), 0.06, '#101f3c', B.granat), 0, 0.53, 0.11)
  s.add(plytka(romb(0.2), 0.12, B.zoltyC, '#ffe394'), 0, 0.53, 0.14)
  return podstawka(nowy(), '#f4f7fb', 0.56, 0.4).add(s, 0, 0, 0, SKOS)
}
// --- Narzędzia ---

/** Latarnia z kolorową żarówką i krasnal pod nią: razem mówią „drobiazgi” wyraźniej niż każde z osobna */
function latarnia(): Shape {
  const s = podstawka(nowy(), B.trawa, 0.5, 0.5)
  s.look({gloss: 0.4})
  s.cylinder(-0.14, 0, -0.06, 0.13, 0.08, B.grafit, {r2: 0.07, sides: 8}).cylinder(-0.14, 0.08, -0.06, 0.045, 0.74, B.grafit, {sides: 8})
  s.cylinder(-0.14, 0.8, -0.06, 0.09, 0.06, B.grafit, {r2: 0.2, sides: 8})
  s.as({neon: 0.75}, q => q.cylinder(-0.14, 0.86, -0.06, 0.17, 0.3, B.zolty, {r2: 0.23, sides: 8}))
  s.cylinder(-0.14, 1.16, -0.06, 0.29, 0.05, B.grafit, {sides: 8}).cylinder(-0.14, 1.21, -0.06, 0.24, 0.18, B.grafit, {r2: 0.03, sides: 8})
  s.look({gloss: 0})
  s.cylinder(0.24, 0, 0.18, 0.15, 0.24, B.niebo, {r2: 0.11, sides: 8})
  s.ico(0.24, 0.32, 0.2, 0.115, B.skora, {detail: 1}).ico(0.24, 0.25, 0.25, 0.1, '#ffffff', {detail: 1})
  return s.cylinder(0.24, 0.37, 0.18, 0.14, 0.32, B.czerwony, {r2: 0, sides: 8})
}

function tory(): Shape {
  const s = podstawka(nowy(), B.trawa, 0.62, 0.5)
  const bieg = nowy()
  bieg.box(0, 0, 0, 1.24, 0.07, 0.72, '#b7ab9b', {taperZ: 0.84})
  for (const x of [-0.45, -0.15, 0.15, 0.45]) bieg.bevel(x, 0.06, 0, 0.15, 0.08, 0.66, B.drewno, {r: 0.02, top: '#a87549'})
  bieg.look({gloss: 0.7})
  for (const z of [-0.2, 0.2]) {
    bieg.box(0, 0.14, z, 1.24, 0.045, 0.13, B.stalC)
    bieg.box(0, 0.18, z, 1.24, 0.075, 0.075, B.stal, {top: '#eef3f8'})
  }
  return s.add(bieg)
}

function stacja(): Shape {
  const s = podstawka(nowy(), B.trawa, 0.6, 0.5)
  s.bevel(0, 0, 0.02, 1, 0.12, 0.66, B.beton, {r: 0.03, top: '#ddd5c6'})
  s.box(0, 0.12, 0.3, 0.96, 0.012, 0.05, B.zolty)
  s.box(0, 0.12, -0.1, 0.62, 0.38, 0.3, B.tynk)
  s.box(-0.17, 0.12, 0.06, 0.15, 0.27, 0.02, B.granat)
  s.box(0.13, 0.24, 0.06, 0.24, 0.17, 0.02, B.krem)
  s.as({gloss: 0.8, glow: 1}, o => o.box(0.13, 0.255, 0.068, 0.2, 0.14, 0.02, B.okno))
  s.gable(0, 0.5, -0.02, 0.86, 0.27, 0.62, B.czerwony, {wall: shade(B.tynk, 0.92)})
  s.gable(0, 0.485, -0.02, 0.9, 0.03, 0.66, B.bordo)
  // Zegar stoi osobno, bo to on mówi „dworzec”
  stick(s, [0.42, 0.12, 0.18], [0.42, 0.7, 0.18], 0.028, B.grafit)
  s.barrel(0.42, 0.78, 0.18, 0.14, 0.09, B.granat, {along: 'z', sides: 8, cap: B.krem})
  s.box(0.42, 0.78, 0.23, 0.022, 0.09, 0.012, B.grafit)
  return s.box(0.45, 0.77, 0.23, 0.08, 0.022, 0.012, B.czerwony)
}

/** Kawałek trawy z krawężnikiem właściciela i tabliczką z ceną */
function granica(): Shape {
  const s = podstawka(nowy(), B.trawa, 0.6, 0.54)
  for (const z of [-0.4, 0.4]) s.box(0, 0, z, 0.98, 0.07, 0.09, B.czerwony, {top: '#ef7a62'})
  for (const x of [-0.46, 0.46]) s.box(x, 0, 0, 0.09, 0.07, 0.8, B.czerwony, {top: '#ef7a62'})
  for (const x of [-0.46, 0.46])
    for (const z of [-0.4, 0.4]) {
      s.box(x, 0, z, 0.13, 0.2, 0.13, B.czerwony)
      s.box(x, 0.2, z, 0.14, 0.05, 0.14, B.krem)
    }
  s.box(0.02, 0, 0, 0.09, 0.5, 0.07, B.drewno)
  s.bevel(0.02, 0.4, 0.02, 0.74, 0.42, 0.09, B.zolty, {r: 0.03})
  s.box(0.02, 0.63, 0.07, 0.54, 0.07, 0.02, B.grafit)
  return s.box(0.02, 0.5, 0.07, 0.34, 0.07, 0.02, B.grafit)
}

/** Podwórko ogrodzone ze wszystkich stron, z otwartą bramą od przodu */
function plot(): Shape {
  const s = podstawka(nowy(), B.trawa, 0.64, 0.6)
  const sztachety = obrazOzdoby('plot-sztachety', B.krem)
  s.add(sztachety, 0, 0, -0.48, 0, 1.22)
  for (const x of [-0.56, 0.56]) s.add(sztachety, x, 0, 0, Math.PI / 2, 1.05)
  s.add(obrazOzdoby('brama', B.granat), 0, 0, 0.48, 0, 1.25)
  return s.add(obrazOzdoby('kula-zielona'), -0.12, 0, -0.14, 0, 1.5)
}

/** Tablica przy drodze z czyimś obrazkiem: słońce nad górką, bo to widać nawet w 34 pikselach */
function baner(): Shape {
  const s = podstawka(nowy(), B.trawa, 0.58, 0.46)
  for (const x of [-0.3, 0.3]) s.box(x, 0, -0.02, 0.09, 0.4, 0.09, B.grafit)
  s.bevel(0, 0.34, 0, 1.06, 0.72, 0.1, B.granat, {r: 0.04, top: '#3a5f9f'})
  s.box(0, 0.42, 0.05, 0.92, 0.56, 0.02, B.krem)
  s.box(0, 0.42, 0.06, 0.92, 0.17, 0.02, B.zielen)
  s.barrel(0.2, 0.79, 0.07, 0.12, 0.03, B.zolty, {along: 'z', sides: 8})
  return s.add(
    plytka(
      [
        [-0.4, 0.5],
        [0.16, 0.5],
        [-0.12, 0.84]
      ],
      0.03,
      B.bordo,
      B.czerwony
    ),
    0,
    0,
    0.085
  )
}

function budynki(): Shape {
  const s = podstawka(nowy(), B.trawa, 0.58, 0.54)
  s.bevel(-0.04, 0, -0.02, 0.72, 0.07, 0.6, B.beton, {r: 0.02})
  s.box(-0.04, 0.07, -0.02, 0.64, 0.42, 0.52, B.tynk)
  s.gable(-0.04, 0.49, -0.02, 0.82, 0.34, 0.72, B.czerwony, {wall: B.tynk})
  s.box(-0.24, 0.62, -0.08, 0.11, 0.3, 0.11, B.bordo, {top: B.grafit})
  s.box(0.08, 0.07, 0.245, 0.17, 0.3, 0.03, B.granat)
  s.box(0.08, 0.37, 0.27, 0.25, 0.03, 0.1, B.krem)
  const okno = (x: number, y: number, z: number, wz: boolean): void => {
    s.box(x, y - 0.02, z, wz ? 0.03 : 0.2, 0.22, wz ? 0.2 : 0.03, B.krem)
    s.as({gloss: 0.8, glow: 1}, o => o.box(x + (wz ? 0.01 : 0), y, z + (wz ? 0 : 0.01), wz ? 0.03 : 0.15, 0.17, wz ? 0.15 : 0.03, B.okno))
  }
  okno(-0.2, 0.22, 0.245, false)
  okno(0.285, 0.22, 0.08, true)
  okno(0.285, 0.22, -0.18, true)
  s.ico(0.44, 0.2, 0.36, 0.15, [B.zielen, '#5dbb83', '#3a9162'], {jag: 0.1})
  return s.cylinder(0.44, 0, 0.36, 0.035, 0.12, B.drewno, {sides: 5})
}

function droga(): Shape {
  const s = podstawka(nowy(), B.trawa, 0.62, 0.54)
  s.box(0, 0, 0, 1.24, 0.05, 0.86, '#cfc6b8')
  s.box(0, 0.01, 0, 1.24, 0.045, 0.62, B.asfalt)
  for (const x of [-0.46, -0.1, 0.26, 0.56]) s.box(x, 0.055, 0, 0.2 * (x > 0.5 ? 0.5 : 1), 0.008, 0.06, B.krem)
  return s.add(turned(carShape(0), 0), 0.04, 0.05, 0.03, 0, 2)
}

function wieza(s: Shape, x: number, z: number, w: number, h: number, kolor: string, dach: string): void {
  s.box(x, 0, z, w, h, w, kolor, {top: dach})
  s.box(x, h, z, w * 1.12, 0.045, w * 1.12, dach, {bottom: true})
  s.as({glow: 1, gloss: 0.6}, o => {
    for (let y = 0.1; y < h - 0.1; y += 0.17)
      for (const k of [-0.24, 0.24]) {
        o.box(x + k * w, y, z + w / 2, w * 0.27, 0.095, 0.02, B.okno)
        o.box(x + w / 2, y, z + k * w, 0.02, 0.095, w * 0.27, B.okno)
      }
  })
}

function miasto(): Shape {
  const s = podstawka(nowy(), B.bruk, 0.6, 0.56)
  wieza(s, -0.26, -0.2, 0.36, 1.02, '#7fb0c9', '#4f7f9d')
  wieza(s, 0.24, -0.14, 0.38, 0.68, '#eb9a72', '#b8583c')
  wieza(s, -0.2, 0.28, 0.32, 0.42, '#f4e2b6', '#cda85e')
  s.box(-0.26, 1.06, -0.2, 0.05, 0.2, 0.05, B.grafit, {taper: 0.3})
  s.as({neon: 0.8}, o => o.ico(-0.26, 1.28, -0.2, 0.05, B.czerwony))
  s.cylinder(0.24, 0, 0.32, 0.035, 0.12, B.drewno, {sides: 5})
  return s.ico(0.24, 0.24, 0.32, 0.17, [B.zielen, '#5dbb83', '#3a9162'], {jag: 0.1})
}

/** Pojazd szynowy z przesadnie dużą buzią: ten sam klocek robi tramwaj i pociąg */
function wagonik(s: Shape, o: {dl: number; h: number; pudlo: string; pas: string; dach: string; dol: string}): void {
  const {dl, h, pudlo, pas, dach, dol} = o
  const y = 0.2
  for (const x of [-dl * 0.28, dl * 0.28])
    for (const z of [-0.19, 0.19]) s.barrel(x, 0.15, z, 0.1, 0.07, B.grafit, {along: 'z', sides: 8, cap: B.stalC})
  s.look({season: 'czysty', gloss: 0.5})
  s.bevel(0, y - 0.05, 0, dl, 0.12, 0.5, dol, {r: 0.03})
  s.bevel(0, y, 0, dl, h, 0.54, pudlo, {r: 0.09, top: dach, edge: shade(pudlo, 1.05)})
  s.box(0, y + 0.09, 0, dl + 0.012, 0.08, 0.552, pas)
  s.bevel(0, y + h - 0.02, 0, dl * 0.82, 0.07, 0.36, dach, {r: 0.03})
  s.look({season: 'czysty', gloss: 0.9, glow: 1})
  const n = Math.max(2, Math.round(dl / 0.3))
  for (let i = 0; i < n; i++) {
    const x = (i - (n - 1) / 2) * ((dl - 0.16) / n)
    for (const z of [-1, 1]) s.box(x, y + 0.23, z * 0.262, (dl / n) * 0.66, h * 0.36, 0.03, B.okno)
  }
  // Przód: szyba jak czoło, dwa światła jak oczy
  s.box(dl / 2 - 0.005, y + 0.22, 0, 0.03, h * 0.4, 0.36, '#3f6485')
  s.look({season: 'czysty', neon: 0.75})
  for (const z of [-0.15, 0.15]) s.box(dl / 2 + 0.004, y + 0.05, z, 0.03, 0.085, 0.1, '#fff2b8')
  s.look({season: 'czysty'})
}

function tramwaj(): Shape {
  const s = podstawka(nowy(), B.bruk, 0.6, 0.48)
  for (const z of [-0.19, 0.19]) s.box(0, 0, z, 1.18, 0.02, 0.06, B.stalC)
  wagonik(s, {dl: 0.96, h: 0.62, pudlo: B.czerwony, pas: B.krem, dach: B.krem, dol: B.grafit})
  // Pantograf w kształcie trójkąta poznaje się nawet z daleka
  beam(s, [-0.16, 0.86, 0], [0.04, 1.06, 0], 0.045, 0.045, B.grafit)
  beam(s, [0.24, 0.86, 0], [0.04, 1.06, 0], 0.045, 0.045, B.grafit)
  return s.box(0.04, 1.05, 0, 0.06, 0.035, 0.34, B.grafit)
}

function autobusik(s: Shape, pudlo: string, pas: string): void {
  for (const x of [-0.3, 0.3])
    for (const z of [-0.2, 0.2]) s.barrel(x, 0.13, z, 0.13, 0.09, B.grafit, {along: 'z', sides: 10, cap: B.stalC})
  s.look({season: 'czysty', gloss: 0.5})
  s.bevel(0, 0.13, 0, 1.0, 0.64, 0.5, pudlo, {r: 0.08, top: B.krem, edge: shade(pudlo, 1.05)})
  s.box(0, 0.24, 0, 1.012, 0.08, 0.512, pas)
  s.look({season: 'czysty', gloss: 0.9, glow: 1})
  for (const x of [-0.33, -0.02, 0.29]) for (const z of [-1, 1]) s.box(x, 0.38, z * 0.244, 0.26, 0.25, 0.03, B.okno)
  s.box(0.495, 0.35, 0, 0.03, 0.29, 0.4, '#3f6485')
  s.look({season: 'czysty', neon: 0.75})
  s.box(0.5, 0.67, 0, 0.03, 0.07, 0.3, B.zolty)
  for (const z of [-0.17, 0.17]) s.box(0.504, 0.2, z, 0.03, 0.075, 0.09, '#fff2b8')
  s.look({season: 'czysty'})
}

function autobus(): Shape {
  const s = podstawka(nowy(), B.asfalt, 0.6, 0.48)
  for (const x of [-0.4, 0, 0.4]) s.box(x, 0, 0.37, 0.24, 0.012, 0.05, B.krem)
  autobusik(s, B.czerwony, B.krem)
  return s
}

function prom(): Shape {
  const s = podstawka(nowy(), B.niebo, 0.6, 0.48)
  for (const [x, z] of [
    [-0.36, 0.34],
    [0.1, 0.38],
    [0.42, -0.34]
  ] as const)
    s.box(x, 0, z, 0.2, 0.012, 0.035, B.krem)
  return s.add(statekShape('flisak', B.czerwony), 0, 0.03, 0, 0.35, 0.3)
}

function siec(): Shape {
  const s = podstawka(nowy(), B.asfalt, 0.6, 0.48)
  autobusik(s, B.niebo, B.granat)
  for (const z of [-0.08, 0.08]) {
    beam(s, [0.05, 0.78, z], [-0.5, 1.05, z], 0.04, 0.04, B.grafit)
    s.box(0, 1.05, z, 1.2, 0.035, 0.035, B.grafit, {bottom: true})
  }
  return s.box(0.05, 0.76, 0, 0.2, 0.05, 0.26, B.grafit)
}

function pociagi(): Shape {
  const s = podstawka(nowy(), '#b7ab9b', 0.62, 0.48)
  for (const x of [-0.45, -0.15, 0.15, 0.45]) s.box(x, 0, 0, 0.12, 0.03, 0.62, B.drewno)
  for (const z of [-0.19, 0.19]) s.box(0, 0.02, z, 1.24, 0.045, 0.06, B.stal)
  wagonik(s, {dl: 1.02, h: 0.66, pudlo: B.zolty, pas: B.granat, dach: B.granat, dol: B.grafit})
  return s.box(0.53, 0.16, 0, 0.09, 0.09, 0.44, B.czerwony, {bottom: true})
}

/**
 * Wszystko, co się ma: z tyłu na nasypie pociąg, a przed nim na szosie samochód. Pociąg stoi wyżej, więc widać oba, a auto
 * jest niebieskie, bo czerwone jeździ już po figurce dróg.
 */
function pojazdy(): Shape {
  const s = podstawka(nowy(), B.asfalt, 0.6, 0.58)
  s.bevel(0, 0, -0.26, 1.14, 0.1, 0.56, '#b7ab9b', {r: 0.04})
  for (const x of [-0.42, 0, 0.42]) s.box(x, 0.1, -0.26, 0.13, 0.025, 0.54, B.drewno)
  for (const z of [-0.43, -0.09]) s.box(0, 0.115, z, 1.16, 0.045, 0.06, B.stal)
  const pociag = nowy()
  wagonik(pociag, {dl: 1.14, h: 0.72, pudlo: B.zolty, pas: B.granat, dach: B.granat, dol: B.grafit})
  s.add(pociag, -0.03, 0.12, -0.26, 0, 0.94)
  for (const x of [-0.36, 0.36]) s.box(x, 0, 0.52, 0.26, 0.012, 0.05, B.krem)
  return s.add(autoModel('maluch', '#2f8fd0'), 0.08, 0, 0.27, 0, 2.15)
}

function trakcja(): Shape {
  const s = podstawka(nowy(), B.trawa, 0.5, 0.46)
  s.bevel(-0.24, 0, -0.06, 0.2, 0.09, 0.2, B.beton, {r: 0.02})
  s.box(-0.24, 0.08, -0.06, 0.075, 1.06, 0.075, B.stalC, {taper: 0.8})
  beam(s, [-0.24, 1.0, -0.06], [0.42, 1.08, -0.06], 0.05, 0.05, B.stalC)
  beam(s, [-0.24, 0.76, -0.06], [0.2, 1.03, -0.06], 0.035, 0.035, B.stalC)
  s.cylinder(0.36, 0.94, -0.06, 0.05, 0.1, B.krem, {sides: 6, r2: 0.035})
  s.box(0.36, 0.91, -0.06, 0.03, 0.03, 0.8, B.grafit, {bottom: true})
  const blysk: [number, number][] = [
    [0.1, 0.86],
    [-0.2, 0.4],
    [-0.02, 0.42],
    [-0.12, 0.02],
    [0.24, 0.52],
    [0.05, 0.51],
    [0.28, 0.86]
  ]
  const p = plytka(blysk, 0.12, B.zoltyC, B.zolty)
  return s.add(p, 0.12, 0.02, 0.24, SKOS)
}

function burz(): Shape {
  const s = nowy()
  const m = nowy()
  // Trzonek w pionie, potem całość się przechyla
  m.cylinder(0, 0, 0, 0.065, 1.02, B.drewnoJ, {sides: 6, r2: 0.055})
  m.cylinder(0, 0, 0, 0.075, 0.26, B.czerwony, {sides: 6})
  m.look({season: 'czysty', gloss: 0.6})
  m.bevel(0, 0.86, 0, 0.56, 0.28, 0.26, B.stalC, {r: 0.04, top: B.stal, bottom: true})
  m.bevel(0.33, 0.84, 0, 0.14, 0.32, 0.3, B.stal, {r: 0.05, bottom: true})
  m.bevel(-0.33, 0.84, 0, 0.14, 0.32, 0.3, B.stal, {r: 0.05, bottom: true})
  s.add(turned(m, 0, 0, -0.62), -0.2, 0.05, 0, 0.3)
  // Rozbita cegła pod młotem
  s.look({season: 'czysty'})
  s.add(turned(nowy().bevel(0, 0, 0, 0.3, 0.14, 0.18, B.pomarancz, {r: 0.02}), 0, 0.5, 0.1), 0.5, 0, 0.22)
  s.add(turned(nowy().bevel(0, 0, 0, 0.17, 0.12, 0.15, B.czerwony, {r: 0.02}), 0, -0.7, -0.1), 0.72, 0.02, -0.12)
  return s.add(nowy().bevel(0, 0, 0, 0.12, 0.09, 0.1, B.pomarancz, {r: 0.02}), 0.3, 0, 0.42, 1)
}

function krowa(): Shape {
  const s = podstawka(nowy(), B.trawa, 0.62, 0.5)
  const k = nowy()
  for (const [x, z] of [
    [-0.24, -0.12],
    [-0.24, 0.12],
    [0.18, -0.12],
    [0.18, 0.12]
  ] as const) {
    k.box(x, 0, z, 0.1, 0.24, 0.1, B.krem)
    k.box(x, 0, z, 0.11, 0.07, 0.11, B.grafit)
  }
  k.bevel(-0.03, 0.2, 0, 0.66, 0.4, 0.4, B.krem, {r: 0.08, bottom: true})
  // Łaty leżą na bokach i grzbiecie, żeby było je widać z każdej strony
  k.box(-0.2, 0.36, 0, 0.2, 0.25, 0.412, B.grafit)
  k.box(0.13, 0.28, 0, 0.13, 0.18, 0.41, B.grafit)
  k.box(-0.1, 0.17, 0, 0.16, 0.06, 0.16, B.roz)
  k.bevel(0.42, 0.44, 0, 0.3, 0.32, 0.32, B.krem, {r: 0.06, bottom: true})
  k.bevel(0.56, 0.44, 0, 0.14, 0.16, 0.3, B.roz, {r: 0.04, bottom: true})
  k.box(0.42, 0.6, 0, 0.18, 0.17, 0.33, B.grafit)
  for (const z of [-1, 1]) {
    k.box(0.38, 0.66, z * 0.23, 0.07, 0.07, 0.15, B.krem)
    k.box(0.4, 0.75, z * 0.11, 0.05, 0.13, 0.05, B.drewnoJ, {taper: 0.4})
    k.box(0.575, 0.62, z * 0.1, 0.02, 0.07, 0.06, '#ffffff')
    k.box(0.585, 0.625, z * 0.095, 0.02, 0.045, 0.035, B.grafit)
    k.box(0.632, 0.51, z * 0.07, 0.01, 0.04, 0.04, shade(B.roz, 0.6))
  }
  beam(k, [-0.36, 0.55, 0], [-0.48, 0.26, 0], 0.04, 0.04, B.krem, {tip: 0.7})
  k.ico(-0.49, 0.22, 0, 0.055, B.grafit)
  s.cylinder(-0.42, 0, 0.34, 0.012, 0.07, B.zielen, {sides: 4})
  s.as({neon: 0.1}, o => o.ico(-0.42, 0.1, 0.34, 0.05, B.zolty))
  return s.add(k, -0.06, 0, 0, -0.34, 1.02)
}

function mapa(): Shape {
  const s = nowy()
  const zgiecia = [-0.66, -0.22, 0.22, 0.66]
  const y = (i: number): number => (i % 2 ? 0.16 : 0.02)
  const pas = (i: number, z0: number, z1: number, kolor: string, nad: number): void => {
    const [x0, x1] = [zgiecia[i]!, zgiecia[i + 1]!]
    s.quad([x0, y(i) + nad, z1], [x1, y(i + 1) + nad, z1], [x1, y(i + 1) + nad, z0], [x0, y(i) + nad, z0], kolor)
  }
  for (let i = 0; i < 3; i++) {
    const [x0, x1] = [zgiecia[i]!, zgiecia[i + 1]!]
    const g = 0.05
    s.quad([x0, y(i) - g, 0.5], [x1, y(i + 1) - g, 0.5], [x1, y(i + 1), 0.5], [x0, y(i), 0.5], shade(B.krem, 0.82))
    s.quad([x1, y(i + 1) - g, -0.5], [x0, y(i) - g, -0.5], [x0, y(i), -0.5], [x1, y(i + 1), -0.5], shade(B.krem, 0.8))
    pas(i, -0.5, 0.5, B.krem, 0)
    pas(i, -0.43, 0.43, i % 2 ? '#8fbf5c' : '#7fb04f', 0.004)
    pas(i, 0.06, 0.24, B.niebo, 0.008)
  }
  s.quad([0.66, y(3) - 0.05, 0.5], [0.66, y(3) - 0.05, -0.5], [0.66, y(3), -0.5], [0.66, y(3), 0.5], shade(B.krem, 0.75))
  // Trasa z kropek i pinezka tam, gdzie się kończy
  for (const [x, z, h] of [
    [-0.5, -0.24, 0.07],
    [-0.33, -0.3, 0.13],
    [-0.13, -0.26, 0.15]
  ] as const)
    s.box(x, h, z, 0.09, 0.02, 0.09, B.czerwony)
  s.look({season: 'czysty', gloss: 0.5})
  s.cylinder(0.16, 0.08, -0.12, 0.0, 0.3, B.bordo, {sides: 7, r2: 0.13})
  s.ico(0.16, 0.56, -0.12, 0.23, B.czerwony, {detail: 1})
  return s.ico(0.23, 0.6, 0.06, 0.09, B.krem)
}

// --- Skróty i panele ---

function ranking(): Shape {
  const s = nowy()
  s.prism(osmiokat(0.34, 0.34, 0.12), 0, 0.14, B.granat, {top: '#335a9c'})
  s.prism(osmiokat(0.26, 0.26, 0.09), 0.14, 0.09, shade(B.granat, 0.85), {top: B.granat})
  s.look({season: 'czysty', gloss: 0.75})
  s.lathe(
    0,
    0.22,
    0,
    [
      [0.17, 0],
      [0.07, 0.09],
      [0.07, 0.19],
      [0.23, 0.33],
      [0.33, 0.55],
      [0.36, 0.78]
    ],
    [B.zoltyC, B.zoltyC, B.zolty, '#ffd466', B.zolty],
    8,
    Math.PI / 8
  )
  s.cylinder(0, 0.95, 0, 0.36, 0.05, '#ffdf86', {sides: 8, turn: Math.PI / 8, top: B.zoltyC})
  for (const k of [-1, 1])
    for (const [a, b] of [
      [
        [0.34, 0.9],
        [0.54, 0.86]
      ],
      [
        [0.54, 0.86],
        [0.5, 0.64]
      ],
      [
        [0.5, 0.64],
        [0.28, 0.56]
      ]
    ] as const)
      beam(s, [k * a[0], a[1], 0], [k * b[0], b[1], 0], 0.07, 0.07, B.zolty)
  const g = plytka(gwiazda(0.15, 0.07), 0.05, B.bordo, B.czerwony)
  return s.add(g, 0, 0.74, 0.35).add(g, 0.36, 0.74, 0, Math.PI / 2)
}

/** Czapka zawiadowcy: tak wygląda „Postać” */
function osoba(): Shape {
  const s = nowy()
  s.cylinder(0, 0, 0, 0.42, 0.2, B.granat, {sides: 10})
  s.cylinder(0, 0.07, 0, 0.432, 0.075, B.zolty, {sides: 10})
  s.lathe(
    0,
    0.2,
    0,
    [
      [0.42, 0],
      [0.62, 0.16],
      [0.6, 0.27],
      [0, 0.34]
    ],
    [B.czerwony, shade(B.czerwony, 0.92), '#ee6a52'],
    10
  )
  s.look({season: 'czysty', gloss: 0.8})
  const daszek: [number, number][] = [
    [-0.36, 0.28],
    [-0.24, 0.62],
    [0.24, 0.62],
    [0.36, 0.28]
  ]
  s.prism(daszek, -0.02, 0.07, B.grafit, {bottom: true})
  s.add(plytka(gwiazda(0.12, 0.055), 0.05, B.zoltyC, '#ffe08a'), 0, 0.13, 0.45)
  // Odchylona do tyłu, bo z góry byłoby widać sam czerwony wierzch
  return new Shape().add(turned(s, -0.42), 0, 0.2, 0, SKOS)
}

/** Ktoś wcisnął się między dwa kontenery i teraz żałuje */
function zaulek(): Shape {
  const s = podstawka(nowy(), B.bruk)
  const kontener = (x: number, kolor: string): void => {
    s.box(x, 0, -0.02, 0.3, 0.56, 0.84, kolor, {top: shade(kolor, 1.15)})
    for (const z of [-0.3, -0.1, 0.1, 0.3]) s.box(x, 0.04, z - 0.02, 0.325, 0.48, 0.07, shade(kolor, 0.84))
  }
  kontener(-0.34, B.czerwony)
  kontener(0.34, B.granat)
  // Ręce w górze, bo na boki nie ma już miejsca
  s.box(0, 0, 0.14, 0.2, 0.34, 0.2, B.zolty)
  s.cylinder(0, 0.34, 0.14, 0.13, 0.22, B.skora, {sides: 8})
  for (const x of [-0.13, 0.13]) s.box(x, 0.28, 0.14, 0.07, 0.42, 0.08, B.zoltyC)
  return s
}

function oko(): Shape {
  const s = nowy()
  s.look({season: 'czysty', gloss: 0.7})
  s.ico(0, 0.5, 0, 0.5, '#fffaf0', {detail: 1})
  const przod = nowy().look({season: 'czysty', gloss: 0.9})
  // Tęczówka i źrenica to spłaszczone stożki wtopione w gałkę
  przod.barrel(0, 0, 0.42, 0.27, 0.14, '#2f78b7', {along: 'z', sides: 10, cap: '#4f9fd8'})
  przod.barrel(0, 0, 0.45, 0.145, 0.12, '#1b2338', {along: 'z', sides: 8})
  przod.barrel(0.09, 0.1, 0.48, 0.05, 0.1, '#ffffff', {along: 'z', sides: 5})
  s.add(turned(przod, -0.16), 0, 0.5, 0, 0.52)
  // Powieka: połówka większej kuli, trochę opuszczona
  const powieka = nowy()
  powieka.lathe(
    0,
    0,
    0,
    [
      [0.56, 0],
      [0.53, 0.18],
      [0.4, 0.38],
      [0.2, 0.5],
      [0, 0.545]
    ],
    [B.pomarancz, '#f39a50', '#f6a964', '#f9b87a'],
    12
  )
  return s.add(turned(powieka, -0.3), 0, 0.58, 0, 0.52)
}

function czat(): Shape {
  const dymek: [number, number][] = [
    [-0.56, 0.3],
    [-0.42, 0.18],
    [-0.32, 0.18],
    [-0.38, -0.08],
    [-0.06, 0.18],
    [0.42, 0.18],
    [0.56, 0.3],
    [0.56, 0.78],
    [0.42, 0.9],
    [-0.42, 0.9],
    [-0.56, 0.78]
  ]
  const s = nowy().add(plytka(dymek, 0.2, shade(B.krem, 0.8), B.krem))
  for (const x of [-0.27, 0, 0.27]) s.barrel(x, 0.54, 0.12, 0.08, 0.05, B.granat, {along: 'z', sides: 6})
  return new Shape().add(s, 0, 0, 0, SKOS)
}

function ustawienia(): Shape {
  const zeby = 8
  const obrys: [number, number][] = []
  for (let i = 0; i < zeby; i++) {
    const a = (i / zeby) * Math.PI * 2
    for (const [k, r] of [
      [-0.24, 0.4],
      [-0.15, 0.56],
      [0.15, 0.56],
      [0.24, 0.4]
    ] as const)
      obrys.push([Math.cos(a + k) * r, Math.sin(a + k) * r])
  }
  const s = nowy().add(plytka(obrys, 0.22, '#8fa0b5', B.stal))
  s.look({season: 'czysty', gloss: 0.6})
  s.barrel(0, 0, 0, 0.29, 0.28, B.zoltyC, {along: 'z', sides: 8, cap: B.zolty})
  s.barrel(0, 0, 0, 0.13, 0.31, B.grafit, {along: 'z', sides: 6})
  return new Shape().add(s, 0, 0.56, 0, SKOS)
}

/** Monitor, z którego obraz rozchodzi się na cztery rogi */
function ekran(): Shape {
  const s = nowy()
  s.look({gloss: 0.5})
  s.add(
    plytka(
      [
        [-0.62, 0.2],
        [0.62, 0.2],
        [0.62, 1.02],
        [-0.62, 1.02]
      ],
      0.12,
      shade(B.grafit, 0.8),
      B.grafit
    ),
    0,
    0,
    0
  )
  s.add(
    plytka(
      [
        [-0.54, 0.28],
        [0.54, 0.28],
        [0.54, 0.94],
        [-0.54, 0.94]
      ],
      0.05,
      B.niebo,
      '#4fa3d1'
    ),
    0,
    0,
    0.07
  )
  for (const x of [-1, 1])
    for (const y of [-1, 1]) {
      const rog: [number, number][] = [
        [0.47, 0.27],
        [0.47, 0.05],
        [0.37, 0.05],
        [0.37, 0.17],
        [0.23, 0.17],
        [0.23, 0.27]
      ]
      // Odbicie odwraca kolejność punktów, a płytka chce ich przeciwnie do ruchu wskazówek
      const p = rog.map(([a, b]): [number, number] => [a * x, 0.61 + b * y])
      s.add(plytka(x * y > 0 ? p.toReversed() : p, 0.05, shade(B.krem, 0.85), B.krem), 0, 0, 0.11)
    }
  s.cylinder(0, 0.04, 0, 0.07, 0.18, B.stalC, {sides: 6}).cylinder(0, 0, 0, 0.3, 0.06, B.stal, {sides: 8})
  return new Shape().add(s, 0, 0, 0, SKOS)
}

function cel(): Shape {
  const s = podstawka(nowy(), B.trawa, 0.42, 0.42)
  s.cylinder(-0.18, 0, 0, 0.045, 1.15, B.krem, {sides: 6})
  s.as({gloss: 0.7}, o => o.ico(-0.18, 1.18, 0, 0.08, B.zolty))
  // Chorągiewka z dwóch łamanych płatów, więc widać, że wieje
  const plat = (x0: number, x1: number, z0: number, z1: number, h0: number, h1: number, c: string): void => {
    const [a, b, d, e]: Vec[] = [
      [x0, 0.86 - h0, z0],
      [x1, 0.86 - h1, z1],
      [x1, 0.86 + h1, z1],
      [x0, 0.86 + h0, z0]
    ]
    s.quad(a!, b!, d!, e!, c).quad(b!, a!, e!, d!, shade(c, 0.85))
  }
  plat(-0.15, 0.17, 0, 0.12, 0.25, 0.22, B.czerwony)
  plat(0.17, 0.5, 0.12, -0.02, 0.22, 0.19, '#ee6a52')
  return s
}

function sklep(): Shape {
  const metka: [number, number][] = [
    [-0.5, 0.02],
    [0.2, 0.02],
    [0.55, 0.36],
    [0.2, 0.7],
    [-0.5, 0.7]
  ]
  const s = nowy().add(plytka(metka, 0.16, B.zoltyC, B.zolty))
  s.barrel(0.27, 0.36, 0, 0.08, 0.2, B.grafit, {along: 'z', sides: 7})
  for (const [y, w] of [
    [0.45, 0.42],
    [0.24, 0.28]
  ] as const)
    s.box(-0.2, y, 0.085, w, 0.09, 0.02, B.grafit)
  beam(s, [0.27, 0.36, 0.05], [0.62, 0.72, 0.1], 0.03, 0.03, B.czerwony)
  return new Shape().add(turned(s, 0, 0, 0.35), 0, 0.2, 0, SKOS)
}

function moneta(): Shape {
  const s = nowy().look({season: 'czysty', gloss: 0.8})
  s.barrel(0, 0, 0, 0.5, 0.16, B.zoltyC, {along: 'z', sides: 12, cap: B.zolty})
  s.barrel(0, 0, 0, 0.38, 0.19, '#e8a92a', {along: 'z', sides: 12, cap: '#ffd86e'})
  s.add(plytka(gwiazda(0.25, 0.11), 0.24, B.zoltyC, '#fff0b8'))
  return new Shape().add(s, 0, 0.5, 0, SKOS + 0.12)
}

function poziom(): Shape {
  const s = nowy().add(plytka(gwiazda(0.6, 0.3), 0.2, B.zoltyC, B.zolty))
  s.add(plytka(gwiazda(0.36, 0.18), 0.28, B.zolty, '#ffe08a'))
  return new Shape().add(s, 0, 0.5, 0, SKOS)
}

function ludzie(): Shape {
  const s = podstawka(nowy(), B.beton, 0.56, 0.4)
  const pionek = (x: number, z: number, k: number, c: string): void => {
    s.lathe(
      x,
      0,
      z,
      [
        [0.17 * k, 0],
        [0.19 * k, 0.3 * k],
        [0.09 * k, 0.5 * k]
      ],
      [c, shade(c, 1.1)],
      7
    )
    s.ico(x, 0.66 * k, z, 0.18 * k, B.skora, {detail: 0})
    s.cylinder(x, 0.72 * k, z, 0.17 * k, 0.09 * k, shade(c, 0.7), {sides: 7, r2: 0.12 * k})
  }
  pionek(-0.26, -0.08, 1, B.czerwony)
  pionek(0.08, 0.1, 1.18, B.granat)
  pionek(0.38, -0.08, 0.86, B.zielen)
  return s
}

function dom(): Shape {
  return budynki()
}

function praca(): Shape {
  const s = podstawka(nowy(), B.bruk, 0.6, 0.5)
  s.box(0.04, 0, 0, 0.96, 0.4, 0.66, '#d98a5a')
  s.box(0.04, 0, 0, 1, 0.07, 0.7, B.beton)
  for (const x of [-0.28, 0.04, 0.36]) {
    s.tri([x - 0.16, 0.4, 0.33], [x + 0.16, 0.4, 0.33], [x - 0.16, 0.64, 0.33], '#c9764a')
    s.quad([x + 0.16, 0.4, 0.33], [x + 0.16, 0.4, -0.33], [x - 0.16, 0.64, -0.33], [x - 0.16, 0.64, 0.33], B.bordo)
    s.tri([x + 0.16, 0.4, -0.33], [x - 0.16, 0.4, -0.33], [x - 0.16, 0.64, -0.33], '#c9764a')
    s.as({glow: 1, gloss: 0.8}, o => {
      o.quad([x - 0.162, 0.42, -0.28], [x - 0.162, 0.42, 0.28], [x - 0.162, 0.6, 0.28], [x - 0.162, 0.6, -0.28], B.okno)
      o.box(x, 0.13, 0.33, 0.2, 0.16, 0.02, B.okno)
    })
  }
  s.cylinder(-0.42, 0, -0.2, 0.1, 1.05, B.krem, {sides: 8, r2: 0.075})
  s.cylinder(-0.42, 0.76, -0.2, 0.088, 0.12, B.czerwony, {sides: 8, r2: 0.084})
  s.as({sway: 0}, o => o.ico(-0.36, 1.2, -0.2, 0.13, '#eef0f2', {jag: 0.12}).ico(-0.18, 1.32, -0.24, 0.17, '#ffffff', {jag: 0.12, seed: 3}))
  return s
}

function nastroj(): Shape {
  const s = nowy().look({season: 'czysty', neon: 0.35})
  s.ico(0, 0.56, 0, 0.36, [B.zolty, '#ffd466', '#ffbe2e'], {detail: 1})
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2
    const [x, y] = [Math.cos(a), Math.sin(a)]
    beam(s, [x * 0.43, 0.56 + y * 0.43, 0], [x * 0.62, 0.56 + y * 0.62, 0], 0.13, 0.13, B.pomarancz, {tip: 0.25})
  }
  s.look({season: 'czysty'})
  for (const x of [-0.12, 0.12]) s.box(x, 0.58, 0.33, 0.06, 0.1, 0.04, B.grafit)
  beam(s, [-0.13, 0.46, 0.33], [0, 0.41, 0.36], 0.04, 0.04, B.grafit)
  beam(s, [0, 0.41, 0.36], [0.13, 0.46, 0.33], 0.04, 0.04, B.grafit)
  return new Shape().add(s, 0, 0, 0, SKOS)
}

function maszynista(): Shape {
  const s = nowy()
  s.lathe(
    0,
    0,
    0,
    [
      [0.34, 0],
      [0.36, 0.2],
      [0.18, 0.42]
    ],
    [B.granat, '#335a9c'],
    8
  )
  s.box(0, 0.1, 0.3, 0.07, 0.24, 0.05, B.czerwony, {taper: 0.6})
  s.ico(0, 0.68, 0, 0.3, B.skora, {detail: 1})
  s.box(0, 0.58, 0.27, 0.26, 0.07, 0.07, B.drewno, {bottom: true})
  for (const x of [-0.1, 0.1]) s.box(x, 0.7, 0.27, 0.05, 0.075, 0.03, B.grafit)
  s.cylinder(0, 0.8, 0, 0.31, 0.12, B.granat, {sides: 9})
  s.cylinder(0, 0.9, 0, 0.33, 0.13, '#335a9c', {sides: 9, r2: 0.38, top: B.granat})
  s.box(0, 0.8, 0.31, 0.36, 0.035, 0.2, B.grafit, {bottom: true})
  s.as({gloss: 0.7}, o => o.box(0, 0.88, 0.32, 0.1, 0.09, 0.03, B.zolty))
  return new Shape().add(s, 0, 0, 0, SKOS)
}

function przejazd(): Shape {
  const s = podstawka(nowy(), B.asfalt, 0.62, 0.46)
  for (const x of [-0.3, 0.1, 0.5]) s.box(x, 0, 0.12, 0.2, 0.01, 0.06, B.krem)
  s.bevel(-0.42, 0, -0.12, 0.24, 0.44, 0.24, B.zolty, {r: 0.04, top: B.grafit})
  const ramie = nowy()
  for (let i = 0; i < 6; i++) ramie.box(0.09 + i * 0.18, -0.06, 0, 0.18, 0.12, 0.09, i % 2 ? B.krem : B.czerwony, {bottom: true})
  ramie.box(-0.12, -0.08, 0, 0.18, 0.16, 0.13, B.grafit, {bottom: true})
  s.add(turned(ramie, 0, 0, 0.42), -0.36, 0.42, 0.05)
  stick(s, [-0.42, 0.44, -0.12], [-0.42, 0.98, -0.12], 0.035, B.krem)
  for (const k of [-1, 1])
    s.add(turned(nowy().box(0, -0.045, 0, 0.56, 0.09, 0.05, B.krem, {bottom: true}), 0, 0, k * 0.55), -0.42, 0.98, -0.12 + k * 0.012)
  s.as({neon: 0.9}, o => o.barrel(-0.42, 0.74, -0.06, 0.075, 0.08, B.czerwony, {along: 'z', sides: 7}))
  return s
}

/** Sygnalizator z zielonym i czerwonym okiem, na maszcie w biało-czerwone pasy */
function semafor(): Shape {
  const s = podstawka(nowy(), B.trawa, 0.46, 0.44)
  s.bevel(0, 0, 0, 0.3, 0.09, 0.3, B.beton, {r: 0.03})
  for (let i = 0; i < 4; i++) s.cylinder(0, 0.09 + i * 0.12, 0, 0.055, 0.12, i % 2 ? B.krem : B.czerwony, {sides: 8})
  s.bevel(0, 0.5, 0.02, 0.5, 0.78, 0.09, B.krem, {r: 0.09, bottom: true})
  s.bevel(0, 0.54, 0.06, 0.42, 0.7, 0.1, B.grafit, {r: 0.07, bottom: true})
  for (const [y, c] of [
    [1.05, '#37e08a'],
    [0.73, '#ff4a36']
  ] as const) {
    s.as({neon: 0.95}, o => o.barrel(0, y, 0.12, 0.125, 0.06, c, {along: 'z', sides: 10}))
    // Daszek nad światłem
    s.box(0, y + 0.13, 0.18, 0.3, 0.035, 0.2, '#232836', {bottom: true})
  }
  return s
}

/** Budka z okienkiem pod granatowym dachem, tablica z monetą i szlaban w połowie drogi do góry */
function bramki(): Shape {
  const s = podstawka(nowy(), B.asfalt, 0.58, 0.48)
  s.bevel(-0.3, 0, -0.02, 0.36, 0.08, 0.44, B.beton, {r: 0.02})
  s.bevel(-0.3, 0.08, -0.02, 0.3, 0.2, 0.36, B.tynk, {r: 0.03})
  s.bevel(-0.3, 0.28, -0.02, 0.28, 0.2, 0.34, B.okno, {r: 0.02})
  s.bevel(-0.3, 0.48, -0.02, 0.37, 0.06, 0.43, B.czerwony, {r: 0.02, bottom: true})
  for (const x of [-0.5, 0.5]) s.box(x, 0, -0.2, 0.07, 0.78, 0.07, B.krem)
  s.bevel(0, 0.76, -0.06, 1.18, 0.12, 0.5, B.granat, {r: 0.04, bottom: true})
  s.box(0, 0.8, 0.2, 1.14, 0.045, 0.02, B.zolty, {bottom: true})
  s.bevel(0, 0.88, -0.1, 0.86, 0.42, 0.12, B.granat, {r: 0.04, bottom: true})
  s.as({neon: 0.5}, o => o.barrel(0, 1.09, -0.02, 0.16, 0.05, B.zolty, {along: 'z', sides: 12, cap: B.zolty}))
  // Ramię, grubsze niż w świecie, bo w małej ikonie to po nim poznaje się bramki
  const [x, y, dx, dy] = [-0.12, 0.26, 0.105, 0.045]
  s.bevel(x, 0, 0.32, 0.13, 0.28, 0.13, B.zolty, {r: 0.03})
  const na = (i: number): Vec => [x + dx * i, y + dy * i, 0.34]
  for (let i = 0; i < 6; i++) beam(s, na(i), na(i + 1), 0.085, 0.06, i % 2 ? B.krem : B.czerwony, {caps: true})
  return s
}

/** Niebieska tarcza ze strzałką w górę */
function znak(): Shape {
  const s = podstawka(nowy(), B.trawa, 0.46, 0.44)
  s.bevel(0, 0, 0, 0.3, 0.09, 0.3, B.beton, {r: 0.03})
  s.cylinder(0, 0.09, 0, 0.055, 0.5, B.stalC, {sides: 8})
  s.barrel(0, 0.86, 0, 0.42, 0.08, B.krem, {along: 'z', sides: 16, cap: B.krem})
  s.barrel(0, 0.86, 0.03, 0.36, 0.08, '#2f74c9', {along: 'z', sides: 16, cap: '#2f74c9'})
  beam(s, [0, 0.62, 0.09], [0, 1.0, 0.09], 0.13, 0.05, B.krem, {caps: true})
  for (const k of [-1, 1]) beam(s, [k * 0.19, 0.88, 0.09], [k * 0.01, 1.08, 0.09], 0.13, 0.05, B.krem, {caps: true})
  return s
}

/** Dwa równoległe tory: górny odchodzi od dolnego zwrotnicą i drugą do niego wraca */
function mijanka(): Shape {
  const s = podstawka(nowy(), B.trawa, 0.66, 0.54)
  const tor = (punkty: readonly (readonly [number, number])[], wyzej: number): void => {
    for (let i = 1; i < punkty.length; i++) {
      const [[ax, az], [bx, bz]] = [punkty[i - 1]!, punkty[i]!]
      const l = Math.hypot(bx - ax, bz - az)
      const [ux, uz] = [(bx - ax) / l, (bz - az) / l]
      beam(s, [ax, 0.02 + wyzej, az], [bx, 0.02 + wyzej, bz], 0.36, 0.05, '#b7ab9b', {caps: true})
      for (let k = 0.08; k < l; k += 0.17) {
        const [x, z] = [ax + ux * k, az + uz * k]
        beam(s, [x - uz * 0.16, 0.06, z + ux * 0.16], [x + uz * 0.16, 0.06, z - ux * 0.16], 0.075, 0.05, B.drewno, {caps: true})
      }
      s.look({season: 'czysty', gloss: 0.7})
      for (const b of [-0.095, 0.095])
        beam(s, [ax - uz * b, 0.11 + wyzej, az + ux * b], [bx - uz * b, 0.11 + wyzej, bz + ux * b], 0.05, 0.06, '#dfe6ee', {caps: true})
      s.look({season: 'czysty'})
    }
  }
  tor(
    [
      [-0.66, 0.2],
      [0.66, 0.2]
    ],
    0
  )
  tor(
    [
      [-0.62, 0.18],
      [-0.26, -0.24],
      [0.26, -0.24],
      [0.62, 0.18]
    ],
    0.004
  )
  return s
}

function most(): Shape {
  const s = nowy()
  s.prism(osmiokat(0.7, 0.42, 0.14), -0.15, 0.12, '#3f86ad', {top: B.niebo, bottom: true})
  for (const x of [-0.44, 0.44]) s.bevel(x, -0.05, 0, 0.17, 0.33, 0.52, B.bruk, {r: 0.03, top: '#c9c2cc'})
  s.box(0, 0.26, 0, 1.4, 0.08, 0.5, B.grafit, {bottom: true})
  for (const z of [-0.12, 0.12]) s.box(0, 0.34, z, 1.4, 0.04, 0.05, B.stal)
  for (const z of [-0.24, 0.24]) {
    beam(s, [-0.68, 0.34, z], [-0.34, 0.82, z], 0.07, 0.07, B.czerwony)
    beam(s, [-0.36, 0.82, z], [0.36, 0.82, z], 0.07, 0.07, B.czerwony)
    beam(s, [0.34, 0.82, z], [0.68, 0.34, z], 0.07, 0.07, B.czerwony)
    beam(s, [-0.34, 0.8, z], [0, 0.34, z], 0.045, 0.045, B.bordo)
    beam(s, [0, 0.34, z], [0.34, 0.8, z], 0.045, 0.045, B.bordo)
  }
  return s
}

/** Przęsło zwodzonego w górze, a na jego krawędzi ktoś, kto nie posłuchał dzwonka */
function zwodzony(): Shape {
  const s = nowy()
  s.prism(osmiokat(0.7, 0.46, 0.14), -0.15, 0.12, '#3f86ad', {top: B.niebo, bottom: true})
  s.bevel(-0.5, -0.05, 0, 0.34, 0.3, 0.62, B.bruk, {r: 0.03, top: '#c9c2cc'})
  for (const z of [-0.25, 0.25]) s.box(-0.42, 0.25, z, 0.1, 0.5, 0.1, B.czerwony).box(-0.42, 0.75, z, 0.13, 0.05, 0.13, B.krem)
  const [dol, gora]: [Vec, Vec] = [
    [-0.32, 0.25, 0],
    [0.16, 1.02, 0]
  ]
  beam(s, dol, gora, 0.42, 0.07, B.drewnoJ, {caps: true})
  for (const z of [-0.22, 0.22]) beam(s, [dol[0], dol[1] + 0.02, z], [gora[0], gora[1] + 0.02, z], 0.05, 0.11, B.drewno, {caps: true})
  // Ręce do góry, nogi w powietrzu
  const [x, y] = [gora[0] + 0.07, gora[1] - 0.02]
  for (const m of [-1, 1]) {
    beam(s, [x, y - 0.24, 0.085 * m], [x - 0.02, y + 0.03, 0.095 * m], 0.055, 0.055, B.zolty, {caps: true})
    s.ico(x - 0.02, y + 0.05, 0.095 * m, 0.042, '#f0c39a')
    beam(s, [x, y - 0.42, 0.045 * m], [x + 0.05 * m + 0.02, y - 0.66, 0.055 * m], 0.065, 0.065, B.granat, {caps: true})
    s.box(x + 0.05 * m + 0.035, y - 0.71, 0.055 * m, 0.1, 0.05, 0.065, B.grafit, {bottom: true})
  }
  s.box(x, y - 0.45, 0, 0.1, 0.24, 0.17, B.zolty, {bottom: true})
  s.ico(x + 0.02, y - 0.12, 0, 0.1, '#f0c39a', {detail: 1})
  s.ico(x - 0.01, y - 0.07, 0, 0.1, '#7a4a2c')
  return s.add(statekShape('motorowka', B.czerwony), 0.16, 0.02, 0.22, 0.25, 0.3)
}

/** Tor na ceglanym łuku, a pod nim drugi na krzyż */
function wiadukt(): Shape {
  const s = podstawka(nowy(), B.trawa, 0.7, 0.54)
  s.box(0, 0, 0, 0.44, 0.03, 1.06, '#b7ab9b')
  for (let z = -0.44; z < 0.5; z += 0.176) s.box(0, 0.03, z, 0.36, 0.03, 0.08, B.drewno)
  for (const x of [-0.11, 0.11]) s.box(x, 0.06, 0, 0.05, 0.04, 1.06, B.stal)
  const cegla = '#c4694a'
  for (const x of [-0.47, 0.47]) {
    s.box(x, 0, 0, 0.36, 0.8, 0.44, cegla)
    s.box(x, 0, 0, 0.4, 0.07, 0.48, '#c2b9ad')
  }
  const luk = [
    [-0.29, 0.42],
    [-0.2, 0.6],
    [0, 0.68],
    [0.2, 0.6],
    [0.29, 0.42]
  ] as const
  for (let i = 1; i < luk.length; i++) {
    const [a, b] = [luk[i - 1]!, luk[i]!]
    s.add(plytka([a, b, [b[0], 0.8], [a[0], 0.8]], 0.44, shade(cegla, 0.7), cegla))
    for (const z of [-0.22, 0.22]) beam(s, [a[0], a[1] + 0.03, z], [b[0], b[1] + 0.03, z], 0.06, 0.03, '#e2c6a4', {caps: true})
  }
  s.box(0, 0.8, 0, 1.36, 0.06, 0.52, '#e2c6a4', {bottom: true})
  for (let x = -0.58; x < 0.6; x += 0.166) s.box(x, 0.86, 0, 0.08, 0.03, 0.36, B.drewno)
  for (const z of [-0.11, 0.11]) s.box(0, 0.89, z, 1.36, 0.045, 0.05, B.stal)
  return s
}

function tunel(): Shape {
  const s = podstawka(nowy(), B.trawa, 0.7, 0.6)
  s.lathe(
    -0.06,
    0,
    -0.12,
    [
      [0.72, 0],
      [0.6, 0.6],
      [0.34, 1.02],
      [0, 1.26]
    ],
    ['#8d8690', '#9d96a2', '#f4f5fa'],
    7,
    0.2
  )
  const luk = (r: number, h: number): [number, number][] => [
    [-r, 0],
    [r, 0],
    [r, h],
    [r * 0.7, h + r * 0.7],
    [0, h + r],
    [-r * 0.7, h + r * 0.7],
    [-r, h]
  ]
  s.add(plytka(luk(0.42, 0.36), 0.3, B.bruk, '#d9d1c6'), 0, 0, 0.42)
  s.add(plytka(luk(0.29, 0.34), 0.3, '#17151d', '#17151d'), 0, 0, 0.44)
  for (const x of [-0.12, 0.12]) s.box(x, 0, 0.56, 0.05, 0.05, 0.2, B.stal)
  return s
}

function szczyt(): Shape {
  const s = podstawka(nowy(), B.trawa, 0.72, 0.62)
  const stok: [number, number][] = [
    [0.66, 0],
    [0.5, 0.42],
    [0.27, 0.8],
    [0, 1.02]
  ]
  s.lathe(0, 0, -0.06, stok, ['#8d8690', '#a29ba8', '#f4f5fa'], 7, 0.2)
  // Szlak zakosami: białe i czerwone na zmianę, żeby było go widać w małym rozmiarze
  const zakosy: Vec[] = [
    [-0.42, 0.06, 0.52],
    [0.36, 0.3, 0.46],
    [-0.26, 0.54, 0.36],
    [0.14, 0.78, 0.24],
    [0, 1, 0]
  ]
  for (let i = 1; i < zakosy.length; i++) beam(s, zakosy[i - 1]!, zakosy[i]!, 0.085, 0.06, i % 2 ? B.czerwony : B.krem)
  s.box(0, 0.94, -0.06, 0.075, 0.56, 0.075, B.grafit).box(0, 1.24, -0.06, 0.34, 0.075, 0.075, B.grafit, {bottom: true})
  return s
}

function dlugiMost(): Shape {
  const s = nowy()
  s.prism(osmiokat(0.84, 0.44, 0.14), -0.15, 0.12, '#3f86ad', {top: B.niebo, bottom: true})
  for (const x of [-0.7, 0.7]) s.bevel(x, -0.05, 0, 0.2, 0.2, 0.44, B.trawa, {r: 0.03})
  const y = (x: number): number => 0.16 + 0.2 * (1 - (x / 0.78) ** 2)
  for (let i = 0; i < 8; i++) {
    const [a, b] = [-0.78 + i * 0.195, -0.78 + (i + 1) * 0.195]
    beam(s, [a, y(a), 0], [b, y(b), 0], 0.3, 0.07, B.grafit)
  }
  for (const x of [-0.36, 0.36]) {
    for (const z of [-0.2, 0.2]) s.box(x, -0.05, z, 0.1, 1.05, 0.09, B.czerwony)
    s.box(x, 0.86, 0, 0.09, 0.09, 0.4, B.krem, {bottom: true})
  }
  for (const z of [-0.2, 0.2]) {
    const lina: Vec[] = [
      [-0.78, 0.2, z],
      [-0.36, 0.98, z],
      [-0.16, 0.62, z],
      [0.16, 0.62, z],
      [0.36, 0.98, z],
      [0.78, 0.2, z]
    ]
    for (let i = 1; i < lina.length; i++) stick(s, lina[i - 1]!, lina[i]!, 0.028, B.krem)
    for (const x of [-0.56, -0.16, 0, 0.16, 0.56]) stick(s, [x, y(x), z], [x, 0.62, z], 0.016, B.krem)
  }
  return s
}

function kurort(): Shape {
  const s = nowy()
  s.prism(osmiokat(0.62, 0.52, 0.16), -0.15, 0.12, '#cfae6a', {top: '#f0d89a', bottom: true})
  s.prism(
    [
      [-0.62, 0.1],
      [-0.62, 0.36],
      [-0.46, 0.52],
      [0.46, 0.52],
      [0.62, 0.36],
      [0.62, 0.26],
      [0.1, 0.22]
    ],
    -0.05,
    0.045,
    B.niebo,
    {top: '#8fd0ea'}
  )
  stick(s, [0.12, 0, -0.1], [0.2, 0.86, -0.1], 0.03, B.krem)
  const szczyt: Vec = [0.2, 0.98, -0.1]
  for (let i = 0; i < 8; i++) {
    const at = (k: number): Vec => [0.2 + Math.cos((k / 8) * Math.PI * 2) * 0.52, 0.72, -0.1 - Math.sin((k / 8) * Math.PI * 2) * 0.52]
    s.tri(at(i), at(i + 1), szczyt, i % 2 ? B.krem : B.czerwony)
    s.tri(at(i + 1), at(i), [0.2, 0.84, -0.1], shade(B.czerwony, 0.7))
  }
  s.add(turned(nowy().bevel(0, 0, 0, 0.52, 0.05, 0.24, B.granat, {r: 0.02, top: B.zolty}), 0, 0.3, 0), -0.24, -0.02, -0.16)
  return s.ico(-0.36, 0.1, 0.2, 0.12, [B.czerwony, B.krem, B.niebo], {detail: 0})
}

function towary(): Shape {
  const s = podstawka(nowy(), '#b7ab9b', 0.6, 0.46)
  const skrzynia = (x: number, y: number, z: number, k: number, turn: number): void => {
    const c = nowy().bevel(0, 0, 0, 0.4, 0.36, 0.4, B.drewnoJ, {r: 0.03, bottom: true})
    for (const h of [0.03, 0.27]) c.box(0, h, 0, 0.424, 0.06, 0.424, B.drewno)
    s.add(c, x, y, z, turn, k)
  }
  skrzynia(-0.24, 0, -0.06, 1.05, 0.1)
  skrzynia(0.26, 0, 0.04, 1, -0.12)
  skrzynia(0, 0.38, -0.02, 0.9, 0.35)
  return s
}

/** Kawałek taśmy na nóżkach: skrzynka jedzie, a strzałki na gumie mówią, że jedzie sama */
function tasma(): Shape {
  const s = podstawka(nowy(), B.trawa, 0.62, 0.46)
  for (const x of [-0.42, 0.42]) for (const z of [-0.2, 0.2]) s.box(x, 0, z, 0.08, 0.26, 0.08, B.grafit)
  for (const x of [-0.6, 0.6]) s.barrel(x, 0.3, 0, 0.085, 0.44, B.stalC, {along: 'z', sides: 10, cap: B.grafit})
  s.bevel(0, 0.215, 0, 1.2, 0.17, 0.44, B.grafit, {r: 0.03, top: '#4a5266', bottom: true})
  for (const z of [-0.25, 0.25]) s.bevel(0, 0.24, z, 1.28, 0.17, 0.07, B.zolty, {r: 0.02, bottom: true})
  for (const x of [-0.46, 0.44])
    s.prism(
      [
        [x - 0.08, -0.13],
        [x - 0.08, 0.13],
        [x + 0.1, 0]
      ],
      0.385,
      0.012,
      B.krem
    )
  const c = nowy().bevel(0, 0, 0, 0.42, 0.36, 0.38, B.drewnoJ, {r: 0.03, bottom: true})
  for (const h of [0.03, 0.27]) c.box(0, h, 0, 0.444, 0.06, 0.404, B.drewno)
  return s.add(c, 0, 0.39, 0, 0.08)
}

/** Ten sam wózek, który tragarze pchają po chodniku, z cegłami na wierzchu */
function tragarz(): Shape {
  const s = podstawka(nowy(), '#b7ab9b', 0.6, 0.46)
  return s.add(wozek(), 0.04, 0, 0, 0.35, 2.7).add(towarWozka('cegly'), 0.04, 0, 0, 0.35, 2.7)
}

// --- Dla kalendarza, albumu i zleceń ---

function kalendarz(): Shape {
  const s = nowy()
  s.bevel(0, 0, 0, 0.92, 0.9, 0.16, B.krem, {r: 0.05, bottom: true})
  s.bevel(0, 0.66, 0, 0.96, 0.28, 0.2, B.czerwony, {r: 0.05, bottom: true})
  for (const x of [-0.24, 0.24]) s.barrel(x, 0.92, 0, 0.07, 0.26, B.stalC, {along: 'z', sides: 6})
  for (let r = 0; r < 3; r++)
    for (let k = 0; k < 4; k++) s.box(-0.3 + k * 0.2, 0.46 - r * 0.17, 0.08, 0.12, 0.1, 0.02, r === 1 && k === 2 ? B.zolty : '#cfc6b1')
  return new Shape().add(s, 0, 0, 0, SKOS)
}

function album(): Shape {
  const s = nowy()
  s.bevel(0, 0, 0, 0.98, 0.62, 0.34, B.granat, {r: 0.06, top: '#335a9c', bottom: true})
  s.box(0, 0.18, 0, 0.99, 0.2, 0.35, B.czerwony)
  s.bevel(-0.05, 0.6, 0, 0.36, 0.12, 0.24, B.grafit, {r: 0.03})
  s.bevel(0.34, 0.6, 0, 0.16, 0.08, 0.16, B.zolty, {r: 0.02})
  s.look({season: 'czysty', gloss: 0.9})
  s.barrel(-0.05, 0.3, 0.22, 0.25, 0.18, B.grafit, {along: 'z', sides: 10, cap: '#1b2338'})
  s.barrel(-0.05, 0.3, 0.27, 0.17, 0.12, B.stalC, {along: 'z', sides: 10, cap: '#4f9fd8'})
  s.barrel(0.01, 0.37, 0.31, 0.05, 0.06, '#ffffff', {along: 'z', sides: 5})
  s.as({neon: 0.6}, o => o.box(0.34, 0.44, 0.17, 0.15, 0.1, 0.03, '#fff2b8'))
  return new Shape().add(s, 0, 0, 0, SKOS)
}

/** Zeszyt z pytajnikiem i zakładką: dziennik sekretów */
function sekrety(): Shape {
  const s = nowy()
  s.bevel(0, 0, -0.02, 0.78, 1.02, 0.2, B.fiolet, {r: 0.05, top: shade(B.fiolet, 1.2), bottom: true})
  s.box(0.03, 0.05, -0.02, 0.78, 0.92, 0.13, B.krem, {bottom: true})
  s.box(-0.33, 0.01, 0.085, 0.1, 1, 0.02, shade(B.fiolet, 0.7))
  s.box(0.24, 0.84, 0.03, 0.12, 0.3, 0.03, B.czerwony, {bottom: true})
  s.look({season: 'czysty', gloss: 0.5})
  s.tube(
    [
      [-0.14, 0.68, 0.11],
      [-0.08, 0.81, 0.11],
      [0.06, 0.86, 0.11],
      [0.2, 0.79, 0.11],
      [0.22, 0.65, 0.11],
      [0.1, 0.53, 0.11],
      [0.05, 0.43, 0.11],
      [0.05, 0.36, 0.11]
    ],
    0.052,
    B.zolty,
    {sides: 6}
  )
  s.ico(0.05, 0.2, 0.11, 0.072, B.zolty)
  return new Shape().add(s, 0, 0, 0, SKOS)
}

function zlecenie(): Shape {
  const s = nowy()
  s.bevel(0, 0, 0, 0.8, 1.02, 0.1, B.drewnoJ, {r: 0.04, bottom: true})
  s.box(0, 0.06, 0.055, 0.66, 0.84, 0.02, B.krem, {bottom: true})
  s.bevel(0, 0.9, 0.05, 0.34, 0.16, 0.12, B.stalC, {r: 0.03, bottom: true})
  for (const [i, y] of [0.68, 0.48, 0.28].entries()) {
    s.box(0.08, y, 0.07, 0.38, 0.06, 0.02, '#a9b3c4')
    s.box(-0.22, y - 0.02, 0.07, 0.11, 0.1, 0.02, i < 2 ? B.zielen : '#d8ceb8')
  }
  return new Shape().add(s, 0, 0, 0, SKOS)
}

/** Bilet z gwiazdą i wykrojami po bokach, przedziurkowany w rogu jak przez konduktora */
function bilet(): Shape {
  const wykroj = (x: number, strona: 1 | -1): [number, number][] =>
    [-90, -45, 0, 45, 90].map(a => {
      const r = (a * Math.PI) / 180
      return [x - strona * Math.cos(r) * 0.11, strona * Math.sin(r) * 0.11]
    })
  const obrys = (k: number): [number, number][] => [
    [-0.62 * k, -0.36 * k],
    [0.62 * k, -0.36 * k],
    ...wykroj(0.62 * k, 1),
    [0.62 * k, 0.36 * k],
    [-0.62 * k, 0.36 * k],
    ...wykroj(-0.62 * k, -1)
  ]
  const s = nowy().add(plytka(obrys(1), 0.14, B.zoltyC, B.zolty))
  s.add(plytka(gwiazda(0.24, 0.11), 0.2, shade(B.granat, 0.7), B.granat))
  for (const y of [-0.2, 0, 0.2]) s.box(0.44, y - 0.04, 0.075, 0.045, 0.08, 0.02, B.zoltyC, {bottom: true})
  return new Shape().add(turned(s, 0, 0, 0.2), 0, 0.5, 0, SKOS)
}

/** Gruba książka z pytajnikiem na okładce i czerwoną zakładką: miejsce, w którym się skończyło, nie ginie */
function wiki(): Shape {
  const s = nowy()
  const kartki = '#efe5cc'
  s.box(0.03, 0.05, 0, 0.74, 0.98, 0.24, kartki, {top: '#ffffff', bottom: true})
  for (const z of [-0.15, 0.15]) s.bevel(0, 0, z, 0.86, 1.08, 0.08, B.fiolet, {r: 0.03, top: '#a98bd0', bottom: true})
  s.bevel(-0.42, 0, 0, 0.1, 1.08, 0.38, '#6d4f97', {r: 0.03, bottom: true})
  s.box(0.2, 0.96, 0.02, 0.13, 0.22, 0.05, B.czerwony)
  const lico = (x: number, y: number, w: number, h: number): Shape => s.box(x, y, 0.2, w, h, 0.05, B.zolty, {bottom: true})
  lico(0.03, 0.8, 0.34, 0.11)
  lico(-0.12, 0.66, 0.11, 0.2)
  lico(0.18, 0.56, 0.11, 0.3)
  lico(0.1, 0.48, 0.2, 0.11)
  lico(0.04, 0.35, 0.11, 0.2)
  lico(0.04, 0.16, 0.12, 0.12)
  return new Shape().add(s, 0, 0, 0, SKOS)
}

function prezent(): Shape {
  const s = nowy()
  s.bevel(0, 0, 0, 0.8, 0.6, 0.8, B.czerwony, {r: 0.04})
  s.bevel(0, 0.54, 0, 0.92, 0.2, 0.92, '#ee6a52', {r: 0.04, bottom: true})
  s.box(0, 0, 0, 0.18, 0.745, 0.925, B.zolty)
  s.box(0, 0, 0, 0.925, 0.745, 0.18, B.zolty)
  for (const k of [-1, 1])
    s.add(turned(nowy().bevel(0, 0, 0, 0.34, 0.16, 0.16, B.zolty, {r: 0.05, bottom: true}), 0, 0, k * 0.5), k * 0.17, 0.77, 0)
  return s
}

function wedka(): Shape {
  const s = nowy()
  s.look({season: 'czysty', gloss: 0.6})
  s.lathe(
    0,
    0,
    0,
    [
      [0, 0],
      [0.23, 0.2],
      [0.27, 0.45],
      [0.12, 0.76],
      [0.05, 0.84]
    ],
    [B.krem, B.niebo, '#4f9fc7', '#3f86ad'],
    6
  )
  const ryba = turned(s, 0, 0, Math.PI / 2)
  const c = nowy().add(ryba, 0.42, 0.4, 0)
  const ogon: [number, number][] = [
    [0, 0],
    [-0.3, 0.26],
    [-0.2, 0],
    [-0.3, -0.26]
  ]
  c.add(plytka(ogon.toReversed(), 0.07, '#3f86ad', B.pomarancz), -0.36, 0.4, 0)
  c.add(
    plytka(
      [
        [-0.12, 0],
        [0.16, 0],
        [0, 0.2]
      ],
      0.06,
      '#3f86ad',
      B.pomarancz
    ),
    0,
    0.62,
    0
  )
  for (const k of [-1, 1]) {
    c.box(0.22, 0.42, k * 0.2, 0.09, 0.09, 0.04, '#ffffff', {bottom: true})
    c.box(0.235, 0.435, k * 0.22, 0.05, 0.055, 0.03, B.grafit, {bottom: true})
  }
  return new Shape().add(c, 0, 0, 0, SKOS)
}

function grzyb(): Shape {
  const s = podstawka(nowy(), B.trawa, 0.5, 0.5)
  s.add(findShape('muchomor'), -0.08, 0, 0, 0.4, 2.1)
  s.add(findShape('borowik'), 0.27, 0, 0.22, 1.2, 1.15)
  return s
}

function hulajnoga(): Shape {
  const s = podstawka(nowy(), '#8b909e', 0.58, 0.34)
  s.bevel(-0.02, 0.1, 0, 0.72, 0.07, 0.2, B.zielen, {r: 0.03, top: '#5dbb83'})
  for (const x of [-0.4, 0.42]) s.barrel(x, 0.11, 0, 0.11, 0.09, B.grafit, {along: 'z', sides: 8, cap: B.stal})
  stick(s, [0.42, 0.13, 0], [0.3, 0.86, 0], 0.034, B.stal)
  stick(s, [0.3, 0.86, -0.2], [0.3, 0.86, 0.2], 0.03, B.grafit)
  for (const z of [-0.2, 0.2]) s.box(0.3, 0.825, z, 0.075, 0.075, 0.11, B.czerwony)
  return new Shape().add(s, 0, 0, 0, 0.2)
}

function dlon(): Shape {
  const s = nowy()
  s.bevel(0, 0, 0, 0.36, 0.2, 0.22, B.granat, {r: 0.04, top: '#3a5f9f'})
  s.bevel(0, 0.18, 0, 0.42, 0.36, 0.17, B.skora, {r: 0.07})
  for (const [i, h] of [0.29, 0.35, 0.33, 0.25].entries())
    s.bevel(-0.158 + i * 0.105, 0.48, 0, 0.09, h, 0.13, B.skora, {r: 0.03, top: '#f8d6b4'})
  const kciuk = nowy().bevel(0, 0, 0, 0.11, 0.3, 0.13, B.skora, {r: 0.035, top: '#f8d6b4'})
  s.add(turned(kciuk, 0, 0, 0.75), -0.17, 0.27, 0)
  return new Shape().add(turned(s, 0, 0, -0.16), 0, 0, 0, SKOS)
}

function megafon(): Shape {
  const s = nowy()
  const tuba = nowy().cylinder(0, 0, 0, 0.12, 0.62, B.czerwony, {r2: 0.36, sides: 8, top: B.bordo})
  tuba.cylinder(0, 0.62, 0, 0.38, 0.07, B.krem, {sides: 8, top: B.bordo})
  tuba.cylinder(0, -0.2, 0, 0.14, 0.2, B.krem, {sides: 8})
  s.add(turned(tuba, 0, 0, -1.25), -0.2, 0.42, 0)
  s.bevel(-0.1, 0.02, 0, 0.11, 0.34, 0.12, B.grafit, {r: 0.03})
  return new Shape().add(s, 0, 0, 0, 0.5)
}

export const BRYLY = {
  tory,
  stacja,
  budynki,
  granica,
  plot,
  baner,
  droga,
  miasto,
  tramwaj,
  autobus,
  prom,
  siec,
  trakcja,
  burz,
  krowa,
  pociagi,
  pojazdy,
  mapa,
  ranking,
  osoba,
  oko,
  czat,
  ustawienia,
  ekran,
  cel,
  sklep,
  moneta,
  poziom,
  ludzie,
  dom,
  praca,
  nastroj,
  maszynista,
  przejazd,
  semafor,
  bramki,
  znak,
  latarnia,
  mijanka,
  most,
  wiadukt,
  'most-dlugi': dlugiMost,
  zwodzony,
  tunel,
  szczyt,
  kurort,
  towary,
  tasma,
  tragarz,
  kalendarz,
  album,
  sekrety,
  zlecenie,
  bilet,
  wiki,
  prezent,
  wedka,
  grzyb,
  hulajnoga,
  dlon,
  megafon,
  telefon: () => podstawka(nowy(), B.granat, 0.46, 0.46).add(itemShape('telefon'), 0, 0, 0, 0.35, 2),
  tornado: () => podstawka(nowy(), B.trawa, 0.46, 0.46).add(lejek(), 0, 0, 0),
  wentylator: () => podstawka(nowy(), B.trawa, 0.46, 0.46).add(obrazOzdoby('wentylator'), 0, 0, 0, 0.5, 0.62),
  teslunia: () => podstawka(nowy(), B.asfalt, 0.46, 0.46).add(plonacaTeslunia(), 0, 0, 0),
  auto: () => podstawka(nowy(), B.asfalt, 0.46, 0.46).add(autoModel('maluch', B.czerwony), 0, 0, 0, 0.5, 1.7),
  taksowka: () => podstawka(nowy(), B.asfalt, 0.46, 0.46).add(autoModel('taksowka', '#f6bd1f'), 0, 0, 0, 0.5, 1.4),
  mysz,
  zaulek,
  celownik,
  misja: () => podstawka(nowy(), B.niebo, 0.44, 0.44).add(wykrzyknik(false), 0, 0, 0, 0, 2.5),
  statek: () => podstawka(nowy(), B.niebo, 0.46, 0.46).add(statekShape('motorowka', B.czerwony), 0, 0.02, 0, 0.5, 0.62),
  kompas: () => podstawka(nowy(), B.czerwony, 0.46, 0.46).add(itemShape('kompas'), 0, 0, 0, 0.3, 1.8),
  plecak: () => podstawka(nowy(), B.trawa, 0.5, 0.5).add(itemShape('stelaz'), 0, 0, 0, 0.3, 1.5)
} as const satisfies Record<string, () => Shape>

export type NazwaBryly = keyof typeof BRYLY

/** Jeden wspólny egzemplarz każdej figurki */
const gotowe = new Map<string, Shape>()
export function bryla(znak: string): Shape | null {
  let s = gotowe.get(znak)
  if (!s && znak in BRYLY) gotowe.set(znak, (s = BRYLY[znak as NazwaBryly]()))
  return s ?? null
}

/**
 * Figurka obrócona o część koła. Punkty bez powierzchni trzymają stały obrys,
 * bo inaczej aparat przy każdej klatce kadrowałby ją trochę inaczej i figurka by skakała.
 */
export function obrocona(znak: string, czesc: number): Shape | null {
  const s = bryla(znak)
  if (!s) return null
  let r = 0
  let dol = Infinity
  let gora = -Infinity
  for (let i = 0; i < s.position.length; i += 3) {
    r = Math.max(r, Math.hypot(s.position[i]!, s.position[i + 2]!))
    dol = Math.min(dol, s.position[i + 1]!)
    gora = Math.max(gora, s.position[i + 1]!)
  }
  const out = new Shape().add(s, 0, 0, 0, czesc * Math.PI * 2)
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2
    for (const y of [dol, gora]) {
      const p: Vec = [Math.cos(a) * r * 0.86, y, Math.sin(a) * r * 0.86]
      out.tri(p, p, p, '#000000')
    }
  }
  return out
}
