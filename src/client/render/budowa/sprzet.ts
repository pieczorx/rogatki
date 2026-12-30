import {GOODS, type Goods} from '../../../shared/catalog/types.ts'
import {PERSON_TALL} from '../../../shared/skala.ts'
import {Shape, shade} from '../kit.ts'
import {figure} from '../models/miasto/klocki.ts'

// To, co stoi i chodzi po placu budowy. Każdy kształt powstaje raz i służy wszystkim budowom naraz.

const made = new Map<string, Shape>()
const raz = (klucz: string, rysuj: (s: Shape) => void): Shape => {
  let s = made.get(klucz)
  if (!s) {
    made.set(klucz, (s = new Shape().look({season: 'czysty'})))
    rysuj(s)
  }
  return s
}

const DREWNO = '#c9995a'
const paleta = (s: Shape, w = 0.24, d = 0.2): void => {
  for (const z of [-1, 0, 1]) s.box(0, 0, z * (d / 2 - 0.02), w, 0.02, 0.03, shade(DREWNO, 0.8))
  for (const x of [-1, 0, 1]) s.box(x * (w / 2 - 0.035), 0.02, 0, 0.06, 0.01, d, DREWNO)
}
/** Kłody albo belki ułożone w piramidkę */
const klody = (s: Shape, r: number, kolor: string, koniec: string): void => {
  for (const [rzad, ile] of [3, 2, 1].entries())
    for (let i = 0; i < ile; i++) {
      const z = (i - (ile - 1) / 2) * r * 2
      s.barrel(0, r + rzad * r * 1.72, z, r, 0.36, i % 2 ? kolor : shade(kolor, 0.9), {sides: 7, cap: koniec})
    }
}

/** Stos towaru na palecie, około ćwierć pola szeroki. Tak samo wygląda na placu i na ciężarówce. */
export const stos = (goods: Goods): Shape =>
  raz(`stos ${goods}`, s => {
    const {color} = GOODS[goods]
    switch (goods) {
      case 'cegly':
        paleta(s)
        for (let y = 0; y < 3; y++)
          for (let x = 0; x < 3; x++)
            for (let z = 0; z < 2; z++) {
              if (y === 2 && x + z === 3) continue
              const odcien = shade(color, 0.88 + ((x * 5 + y * 3 + z) % 4) * 0.07)
              s.box((x - 1) * 0.072, 0.03 + y * 0.046, (z - 0.5) * 0.088, 0.068, 0.043, 0.083, odcien)
            }
        return
      case 'deski':
        for (let y = 0; y < 5; y++)
          for (let z = 0; z < 3; z++)
            s.box((y % 2) * 0.012, y * 0.024, (z - 1) * 0.06, 0.36, 0.02, 0.055, shade(color, 0.86 + ((y * 2 + z) % 4) * 0.08))
        return
      case 'stal':
        s.look({gloss: 0.5, season: 'czysty'})
        for (let i = 0; i < 5; i++) {
          const [y, z] = [i > 2 ? 0.062 : 0.012, (i > 2 ? i - 3.5 : i - 1) * 0.066]
          s.box(0, y, z, 0.4, 0.01, 0.05, shade(color, 0.85))
            .box(0, y + 0.01, z, 0.4, 0.03, 0.014, shade(color, 0.7))
            .box(0, y + 0.04, z, 0.4, 0.01, 0.05, color)
        }
        return
      case 'maszyny':
        paleta(s, 0.26, 0.22)
        s.box(-0.02, 0.03, 0, 0.15, 0.12, 0.15, color).barrel(0.08, 0.09, 0, 0.05, 0.07, '#5b6470', {sides: 9})
        s.box(-0.02, 0.15, 0, 0.09, 0.03, 0.09, '#5b6470').barrel(-0.02, 0.1, 0.085, 0.035, 0.02, '#f0c23a', {along: 'z', sides: 8})
        return
      case 'szklo':
        s.box(0, 0, 0, 0.3, 0.02, 0.18, DREWNO)
        for (const m of [-1, 1]) {
          s.box(m * 0.12, 0.02, 0, 0.016, 0.2, 0.016, DREWNO)
          s.as({gloss: 1}, q =>
            q.box(0, 0.025, m * 0.035, 0.26, 0.17, 0.014, color).box(0.01, 0.025, m * 0.055, 0.26, 0.16, 0.01, shade(color, 1.12))
          )
        }
        return
      case 'marmur':
        s.box(-0.05, 0, 0, 0.17, 0.11, 0.17, color)
          .box(0.11, 0, 0.02, 0.12, 0.09, 0.14, shade(color, 0.93))
          .box(-0.02, 0.11, 0, 0.15, 0.08, 0.14, shade(color, 1.04))
        return
      case 'drewno':
      case 'bale':
        klody(s, 0.038, color, '#e6c48e')
        return
      case 'bambus':
        klody(s, 0.024, color, shade(color, 1.2))
        return
      default:
        for (const [x, y, z] of [
          [-0.07, 0, -0.05],
          [0.07, 0, -0.04],
          [-0.02, 0, 0.09],
          [0, 0.1, -0.03]
        ] as const)
          s.box(x, y, z, 0.12, 0.095, 0.11, DREWNO, {top: color})
    }
  })

/** Kopiec ziemi z wykopu z wbitą łopatą */
export const kopiec = (): Shape =>
  raz('kopiec', s => {
    s.look({season: 'zwykly'})
    s.ico(0, 0.02, 0, 0.16, ['#7d5d3d', '#8a6846', '#72543a'], {jag: 0.16, squash: 0.75, flat: 0.1, seed: 4})
    s.look({season: 'czysty'})
    s.tube(
      [
        [0.07, 0.1, 0.05],
        [0.13, 0.3, 0.09]
      ],
      0.008,
      DREWNO
    ).box(0.07, 0.06, 0.05, 0.05, 0.05, 0.012, '#8d99a5')
  })

/** Lampa na statywie: w nocy oświetla plac z własnego agregatu */
export const lampa = (): Shape =>
  raz('lampa', s => {
    s.box(0, 0, 0, 0.09, 0.02, 0.09, '#3c3f47').box(0, 0.02, 0, 0.016, 0.56, 0.016, '#3c3f47').box(0, 0.56, 0, 0.15, 0.07, 0.03, '#f0c23a')
    s.as({neon: 1}, q => {
      for (const m of [-1, 1]) q.box(m * 0.038, 0.57, 0.016, 0.055, 0.05, 0.008, '#fff1c8')
    })
  })

// --- Ekipa ---

const W = PERSON_TALL
const KASK = '#f6c628'
/** Gdzie jest bark, wokół którego chodzi ręka z młotkiem */
export const BARK = {x: W * 0.17, y: W * 0.64, z: 0} as const

/** Robotnik bez prawej ręki, twarzą w +Z */
export const murarz = (): Shape =>
  raz('murarz', s => {
    figure(s, 0, 0, W, '#ef7d22', {y: 0, hair: '#5a3f2c'})
    // Odblaski na kamizelce i kask, po których ekipę poznaje się z daleka
    s.box(0, W * 0.44, 0, W * 0.34, W * 0.045, W * 0.215, '#f4f0c0').box(0, W * 0.91, -W * 0.005, W * 0.29, W * 0.1, W * 0.28, KASK, {
      taper: 0.72
    })
    s.box(0, W * 0.905, W * 0.12, W * 0.25, W * 0.025, W * 0.12, KASK, {bottom: true})
    s.box(-W * 0.19, W * 0.38, W * 0.02, W * 0.08, W * 0.28, W * 0.1, '#ef7d22')
  })

/** Ręka z młotkiem; zero w barku, a bez ruchu wisi wzdłuż ciała */
export const reka = (): Shape =>
  raz('reka', s => {
    s.box(0, -W * 0.27, 0, W * 0.08, W * 0.29, W * 0.1, '#ef7d22', {bottom: true}).box(
      0,
      -W * 0.33,
      0,
      W * 0.075,
      W * 0.07,
      W * 0.09,
      '#8a6242',
      {bottom: true}
    )
    s.box(0, -W * 0.31, W * 0.16, W * 0.03, W * 0.03, W * 0.34, DREWNO, {bottom: true}).box(
      0,
      -W * 0.37,
      W * 0.33,
      W * 0.06,
      W * 0.16,
      W * 0.07,
      '#5b6470',
      {bottom: true}
    )
  })

// --- Żuraw ---

const ZOLTY = '#f2b21d'
/** Kawałek masztu wysoki na pół pola; żuraw to stos takich kawałków */
export const MASZT = 0.5
export const maszt = (): Shape =>
  raz('maszt', s => {
    const r = 0.055
    for (const [x, z] of [
      [r, r],
      [-r, r],
      [r, -r],
      [-r, -r]
    ] as const)
      s.box(x, 0, z, 0.018, MASZT, 0.018, ZOLTY)
    for (const [i, [ax, az, bx, bz]] of (
      [
        [r, r, -r, r],
        [-r, r, -r, -r],
        [-r, -r, r, -r],
        [r, -r, r, r]
      ] as const
    ).entries()) {
      const [dol, gora] = i % 2 ? [MASZT, 0] : [0, MASZT]
      s.tube(
        [
          [ax, dol, az],
          [bx, MASZT / 2, bz],
          [ax, gora, az]
        ],
        0.007,
        shade(ZOLTY, 0.86),
        {sides: 3, caps: false}
      )
      s.box((ax + bx) / 2, 0, (az + bz) / 2, Math.abs(ax - bx) + 0.012, 0.012, Math.abs(az - bz) + 0.012, ZOLTY)
    }
  })

/** Wysięgnik na pół pola jednostki: ramię w +X długie na 1, przeciwwaga z tyłu, kabina pod spodem. Skaluje się razem z budową. */
export const wysiegnik = (): Shape =>
  raz('wysiegnik', s => {
    s.box(0, -0.02, 0, 0.09, 0.03, 0.09, '#5b6470', {bottom: true})
    s.box(0.055, 0.01, 0.055, 0.075, 0.095, 0.07, '#f4f1e8', {bottom: true}).as({gloss: 0.9}, q =>
      q.box(0.072, 0.03, 0.06, 0.05, 0.055, 0.07, '#7fb0c6')
    )
    // Ramię to trzy podłużnice i zygzak między nimi
    for (const z of [-0.03, 0.03]) s.box(0.36, 0.03, z, 1.28, 0.012, 0.012, ZOLTY, {bottom: true})
    s.box(0.4, 0.085, 0, 1.12, 0.012, 0.012, ZOLTY, {bottom: true})
    for (let i = 0; i < 12; i++) {
      const x = -0.14 + i * 0.09
      for (const z of [-0.03, 0.03])
        s.tube(
          [
            [x, 0.036, z],
            [x + 0.045, 0.09, 0],
            [x + 0.09, 0.036, z]
          ],
          0.0045,
          shade(ZOLTY, 0.86),
          {sides: 3, caps: false}
        )
    }
    s.box(-0.24, -0.03, 0, 0.1, 0.09, 0.1, '#8f8a80', {bottom: true}).box(0, 0.03, 0, 0.03, 0.22, 0.03, ZOLTY, {taper: 0.4})
    s.tube(
      [
        [0, 0.24, 0],
        [0.62, 0.095, 0]
      ],
      0.004,
      '#3c3f47',
      {sides: 3}
    ).tube(
      [
        [0, 0.24, 0],
        [-0.24, 0.06, 0]
      ],
      0.004,
      '#3c3f47',
      {sides: 3}
    )
    s.as({neon: 1}, q =>
      q.box(0.99, 0.045, 0, 0.022, 0.022, 0.022, '#ff4a3a', {bottom: true}).box(0, 0.25, 0, 0.022, 0.022, 0.022, '#ff4a3a')
    )
  })

/** Lina długa na 1; przy rysowaniu skraca się w pionie */
export const lina = (): Shape => raz('lina', s => void s.box(0, -1, 0, 0.012, 1, 0.012, '#3c3f47'))
export const hak = (): Shape =>
  raz('hak', s => {
    s.box(0, -0.05, 0, 0.04, 0.05, 0.03, '#f2b21d', {bottom: true})
    for (const m of [-1, 1])
      s.tube(
        [
          [0, -0.05, 0],
          [m * 0.13, -0.17, 0]
        ],
        0.004,
        '#3c3f47',
        {sides: 3}
      )
    s.box(0, -0.2, 0, 0.32, 0.03, 0.12, '#8d99a5', {bottom: true})
  })
