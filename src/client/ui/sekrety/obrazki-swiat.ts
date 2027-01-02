import {vehicle} from '../../../shared/catalog/vehicles.ts'
import {DEFAULT_HUMAN, type HumanLook} from '../../../shared/ludzie.ts'
import type swiat from '../../../shared/sekrety/swiat.ts'
import * as M from '../../cechy/sekrety/modele.ts'
import {autoModel} from '../../render/auta/index.ts'
import {portrait} from '../../render/chars/portrait.ts'
import {zawis} from '../../render/chars/wisi.ts'
import {Shape, shade} from '../../render/kit.ts'
import {nutka, serce} from '../../render/models/budynki/uslugi/klocki.ts'
import {buildingModel, partsOf} from '../../render/models/index.ts'
import {letters, wall} from '../../render/models/miasto/klocki.ts'
import {obrazOzdoby} from '../../render/models/ozdoby/index.ts'
import {propShape} from '../../render/models/props.ts'
import {itemShape} from '../../render/models/rzeczy.ts'
import {beam} from '../../render/models/tools.ts'
import {rekwizyt} from '../../render/sekrety/modele.ts'
import {statekShape} from '../../render/statki/index.ts'
import {vehicleSection, vehicleWhole} from '../../render/vehicles/index.ts'
import {bryla, plytka} from '../bryly.ts'
import {ASFALT, czworonog, krople, na, NOC, PERON, poloz, SNIEG, tory, TRAWA, WODA, ZWIR} from './podstawki.ts'

/** Scenki do sekretów z `shared/sekrety/swiat.ts`. Każda pokazuje jedną rzecz, bo w dzienniku ma 176 pikseli szerokości. */

const {sin, cos, PI} = Math
/** O tyle obraca się to, co ma patrzeć prosto w aparat */
const TWARZA = 0.55
const nowy = (neon = 0, gloss = 0): Shape => new Shape().look({season: 'czysty', neon, gloss})

/** Głowa w czapce, `y` to broda */
const glowa = (s: Shape, czapka: string, x: number, y: number, zz: number, skala: number, kto: Partial<HumanLook> = {}): Shape =>
  s.add(portrait({...DEFAULT_HUMAN, hair: 'jez', ...kto, wear: {glowa: `hat:${czapka}`}}, true), x, y - 0.21 * skala, zz, 0.15, skala)

/** Część budynku, która rusza się w świecie: sama wieża, sam pieróg */
const czesc = (budynek: string): Shape => partsOf(buildingModel(budynek, 1)).find(p => p.chwieje)!.shape

/** Dymek z trzema kropkami albo z rysunkiem */
const dymek = (s: Shape, x: number, y: number, zz: number, k = 1): Shape => {
  const d = nowy(0.25)
  d.bevel(0, 0, 0, 0.44, 0.27, 0.06, '#ffffff', {r: 0.05, bottom: true})
  d.add(
    plytka(
      [
        [-0.14, 0.04],
        [-0.17, -0.12],
        [0, 0.04]
      ],
      0.06,
      '#dfe5ee',
      '#ffffff'
    )
  )
  for (const i of [-1, 0, 1]) d.ico(i * 0.11, 0.135, 0.035, 0.034, '#3a4152')
  return s.add(d, x, y, zz, TWARZA, k)
}

const serduszko = (s: Shape, x: number, y: number, zz: number, k: number, bok = 0): Shape =>
  poloz(s, plytka(serce(0.2), 0.09, '#b8204a', '#f0406a'), x, y, zz, {kat: TWARZA, bok, skala: k})

const gwiazdki = (s: Shape, x: number, y: number, zz: number, r: number, k: number, n = 5): Shape => {
  for (let i = 0; i < n; i++) {
    const a = (i / n) * PI * 2 + 0.4
    s.add(M.gwiazdka(), x + cos(a) * r, y + sin(a) * r * 0.16, zz + sin(a) * r * 0.7, TWARZA, k)
  }
  return s
}

/** Rama okna z mieszkańcem w środku; przód w +Z, środek w zerze */
const okno = (kto: number, firanki: number, macha: boolean): Shape => {
  const s = nowy().add(M.wneka(), 0, 0, -0.02)
  for (const m of [-1, 1]) {
    s.box(m * 0.53, -0.56, 0.02, 0.08, 1.12, 0.12, '#fbf3df', {bottom: true})
    s.box(0, m * 0.53 - 0.04, 0.02, 1.14, 0.08, 0.12, '#fbf3df', {bottom: true})
  }
  s.box(0, -0.66, 0.08, 1.24, 0.08, 0.28, '#e2d6bd', {bottom: true})
  s.add(M.popiersie(kto), macha ? -0.08 : 0, -0.5, 0, 0, 1.15)
  if (macha) poloz(s, M.reka(kto), 0.2, -0.24, 0.05, {bok: -0.35, skala: 1.3})
  // Firanka w kolorze, bo biała na małym obrazku wygląda jak kraty
  const fald = firanki / 4
  for (const m of firanki ? [-1, 1] : [])
    for (let i = 0; i < 4; i++)
      s.bevel(m * (0.49 - fald * (i + 0.5)), -0.47, 0.08, fald, 0.93, 0.05, i % 2 ? '#3f9a78' : '#6cc49e', {r: 0.02, bottom: true})
  return s
}

/** Kółko z pączka postawionego na sztorc, lukrem do aparatu */
const kolo = (s: Shape, x: number, y: number, zz: number, r: number): Shape => poloz(s, M.paczek(r), x, y, zz, {przod: PI / 2})

const fale = (s: Shape): Shape => {
  for (const [x, zz, w] of [
    [-0.3, 0.36, 0.22],
    [0.22, 0.4, 0.26],
    [0.4, -0.02, 0.14],
    [-0.44, -0.06, 0.12]
  ] as const)
    s.box(x, 0, zz, w, 0.012, 0.025, '#d8f1fb')
  return s
}
const morze = (w?: number, d?: number): Shape => fale(na(WODA, w, d))

const LED = '#1c2233'
/** Licznik pieniędzy jak na ekranie, tylko wielki */
const licznik = (text: string, kolor: string): Shape => {
  const s = nowy()
  s.bevel(0, 0, 0, 1.34, 0.42, 0.12, LED, {r: 0.06, bottom: true})
  return s.as({neon: 0.5}, q => letters(q, wall(0, 0.066, 0), text, 0, 0.21, 0.19, kolor, {bold: 1.05}))
}

/** Klocki jak ze starej gry: znak to jeden kwadracik, kropka to dziura */
const piksele = (rzedy: readonly string[], barwy: Record<string, string>, bok: number): Shape => {
  const s = nowy()
  rzedy.forEach((rzad, j) => {
    for (const [i, znak] of [...rzad].entries())
      if (barwy[znak])
        s.box((i - (rzad.length - 1) / 2) * bok, (rzedy.length - 1 - j) * bok, 0, bok, bok, bok * 1.6, barwy[znak], {bottom: true})
  })
  return s
}

/** Klaun w za małej czapce */
const klaun = (s: Shape, i: number, x: number, zz: number, k: number): Shape =>
  s.add(
    portrait(
      {
        animal: (['zaba', 'lis', 'szop', 'jez'] as const)[i]!,
        fur: i,
        hat: (['smiglo', 'cylinder', 'korona', 'slomkowy'] as const)[i]!,
        glasses: (['gwiazdy', 'brak', 'serca', 'kino'] as const)[i]!,
        outfit: (['muszka', 'pszczola', 'pizama', 'muszka'] as const)[i]!
      },
      false
    ),
    x,
    0,
    zz,
    0.15,
    k
  )

const lza = (s: Shape, x: number, y: number, zz: number, r: number): Shape => s.ico(x, y, zz, r, '#6fc3f2', {squash: 1.5, detail: 1})

/** Światło spod talerza; rysuje się tylko tył, żeby było widać krowę */
const snop = (): Shape => {
  const s = nowy(1)
  s.cylinder(0, 0, 0, 0.4, 0.012, '#c9ffd2', {sides: 18})
  for (let i = 0; i < 9; i++) {
    const [a, b] = [2.35 + i * 0.35, 2.35 + i * 0.35 + 0.24]
    s.quad(
      [cos(a) * 0.38, 0.01, sin(a) * 0.38],
      [cos(b) * 0.38, 0.01, sin(b) * 0.38],
      [cos(b) * 0.16, 0.72, sin(b) * 0.16],
      [cos(a) * 0.16, 0.72, sin(a) * 0.16],
      '#7fe89a'
    )
  }
  return s
}

/** Ramię semafora z tarczą na końcu; oś obrotu w zerze */
const ramie = (kolor: string, jasny: string, srodek: string): Shape =>
  nowy()
    .bevel(0.3, -0.08, 0, 0.6, 0.16, 0.05, kolor, {r: 0.03, bottom: true})
    .barrel(0.62, 0, 0, 0.13, 0.05, kolor, {along: 'z', sides: 14, cap: jasny})
    .barrel(0.62, 0, 0.01, 0.07, 0.05, srodek, {along: 'z', sides: 12, cap: srodek})

/** Semafor ramienny w kolorze, w jakim żaden zawiadowca go nie zamawiał */
const rozowySemafor = (): Shape => {
  const s = na(TRAWA, 0.42, 0.34)
  s.bevel(0, 0, 0, 0.26, 0.08, 0.26, '#c4bcae', {r: 0.03})
  for (let i = 0; i < 7; i++) s.cylinder(0, 0.08 + i * 0.11, 0, 0.055, 0.11, i % 2 ? '#ffd3e6' : '#ff6fb0', {sides: 8})
  s.ico(0, 0.88, 0, 0.08, '#ff3d98', {detail: 1})
  poloz(s, ramie('#ff6fb0', '#ffd3e6', '#ff3d98'), 0.02, 0.72, 0.06, {bok: 0.4})
  // Światło dalej jest zwykłe: żart żartem, a pociąg ma stanąć
  return s.as({neon: 0.95}, q => q.ico(-0.13, 0.66, 0.06, 0.09, '#3dff90', {detail: 1}))
}

const ksiezyc = (): Shape => {
  const s = nowy(0.3)
  s.ico(0, 0, 0, 0.42, ['#ffe9a0', '#fbdc86', '#fff3c4'], {detail: 1, jag: 0.03, seed: 4})
  for (const [x, y, r] of [
    [-0.24, 0.2, 0.07],
    [0.26, -0.16, 0.06],
    [-0.05, 0.3, 0.045]
  ] as const)
    s.ico(x, y, 0.3, r, '#e8c66a', {squash: 0.9})
  s.ico(0.13, 0.08, 0.37, 0.062, '#2a2f45', {detail: 1, squash: 1.25})
  beam(s, [-0.22, 0.07, 0.38], [-0.13, 0.1, 0.42], 0.04, 0.04, '#2a2f45', {caps: true})
  beam(s, [-0.13, 0.1, 0.42], [-0.04, 0.07, 0.42], 0.04, 0.04, '#2a2f45', {caps: true})
  s.tube(
    [
      [-0.15, -0.08, 0.41],
      [-0.06, -0.15, 0.42],
      [0.06, -0.15, 0.42],
      [0.16, -0.06, 0.4]
    ],
    0.022,
    '#2a2f45',
    {sides: 5, caps: true}
  )
  return s
}

const megafon = (s: Shape, x: number, y: number, k: number): Shape => s.add(bryla('megafon')!, x, y, 0, 0, k)

/** Tabliczka na słupku z dwiema strzałkami w przeciwne strony */
const przesiadka = (): Shape => {
  const s = nowy()
  s.cylinder(0, 0, 0, 0.03, 0.5, '#7f8b9c', {sides: 6})
  s.bevel(0, 0.3, 0.02, 0.5, 0.42, 0.06, '#24447c', {r: 0.04, bottom: true})
  for (const m of [-1, 1]) {
    const y = 0.51 + m * 0.085
    beam(s, [-m * 0.16, y, 0.07], [m * 0.1, y, 0.07], 0.03, 0.05, '#ffffff', {caps: true})
    s.add(
      plytka(
        [
          [m * 0.07, -0.075],
          [m * 0.19, 0],
          [m * 0.07, 0.075]
        ].toSorted((a, b) => m * (a[1]! - b[1]!)) as [number, number][],
        0.03,
        '#dfe5ee',
        '#ffffff'
      ),
      0,
      y,
      0.07
    )
  }
  return s
}

const butelka = (): Shape => {
  const s = nowy(0.1, 0.9)
  s.lathe(
    0,
    0,
    0,
    [
      [0.13, 0],
      [0.15, 0.03],
      [0.15, 0.3],
      [0.06, 0.42],
      [0.055, 0.54],
      [0.07, 0.55],
      [0.07, 0.58]
    ],
    ['#4fae7c', '#63c08e', '#57b685'],
    9
  )
  return s.look({season: 'czysty'}).cylinder(0, 0.57, 0, 0.05, 0.07, '#b98a5a', {sides: 7})
}

/** Dom w nocy: kilka okien już świeci */
const obudzony = (): Shape => {
  const s = nowy()
  s.box(0, 0, 0, 1, 0.52, 0.26, '#8a7f9c')
  s.gable(0, 0.52, 0, 1.06, 0.2, 0.34, '#54425e', {along: 'x', wall: '#8a7f9c'})
  return s.as({neon: 1}, q => {
    for (const x of [-0.36, -0.12, 0.12, 0.36]) for (const y of [0.06, 0.3]) q.box(x, y, 0.132, 0.14, 0.16, 0.01, '#ffd75e', {bottom: true})
  })
}

const swiatla = (s: Shape, x: number, y: number, zz: number, odstep: number): Shape =>
  s.as({neon: 1}, q => {
    for (const m of [-1, 1]) q.ico(x, y, zz + m * odstep, 0.05, m > 0 ? '#45a7ff' : '#ff4b3e', {detail: 1})
  })

const rondo = (): Shape => {
  const s = na(TRAWA, 0.6, 0.56)
  s.cylinder(0, 0, 0, 0.53, 0.02, '#3c4252', {sides: 26, top: ASFALT})
  s.cylinder(0, 0.02, 0, 0.2, 0.06, '#e8e2d4', {sides: 16, top: '#6fa63f'})
  s.ico(0, 0.16, 0, 0.13, ['#5b9540', '#6aa84a'], {detail: 1, squash: 0.9})
  // Strzałka w kółko mówi więcej niż sam kierowca
  const [od, do_] = [-2.5, 0.9]
  const n = 12
  for (let i = 0; i < n; i++) {
    const [a, b] = [od + ((do_ - od) * i) / n, od + ((do_ - od) * (i + 1)) / n]
    beam(s, [cos(a) * 0.37, 0.035, sin(a) * 0.37], [cos(b) * 0.37, 0.035, sin(b) * 0.37], 0.07, 0.02, '#ffd34a', {caps: true})
  }
  return s.add(autoModel('maluch', '#e2453c'), cos(1.45) * 0.37, 0.02, sin(1.45) * 0.37, PI - 1.45 + PI / 2, 1.25)
}

/** Dwa bary: drugi ma większy szyld, bo pierwszy też ma szyld */
const bary = (): Shape => {
  const s = na(PERON, 0.62, 0.42)
  for (const [x, mur, pas, k] of [
    [-0.3, '#e8c9a0', '#e2453c', 0],
    [0.3, '#a9c7b8', '#24447c', 1]
  ] as const) {
    s.box(x, 0, -0.08, 0.52, 0.42, 0.42, mur, {top: shade(mur, 0.8)})
    s.box(x - 0.1, 0, 0.13, 0.16, 0.28, 0.02, '#6a4630')
    s.as({neon: 0.5}, q => q.box(x + 0.12, 0.1, 0.13, 0.18, 0.17, 0.02, '#ffe08a', {bottom: true}))
    s.box(x, 0.3, 0.18, 0.54, 0.05, 0.14, pas, {bottom: true})
    const gwiazd = k ? 3 : 1
    const wide = k ? 0.66 : 0.34
    s.bevel(x, 0.46, 0, wide, k ? 0.34 : 0.22, 0.06, k ? '#3a1a5e' : '#a8321f', {r: 0.03, bottom: true})
    for (const i of Array.from({length: gwiazd}, (_, j) => j - (gwiazd - 1) / 2))
      s.add(M.gwiazdka(), x + i * 0.2, k ? 0.63 : 0.57, 0.045, 0, k ? 1.9 : 1.4)
  }
  return s
}

/** Dwa pociągi mijają się na jednej podstawce, każdy w swoją stronę */
const mijanka = (): Shape => {
  const s = na(ZWIR, 0.62, 0.5)
  for (const zz of [-0.28, 0.16]) {
    for (let i = 0; i < 5; i++) s.box(-0.44 + i * 0.22, 0, zz, 0.08, 0.02, 0.34, '#7a5a40')
    for (const m of [-0.1, 0.1]) s.box(0, 0.02, zz + m, 1.16, 0.035, 0.03, '#aeb6c2')
  }
  s.add(vehicleSection(vehicle('sa103'), 0), -0.14, 0.05, -0.28, 0, 0.55)
  return s.add(vehicleSection(vehicle('en57'), 1), 0.16, 0.05, 0.16, PI, 0.48)
}

export const SWIAT: Readonly<Record<keyof typeof swiat, () => Shape>> = {
  zawroty: () => {
    const s = nowy()
    const tarcza = nowy().add(
      plytka(
        Array.from({length: 8}, (_, i): [number, number] => [cos((i / 8) * PI * 2 + PI / 8) * 0.42, sin((i / 8) * PI * 2 + PI / 8) * 0.42]),
        0.14,
        '#c9861a',
        '#ffc83d'
      )
    )
    letters(tarcza, wall(0, 0.07, 0), '10', 0, 0, 0.36, '#24304e', {bold: 1.3})
    poloz(s, tarcza, 0, 0.44, 0, {kat: TWARZA, bok: 0.45})
    return gwiazdki(s, 0, 0.9, 0, 0.52, 2.2, 6)
  },

  // --- Budynki ---
  // Ktoś się oparł i teraz patrzy w inną stronę
  wieza: () =>
    poloz(
      poloz(na(TRAWA, 0.5, 0.36), czesc('piza'), 0.06, 0, -0.04, {bok: -0.32, skala: 0.25}),
      portrait({...DEFAULT_HUMAN, hair: 'krotkie', wear: {tors: 'u:ts-rogatka', nogi: 'u:jeansy'}}, false),
      -0.3,
      0,
      0.12,
      {bok: -0.3, skala: 0.95}
    ),
  lwiorybka: () => morze().add(buildingModel('merlion', 1), -0.1, 0, -0.06, 0, 0.5),
  poklon: () =>
    glowa(
      poloz(na('#4f7fb0', 0.68, 0.42), czesc('pierog'), -0.2, 0.02, 0.04, {przod: 0.42, kat: 0.2, skala: 0.27}),
      'pierog',
      0.44,
      0,
      0.1,
      1.55,
      {hair: 'krotkie'}
    ),
  prawko: () => poloz(na(ASFALT, 0.5, 0.34), M.prawko(), 0, 0.02, 0.02, {kat: TWARZA, bok: 0.1, przod: -0.12, skala: 1.9}),
  szkielet: () => {
    const s = na(NOC, 0.6, 0.42)
    const k = 0.72
    const [x, y] = [-0.12, 0.01]
    s.add(M.kosciTulow(), x, y, 0, 0, k)
    s.add(M.kosciOgon(), x - 0.2 * k, y + (M.BIODRO + 0.1) * k, 0, 0, k)
    s.add(M.kosciSzczeka(), x + 0.68 * k, y + (M.BIODRO + 0.5) * k, 0, 0, k)
    poloz(s, M.kosciNoga(), x + 0.02, y + M.BIODRO * k, 0.1 * k, {bok: 0.35, skala: k})
    return poloz(s, M.kosciNoga(), x - 0.02, y + M.BIODRO * k, -0.1 * k, {bok: -0.3, skala: k})
  },
  grzyby: () =>
    na(NOC).add(M.grzyb(0), -0.08, 0, -0.06, 0.4, 3.6).add(M.grzyb(1), 0.3, 0, 0.2, 1.5, 2).add(M.grzyb(2), -0.36, 0, 0.28, 0.2, 1.7),
  klauni: () => {
    const s = na('#d98a52', 0.62, 0.46).add(autoModel('maluch', '#ffc83d'), -0.1, 0, -0.16, 0, 1.9)
    klaun(s, 0, -0.42, 0.22, 0.95)
    klaun(s, 1, -0.1, 0.28, 0.95)
    klaun(s, 2, 0.22, 0.24, 0.95)
    return klaun(s, 3, 0.48, 0.02, 0.95)
  },
  escape: () => {
    const o = okno(0, 0, true)
    // Kraty wyglądają groźnie, ale drzwi obok są otwarte
    for (const x of [-0.34, -0.02, 0.34]) o.cylinder(x, -0.5, 0.2, 0.022, 1, '#3a4152', {sides: 6})
    return dymek(nowy().add(o, 0, 0.66, 0, TWARZA - 0.1, 0.8), 0.72, 0.9, 0.1, 1)
  },
  szyldy: bary,
  syrenka: () => nowy().box(0, -0.14, 0, 1, 0.14, 1, '#8a6b4a', {bottom: true}).add(buildingModel('syrenka', 1), 0, 0, 0, 0, 0.505),

  // --- Drogi i policja ---
  cukiernia: () =>
    poloz(
      swiatla(na(ASFALT).add(autoModel('radiowoz', '#f2f5fa'), -0.12, 0, -0.2, 0, 1.5), -0.16, 0.41, -0.2, 0.09),
      M.paczek(0.21),
      0.3,
      0.21,
      0.3,
      {
        przod: 1.25,
        kat: TWARZA
      }
    ),
  'salut-strazy': () => swiatla(na(ASFALT, 0.6, 0.44).add(autoModel('strazak', '#e2453c'), 0, 0, 0, 0, 1.1), 0.34, 0.46, 0, 0.12),
  nalesnik: () =>
    na('#6b7690', 0.6, 0.5).add(autoModel('walec', '#ffc83d'), -0.2, 0, -0.16, 0, 1.55).add(M.nalesnik(), 0.2, 0, 0.2, 0, 1.25),
  kapiel: () =>
    na(ASFALT)
      .add(autoModel('wanna', '#ffffff'), 0, 0, 0, 0, 2.7)
      .add(M.goraPiany(), 0, 0.5, 0, 0, 1.7)
      .add(M.kaczuszka(2), 0.05, 0.66, 0.05, -0.5),
  meleks: () =>
    na(ASFALT, 0.66, 0.4)
      .add(autoModel('meleks', '#45a772'), 0.34, 0, 0.14, -0.12, 1.45)
      .add(autoModel('maluch', '#e2453c'), -0.12, 0, 0.04, -0.12, 1.3)
      .add(autoModel('garbus', '#3f9fc7'), -0.5, 0, -0.06, -0.12, 1.2),
  rondo,
  pobudka: () => na(NOC, 0.6, 0.5).add(obudzony(), 0, 0, -0.3).add(autoModel('smieciarka', '#45a772'), 0.1, 0, 0.24, 0, 0.9),

  // --- Woda ---
  zyczenie: () =>
    poloz(morze(0.5, 0.44), M.zlotaRybka(), -0.06, 0.38, 0, {kat: -0.35, bok: 0.35, skala: 3.6})
      .add(M.moneta(), 0.36, 0.16, 0.2, TWARZA, 2.4)
      .as({gloss: 0.6}, s => {
        for (const [x, y, r] of [
          [-0.34, 0.1, 0.06],
          [-0.2, 0.06, 0.05],
          [0.06, 0.05, 0.055]
        ] as const)
          s.ico(x, y, 0.16, r, '#bfe8fb')
      }),
  potwor: () =>
    morze(0.62, 0.42)
      .add(M.potworGlowa(), 0.26, 0.06, 0.04, -0.7, 0.95)
      .add(M.potworGarb(0), -0.02, 0, 0, 0, 0.72)
      .add(M.potworGarb(1), -0.28, -0.02, -0.02, 0, 0.72)
      .add(M.potworGarb(2), -0.48, -0.03, -0.04, 0, 0.72),
  bilet87: () => poloz(na('#8a5a3c', 0.52, 0.34), M.bilet87(), 0, 0.03, 0, {kat: TWARZA, bok: 0.14, przod: -0.1, skala: 3}),
  list: () =>
    poloz(na('#ecd9a4'), butelka(), -0.28, 0.14, 0.02, {bok: 1.15, kat: -0.35, skala: 1.35}).add(M.list(), 0.26, 0.02, 0.22, TWARZA, 2.1),
  // Przęsło już w górze, a na jego krawędzi ktoś, kto nie posłuchał dzwonka
  klapa: () => {
    const s = morze(0.62, 0.44)
    s.box(0.34, 0, 0, 0.36, 0.16, 0.62, '#b8a688', {top: '#d8c8ab'})
    const deski = nowy()
    for (let i = 0; i < 7; i++) deski.box(0, i * 0.125, 0, 0.05, 0.115, 0.56, ['#c99a62', '#b98a55', '#d0a570'][i % 3]!)
    for (const m of [-1, 1]) deski.box(-0.005, 0, m * 0.29, 0.085, 0.89, 0.03, '#7a5634')
    poloz(s, deski, 0.2, 0.13, 0, {bok: 0.2})
    const kto = portrait({...DEFAULT_HUMAN, hair: 'krotkie', wear: {tors: 'u:ts-rogatka', nogi: 'u:jeansy'}}, false, -PI / 2, p =>
      zawis(p, 1.3, 2, 1, 0.9)
    )
    return poloz(s, kto, 0.255, 0.43, 0.02, {bok: 0.2, skala: 0.92})
  },
  lodowka: () => morze(0.6, 0.44).add(M.lodowka(), 0, 0.02, 0, 0.1, 1.15),

  // --- Ubrania i rzeczy ---
  // Prawdziwa czapka ma ramię cienkie jak zapałka, a na obrazku ma być widać, że to semafor
  semafor: () => {
    const s = glowa(tory(na(ZWIR, 0.56, 0.4)), 'brak', -0.12, 0.06, 0.02, 1.5, {hair: 'krotkie'})
    s.cylinder(-0.12, 0.54, 0.02, 0.14, 0.05, '#2c3040', {sides: 12})
    for (let i = 0; i < 4; i++) s.cylinder(-0.12, 0.59 + i * 0.09, 0.02, 0.04, 0.09, i % 2 ? '#fbf3df' : '#e2453c', {sides: 8})
    poloz(s, ramie('#e2453c', '#fbf3df', '#e2453c'), -0.12, 0.87, 0.07, {skala: 0.9})
    return s.as({neon: 0.95}, q => q.ico(-0.22, 0.84, 0.07, 0.07, '#ff3d2e', {detail: 1}))
  },
  pacholek: () => glowa(na(ASFALT), 'pacholek', -0.12, 0, 0.06, 1.7, {hair: 'krotkie'}).add(rekwizyt('stop'), 0.36, 0, 0.1, -1.1, 1.9),
  krowy: () => glowa(na(TRAWA).add(propShape('krowa', 0), 0.24, 0, -0.14, 3.6, 1.3), 'wianek', -0.3, 0, 0.2, 1.5, {hair: 'dlugie'}),
  bileciki: () =>
    poloz(
      poloz(na(PERON).add(M.czapkaKonduktora(), -0.08, 0.02, -0.06, -0.75, 3.2), M.bilecik(), 0.34, 0.02, 0.16, {
        kat: TWARZA,
        bok: -0.2,
        skala: 2.4
      }),
      M.bilecik(),
      -0.3,
      0.02,
      0.34,
      {kat: TWARZA, bok: 0.2, skala: 2.4}
    ),
  szczeka: () => na('#ef9aa2', 0.46, 0.4).add(M.szczeka(), 0, 0.04, 0, 0.4, 4.4),
  garnek: () => krople(glowa(na('#6f7c96', 0.5, 0.4), 'garnek', 0, 0, 0, 1.9)),
  piskle: () => {
    const s = na(TRAWA, 0.5, 0.44)
    for (let i = 0; i < 26; i++) {
      const a = i * 2.4
      const r = 0.24 + (i % 4) * 0.025
      const y = 0.05 + (i % 5) * 0.035
      beam(
        s,
        [cos(a) * r, y, sin(a) * r],
        [cos(a + 1.1) * r, y + 0.03, sin(a + 1.1) * r],
        0.05,
        0.045,
        ['#8a5f3c', '#a9763f', '#6f4a2c'][i % 3]!,
        {caps: true}
      )
    }
    s.ico(0.13, 0.16, 0.06, 0.1, '#fbf6ea', {squash: 1.2, detail: 1})
    return s.add(M.piskle(), -0.05, 0.12, 0.02, -0.7, 2.7)
  },
  dywan: () => {
    const s = na(PERON, 0.62, 0.48)
    s.box(0, 0, 0, 1.2, 0.02, 0.56, '#b3202c')
    for (const m of [-1, 1]) s.box(0, 0.018, m * 0.25, 1.2, 0.008, 0.03, '#ffd34a')
    for (const x of [-0.5, 0.5])
      for (const m of [-1, 1])
        s.cylinder(x, 0, m * 0.38, 0.025, 0.28, '#e8b02c', {sides: 7}).ico(x, 0.31, m * 0.38, 0.045, '#ffd34a', {detail: 1})
    return s.add(itemShape('gear:traktorek'), 0, 0.02, 0, -0.2, 2.1)
  },

  // --- Nazwy ---
  ciuchcia: () => {
    const s = tory(na(ZWIR))
    const [kat, k, x] = [-0.75, 0.95, -0.08]
    s.add(vehicleWhole(vehicle('px48')), x, 0.06, 0, kat, k)
    const d = 0.55
    return s.add(M.usmiech(), x + cos(kat) * d * k, 0.06 + 0.44 * k, -sin(kat) * d * k, kat, 1.45)
  },
  opozniony: () =>
    tory(na(ZWIR, 0.6))
      .add(vehicleSection(vehicle('sa103'), 0), -0.14, 0.06, -0.06, 0, 0.62)
      .add(rekwizyt('zegar'), 0.42, 0, 0.26, -1.05, 1.1),
  koluszki: () => megafon(na(PERON, 0.66), -0.34, 0, 0.72).add(przesiadka(), 0.4, 0, 0.2, TWARZA, 1),
  filar: () => na(PERON, 0.46, 0.4).add(M.filar(), 0.04, 0, -0.06, 0, 1.1).add(rekwizyt('walizka'), -0.2, 0, 0.26, 0.4, 0.9),
  titanic: () => {
    const s = morze(0.66, 0.42)
    s.ico(0.46, 0.06, 0.02, 0.25, ['#eef8fd', '#d3ecf8', '#ffffff'], {jag: 0.25, squash: 1.35, seed: 5, flat: 0.3})
    return s
      .add(statekShape('parostatek', '#e2453c'), -0.16, 0.03, 0.04, 0, 0.23)
      .add(nutka(0.3, '#24304e'), -0.42, 0.4, 0.1, TWARZA)
      .add(nutka(0.24, '#e2453c'), 0.12, 0.44, 0.1, TWARZA)
  },
  maluch: () => {
    const s = na(ASFALT, 0.6, 0.42).add(autoModel('maluch', '#3f9fc7'), 0.14, 0, 0, 0, 2)
    for (const [x, y, zz, r, c] of [
      [-0.38, 0.1, 0.06, 0.09, '#5a5e6c'],
      [-0.48, 0.24, 0.02, 0.13, '#747886'],
      [-0.4, 0.44, 0.04, 0.16, '#8f93a0']
    ] as const)
      s.ico(x, y, zz, r, c, {detail: 1, jag: 0.12, seed: 3})
    return s
  },

  // --- Ekran i klawisze ---
  piksele: () =>
    poloz(
      na('#2b2f4a', 0.6, 0.3),
      piksele(
        ['...c......', '..cc......', '......zzz.', '.g.g..rrr.', '.g.g..rwr.', 'rrrrrrrwr.', 'rrrrrrrrrr', 'kokkokkok.', '.k..k..k..'],
        {r: '#e2453c', g: '#3a4152', z: '#ffc83d', w: '#8fe0ff', k: '#20242f', o: '#aeb6c2', c: '#ffffff'},
        0.1
      ),
      0,
      0,
      0,
      {kat: TWARZA - 0.15}
    ),
  karuzela: () => gwiazdki(glowa(na(TRAWA, 0.5, 0.42), 'brak', 0, 0, 0, 2, {hair: 'krotkie'}), 0, 0.74, 0, 0.42, 2.2),
  firanka: () => nowy().add(okno(1, 0.34, true), 0, 0.66, 0, TWARZA - 0.1, 1),
  ksiezyc: () => {
    const s = nowy().add(ksiezyc(), 0, 0.5, 0, TWARZA - 0.1, 1.05)
    for (const [x, y, k] of [
      [-0.62, 0.72, 1.7],
      [0.6, 0.2, 1.4],
      [0.56, 0.84, 1.2],
      [-0.56, 0.2, 1.1]
    ] as const)
      s.add(M.gwiazdka(), x, y, -x * 0.5, TWARZA, k)
    return s
  },
  liczby: () => {
    const s = nowy().add(licznik('1234567', '#8ff0b4'), 0, 0, 0, TWARZA)
    for (const m of [-1, 1]) s.add(bryla('dlon')!, m * 0.17, 0.5, -m * 0.1, 0, 0.42)
    return s
  },
  siodemki: () => {
    const s = nowy().add(licznik('7777777', '#ffd34a'), 0, 0, 0, TWARZA)
    for (const [x, y, k, bok] of [
      [-0.42, 0.52, 2, 0.3],
      [-0.14, 0.68, 2.3, -0.3],
      [0.16, 0.54, 2, 0.2],
      [0.4, 0.72, 2.2, -0.2]
    ] as const)
      poloz(s, M.moneta(), x, y, -x * 0.6, {kat: TWARZA + bok, skala: k})
    return s
  },

  // --- Ważne daty ---
  prima: rozowySemafor,
  paczki: () => {
    const s = tory(na(ZWIR, 0.6))
    s.bevel(0, 0.34, -0.02, 1.1, 0.3, 0.36, '#24447c', {r: 0.04, top: '#dfe5ee'})
    s.box(0, 0.4, 0.165, 1.08, 0.05, 0.02, '#ffc83d')
    for (const x of [-0.28, 0.28]) kolo(s, x, 0.29, 0.18, 0.23)
    return s
  },
  dyngus: () => {
    const s = na(TRAWA)
    poloz(s, M.wiadro(), -0.22, 0.32, 0, {bok: -0.95, skala: 3})
    return s.as({gloss: 0.8}, q => {
      for (const [x, y, zz, r] of [
        [0.1, 0.5, 0.02, 0.11],
        [0.24, 0.44, 0.08, 0.1],
        [0.34, 0.32, 0.02, 0.09],
        [0.4, 0.18, 0.1, 0.08],
        [0.22, 0.24, 0.14, 0.06],
        [0.42, 0.44, -0.06, 0.05],
        [0.44, 0.05, 0.02, 0.07]
      ] as const)
        q.ico(x, y, zz, r, ['#6fc3f2', '#9fdcf8'][Math.round(r * 100) % 2]!, {detail: 1, squash: 1.1})
      q.cylinder(0.36, 0, 0.06, 0.17, 0.012, '#7fcbf2', {sides: 11})
    })
  },
  wigilia: () => {
    const s = na(SNIEG, 0.56, 0.44).add(propShape('krowa', 0), -0.12, 0, 0, -0.3, 1.35)
    s.add(obrazOzdoby('choinka'), -0.42, 0, 0.2, 0, 0.4)
    return dymek(s, 0.46, 0.66, 0.1)
  },
  mikolajki: () => czworonog(tory(na(ZWIR, 0.66)).add(M.sanie(), -0.22, 0.06, 0, 0, 0.66), 'renifer', 0.46, 0.06, 0.95, 0),
  trzynasty: () => {
    const s = na(PERON, 0.6, 0.42)
    const kartka = nowy()
    kartka.bevel(0, 0, 0, 0.5, 0.56, 0.08, '#fbf3df', {r: 0.03, bottom: true})
    kartka.bevel(0, 0.42, 0, 0.52, 0.16, 0.1, '#e2453c', {r: 0.03, bottom: true})
    letters(kartka, wall(0, 0.042, 0), '13', 0, 0.21, 0.24, '#23232b', {bold: 1.3})
    s.add(kartka, 0.32, 0, -0.12, TWARZA - 0.15)
    return s
      .add(M.kot(), -0.2, 0, 0.12, -0.5, 2.3)
      .add(M.kotOgon(), -0.2 - 0.11 * 2.3 * cos(0.5), 0.3, 0.12 - 0.11 * 2.3 * sin(0.5), -0.5, 2.3)
  },
  urodziny: () =>
    tory(na(ZWIR))
      .add(vehicleWhole(vehicle('px48')), -0.02, 0.06, 0, 0, 0.84)
      .add(M.tort(), -0.2, 0.63, 0, 0, 1.5),

  // --- Razem z innymi ---
  gitara: () =>
    poloz(na('#5d7f3a', 0.58, 0.46), M.gitara(), 0.12, 0.26, 0.02, {kat: TWARZA - 0.2, bok: 1, skala: 1.9}).add(
      obrazOzdoby('ognisko'),
      -0.3,
      0,
      0.16,
      0,
      1.8
    ),
  serduszka: () => serduszko(serduszko(serduszko(mijanka(), 0, 0.68, 0.1, 0.95), -0.42, 0.62, 0.1, 0.5, 0.25), 0.4, 0.7, 0, 0.55, -0.25),
  dyskoteka: () => {
    const s = na('#4a2f6e', 0.5, 0.44).add(itemShape('kula-disco'), 0, 0.04, 0, 0, 1.55)
    return s.as({neon: 0.8}, q => {
      for (const [x, zz, c] of [
        [-0.34, 0.24, '#ff5ad0'],
        [0.34, 0.2, '#45a7ff'],
        [0.06, 0.36, '#ffc83d'],
        [-0.1, -0.3, '#4dff9a']
      ] as const)
        q.cylinder(x, 0, zz, 0.11, 0.012, c, {sides: 12})
    })
  },
  czapki: () => {
    const s = na(PERON, 0.68, 0.3)
    for (const [i, kto] of (
      [
        {skin: 1, hair: 'krotkie'},
        {skin: 4, hair: 'dlugie', hairColor: 0},
        {skin: 2, hair: 'jez', hairColor: 4}
      ] as const
    ).entries())
      glowa(s, 'smiglo', -0.44 + i * 0.44, 0, 0.04, 1.4, kto)
    return s
  },

  // --- Bardzo rzadkie ---
  ufo: () =>
    na('#4a6a4e')
      .add(snop())
      .add(new Shape().add(propShape('krowa', 0)).add(M.czapkaKonduktora(), 0.27, 0.49, 0), -0.03, 0.14, 0.04, -0.3, 0.85)
      .add(M.talerz(), 0, 0.76, 0, 0, 0.6),
  zloty: () => tory(na(ZWIR, 0.6)).add(M.ozloc(vehicleWhole(vehicle('px48'))), 0, 0.06, 0, 0, 0.9),
  przyszlosc: () => tory(na(NOC, 0.62)).add(M.przyszlosc(true), 0, 0.12, 0, -0.15, 0.68),
  punktualny: () => {
    const s = megafon(na(PERON, 0.6), -0.16, 0, 0.9)
    for (const [x, y, r] of [
      [0.14, 0.26, 0.06],
      [0.24, 0.1, 0.085],
      [0.04, 0.09, 0.07]
    ] as const)
      lza(s, x, y, 0.3, r)
    return s.add(rekwizyt('zegar'), 0.44, 0, -0.06, -1.05, 1.15)
  }
}
