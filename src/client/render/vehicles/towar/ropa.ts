import {CatmullRomCurve3, Color, Vector3} from 'three'
import {shade, type Vec} from '../../kit.ts'
import type {Bryla} from '../bryla.ts'
import {BARWY, type Loze, type Sztuka, sztuki} from '../ladunki.ts'
import type {Part} from '../livery.ts'
import {beam, both, circle, drum, flat, type Frame, frame, place, RED, slat, STEEL, turned, wire} from '../parts.ts'
import {WAHACZ} from '../wahacz.ts'
import {gwiazdka, lina, listek, obrecz, oko, owal, plyta, podwozie, sylwetka, waz} from './czesci.ts'
import type {Projekty} from './projekt.ts'

/** Lżejsza beczka niż w wagonach mieszanych, bo tutaj stoi ich po kilkadziesiąt */
export const beczka = (goods: 'ropa' | 'paliwo', pas: string): Sztuka => ({
  w: 0.145,
  h: 0.161,
  d: 0.145,
  draw: (s, x, y, z, i) => {
    const c = BARWY[goods][i % 3]!
    const [r, h] = [0.066, 0.158]
    s.as({gloss: 0.6}, () => s.cylinder(x, y, z, r, h, c, {sides: 8, top: shade(c, 1.4)}))
    s.drobne(() => {
      const q = r * 1.035
      owal(
        s,
        [
          [q, q, y + 0.058],
          [q, q, y + 0.1]
        ],
        pas,
        {x, z, n: 8}
      )
      flat(s, frame([x, y + h, z], [0, 1, 0], [0, 0, -1]), circle(r * 0.26, 5, r * 0.45, (i % 2 ? 1 : -1) * r * 0.25), pas, 0.002)
    })
  }
})

// --- Kałamarz Poety ---

/** Ośmiokątny kałamarz: promienie narożników, grube dno, koniec prostej ścianki, czyli pełny stan, i wierzch brzegu */
const KALAMARZ = {x: -0.235, rx: 0.355, rz: 0.262, dno: 0.055, stan: 0.295, szyja: 0.365, gora: 0.47} as const
const OSMIOKAT = {x: KALAMARZ.x, n: 8, obrot: Math.PI / 8} as const
const rozbielony = (kolor: string, k: number): string => `#${new Color(kolor).lerp(new Color('#ffffff'), k).getHexString()}`
/** Narożnik `i` na wysokości `h` nad pokładem; `q` zwęża */
const naroznik = (i: number, q: number, h: number, y: number): Vec => {
  const a = ((i + 0.5) / 8) * Math.PI * 2
  return [KALAMARZ.x + Math.cos(a) * KALAMARZ.rx * q, y + h, -Math.sin(a) * KALAMARZ.rz * q]
}

/** Kałamarz na biurku poety, a przed nim gęsie pióro, które wciąż pisze to samo zdanie */
function kalamarz(p: Part): Bryla {
  const {c} = p
  const {s, l, y} = podwozie(p, '#5d3623', '#9a5f3a')
  const {x, rx, rz, dno, stan, szyja, gora} = KALAMARZ
  const zloto = c.accent
  const szklo = rozbielony(c.body, 0.4)
  const jasne = rozbielony(c.body, 0.8)
  // Biurko: blat ze złotą krawędzią i szuflady na burtach
  s.as({gloss: 0.5}, () => {
    s.box(0, y - 0.008, 0, 2 * l + 0.012, 0.014, 0.492, '#7d4a2c', {top: '#a5683f', bottom: true})
    both(side => {
      const f = frame([0, y - 0.025, side * 0.236], [0, 0, side])
      for (const a of [-0.39, 0, 0.39]) {
        slat(s, f, a, -0.003, 0.35, 0.03, 0.008, '#8a5232')
        s.drobne(() => drum(s, {...f, o: place(f, a, -0.002, 0.008)}, 0.011, 0.012, 6, zloto, shade(zloto, 1.3)))
      }
    })
  })
  // Szkło widać tylko z tyłu, od środka; z przodu zostają krawędzie i błyski
  s.as({gloss: 0.95}, () => {
    const pierscienie = [
      [1, dno],
      [1, stan],
      [0.76, szyja],
      [0.76, gora - 0.05]
    ] as const
    for (let k = 0; k < pierscienie.length - 1; k++)
      for (let i = 0; i < 8; i++) {
        const [[q0, h0], [q1, h1]] = [pierscienie[k]!, pierscienie[k + 1]!]
        const barwa = shade(szklo, [0.92, 1.05, 0.98][k]! * (i % 2 ? 1 : 0.9))
        s.quad(naroznik(i + 1, q0, h0, y), naroznik(i, q0, h0, y), naroznik(i, q1, h1, y), naroznik(i + 1, q1, h1, y), barwa)
      }
    for (let i = 0; i < 8; i++) {
      beam(s, naroznik(i, 1, dno, y), naroznik(i, 1, stan, y), 0.013, jasne, 4)
      beam(s, naroznik(i, 1, stan, y), naroznik(i, 0.77, szyja, y), 0.011, jasne)
      beam(s, naroznik(i, 1, stan, y), naroznik(i + 1, 1, stan, y), 0.009, jasne)
    }
    // Grube dno i jeszcze grubszy brzeg
    owal(
      s,
      [
        [rx * 1.03, rz * 1.03, y + 0.006],
        [rx * 1.06, rz * 1.06, y + 0.018],
        [rx * 1.06, rz * 1.06, y + 0.042],
        [rx, rz, y + dno + 0.004],
        [0, 0, y + dno + 0.004]
      ],
      [shade(szklo, 0.7), shade(szklo, 1.05), jasne, shade(szklo, 0.62)],
      OSMIOKAT
    )
    const brzeg = (q: number, h: number): readonly [number, number, number] => [rx * q, rz * q, y + h]
    owal(
      s,
      [
        brzeg(0.66, gora - 0.045),
        brzeg(0.78, gora - 0.055),
        brzeg(0.89, gora - 0.04),
        brzeg(0.91, gora - 0.012),
        brzeg(0.84, gora),
        brzeg(0.72, gora - 0.004),
        brzeg(0.66, gora - 0.045)
      ],
      [shade(szklo, 0.7), shade(szklo, 0.85), szklo, jasne, '#f4fbff', szklo],
      OSMIOKAT
    )
    both(side => {
      const f = frame([x, y, side * rz * Math.cos(Math.PI / 8)], [0, 0, side])
      for (const [a, w, h, d] of [
        [-0.085, 0.026, 0.175, 0.17],
        [-0.05, 0.01, 0.19, 0.13],
        [0.1, 0.014, 0.15, 0.1]
      ] as const)
        flat(
          s,
          f,
          [
            [a - w / 2 - 0.012, h - d / 2],
            [a + w / 2 - 0.012, h - d / 2],
            [a + w / 2 + 0.012, h + d / 2],
            [a - w / 2 + 0.012, h + d / 2]
          ],
          '#ffffff',
          0.004
        )
    })
  })
  s.as({gloss: 0.85}, () => {
    obrecz(s, [rx * 0.765, rz * 0.765, y + szyja + 0.002], 0.034, 0.012, zloto, OSMIOKAT)
    // Zawieszka z kroplą na łańcuszku
    both(side => {
      const [h, z] = [y + 0.235, side * (rz * Math.cos(Math.PI / 8) + 0.009)]
      const f = frame([x + 0.02, h, z], [0, 0, side])
      for (const e of [1, -1])
        s.drobne(() =>
          lina(s, [x + 0.02 + e * 0.08, y + szyja + 0.01, side * 0.2], [x + 0.02 + e * 0.045, h + 0.028, z], 0.004, 0.007, zloto, 3)
        )
      plyta(
        s,
        f,
        [
          [-0.06, -0.03],
          [0.06, -0.03],
          [0.06, 0.03],
          [-0.06, 0.03]
        ],
        0.008,
        shade(zloto, 1.15),
        {brzeg: shade(zloto, 0.75), tyl: null}
      )
      s.drobne(() => kropla(s, f, 0.03, c.roof, 0.0095))
    })
  })
  pioro(s, y, zloto, c)
  kartka(s, y, c.roof)
  // Nieudane początki zdania
  for (const [a, b, r, i] of [
    [0.075, -0.19, 0.04, 1],
    [0.545, 0.205, 0.032, 4],
    [-0.545, 0.205, 0.034, 6]
  ] as const)
    s.ico(a, y + r * 0.8, b, r, ['#fbf6e6', '#e6dcc2', '#f3ecd6'], {seed: i, jag: 0.28, flat: 0.8})
  return s
}

/** Kropla czubkiem do góry na powierzchni `f`; `h` to jej wysokość */
export const kropla = (s: Bryla, f: Frame, h: number, kolor: string, lift: number): void =>
  flat(s, f, [...circle(h * 0.36, 8, 0, -h * 0.14, -Math.PI * 1.25).slice(0, 7), [0, h * 0.5] as const], kolor, lift)

/** Gęsie pióro w złotym uchwycie: stalówka stoi na kartce, a chorągiewka zwiesza się do przodu */
function pioro(s: Bryla, y: number, zloto: string, c: Part['c']): void {
  const [hx, hh] = [0.172, y + 0.385]
  const os = new CatmullRomCurve3(
    [
      [0.128, y + 0.165],
      [hx, hh],
      [0.205, 0.68],
      [0.27, 0.795],
      [0.365, 0.875],
      [0.47, 0.905],
      [0.56, 0.885],
      [0.626, 0.82]
    ].map(([a, b]) => new Vector3(a, b, 0))
  ).getSpacedPoints(18)
  const at = (i: number): Vec => os[i]!.toArray() as Vec
  s.as({gloss: 0.7}, () => {
    // Ramię uchwytu wychodzi ze złotej obręczy
    beam(s, [KALAMARZ.x + KALAMARZ.rx * 0.7, hh, 0], [hx - 0.03, hh, 0], 0.024, zloto, 5)
    const k = frame([hx, hh - 0.016, 0], [0.12, 1, 0], [1, 0, 0])
    turned(
      s,
      k,
      [
        [0.026, 0],
        [0.038, 0.006],
        [0.038, 0.026],
        [0.026, 0.032]
      ],
      8,
      [shade(zloto, 0.8), zloto, shade(zloto, 1.3)]
    )
  })
  s.as({gloss: 0.4}, () =>
    s.tube(
      os.map(v => v.toArray() as Vec),
      0.02,
      '#f3e6bd',
      {sides: 6, r2: 0.006}
    )
  )
  // Chorągiewka: promienie układają się ku czubkowi, a parę jest wyszarpanych
  s.as({sway: 0.02, gloss: 0.1}, () => {
    const [od, ile] = [6, 12]
    both(side => {
      const punkt = (i: number, q: number, w: number): Vec => {
        const [a, b] = [os[Math.max(0, i - 1)]!, os[Math.min(18, i + 1)]!]
        const [dx, dy] = [b.x - a.x, b.y - a.y]
        const d = Math.hypot(dx, dy)
        const [tx, ty] = [dx / d, dy / d]
        const o = at(i)
        return [o[0] + tx * q + ty * w * 0.06, o[1] + ty * q - tx * w * 0.06, side * w * 0.98]
      }
      for (let j = 0; j < ile; j++) {
        const i = od + j
        const w = (k: number): number => 0.13 * Math.sin(Math.PI * Math.min(1, 0.14 + (k / ile) * 0.8)) ** 0.65
        const urwany = (j + (side > 0 ? 0 : 2)) % 5 === 3 ? 0.72 : 1
        const barwa = j > ile - 4 ? rozbielony(c.body, [0.6, 0.35, 0.15][j - ile + 3]!) : j % 2 ? '#ffffff' : '#ece8dc'
        const rog = [punkt(i, 0, 0), punkt(i, 0.045, w(j) * urwany), punkt(i + 1, 0.055, w(j + 1) * urwany), punkt(i + 1, 0, 0)]
        listek(s, side > 0 ? rog : rog.reverse(), barwa, shade(barwa, 0.86))
      }
    })
  })
  // Stalówka jest czarna od atramentu
  const f = frame([0.128, y + 0.175, 0], [-0.13, -1, 0], [1, 0, 0])
  s.as({gloss: 0.95}, () => {
    turned(
      s,
      f,
      [
        [0.021, -0.01],
        [0.026, 0],
        [0.036, 0.055],
        [0.022, 0.11],
        [0.003, 0.17]
      ],
      7,
      [zloto, c.roof, shade(c.roof, 1.5), c.roof]
    )
    s.drobne(() => both(side => beam(s, [0.122, y + 0.115, side * 0.0345], [0.11, y + 0.03, side * 0.011], 0.005, shade(c.roof, 3))))
  })
}

/** Zwój papieru, a na nim jedno zdanie, które zawraca na końcu każdej linijki i dalej nie ma kropki */
function kartka(s: Bryla, y: number, atrament: string): void {
  const [x0, x1, z, h] = [0.085, 0.5, 0.168, y + 0.01]
  const papier = '#fbf4de'
  s.box((x0 + x1) / 2, y + 0.005, 0, x1 - x0, 0.005, 2 * z, '#d9cda8', {top: papier})
  s.barrel(x1 + 0.018, y + 0.042, 0, 0.036, 2 * z + 0.006, papier, {along: 'z', sides: 9, cap: '#d9cda8'})
  s.drobne(() =>
    both(side => drum(s, frame([x1 + 0.018, y + 0.042, side * (z + 0.003)], [0, 0, side]), 0.02, 0.003, 7, '#b9a878', '#f4eacb'))
  )
  const f = frame([0, h, 0], [0, 1, 0], [0, 0, -1])
  const zdanie: [number, number][] = []
  const [linijki, petli] = [5, 9]
  const krok = (x1 - x0 - 0.09) / petli
  for (let k = 0; k < linijki; k++) {
    const b = z - 0.036 - (k * (2 * z - 0.07)) / (linijki - 1)
    for (let i = 0; i < petli * 4; i++) {
      // Petelka to cztery punkty dookoła środka, który jedzie dalej; co któraś litera jest wyższa
      const t = (k % 2 ? petli * 4 - i : i) * (krok / 4)
      const wys = (i >> 2) % 4 === 2 ? 0.024 : 0.013
      zdanie.push([x0 + 0.045 + t + [0, 0.015, 0, -0.015][i % 4]!, b + [-0.011, 0, wys, 0][i % 4]!])
    }
  }
  s.drobne(() => {
    for (let i = 1; i < zdanie.length; i++) {
      const [[a, b], [c, d]] = [zdanie[i - 1]!, zdanie[i]!]
      const q = 0.0028 / (Math.hypot(c - a, d - b) || 1)
      const [nx, ny] = [-(d - b) * q, (c - a) * q]
      flat(
        s,
        f,
        [
          [a - nx, b - ny],
          [c - nx, d - ny],
          [c + nx, d + ny],
          [a + nx, b + ny]
        ],
        atrament,
        0.001
      )
    }
  })
  // Kleksy na papierze i na blacie
  s.as({gloss: 1}, () => {
    const g = frame([0, y + 0.0105, 0], [0, 1, 0], [0, 0, -1])
    gwiazdka(s, {...g, o: place(g, 0.16, -0.165)}, 0.088, 9, atrament, {wglebienie: 0.66, lift: 0.003, obrot: 0.4})
    gwiazdka(s, {...g, o: place(g, 0.44, 0.19)}, 0.05, 7, atrament, {wglebienie: 0.66, lift: 0.003, obrot: 0.1})
    flat(s, g, circle(0.03, 7, 0.115, 0), atrament, 0.002)
    s.drobne(() => {
      for (const [a, b, r] of [
        [0.265, -0.195, 0.014],
        [0.065, -0.205, 0.016],
        [0.29, -0.155, 0.009],
        [0.52, 0.2, 0.012],
        [0.37, 0.212, 0.01]
      ] as const)
        flat(s, g, circle(r, 6, a, b), atrament, 0.003)
      flat(s, g, circle(0.016, 5, 0.135, -0.145), shade(atrament, 2.4), 0.004)
    })
  })
}

/** Ropa w kałamarzu: czarny słup za szkłem, a na wierzchu tafla z tęczową plamą */
function atrament(s: Bryla): void {
  const y = 0.185
  const {x, rx, rz, dno, stan} = KALAMARZ
  const m = BARWY.ropa.map(k => shade(k, 0.72))
  const [a, b] = [rx * 0.965, rz * 0.965]
  const pelny = stan - 0.004
  s.as({gloss: 1}, () => {
    s.ruch('slupek', 0, y + dno, 0, () =>
      owal(
        s,
        [0, 0.2, 0.55, 1].map(k => [a, b, y + dno + 0.005 + (pelny - dno - 0.005) * k] as const),
        [m[2]!, m[0]!, m[2]!],
        OSMIOKAT
      )
    )
    s.ruch('poziom', pelny - dno - 0.008, 1, 1, () => {
      owal(
        s,
        [
          [a, b, y + pelny],
          [a * 0.8, b * 0.8, y + pelny + 0.006],
          [a * 0.4, b * 0.4, y + pelny + 0.009],
          [0, 0, y + pelny + 0.01]
        ],
        [m[0]!, m[2]!, shade(m[0]!, 1.3)],
        {...OSMIOKAT, n: 16}
      )
      const f = frame([x, y + pelny + 0.011, 0], [0, 1, 0], [0, 0, -1])
      for (const [k, [u, v, r, kolor]] of (
        [
          [-0.07, 0.03, 0.085, '#4f4a9c'],
          [-0.062, 0.034, 0.06, '#2f8a8f'],
          [-0.055, 0.037, 0.034, m[0]!],
          [0.13, -0.05, 0.05, '#4f4a9c'],
          [0.135, -0.048, 0.028, m[0]!]
        ] as const
      ).entries())
        flat(
          s,
          f,
          circle(1, 9).map(([q, w], i) => [u + q * r * (i % 3 ? 1.25 : 0.95), v + w * r * (i % 2 ? 0.62 : 0.5)] as const),
          kolor,
          0.001 + k * 0.0006
        )
    })
    // Pod korek: ostatnie krople idą już przez brzeg
    for (const [i, e] of [0, 3, 4, 7].entries())
      s.ruch('sztuka', 0, 0, 0.9 + i * 0.03, () => {
        const q = naroznik(e, 0.89, KALAMARZ.gora - 0.008, y)
        const g = naroznik(e, 0.915, KALAMARZ.gora - 0.02, y)
        s.tube([naroznik(e, 0.7, KALAMARZ.gora - 0.02, y), q, g, [g[0], g[1] - 0.05 - (i % 2) * 0.03, g[2]]], 0.014, m[2]!, {
          sides: 5,
          r2: 0.008
        })
        s.ico(g[0], g[1] - 0.055 - (i % 2) * 0.03, g[2], 0.0165, m[0]!)
      })
  })
}

// --- Kiwon na Tak ---

/** Oś wahacza kiwona, odległość do zaczepu z tyłu i do wodzy z przodu */
const KIWON = {x: 0.235, y: 0.625, tyl: 0.255, przod: 0.43} as const
/** Korba ma taki promień, żeby korbowód nie musiał się rozciągać */
const KORBA = {r: KIWON.tyl * Math.sin(WAHACZ.swing), y: 0.345} as const
const ZAGRODA: Loze = {x: -0.437, half: 0.285, z: 0.216, dno: 0.192, gora: 0.5}

/** Pompa z głową konia, która na wszystko kiwa, że tak, a obok zagroda z czarnymi beczkami */
function kiwon(p: Part): Bryla {
  const {c} = p
  const {s, l, y} = podwozie(p, '#4f6338', '#7ca04a')
  const {x, y: oy, tyl, przod} = KIWON
  const stal = c.accent
  zagroda(s, y, l, c)
  // Kozioł pod belką, z drabinką
  s.as({gloss: 0.5}, () => {
    both(side => {
      for (const e of [1, -1]) beam(s, [x + e * 0.12, y, side * 0.155], [x + e * 0.012, oy - 0.01, side * 0.055], 0.034, stal, 4)
      for (const k of [0.34, 0.68]) {
        const [a, h, z] = [0.12 * (1 - k) + 0.012 * k, y + (oy - y) * k, side * (0.155 - 0.1 * k)]
        beam(s, [x - a, h, z], [x + a, h, z], 0.02, shade(stal, 1.2), 4)
      }
      s.drobne(() => {
        for (const k of [0.17, 0.51]) {
          const [a, h, z] = [0.12 * (1 - k) + 0.012 * k, y + (oy - y) * k, side * (0.155 - 0.1 * k)]
          beam(s, [x - a, h, z], [x + a, h, z], 0.011, '#e9edf2')
        }
      })
    })
    s.barrel(x, oy - 0.004, 0, 0.032, 0.15, shade(stal, 0.75), {along: 'z', sides: 8, cap: STEEL})
  })
  naped(s, y, x - tyl - KORBA.r, c)
  // Belka i głowa są jednym kawałkiem, tak jak w prawdziwym kiwonie
  s.ruch('wahacz', x, oy, -WAHACZ.swing, () => {
    s.as({gloss: 0.5}, () => {
      const [a, b] = [x - tyl - 0.03, 0.49]
      s.box((a + b) / 2, oy - 0.016, 0, b - a, 0.05, 0.05, c.body, {bottom: true})
      for (const h of [oy - 0.026, oy + 0.03])
        s.box((a + b) / 2, h, 0, b - a, 0.012, 0.085, shade(c.body, 0.86), {top: shade(c.body, 1.2), bottom: true})
      s.barrel(x - tyl, oy, 0, 0.018, 0.29, STEEL, {along: 'z', sides: 6})
      s.box(x - tyl - 0.02, oy - 0.03, 0, 0.05, 0.075, 0.11, c.roof, {top: shade(c.roof, 1.5), bottom: true})
    })
    konskaGlowa(s, c)
  })
  // Wodze, czyli cięgło: ciągną drążek z odwiertu
  const wx = x + przod
  s.ruch('korbowod', -przod, 0, 1, () => {
    s.as({gloss: 0.7}, () => {
      both(side => beam(s, [wx, 0.72, side * 0.058], [wx, 0.475, side * 0.045], 0.011, '#3a3d45', 4))
      s.box(wx, 0.46, 0, 0.036, 0.026, 0.13, c.roof, {top: shade(c.roof, 1.5), bottom: true})
      beam(s, [wx, 0.46, 0], [wx, 0.28, 0], 0.018, '#eef2f6', 6)
    })
  })
  odwiert(s, wx, y, c)
  return s
}

const z0 = (a: number, b: number): Vec => [a, b, 0]
/** Głowa z grzywą na końcu belki: uprzejma, uśmiechnięta i w kantarze */
function konskaGlowa(s: Bryla, c: Part['c']): void {
  const [masc, jasna, grzywa] = [c.body, shade(c.body, 1.35), c.accent]
  s.as({gloss: 0.3}, () => {
    waz(
      s,
      [
        [z0(0.452, 0.6), 0.046, 0.05],
        [z0(0.482, 0.655), 0.055, 0.088],
        [z0(0.508, 0.735), 0.052, 0.078],
        [z0(0.53, 0.815), 0.05, 0.064],
        [z0(0.54, 0.86), 0.04, 0.04]
      ],
      [shade(masc, 0.92), masc, shade(masc, 1.06), masc],
      8,
      Math.PI / 8
    )
    waz(
      s,
      [
        [z0(0.49, 0.852), 0.035, 0.036],
        [z0(0.53, 0.848), 0.06, 0.06],
        [z0(0.582, 0.818), 0.064, 0.066],
        [z0(0.632, 0.768), 0.05, 0.051],
        [z0(0.672, 0.727), 0.046, 0.043],
        [z0(0.708, 0.692), 0.054, 0.047],
        [z0(0.732, 0.668), 0.034, 0.027]
      ],
      [masc, shade(masc, 1.08), masc, shade(masc, 1.05), jasna, jasna],
      8,
      Math.PI / 8
    )
    both(side =>
      waz(
        s,
        [
          [[0.522, 0.883, side * 0.036], 0.016, 0.02],
          [[0.526, 0.923, side * 0.036], 0.017, 0.016],
          [[0.538, 0.959, side * 0.036], 0.003, 0.003]
        ],
        [masc, shade(masc, 1.15)],
        5
      )
    )
  })
  // Grzywa
  s.as({gloss: 0.1}, () => {
    sylwetka(
      s,
      [
        [0.548, 0.902],
        [0.512, 0.936],
        [0.488, 0.912],
        [0.452, 0.918],
        [0.452, 0.872],
        [0.41, 0.862],
        [0.424, 0.812],
        [0.38, 0.788],
        [0.406, 0.735],
        [0.37, 0.69],
        [0.43, 0.645],
        [0.47, 0.72],
        [0.49, 0.84]
      ],
      0.021,
      grzywa,
      shade(grzywa, 1.3)
    )
    s.drobne(() => {
      for (const [a, b, d, e] of [
        [0.545, 0.9, 0, 0.055],
        [0.535, 0.898, 0.02, 0.04],
        [0.535, 0.898, -0.02, 0.04]
      ] as const)
        waz(
          s,
          [
            [[a - 0.01, b + 0.008, d], 0.016, 0.014],
            [[a + e * 0.7, b - 0.006, d * 1.5], 0.017, 0.013],
            [[a + e * 1.25, b - e * 0.95, d * 1.8], 0.003, 0.003]
          ],
          [grzywa, shade(grzywa, 1.25)],
          5
        )
    })
  })
  both(side => {
    oko(s, frame([0.588, 0.838, side * 0.05], [0.42, 0.34, side]), 0.028, [side * 0.5, -0.5])
    s.drobne(() => {
      // Brew uniesiona z uprzejmości, rumieniec, nozdrza i uśmiech
      wire(
        s,
        [
          [0.562, 0.876, side * 0.052],
          [0.585, 0.884, side * 0.056],
          [0.61, 0.868, side * 0.054]
        ],
        0.008,
        shade(masc, 0.55)
      )
      drum(s, frame([0.628, 0.768, side * 0.047], [0.1, 0, side]), 0.02, 0.004, 6, '#f08a6a')
      drum(s, frame([0.722, 0.7, side * 0.03], [0.75, 0.45, side * 0.7]), 0.0095, 0.004, 5, shade(masc, 0.4))
      wire(
        s,
        [
          [0.736, 0.664, side * 0.016],
          [0.712, 0.662, side * 0.05],
          [0.676, 0.674, side * 0.05],
          [0.654, 0.7, side * 0.05]
        ],
        0.009,
        shade(masc, 0.4)
      )
    })
  })
  // Kantar: pasek na pysku, kółka i pasek do ucha
  s.as({gloss: 0.5}, () => {
    const pasek = c.roof
    const f = frame([0.665, 0.734, 0], [0.7, -0.71, 0], [0.71, 0.7, 0])
    const pas = circle(1, 8, 0, 0, Math.PI / 8)
    for (let i = 0; i < 8; i++) {
      const [[a, b], [d, e]] = [pas[i]!, pas[(i + 1) % 8]!]
      const q = (u: number, v: number, up: number): Vec => place(f, u * 0.053, v * 0.05, up)
      s.quad(q(a, b, -0.011), q(d, e, -0.011), q(d, e, 0.011), q(a, b, 0.011), i % 2 ? pasek : shade(pasek, 1.4))
    }
    both(side => {
      s.drobne(() => drum(s, frame([0.665, 0.726, side * 0.05], [0, 0, side]), 0.017, 0.01, 6, '#c9d0d8', '#f4f6f9'))
      s.drobne(() =>
        wire(
          s,
          [
            [0.655, 0.738, side * 0.054],
            [0.575, 0.79, side * 0.066],
            [0.53, 0.875, side * 0.056]
          ],
          0.011,
          pasek,
          4
        )
      )
    })
  })
}

/** Przekładnia z silnikiem i dwie korby z przeciwwagami, które naprawdę ruszają belką */
function naped(s: Bryla, y: number, kx: number, c: Part['c']): void {
  const ky = KORBA.y
  const [cz, hz] = [0.105, 0.135]
  s.as({gloss: 0.5}, () => {
    s.bevel(kx, y, 0, 0.13, ky - y + 0.05, 0.15, c.accent, {r: 0.016, top: shade(c.accent, 1.25), edge: shade(c.accent, 1.35)})
    s.drobne(() => {
      s.barrel(kx + 0.145, y + 0.055, 0, 0.046, 0.13, shade(c.roof, 1.5), {along: 'z', sides: 8, cap: '#8d97a5'})
    })
    s.barrel(kx, ky, 0, 0.022, 2 * cz, STEEL, {along: 'z', sides: 7})
    s.ruch('korba', kx, ky, 1, () =>
      both(side => {
        const f = frame([kx, ky, side * (cz - 0.014)], [0, 0, side])
        // Przeciwwaga leży naprzeciw czopa
        const luk = Array.from({length: 7}, (_, i): [number, number] => {
          const a = Math.PI * (0.62 + (i / 6) * 0.76)
          return [side * Math.cos(a) * 0.092, Math.sin(a) * 0.092]
        })
        plyta(s, f, [[side * 0.06, 0.022], ...luk, [side * 0.06, -0.022]], 0.026, c.roof, {brzeg: shade(c.body, 1.1)})
        drum(s, {...f, o: place(f, side * KORBA.r, 0, 0.026)}, 0.014, 0.02, 5, STEEL, '#eef2f6')
      })
    )
    // Korbowody
    s.ruch(
      'korbowod',
      KIWON.tyl,
      KORBA.r,
      (_, h) => Math.max(0, Math.min(1, (h - ky) / (KIWON.y - ky))),
      () =>
        both(side => {
          const a = kx + KORBA.r
          beam(s, [a, ky, side * hz], [a, KIWON.y, side * hz], 0.024, c.body, 4)
          s.drobne(() => drum(s, frame([a, ky, side * hz], [0, 0, side]), 0.021, 0.015, 6, shade(c.body, 0.8), STEEL))
        })
    )
  })
}

/** Głowica odwiertu z czerwonymi kołami zaworów */
function odwiert(s: Bryla, x: number, y: number, c: Part['c']): void {
  s.as({gloss: 0.55}, () => {
    s.lathe(
      x,
      y,
      0,
      [
        [0.064, 0],
        [0.064, 0.022],
        [0.036, 0.026],
        [0.036, 0.075],
        [0.052, 0.079],
        [0.052, 0.1],
        [0.03, 0.104],
        [0.026, 0.165],
        [0.012, 0.172]
      ],
      [c.accent, shade(c.accent, 1.3), c.accent, c.accent, shade(c.accent, 1.15), shade(c.accent, 1.35), c.accent, STEEL],
      8
    )
    s.barrel(x, y + 0.052, 0, 0.02, 0.24, shade(c.accent, 0.85), {along: 'z', sides: 7})
    both(side => {
      // Koło zaworu
      const f = frame([x, y + 0.052, side * 0.12], [0, 0, side])
      s.drobne(() => {
        for (let i = 0; i < 6; i++) {
          const [a, b] = [(i / 6) * Math.PI * 2, ((i + 1) / 6) * Math.PI * 2]
          beam(
            s,
            place(f, Math.cos(a) * 0.04, Math.sin(a) * 0.04, 0.008),
            place(f, Math.cos(b) * 0.04, Math.sin(b) * 0.04, 0.008),
            0.013,
            RED
          )
        }
        for (const a of [0.3, 0.3 + Math.PI / 2])
          beam(
            s,
            place(f, Math.cos(a) * 0.04, Math.sin(a) * 0.04, 0.008),
            place(f, -Math.cos(a) * 0.04, -Math.sin(a) * 0.04, 0.008),
            0.009,
            RED
          )
      })
    })
    // Rura prowadzi ropę prosto do zagrody
    s.tube(
      [
        [x - 0.03, y + 0.03, 0.03],
        [x - 0.07, y + 0.025, 0.196],
        [0.32, y + 0.022, 0.205],
        [-0.1, y + 0.022, 0.205],
        [-0.118, y + 0.075, 0.2]
      ],
      0.014,
      '#aab1ba',
      {sides: 5}
    )
  })
  s.drobne(() => marchewki(s, x - 0.125, y, 0.105))
}

/** Wiadro marchewek dla konia */
function marchewki(s: Bryla, wx: number, y: number, wz: number): void {
  s.as({gloss: 0.5}, () => s.cylinder(wx, y, wz, 0.034, 0.062, '#c9d0d8', {sides: 7, r2: 0.045, top: '#5b6069'}))
  for (const [a, b, i] of [
    [0.012, 0.014, 0],
    [-0.018, 0.004, 1],
    [0.008, -0.02, 2]
  ] as const) {
    s.cylinder(wx + a, y + 0.02, wz + b, 0.006, 0.062, '#f08a2a', {sides: 5, r2: 0.016, top: '#ffa845'})
    beam(s, [wx + a, y + 0.08, wz + b], [wx + a * 1.7, y + 0.118 + i * 0.006, wz + b * 1.6], 0.013, '#5fa544')
  }
}

/** Łuk podkowy, końcami do góry, żeby szczęście się nie wysypało */
const podkowa = (r: number): [number, number][] =>
  Array.from({length: 6}, (_, i) => {
    const a = Math.PI * (0.82 + (i / 5) * 1.36)
    return [Math.cos(a) * r, Math.sin(a) * r * 1.1]
  })

/** Zagroda z białych żerdzi, wysypana słomą, z podkową na szczęście */
function zagroda(s: Bryla, y: number, l: number, c: Part['c']): void {
  const [x0, x1, z] = [-l + 0.004, -0.14, 0.236]
  const biel = '#f6f1e4'
  s.box((x0 + x1) / 2, y, 0, x1 - x0, 0.007, 2 * z - 0.01, '#d9b65a', {top: '#e8cb78'})
  s.drobne(() => {
    for (let i = 0; i < 5; i++) {
      const [a, b] = [x0 + 0.04 + ((i * 0.618) % 1) * (x1 - x0 - 0.08), (((i * 0.382) % 1) * 2 - 1) * 0.2]
      beam(s, [a - 0.025, y + 0.009, b - 0.01], [a + 0.025, y + 0.009, b + (i % 2 ? 0.015 : -0.02)], 0.007, i % 2 ? '#f7e2a0' : '#c99f45')
    }
  })
  for (const a of [x0, (x0 + x1) / 2, x1])
    both(side => {
      s.box(a, y, side * z, 0.026, 0.145, 0.026, biel, {top: '#ffffff'})
      s.drobne(() => s.box(a, y + 0.145, side * z, 0.034, 0.012, 0.034, c.accent, {top: shade(c.accent, 1.3), bottom: true}))
    })
  for (const h of [0.045, 0.1]) {
    both(side => s.box((x0 + x1) / 2, y + h, side * (z + 0.002), x1 - x0 - 0.01, 0.024, 0.014, biel, {top: '#ffffff', bottom: true}))
    for (const a of [x0, x1]) s.box(a, y + h, 0, 0.014, 0.024, 2 * z - 0.02, biel, {top: '#ffffff'})
  }
  both(side => {
    const f = frame([(x0 + x1) / 2, y + 0.088, side * (z + 0.012)], [0, 0, side])
    s.as({gloss: 0.9}, () => s.drobne(() => plyta(s, f, [...podkowa(0.042), ...podkowa(0.024).reverse()], 0.01, '#c9d0d8', {tyl: null})))
  })
  // Kępki trawy tam, gdzie koń nie dosięga
  s.as({sway: 0.05}, () =>
    s.drobne(() => {
      for (const [a, b] of [
        [0.06, 0.2],
        [0.45, -0.14],
        [0.7, -0.19]
      ] as const)
        for (const e of [-1, 0, 1])
          beam(s, [a + e * 0.008, y, b], [a + e * 0.024, y + 0.06 - Math.abs(e) * 0.015, b + e * 0.01], 0.01, e ? '#5f8f3a' : '#86b04a')
    })
  )
}

export const ROPA: Projekty = {
  'towarowy-kalamarz': {model: kalamarz, towar: atrament},
  'towarowy-kiwon': {model: kiwon, towar: s => void sztuki(s, 'ropa', ZAGRODA, beczka('ropa', '#b9b2c4'))}
}
