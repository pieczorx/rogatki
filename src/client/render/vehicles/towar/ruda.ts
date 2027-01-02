import {shade, type Vec} from '../../kit.ts'
import type {Bryla} from '../bryla.ts'
import type {Part} from '../livery.ts'
import {beam, both, circle, drum, flat, type Frame, frame, GOLD, IRON, pane, place, rim, slat, STEEL, turned, wire} from '../parts.ts'
import {belka, gwiazdka, naczynie, nity, oko, plyta, pochyla, podwozie, type Punkt, sylwetka, wstega} from './czesci.ts'
import type {Projekty} from './projekt.ts'

/** Kopalniany wózek na własnych szynach: lampa, kask na brzegu, kilof z łopatą i kanarek, który pierwszy poczułby gaz */
function sztygar(p: Part): Bryla {
  const {c} = p
  const {s, l, y} = podwozie(p, '#3a3d45', '#7b6a58')
  const jasny = shade(c.body, 1.3)
  const x = 0.03
  // Podkłady i szyny: wózek wjechał na wagon prosto z chodnika
  s.as({gloss: 0.1}, () => {
    for (let i = 0; i < 6; i++) s.box(-0.4 + i * 0.16, y, 0, 0.07, 0.014, 0.44, i % 2 ? '#5f4530' : '#6b4f38')
    both(side => s.box(0, y + 0.014, side * 0.17, 2 * l - 0.03, 0.02, 0.022, '#8b919b', {top: '#d5dae0'}))
  })
  // Koła ze szprychami i czerwone kliny
  const [kr, ky] = [0.07, y + 0.034 + 0.07]
  for (const kx of [x - 0.2, x + 0.2])
    both(side => {
      const f = frame([kx, ky, side * 0.185], [0, 0, side])
      s.as({gloss: 0.7}, () => {
        turned(
          s,
          f,
          [
            [kr, -0.03],
            [kr, 0],
            [kr * 0.74, 0.003],
            [kr * 0.7, -0.012]
          ],
          10,
          [STEEL, '#8d939d', '#5b6069']
        )
        flat(s, f, circle(kr * 0.72, 8), '#2b2d33', -0.012)
        for (let i = 0; i < 3; i++) {
          const a = (i / 3) * Math.PI + 0.3
          const g = {
            ...f,
            r: place({...f, o: [0, 0, 0]}, Math.cos(a), Math.sin(a)),
            u: place({...f, o: [0, 0, 0]}, -Math.sin(a), Math.cos(a))
          }
          pane(s, g, 0, 0, kr * 1.5, 0.014, '#8d939d', 0)
        }
        drum(s, f, 0.02, 0.014, 6, IRON, STEEL)
      })
      s.drobne(() => s.gable(kx + 0.082, y + 0.034, side * 0.17, 0.06, 0.035, 0.034, '#d8322a', {along: 'z'}))
    })
  const [h0, h1, h2] = [y + 0.1, y + 0.185, 0.6]
  const pierscienie = [
    [0.25, 0.13, h0],
    [0.33, 0.185, h1],
    [0.405, 0.229, h2]
  ] as const
  s.as({gloss: 0.4}, () => {
    naczynie(s, pierscienie, [shade(c.body, 0.8), c.body], {x, kanty: true, gruba: 0.022, srodek: '#4a2f24', brzeg: shade(c.accent, 1.5)})
    // Rama pod skrzynią
    both(side => s.box(x, y + 0.085, side * 0.12, 0.56, 0.03, 0.04, '#33363e', {bottom: true}))
  })
  s.as({gloss: 0.6}, () => {
    // Okucia: narożniki, pas w połowie i gruby kołnierz
    for (const e of [1, -1])
      both(side => {
        const [[ax, az, ah], [bx, bz, bh], [dx, dz, dh]] = pierscienie
        beam(s, [x + e * ax, ah, side * az], [x + e * bx, bh, side * bz], 0.04, c.accent, 4)
        beam(s, [x + e * bx, bh, side * bz], [x + e * dx, dh - 0.02, side * dz], 0.04, c.accent, 4)
      })
    const t = 0.47
    const pas = {x: 0.33 + 0.075 * t, h: h1 + (h2 - h1) * t}
    both(side => s.box(x, h2 - 0.034, side * 0.226, 0.84, 0.04, 0.034, c.accent, {top: shade(c.accent, 1.5), bottom: true}))
    for (const e of [1, -1]) s.box(x + e * 0.402, h2 - 0.034, 0, 0.034, 0.04, 0.42, c.accent, {top: shade(c.accent, 1.5), bottom: true})
    both(side => {
      const bok = pochyla(x, [h1, 0.185], [h2, 0.229], side)
      slat(s, bok, 0, -0.01, 2 * pas.x + 0.01, 0.045, 0.008, c.accent)
      s.drobne(() => {
        nity(s, {...bok, o: place(bok, 0, -0.01, 0.008)}, [-0.33, 0], [0.33, 0], 9, 0.0085, shade(c.accent, 1.6))
        for (const b of [-0.13, 0.14]) nity(s, bok, [-0.3, b], [0.3, b], 7, 0.0085, jasny)
      })
      kilof(s, {...bok, o: place(bok, side * 0.03, -0.005, 0.014)}, side)
    })
    for (const e of [1, -1]) {
      const czolo = frame([x + e * (pas.x + 0.004), pas.h - 0.02, 0], [0.985 * e, -0.17, 0])
      slat(s, czolo, 0, 0, 0.4, 0.045, 0.01, c.accent)
      s.drobne(() => nity(s, {...czolo, o: place(czolo, 0, 0, 0.01)}, [-0.17, 0], [0.17, 0], 5, 0.0085, shade(c.accent, 1.6)))
    }
  })
  // Lampa z przodu
  const lampa = frame([x + 0.385, 0.455, 0], [1, -0.05, 0])
  s.as({gloss: 0.8}, () => {
    turned(
      s,
      lampa,
      [
        [0.04, 0],
        [0.066, 0.035],
        [0.072, 0.055],
        [0.056, 0.06]
      ],
      10,
      ['#8a6a22', GOLD, '#ffd873']
    )
    s.as({neon: 0.9}, () => flat(s, lampa, circle(0.057, 10), '#ffe9a8', 0.056))
    s.drobne(() => {
      for (const a of [0.4, 1.97]) {
        const r = 0.06
        beam(
          s,
          place(lampa, Math.cos(a) * r, Math.sin(a) * r, 0.064),
          place(lampa, -Math.cos(a) * r, -Math.sin(a) * r, 0.064),
          0.008,
          '#8a6a22'
        )
      }
    })
  })
  kaskGorniczy(s, x + 0.386, h2 + 0.006, 0, c.roof)
  kanarek(s, -0.475, y, h2)
  return s
}

/** Kilof i łopata skrzyżowane na burcie; `f` leży na niej */
function kilof(s: Bryla, f: Frame, side: number): void {
  const drewno = '#c98f4f'
  s.as({gloss: 0.6}, () => {
    belka(s, place(f, -0.17 * side, -0.16, 0.006), place(f, 0.13 * side, 0.125, 0.006), 0.02, 0.022, drewno, {gora: f.n})
    const glowa: Punkt[] = wstega(
      [
        [0.02, 0.165],
        [0.085, 0.155],
        [0.135, 0.125],
        [0.165, 0.08],
        [0.172, 0.015]
      ],
      0.03,
      0.012
    ).map(([a, b]): Punkt => [a * side, b])
    plyta(s, f, glowa, 0.018, '#aeb7c2', {brzeg: '#e4e9ee', tyl: null})
    belka(s, place(f, 0.17 * side, -0.15, 0.022), place(f, -0.11 * side, 0.085, 0.022), 0.02, 0.022, shade(drewno, 0.9), {gora: f.n})
    plyta(
      s,
      f,
      (
        [
          [-0.085, 0.095],
          [-0.13, 0.052],
          [-0.2, 0.11],
          [-0.205, 0.165],
          [-0.15, 0.158]
        ] as const
      ).map(([a, b]): Punkt => [a * side, b]),
      0.012,
      '#6d737e',
      {brzeg: '#c4c9d1', od: 0.014}
    )
  })
  s.drobne(() => beam(s, place(f, 0.19 * side, -0.128, 0.022), place(f, 0.15 * side, -0.172, 0.022), 0.02, drewno, 4))
}

/** Kask z lampką oparty na brzegu */
function kaskGorniczy(s: Bryla, x: number, y: number, z: number, kolor: string): void {
  s.as({gloss: 0.85}, () => {
    s.lathe(
      x,
      y,
      z,
      [
        [0.13, 0],
        [0.128, 0.014],
        [0.1, 0.018],
        [0.096, 0.055],
        [0.066, 0.092],
        [0.026, 0.106],
        [0, 0.108]
      ],
      [shade(kolor, 0.8), shade(kolor, 1.15), kolor, kolor, shade(kolor, 1.1), shade(kolor, 1.2)],
      12
    )
    s.drobne(() => {
      wire(
        s,
        [
          [x - 0.1, y + 0.04, z],
          [x - 0.062, y + 0.1, z],
          [x, y + 0.117, z],
          [x + 0.062, y + 0.1, z],
          [x + 0.1, y + 0.05, z]
        ],
        0.018,
        shade(kolor, 1.3),
        4
      )
    })
    const f = frame([x + 0.088, y + 0.052, z], [1, 0.12, 0])
    drum(s, f, 0.03, 0.026, 8, '#33363e', null)
    s.as({neon: 1}, () => flat(s, f, circle(0.025, 8), '#fff6d0', 0.024))
  })
}

/** Klatka z kanarkiem kiwa się na haku z tyłu wózka */
function kanarek(s: Bryla, x: number, y: number, h: number): void {
  const g = h + 0.19
  s.as({gloss: 0.4}, () => {
    wire(
      s,
      [
        [x, y, 0.12],
        [x, g - 0.05, 0.12],
        [x, g, 0.085],
        [x, g, 0]
      ],
      0.024,
      '#4c515b',
      5
    )
    s.box(x, y, 0.12, 0.07, 0.016, 0.07, IRON)
  })
  s.ruch('wahacz', x, g, 0.2, () => {
    const [r, dol] = [0.066, h - 0.045]
    s.as({gloss: 0.7}, () => {
      beam(s, [x, g, 0], [x, dol + 0.19, 0], 0.008, GOLD)
      s.cylinder(x, dol, 0, r, 0.02, GOLD, {sides: 8, top: '#a87a1c'})
      const n = 8
      for (let i = 0; i < n; i++) {
        const a = (i / n) * Math.PI * 2
        const at = (q: number, up: number): Vec => [x + Math.cos(a) * q, dol + up, Math.sin(a) * q]
        wire(s, [at(r * 0.95, 0.02), at(r * 0.95, 0.12), at(r * 0.6, 0.17), at(0, 0.19)], 0.006, '#f0c04a')
      }
      s.cylinder(x, dol + 0.115, 0, r, 0.008, GOLD, {sides: 8})
    })
    s.as({gloss: 0.1}, () => {
      beam(s, [x, dol + 0.05, -r * 0.9], [x, dol + 0.05, r * 0.9], 0.008, '#8a5a30')
      s.ico(x, dol + 0.078, 0, 0.032, ['#ffd83a', '#ffe36a'], {squash: 0.95})
      s.ico(x + 0.016, dol + 0.112, 0, 0.021, ['#ffe04a', '#ffe98a'])
      s.drobne(() => {
        s.box(x + 0.042, dol + 0.108, 0, 0.016, 0.01, 0.012, '#f08a1c', {bottom: true, taper: 0.5})
        both(side => s.box(x + 0.028, dol + 0.116, side * 0.014, 0.007, 0.008, 0.006, '#16181d'))
        beam(s, [x - 0.02, dol + 0.07, 0], [x - 0.058, dol + 0.05, 0], 0.018, '#f0c01c', 4)
      })
    })
  })
}

/** Ta sama linia po drugiej stronie wagonu, w odwrotnej kolejności, żeby obrys się domknął */
const lustro = (q: readonly Punkt[]): Punkt[] => q.map(([a, b]): Punkt => [-a, b]).toReversed()

/** Magnes podkowa z lodówki: ruda siedzi między biegunami, a do czerwieni przykleiło się pół kuchni */
function magnes(p: Part): Bryla {
  const {c} = p
  const {s} = podwozie(p, '#2f333b', '#565c66')
  const ciemny = shade(c.accent, 0.72)
  const z = 0.243
  s.as({gloss: 0.85}, () => {
    const lewa: readonly Punkt[] = [
      [-0.605, 0.72],
      [-0.605, 0.5],
      [-0.59, 0.4],
      [-0.545, 0.31],
      [-0.475, 0.242],
      [-0.385, 0.202],
      [-0.27, 0.187]
    ]
    const wewn: readonly Punkt[] = [
      [0.45, 0.72],
      [0.45, 0.52],
      [0.435, 0.445],
      [0.395, 0.385],
      [0.335, 0.345],
      [0.25, 0.33]
    ]

    sylwetka(s, [...lewa, ...lustro(lewa), ...wewn, ...lustro(wewn)], z, c.accent, shade(c.accent, 1.12))
    // Srebrne bieguny
    for (const e of [1, -1]) {
      const m = e * 0.5275
      sylwetka(
        s,
        [
          [m - 0.0775, 0.715],
          [m + 0.0775, 0.715],
          [m + 0.0775, 0.87],
          [m + 0.06, 0.888],
          [m - 0.06, 0.888],
          [m - 0.0775, 0.87]
        ],
        z + 0.005,
        c.roof,
        shade(c.roof, 1.15)
      )
      both(side => pane(s, frame([m, 0.717, side * (z + 0.0052)], [0, 0, side]), 0, 0, 0.155, 0.012, '#8d97a5', 0.001))
    }
    // Ciemniejszy pas po zewnętrznej i białe błyskawice
    both(side => {
      const f = frame([0, 0, side * z], [0, 0, side])
      for (const e of [1, -1]) blyskawica(s, {...f, o: place(f, e * 0.527, 0.56)}, 0.085)
      for (const e of [-0.19, 0.19]) pane(s, f, e, 0.254, 0.24, 0.018, ciemny, 0.0015)
    })
  })
  // Burty jak drzwi lodówki
  const drzwi = shade(c.body, 1.35)
  s.as({gloss: 0.7}, () => {
    both(side => {
      s.box(0, 0.3, side * 0.214, 0.93, 0.25, 0.02, drzwi, {top: shade(drzwi, 1.3)})
      const f = frame([0, 0.43, side * 0.224], [0, 0, side])
      rim(s, f, 0, 0, 0.84, 0.17, 0.014, 0.008, shade(drzwi, 1.15))
    })
    magnesiki(s)
  })
  sztucce(s, z)
  naBiegunach(s, c.accent)
  return s
}

function blyskawica(s: Bryla, f: Frame, h: number): void {
  const k = h / 2
  plyta(
    s,
    f,
    [
      [0.25 * k, k],
      [-0.5 * k, -0.12 * k],
      [-0.05 * k, -0.12 * k],
      [-0.28 * k, -k],
      [0.5 * k, 0.2 * k],
      [0.05 * k, 0.2 * k]
    ],
    0.004,
    '#fff3b0',
    {tyl: null}
  )
}

/** Rysunek dziecka, lista zakupów i magnesy z wakacji na obu drzwiach */
function magnesiki(s: Bryla): void {
  both(side => {
    const f = frame([0, 0.43, side * 0.224], [0, 0, side])
    // Rysunek: domek i słońce
    const r = {...f, o: place(f, -0.24, 0.002)}
    pane(s, r, 0, 0, 0.19, 0.145, '#fdfbf3', 0.004)
    s.drobne(() => {
      pane(s, r, 0, -0.056, 0.19, 0.03, '#7fbf4a', 0.005)
      pane(s, r, -0.02, -0.018, 0.06, 0.05, '#f2c41c', 0.006)
      flat(
        s,
        r,
        [
          [-0.06, 0.007],
          [0.02, 0.007],
          [-0.02, 0.045]
        ],
        '#d8322a',
        0.007
      )
      pane(s, r, -0.02, -0.028, 0.016, 0.03, '#8a5a30', 0.0075)
      gwiazdka(s, {...r, o: place(r, 0.062, 0.042)}, 0.026, 8, '#ffb01c', {lift: 0.007})
    })
    // Arbuz trzyma rysunek
    plyta(
      s,
      {...r, o: place(r, 0.0, 0.07)},
      [
        [-0.03, 0.012],
        [-0.02, -0.01],
        [0, -0.018],
        [0.02, -0.01],
        [0.03, 0.012]
      ],
      0.018,
      '#e8475a',
      {brzeg: '#3f8f4a', tyl: null}
    )
    // Lista zakupów na truskawce
    const k = {...f, o: place(f, 0.05, 0)}
    pane(s, k, 0, 0, 0.1, 0.15, '#fff3b0', 0.004)
    s.drobne(() => {
      for (const [i, w] of [0.06, 0.045, 0.066, 0.05].entries()) pane(s, k, (w - 0.07) / 2, 0.028 - i * 0.024, w, 0.006, '#5b6b8a', 0.005)
      drum(s, {...k, o: place(k, 0, 0.062)}, 0.017, 0.016, 7, '#d8322a', '#f06a5a')
    })
    // Kolorowe literki: A, kółko i gwiazdka
    const kolory = ['#2f9fd0', '#f2c41c', '#4fae4a', '#e8824a'] as const
    for (const [i, kol] of kolory.entries()) {
      const g = {...f, o: place(f, 0.17 + (i % 2) * 0.085 + (i > 1 ? 0.03 : 0), i > 1 ? -0.036 : 0.036)}
      if (i % 2) drum(s, g, 0.027, 0.014, 6 - i, kol, shade(kol, 1.2))
      else s.as({gloss: 0.9}, () => gwiazdka(s, g, 0.036, i ? 4 : 5, kol, {lift: 0.008}))
    }
    // Uchwyt
    beam(s, place(f, 0.385, -0.06, 0.022), place(f, 0.385, 0.06, 0.022), 0.02, '#e4e9ee', 5)
    for (const b of [-0.055, 0.055]) beam(s, place(f, 0.385, b), place(f, 0.385, b, 0.022), 0.014, '#e4e9ee', 4)
  })
}

/** Łyżka, widelec, klucz i nakrętki przyklejone do podkowy */
function sztucce(s: Bryla, z: number): void {
  const srebro = '#dfe5ea'
  s.as({gloss: 1}, () =>
    both(side => {
      const f = frame([0, 0, side * z], [0, 0, side])
      // Łyżka
      const a = {...f, o: place(f, -0.34, 0.255)}
      belka(s, place(a, -0.16, 0.05, 0.012), place(a, 0.02, -0.008, 0.012), 0.018, 0.01, srebro, {gora: f.n})
      turned(
        s,
        {...a, o: place(a, 0.055, -0.02)},
        [
          [0.04, 0.002],
          [0.045, 0.016],
          [0.03, 0.014],
          [0, 0.007]
        ],
        9,
        ['#aeb7c2', '#f6f9fb', '#c4ccd4']
      )
      // Widelec sterczy w górę po drugiej nodze
      const b = {...f, o: place(f, 0.43, 0.3)}
      plyta(
        s,
        b,
        [
          [-0.1, -0.055],
          [0.0, -0.01],
          [0.028, -0.022],
          [0.05, 0.0],
          [0.105, 0.045],
          [0.098, 0.054],
          [0.048, 0.014],
          [0.088, 0.062],
          [0.08, 0.07],
          [0.032, 0.026],
          [0.066, 0.078],
          [0.056, 0.084],
          [0.012, 0.034],
          [-0.008, 0.008],
          [-0.108, -0.042]
        ],
        0.014,
        srebro,
        {brzeg: '#f6f9fb', tyl: null}
      )
      // Nakrętki i śrubka
      s.drobne(() => {
        for (const [u, v, r] of [
          [-0.525, 0.46, 0.026],
          [-0.505, 0.4, 0.019],
          [0.12, 0.215, 0.022]
        ] as const) {
          const g = {...f, o: place(f, u, v)}
          drum(s, g, r, 0.016, 6, '#8d97a5', '#c4ccd4')
          flat(s, g, circle(r * 0.5, 7), '#2b2d33', 0.0168)
        }
        belka(s, place(f, -0.06, 0.228, 0.01), place(f, 0.06, 0.205, 0.01), 0.016, 0.014, '#b98a3a', {gora: f.n})
        drum(s, frame(place(f, -0.062, 0.2285, 0.01), [-0.98, 0.2, 0]), 0.018, 0.012, 6, '#b98a3a', '#e0b45a')
      })
    })
  )
}

/** Pokrywka, śruby i łańcuch spinaczy na samych biegunach */
function naBiegunach(s: Bryla, kolor: string): void {
  s.as({gloss: 0.95}, () => {
    // Pokrywka od garnka
    const f = frame([0.5275, 0.888, 0.03], [0.1, 1, 0.06], [0, 0, -1])
    turned(
      s,
      f,
      [
        [0.11, 0],
        [0.112, 0.012],
        [0.07, 0.03],
        [0, 0.036]
      ],
      11,
      ['#8d97a5', '#dfe5ea', '#f2f6fa']
    )
    drum(s, {...f, o: place(f, 0, 0, 0.034)}, 0.018, 0.022, 7, '#23252b', '#4c515b')
    // Śruby stoją na baczność
    for (const [x, z, h] of [
      [-0.55, 0.09, 0.05],
      [-0.5, 0, 0.065],
      [-0.56, -0.08, 0.04]
    ] as const) {
      s.cylinder(x, 0.886, z, 0.012, h, '#aeb7c2', {sides: 5})
      s.cylinder(x, 0.886, z, 0.026, 0.014, '#8d97a5', {sides: 6, top: '#dfe5ea'})
    }
    // Spinacze trzymają się jeden drugiego
    s.drobne(() => {
      for (const e of [1, -1])
        for (let i = 0; i < 4; i++) {
          const g = frame([e * (0.612 + (i % 2) * 0.006), 0.81 - i * 0.05, -e * 0.09], i % 2 ? [0, 0, 1] : [e, 0, 0])
          const q = (a: number, b: number): Vec => place(g, a, b, 0.002)
          wire(
            s,
            [q(-0.012, -0.022), q(-0.012, 0.026), q(0.012, 0.026), q(0.012, -0.022), q(-0.012, -0.022)],
            0.006,
            i % 2 ? '#e4e9ee' : kolor
          )
        }
    })
  })
}

/** Ząb: klin o podstawie `w` na `d`, wysoki na `h`, zwężony na czubku */
function zab(s: Bryla, f: Frame, w: number, d: number, h: number, kolor: string): void {
  const at = (x: number, y: number, up: number, k: number, q: number): Vec => place(f, (x * w * k) / 2, (y * d * q) / 2, up)
  const r: readonly Punkt[] = [
    [1, 1],
    [-1, 1],
    [-1, -1],
    [1, -1]
  ]
  for (let i = 0; i < 4; i++) {
    const [a, b] = [r[i]!, r[(i + 1) % 4]!]
    s.quad(at(...a, 0, 1, 1), at(...b, 0, 1, 1), at(...b, h, 0.55, 0.25), at(...a, h, 0.55, 0.25), i % 2 ? shade(kolor, 0.85) : kolor)
  }
  s.quad(at(1, 1, h, 0.55, 0.25), at(-1, 1, h, 0.55, 0.25), at(-1, -1, h, 0.55, 0.25), at(1, -1, h, 0.55, 0.25), shade(kolor, 1.2))
}

/** Łyżka koparki z zębami, otwarta jak paszcza: kłapie w drodze, a język wystaje jej na brodę */
function paszcza(p: Part): Bryla {
  const {c} = p
  const {s, l, y} = podwozie(p, '#33363e', '#5a5f69')
  const jasny = shade(c.body, 1.2)
  const ciemny = shade(c.body, 0.78)
  const wnetrze = '#5a3a30'
  const [z, grube] = [0.24, 0.026]
  // Żuchwa: profil dna od karku do zębów, a nad nim brzeg burty
  const dno: readonly Punkt[] = [
    [-0.62, 0.42],
    [-0.61, 0.28],
    [-0.53, y + 0.012],
    [0.42, y + 0.012],
    [0.55, 0.25],
    [0.655, 0.4]
  ]
  const brzeg: readonly Punkt[] = [
    [0.655, 0.44],
    [0.3, 0.465],
    [-0.1, 0.5],
    [-0.44, 0.56],
    [-0.62, 0.56]
  ]
  s.as({gloss: 0.5}, () => {
    for (let i = 0; i < dno.length - 1; i++) {
      const [[ax, ay], [bx, by]] = [dno[i]!, dno[i + 1]!]
      s.quad([ax, ay, z], [ax, ay, -z], [bx, by, -z], [bx, by, z], i % 2 ? c.body : ciemny)
      const w = ([a, h]: Punkt, e: number): Vec => [a * 0.96, h + 0.022, e * (z - grube)]
      s.quad(w(dno[i]!, -1), w(dno[i]!, 1), w(dno[i + 1]!, 1), w(dno[i + 1]!, -1), i % 2 ? wnetrze : shade(wnetrze, 0.85))
    }
    both(side => {
      const f = frame([0, 0, side * (z - grube)], [0, 0, side])
      plyta(
        s,
        f,
        [...dno, ...brzeg].map(([a, b]): Punkt => [a * side, b]),
        grube,
        c.body,
        {brzeg: jasny, tyl: wnetrze}
      )
    })
    // Gruba listwa z zębami na wardze i ściana karku
    belka(s, [0.648, 0.43, -z - 0.006], [0.648, 0.43, z + 0.006], 0.05, 0.05, c.accent, {wierzch: shade(c.accent, 1.5)})
    s.box(-0.61, 0.4, 0, 0.03, 0.16, 2 * z - 0.01, c.body, {top: jasny})
  })
  s.as({gloss: 0.95}, () => {
    for (const q of [-0.195, -0.105, 0.105, 0.195]) {
      const f = frame([0.652, 0.438, q], [0.42, 0.9, 0], [1, 0, 0])
      zab(s, f, 0.075, 0.05, 0.12, c.roof)
      s.drobne(() => s.box(0.658, 0.42, q, 0.062, 0.04, 0.085, shade(c.accent, 1.3), {bottom: true}))
    }
    both(side => {
      for (const x of [0.5, 0.36])
        zab(s, frame([x, 0.445 + (0.5 - x) * 0.08, side * (z - grube / 2)], [0.12, 1, 0], [1, 0, 0]), 0.022, 0.065, 0.07, c.roof)
    })
  })
  jezyk(s)
  // Na burcie sztućce i talerz, bo to śniadanie
  both(side => {
    const f = frame([side * 0.02, 0.34, side * z], [0, 0, side])
    for (const k of [-0.36, 0.36]) slat(s, f, k * 1.02, 0, 0.03, 0.27 + side * k * 0.06, 0.012, ciemny)
    slat(s, {...f, o: [0, 0.222, side * z]}, -side * 0.04, 0, 0.92, 0.03, 0.01, c.accent)
    s.as({gloss: 0.8}, () => {
      const t = {...f, o: place(f, 0, 0.02)}
      drum(s, t, 0.072, 0.008, 12, '#c4ccd4', '#f4f6f8')
      s.drobne(() => {
        drum(s, t, 0.046, 0.0095, 10, '#c4ccd4', '#dfe5ea')
        s.ico(t.o[0], t.o[1], t.o[2] + side * 0.004, 0.022, ['#a14f36', '#b9634a'], {squash: 0.9})
      })
      plyta(
        s,
        {...t, o: place(t, 0.125, 0)},
        [
          [-0.012, -0.08],
          [0.01, -0.08],
          [0.01, 0.0],
          [0.02, 0.03],
          [0.016, 0.078],
          [-0.01, 0.085]
        ],
        0.01,
        '#dfe5ea',
        {tyl: null}
      )
      const w = {...t, o: place(t, -0.125, 0)}
      pane(s, w, 0, -0.045, 0.018, 0.075, '#dfe5ea', 0.009)
      pane(s, w, 0, 0.0, 0.056, 0.022, '#dfe5ea', 0.009)
      for (const k of [-0.021, 0, 0.021]) pane(s, w, k, 0.045, 0.013, 0.075, '#dfe5ea', 0.009)
    })
    s.drobne(() => nity(s, frame([0, 0.45, side * z], [0, 0, side]), [side * -0.34, 0.06], [side * 0.55, -0.02], 8, 0.01, c.roof))
  })
  // Siłowniki podnoszą górną szczękę
  s.as({gloss: 0.7}, () =>
    both(side => {
      s.box(-l + 0.03, y, side * 0.13, 0.05, 0.05, 0.05, c.accent)
      beam(s, [-l + 0.03, y + 0.03, side * 0.13], [-l + 0.05, 0.5, side * 0.13], 0.046, c.accent, 6)
      beam(s, [-l + 0.05, 0.5, side * 0.13], [-l + 0.085, 0.74, side * 0.13], 0.024, '#e8edf2', 5)
    })
  )
  gornaSzczeka(s, c.body, c.accent, c.roof, z)
  return s
}

/** Język wywieszony między zębami */
function jezyk(s: Bryla): void {
  const linia = [
    [0.5, 0.4, 0.07],
    [0.6, 0.47, 0.078],
    [0.675, 0.465, 0.08],
    [0.7, 0.4, 0.08],
    [0.7, 0.33, 0.07],
    [0.695, 0.285, 0.035]
  ] as const
  s.as({gloss: 0.7}, () => {
    for (let i = 0; i < linia.length - 1; i++) {
      const [[ax, ay, aw], [bx, by, bw]] = [linia[i]!, linia[i + 1]!]
      for (const e of [1, -1]) {
        // Rowek pośrodku: dwie połówki schodzą się trochę niżej
        const q: Vec[] = [
          [ax - 0.006, ay - 0.008, 0],
          [ax, ay, e * aw],
          [bx, by, e * bw],
          [bx - 0.006, by - 0.008, 0]
        ]
        const [a, b, d, g] = e > 0 ? q : q.toReversed()
        s.quad(a!, b!, d!, g!, i % 2 ? '#e8576a' : '#ee6a7a').quad(g!, d!, b!, a!, '#c4384c')
      }
    }
  })
}

function gornaSzczeka(s: Bryla, kolor: string, ciemny: string, stal: string, z: number): void {
  const [ox, oy] = [-0.55, 0.57]
  const jasny = shade(kolor, 1.2)
  const grzbiet: readonly Punkt[] = [
    [-0.655, 0.58],
    [-0.665, 0.7],
    [-0.615, 0.82],
    [-0.5, 0.905],
    [-0.33, 0.935],
    [-0.13, 0.9]
  ]
  const podniebienie: readonly Punkt[] = [
    [-0.115, 0.855],
    [-0.45, 0.6],
    [-0.5, 0.545]
  ]
  s.ruch('wahacz', ox, oy, 0.055, () => {
    s.as({gloss: 0.5}, () => {
      for (let i = 0; i < grzbiet.length - 1; i++) {
        const [[ax, ay], [bx, by]] = [grzbiet[i]!, grzbiet[i + 1]!]
        s.quad([ax, ay, -z], [ax, ay, z], [bx, by, z], [bx, by, -z], i % 2 ? jasny : shade(kolor, 1.08))
      }
      both(side => {
        const f = frame([0, 0, side * (z - 0.026)], [0, 0, side])
        plyta(
          s,
          f,
          [...grzbiet, ...podniebienie].map(([a, b]): Punkt => [a * side, b]),
          0.028,
          kolor,
          {brzeg: jasny, tyl: '#8f2a36'}
        )
      })
      // Czerwone podniebienie
      const [a, b] = [podniebienie[0]!, podniebienie[1]!]
      s.quad(
        [b[0], b[1] + 0.05, -z + 0.02],
        [a[0], a[1] + 0.02, -z + 0.02],
        [a[0], a[1] + 0.02, z - 0.02],
        [b[0], b[1] + 0.05, z - 0.02],
        '#b5384a'
      )
      belka(s, [-0.122, 0.878, -z - 0.006], [-0.122, 0.878, z + 0.006], 0.045, 0.055, ciemny, {wierzch: shade(ciemny, 1.5)})
      // Żebra na grzbiecie
      for (const q of [-0.12, 0, 0.12])
        for (const i of [2, 3])
          belka(s, [grzbiet[i]![0], grzbiet[i]![1] + 0.008, q], [grzbiet[i + 1]![0], grzbiet[i + 1]![1] + 0.008, q], 0.03, 0.018, ciemny)
    })
    s.as({gloss: 0.95}, () => {
      for (const q of [-0.195, -0.1, 0, 0.1, 0.195]) zab(s, frame([-0.118, 0.862, q], [0.35, -0.94, 0], [1, 0, 0]), 0.07, 0.045, 0.1, stal)
    })
    both(side => {
      oko(s, frame([-0.36, 0.79, side * (z + 0.001)], [0.12, 0.06, side]), 0.068, [side * 0.35, -0.35])
      belka(s, [-0.45, 0.872, side * (z + 0.014)], [-0.265, 0.84, side * (z + 0.014)], 0.03, 0.034, ciemny)
      const f = frame([ox, oy + 0.01, side * z], [0, 0, side])
      drum(s, f, 0.058, 0.02, 10, ciemny, shade(ciemny, 1.6))
      s.drobne(() => drum(s, {...f, o: place(f, 0, 0, 0.02)}, 0.026, 0.01, 6, stal, shade(stal, 1.15)))
    })
  })
}
export const RUDA: Projekty = {
  'towarowy-sztygar': {model: sztygar, loze: [{x: 0.03, half: 0.375, z: 0.204, dno: 0.3, brzeg: 0.6, gora: 0.68, skos: 0.13, dolem: 0.55}]},
  'towarowy-magnes': {model: magnes, loze: [{x: 0, half: 0.445, z: 0.2, dno: 0.335, brzeg: 0.57, gora: 0.7, skos: 0.18}]},
  'towarowy-paszcza': {model: paszcza, loze: [{x: 0, half: 0.53, z: 0.207, dno: 0.22, brzeg: 0.49, gora: 0.7, skos: 0.09, czub: 0.12}]}
}
