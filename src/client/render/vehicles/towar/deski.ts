import {hash} from '../../../../shared/random.ts'
import {shade, type Vec} from '../../kit.ts'
import type {Bryla} from '../bryla.ts'
import {BARWY, prog} from '../ladunki.ts'
import type {Part} from '../livery.ts'
import {beam, both, circle, drum, fan, flat, type Frame, frame, GOLD, IRON, pane, place, rim, slat, STEEL, wire} from '../parts.ts'
import {belka, gwiazdka, listek, nity, oko, plyta, podwozie, type Punkt, tulow} from './czesci.ts'
import type {Projekty} from './projekt.ts'

// --- Deski ---

interface Sztapel {
  x: number
  half: number
  dno: number
  /** Środki desek w poprzek wagonu i ich szerokość */
  pasy: readonly number[]
  szer: number
  warstwy: number
  /** Gdzie spina się gotowy stos: środek i szerokość każdego */
  tasma: readonly Punkt[]
}
const GRUBA = 0.031
const PRZEKLADKA = 0.012

/** Stos długich desek: każda osobno, co trzecia warstwa na przekładkach, a pełny spina się taśmą */
function sztapel(s: Bryla, {x, half, dno, pasy, szer, warstwy, tasma}: Sztapel): void {
  const n = warstwy * pasy.length
  const poziom = (w: number): number => dno + w * (GRUBA + 0.003) + Math.floor(w / 3) * PRZEKLADKA
  for (let w = 0; w < warstwy; w++)
    for (const [k, z] of pasy.entries()) {
      const i = w * pasy.length + k
      const h = hash(i, 51)
      const l = half * (0.95 + ((h & 15) / 15) * 0.05)
      const cx = x + (((h >>> 4) & 15) / 15 - 0.5) * 2 * (half - l)
      const c = shade(BARWY.deski[(h >>> 8) % 3]!, 0.96 + ((h >>> 11) & 3) * 0.03)
      const y = poziom(w) + GRUBA / 2
      s.ruch('sztuka', 0, 0, prog(i, n), () =>
        s.as({gloss: 0.15}, () => {
          belka(s, [cx - l, y, z], [cx + l, y, z], szer, GRUBA, c, {konce: '#f4dcae', wierzch: shade(c, 1.12)})
          s.drobne(() => {
            if (w % 3 === 0 && w)
              for (const e of [-0.72, 0, 0.72]) s.box(x + e * half, y - GRUBA / 2 - PRZEKLADKA, z, 0.03, PRZEKLADKA, szer, '#8a5a30')
            // Słoje i sęk widać tylko na samej górze
            if (w < warstwy - 2) return
            const f = frame([cx, y + GRUBA / 2, z], [0, 1, 0], [0, 0, -1])
            pane(s, f, (((h >>> 13) & 7) / 7 - 0.5) * l, szer * 0.2, l * 0.9, 0.004, shade(c, 0.78), 0.001)
            pane(s, f, (((h >>> 16) & 7) / 7 - 0.5) * l, szer * -0.22, l * 0.7, 0.004, shade(c, 0.78), 0.001)
            flat(s, f, circle(0.011, 6, (((h >>> 19) & 15) / 15 - 0.5) * 1.6 * l, 0), shade(c, 0.6), 0.0015)
          })
          if (i === n - 1)
            for (const [tz, tw] of tasma)
              for (const e of [-0.45, 0.45]) s.box(x + e * half, dno, tz, 0.016, poziom(warstwy) - dno + 0.001, tw + 0.006, '#2f333b')
        })
      )
    }
}

// --- Wagony ---

/** Wielka paleta na wielkim paleciaku: płomienie na obudowie, spojler, a do tego dzwonek i frędzle od roweru */
function paleciak(p: Part): Bryla {
  const {c} = p
  const {s, y} = podwozie(p, '#33363e', '#5a5f69')
  const niebieski = c.accent
  const jasny = shade(c.accent, 1.3)
  // Widły wchodzą w paletę na wylot
  s.as({gloss: 0.7}, () => {
    for (const z of [-0.105, 0.105]) {
      s.box(-0.14, y + 0.03, z, 0.86, 0.034, 0.095, niebieski, {top: jasny, bottom: true})
      const f = frame([-0.57, y + 0.03, z], [0, 1, 0], [0, 0, -1])
      plyta(
        s,
        f,
        [
          [0, -0.0475],
          [0, 0.0475],
          [-0.03, 0.02],
          [-0.03, -0.02]
        ],
        0.03,
        '#f2c41c',
        {brzeg: '#c99a12'}
      )
      for (const x of [-0.5, -0.44]) s.barrel(x, y + 0.024, z, 0.024, 0.07, '#23252b', {along: 'z', sides: 7, cap: '#8d97a5'})
    }
  })
  paleta(s, -0.165, y, c.body)
  // Obudowa pompy jak bak motocykla
  s.as({gloss: 0.9}, () => {
    s.bevel(0.385, y + 0.03, 0, 0.21, 0.27, 0.36, niebieski, {r: 0.035, top: jasny, edge: shade(niebieski, 1.15), bottom: true})
    s.bevel(0.385, y + 0.295, 0, 0.15, 0.03, 0.26, shade(niebieski, 0.7), {r: 0.012, top: '#3a3d45'})
    both(side => {
      plomien(s, frame([0.385, y + 0.155, side * 0.18], [0, 0, side]), side)
      // Koła skrętne i rura wydechowa na niby
      const f = frame([0.43, y + 0.056, side * 0.19], [0, 0, side])
      drum(s, f, 0.055, 0.034, 10, '#23252b', '#33363e')
      drum(s, {...f, o: place(f, 0, 0, 0.034)}, 0.03, 0.006, 8, STEEL, '#e4e9ee')
      s.drobne(() => drum(s, {...f, o: place(f, 0, 0, 0.04)}, 0.012, 0.006, 6, GOLD))
    })
  })
  oparcie(s, 0.262, y, niebieski)
  dyszel(s, 0.43, y + 0.3, niebieski, jasny)
  return s
}

/** Paleta: dziewięć klocków, trzy płozy i siedem desek */
function paleta(s: Bryla, x: number, y: number, drewno: string): void {
  s.as({gloss: 0.08}, () => {
    for (const z of [-0.208, 0, 0.208]) {
      s.box(x, y + 0.002, z, 0.8, 0.018, 0.085, shade(drewno, 0.86), {top: shade(drewno, 1.05)})
      s.box(x, y + 0.088, z, 0.8, 0.016, 0.085, shade(drewno, 0.92), {bottom: true})
      for (const dx of [-0.35, 0, 0.35]) s.box(x + dx, y + 0.02, z, 0.1, 0.068, 0.085, shade(drewno, dx ? 0.8 : 0.74))
    }
    for (let i = 0; i < 7; i++) {
      const kol = shade(drewno, 0.94 + ((i * 5) % 4) * 0.07)
      s.box(x - 0.353 + i * 0.1177, y + 0.104, 0, i % 3 ? 0.082 : 0.1, 0.018, 0.505, kol, {top: shade(kol, 1.16), bottom: true})
      s.drobne(() => {
        for (const z of [-0.208, 0, 0.208])
          s.box(x - 0.353 + i * 0.1177 + (i % 2 ? 0.018 : -0.018), y + 0.122, z, 0.01, 0.0015, 0.01, '#5b6069')
      })
    }
    // Stempel wypalony na klocku
    s.drobne(() =>
      both(side => {
        const f = frame([x, y + 0.054, side * 0.2505], [0, 0, side])
        rim(s, f, 0, 0, 0.07, 0.036, 0.005, 0.002, '#5a3a22')
        for (const k of [-0.02, 0, 0.02]) pane(s, f, k, 0, 0.008, 0.024, '#5a3a22', 0.002)
      })
    )
  })
}

/** Naklejka z płomieniem: trzy warstwy, jęzory lecą do tyłu */
function plomien(s: Bryla, f: Frame, side: number): void {
  const jezory: readonly Punkt[] = [
    [0.075, -0.075],
    [0.085, 0.0],
    [0.075, 0.075],
    [0.0, 0.1],
    [0.02, 0.066],
    [-0.095, 0.075],
    [-0.02, 0.032],
    [-0.115, 0.012],
    [-0.022, -0.012],
    [-0.09, -0.05],
    [0.0, -0.05],
    [-0.03, -0.09]
  ]
  const warstwa = (k: number, kolor: string, od: number): void =>
    plyta(
      s,
      f,
      jezory.map(([a, b]): Punkt => [side * (0.075 + (a - 0.075) * k), b * k * 0.95]),
      0.002,
      kolor,
      {tyl: null, od}
    )
  s.as({gloss: 0.9}, () => {
    warstwa(1, '#e8452c', 0)
    warstwa(0.72, '#ff9a1c', 0.002)
    s.drobne(() => warstwa(0.42, '#ffe04a', 0.004))
  })
}

/** Kratka, o którą opierają się deski, i spojler, bo ma być turbo */
function oparcie(s: Bryla, x: number, y: number, kolor: string): void {
  s.as({gloss: 0.7}, () => {
    both(side => s.box(x, y + 0.1, side * 0.2, 0.026, 0.42, 0.03, kolor, {top: shade(kolor, 1.3)}))
    for (const h of [0.24, 0.37, 0.49]) s.box(x, y + h, 0, 0.022, 0.026, 0.4, shade(kolor, 0.9), {top: shade(kolor, 1.3), bottom: true})
    s.drobne(() => {
      for (const z of [-0.1, 0, 0.1]) s.box(x, y + 0.26, z, 0.014, 0.24, 0.018, shade(kolor, 0.8))
    })
    belka(s, [x + 0.01, y + 0.555, -0.25], [x + 0.01, y + 0.555, 0.25], 0.1, 0.016, '#23252b', {gora: [-0.35, 1, 0], wierzch: '#3a3d45'})
    both(side => {
      belka(s, [x, y + 0.5, side * 0.12], [x + 0.01, y + 0.55, side * 0.12], 0.02, 0.04, '#23252b', {gora: [1, 0, 0]})
      const f = frame([x + 0.012, y + 0.56, side * 0.25], [0, 0, side])
      plyta(
        s,
        f,
        [
          [-0.06, -0.045],
          [0.06, -0.045],
          [0.06, 0.045],
          [-0.06, 0.045]
        ],
        0.012,
        '#c8402c'
      )
    })
  })
}

/** Dyszel z pałąkiem, hamulcem, rowerowym dzwonkiem i frędzlami */
function dyszel(s: Bryla, x: number, y: number, kolor: string, jasny: string): void {
  const d: Vec = [0.27, 0.963, 0]
  const at = (t: number, z = 0, out = 0): Vec => [x + d[0] * t + d[1] * out, y + d[1] * t - d[0] * out, z]
  s.as({gloss: 0.8}, () => {
    drum(s, frame([x, y + 0.01, 0.04], [0, 0, 1]), 0.03, 0.014, 8, IRON, STEEL)
    drum(s, frame([x, y + 0.01, -0.04], [0, 0, -1]), 0.03, 0.014, 8, IRON, STEEL)
    s.barrel(x, y + 0.01, 0, 0.026, 0.08, IRON, {along: 'z', sides: 7})
    belka(s, at(0), at(0.28), 0.05, 0.036, kolor, {gora: [1, 0, 0], wierzch: jasny})
    wire(
      s,
      [at(0.27), at(0.31, 0.075), at(0.4, 0.085), at(0.44, 0.05), at(0.44, -0.05), at(0.4, -0.085), at(0.31, -0.075), at(0.27)],
      0.022,
      '#23252b',
      6
    )
    // Gripy i czerwona klamka
    beam(s, at(0.44, -0.05), at(0.44, 0.05), 0.032, '#c8402c', 7)
    s.drobne(() => beam(s, at(0.36, 0, 0.012), at(0.28, 0, 0.016), 0.014, '#d8322a', 4))
    // Dzwonek
    const b = frame(at(0.4, 0.085, 0.006), [0.8, 0.3, 0.5])
    drum(s, b, 0.03, 0.016, 9, '#8d97a5', null)
    drum(s, {...b, o: place(b, 0, 0, 0.016)}, 0.03, 0.014, 9, '#e4e9ee', '#ffffff', 0, 0.016)
  })
  // Frędzle od rączek powiewają do tyłu
  const wstazki = ['#f24a8a', '#ffd23a', '#4fd0e8', '#f4f6f8'] as const
  both(side => {
    for (const [i, kol] of wstazki.entries()) {
      const a = at(0.4, side * 0.09)
      const dy = 0.01 - i * 0.03
      s.as({gloss: 0.6, sway: 0.08}, () =>
        listek(
          s,
          [
            a,
            [a[0] - 0.05, a[1] - 0.01 + dy, side * (0.118 + i * 0.01)],
            [a[0] - 0.135, a[1] - 0.055 + dy * 1.4, side * (0.135 + i * 0.014)],
            [a[0] - 0.055, a[1] - 0.028 + dy, side * (0.118 + i * 0.01)]
          ],
          kol,
          shade(kol, 0.85)
        )
      )
    }
  })
}

/** Stół z piłą: wielka tarcza kręci się w drodze, deski leżą po obu jej stronach, a pulpit woli nauszniki */
function pila(p: Part): Bryla {
  const {c} = p
  const {s, l, y} = podwozie(p, '#3a3d45', '#6d737e')
  const jasny = shade(c.body, 1.2)
  const blat = 0.45
  const [px, py] = [-0.08, 0.53]
  s.as({gloss: 0.5}, () => {
    // Korpus ze skosem i nogi
    s.box(px, y, 0, 0.66, 0.05, 0.42, c.roof, {top: shade(c.roof, 1.5)})
    s.box(px, y + 0.05, 0, 0.56, blat - y - 0.05, 0.36, c.body, {taper: 1.08})
    for (const x of [-0.63, 0.47])
      both(side => belka(s, [x + (x < 0 ? -0.02 : 0.02), y, side * 0.21], [x, blat, side * 0.18], 0.04, 0.04, c.body, {gora: [1, 0, 0]}))
    for (const x of [-0.63, 0.47]) s.box(x, y + 0.08, 0, 0.022, 0.024, 0.38, shade(c.body, 0.8), {bottom: true, top: jasny})
    both(side => {
      const f = frame([px, 0.34, side * 0.19], [0, 0.03, side])
      // Pasy ostrzegawcze pod blatem, kratka i dłoń w rękawicy: tu się nie sięga
      for (let i = 0; i < 12; i++) {
        const a = -0.29 + i * 0.0485
        flat(
          s,
          f,
          [
            [a, 0.056],
            [a + 0.0485, 0.056],
            [a + 0.0685 - (i === 11 ? 0.02 : 0), 0.098],
            [a + (i ? 0.02 : 0), 0.098]
          ],
          i % 2 ? '#23252b' : '#f2c41c',
          0.004
        )
      }
      s.drobne(() => {
        for (const k of [-0.04, -0.015, 0.01]) slat(s, f, side * -0.19, k, 0.1, 0.01, 0.008, shade(c.body, 0.6))
        const g = {...f, o: place(f, side * 0.17, -0.02, 0.004)}
        drum(s, g, 0.052, 0.004, 12, '#d8322a', '#f4f1e8')
        drum(s, {...g, o: place(g, 0, -0.008, 0.004)}, 0.018, 0.003, 7, '#23252b')
        for (const k of [-0.014, -0.005, 0.005, 0.014]) pane(s, g, k, 0.018, 0.007, 0.026, '#23252b', 0.006)
        belka(s, place(g, -0.032, -0.032, 0.008), place(g, 0.032, 0.032, 0.008), 0.01, 0.003, '#d8322a', {gora: f.n})
      })
      // Wylot, a pod nim góra trocin
      s.ico(-0.5, y, side * 0.13, 0.11, ['#f0cf98', '#e8c080', '#f7dcae'], {squash: 0.75, flat: 0.05, seed: 3 + side, jag: 0.08})
      s.ico(0.33, y, side * 0.15, 0.07, ['#f0cf98', '#e8c080'], {squash: 0.6, flat: 0.05, seed: 6 + side})
    })
  })
  // Blat ze szczeliną na tarczę i podziałką
  s.as({gloss: 0.85}, () => {
    both(side => s.box(-0.08, blat, side * 0.142, 1.18, 0.026, 0.25, c.accent, {top: shade(c.accent, 1.12), bottom: true}))
    for (const e of [1, -1]) s.box(-0.08 + e * 0.48, blat, 0, 0.22, 0.026, 0.04, c.accent, {top: shade(c.accent, 1.12), bottom: true})
    s.drobne(() =>
      both(side => {
        const f = frame([-0.08, blat + 0.013, side * 0.267], [0, 0, side])
        for (let i = 0; i < 18; i++) pane(s, f, -0.55 + i * 0.065, i % 3 ? 0.004 : 0, 0.006, i % 3 ? 0.012 : 0.02, '#23252b', 0.001)
      })
    )
  })
  both(side => metka(s, -0.45, 0.375, side))
  ostrze(s, px, py, c.body)
  pulpit(s, l - 0.09, y, c.body, c.roof)
  return s
}

/** Tarcza z zębami: kręci się razem z kołami */
function ostrze(s: Bryla, x: number, y: number, kolor: string): void {
  const zeby = 18
  const ksztalt = Array.from({length: zeby * 2}, (_, i): Punkt => {
    const a = ((i >> 1) / zeby) * Math.PI * 2 + (i % 2 ? 0.25 : 0)
    const r = i % 2 ? 0.352 : 0.298
    return [Math.cos(a) * r, Math.sin(a) * r]
  })
  s.ruch('korba', x, y, 3, () =>
    s.as({gloss: 1}, () => {
      plyta(s, frame([x, y, -0.008], [0, 0, 1]), ksztalt, 0.016, '#c9d1d9', {brzeg: '#f6f9fb'})
      both(side => {
        const f = frame([x, y, side * 0.008], [0, 0, side])
        drum(s, f, 0.1, 0.003, 14, kolor, kolor)
        drum(s, f, 0.055, 0.008, 8, IRON, STEEL)
        // Szczeliny i błysk
        s.drobne(() => {
          for (let i = 0; i < 6; i++) {
            const a = (i / 6) * Math.PI * 2
            flat(s, f, circle(0.02, 6, Math.cos(a) * 0.17, Math.sin(a) * 0.17), '#33363e', 0.001)
          }
          for (const a of [0.9, 4.04]) {
            const q = (r: number, k: number): Punkt => [Math.cos(a + k) * r, Math.sin(a + k) * r]
            flat(s, f, [q(0.205, 0), q(0.285, 0), q(0.285, 0.3), q(0.205, 0.3)], '#ffffff', 0.001)
          }
          drum(s, {...f, o: place(f, 0, 0, 0.008)}, 0.022, 0.006, 6, GOLD)
        })
      })
    })
  )
}

/** Metka z ceną przecięta na pół: dolna połowa wisi na ostatniej nitce */
function metka(s: Bryla, x: number, y: number, side: number): void {
  const f = frame([x, y, side * 0.272], [0, 0, side])
  const zero: Frame = {...f, o: [0, 0, 0]}
  const dol: Frame = {...f, o: place(f, 0.008, -0.022), r: place(zero, 0.985, -0.17), u: place(zero, 0.17, 0.985)}
  const gorna: readonly Punkt[] = [
    [-0.045, -0.005],
    [-0.022, -0.018],
    [0, -0.002],
    [0.022, -0.018],
    [0.045, -0.005],
    [0.045, 0.03],
    [0.028, 0.055],
    [-0.028, 0.055],
    [-0.045, 0.03]
  ]
  const dolna: readonly Punkt[] = [
    [-0.045, -0.055],
    [0.045, -0.055],
    [0.045, -0.008],
    [0.022, -0.021],
    [0, -0.005],
    [-0.022, -0.021],
    [-0.045, -0.008]
  ]
  s.drobne(() => {
    plyta(s, f, gorna, 0.006, '#ffd84d', {tyl: null})
    plyta(s, dol, dolna, 0.006, '#ffd84d', {tyl: null})
    drum(s, f, 0.007, 0.0075, 6, '#8a5a30')
    beam(s, place(f, 0, 0, 0.006), place(f, 0, 0.085, 0.002), 0.006, '#f4f1e8')
    beam(s, place(f, -0.03, -0.008, 0.005), place(dol, -0.032, -0.016, 0.005), 0.005, '#f4f1e8')
    drum(s, {...f, o: place(f, -0.02, 0.025)}, 0.011, 0.0072, 7, '#d8322a')
    drum(s, {...dol, o: place(dol, 0.02, -0.036)}, 0.011, 0.0072, 7, '#d8322a')
    beam(s, place(f, 0.026, 0.034, 0.006), place(f, 0.006, 0.0, 0.006), 0.008, '#d8322a')
    beam(s, place(dol, -0.004, -0.02, 0.006), place(dol, -0.02, -0.045, 0.006), 0.008, '#d8322a')
  })
}

/** Pulpit w nausznikach, z oczami i grzybkiem STOP, bo na niego ktoś zawsze musi zdążyć */
function pulpit(s: Bryla, x: number, y: number, kolor: string, ciemny: string): void {
  s.as({gloss: 0.6}, () => {
    s.bevel(x, y, 0, 0.13, 0.03, 0.34, ciemny, {r: 0.01, top: shade(ciemny, 1.5)})
    s.bevel(x, y + 0.03, 0, 0.1, 0.42, 0.26, kolor, {r: 0.028, top: shade(kolor, 1.2), edge: shade(kolor, 1.15)})
    const przod = frame([x + 0.05, y + 0.3, 0], [1, 0, 0])
    both(side => oko(s, frame(place(przod, side * 0.055, 0.045), [1, 0.1, 0]), 0.038, [side * -0.3, 0.2]))
    both(side => {
      const f = frame([x, y + 0.13, side * 0.13], [0, 0, side])
      drum(s, {...f, o: place(f, 0, 0.0)}, 0.03, 0.01, 8, '#f2c41c')
      drum(s, {...f, o: place(f, 0, 0.0, 0.01)}, 0.024, 0.014, 8, '#b3261e', '#e8453a')
      s.drobne(() => {
        drum(s, {...f, o: place(f, 0, -0.065)}, 0.014, 0.008, 7, '#2f8a4a', '#5fd07a')
        nity(s, f, [-0.035, -0.095], [0.035, -0.095], 2, 0.006, STEEL)
      })
    })
    // Uśmiech zaciśnięty w kreskę
    s.drobne(() =>
      wire(
        s,
        [-0.05, -0.025, 0, 0.025, 0.05].map((a, i): Vec => place(przod, a, -0.055 + (i % 2) * 0.014, 0.004)),
        0.009,
        '#23252b'
      )
    )
  })
  // Nauszniki
  const [gora, z] = [y + 0.45, 0.152]
  s.as({gloss: 0.7}, () => {
    const luk = Array.from({length: 9}, (_, i): Vec => {
      const a = (i / 8) * Math.PI
      return [x, gora - 0.1 + Math.sin(a) * 0.15, Math.cos(a) * z]
    })
    for (let i = 0; i < luk.length - 1; i++) belka(s, luk[i]!, luk[i + 1]!, 0.05, 0.016, '#23252b', {gora: [1, 0, 0], wierzch: '#23252b'})
    both(side => {
      const f = frame([x, gora - 0.115, side * 0.13], [0, 0, side])
      drum(s, f, 0.078, 0.026, 10, '#23252b', null)
      drum(s, {...f, o: place(f, 0, 0, 0.026)}, 0.074, 0.032, 10, '#f2c41c', '#ffd84d', 0, 0.056)
      s.drobne(() => drum(s, {...f, o: place(f, 0, 0, 0.058)}, 0.03, 0.006, 8, '#23252b', '#3a3d45'))
    })
  })
}

/** Ogródek sąsiada: sztachety dookoła, furtka, skrzynka na listy, słoneczniki, krasnal i kot, który chodzi po płocie */
function plot(p: Part): Bryla {
  const {c} = p
  const {s, l, y} = podwozie(p, '#5a4331', '#6fa84a')
  const [x0, x1, z] = [-0.6, 0.58, 0.252]
  const [xs, half] = [(x0 + x1) / 2, (x1 - x0) / 2]
  s.as({gloss: 0.25}, () => {
    // Żerdzie i słupki z gałkami
    for (const h of [0.085, 0.225]) {
      both(side => s.box(xs, y + h, side * (z - 0.016), 2 * half, 0.026, 0.016, shade(c.body, 0.7)))
      for (const e of [x0, x1]) s.box(e, y + h, 0, 0.016, 0.026, 2 * z - 0.03, shade(c.body, 0.7))
    }
    for (const x of [x0, x1])
      both(side => {
        s.box(x, y, side * (z - 0.004), 0.046, 0.35, 0.046, c.accent)
        s.box(x, y + 0.35, side * (z - 0.004), 0.06, 0.02, 0.06, shade(c.accent, 0.9), {top: '#ffffff', bottom: true})
        s.box(x, y + 0.37, side * (z - 0.004), 0.044, 0.04, 0.044, c.accent, {taper: 0.15, bottom: true})
      })
    const ile = 14
    both(side => {
      const f = frame([xs, y + 0.012, side * (z - 0.008)], [0, 0, side])
      for (let i = 0; i < ile; i++) {
        const a = -half + ((i + 1) * 2 * half) / (ile + 1)
        // W środku jest furtka, a jedna sztacheta się obluzowała
        if (Math.abs(a) < 0.14) continue
        const krzywa = i === (side > 0 ? 3 : 10)
        if (!krzywa) sztacheta(s, f, a, 0.315 + (hash(i, side + 5) % 3) * 0.006, c.body, i)
        else
          sztacheta(
            s,
            {...f, o: place(f, a, 0.005, 0.002), r: place({...f, o: [0, 0, 0]}, 0.985, 0.17), u: place({...f, o: [0, 0, 0]}, -0.17, 0.985)},
            0,
            0.3,
            c.body,
            i
          )
      }
      furtka(s, {...f, o: place(f, 0, 0, 0.002)}, c.accent, c.roof, side)
    })
    for (const e of [1, -1]) {
      const f = frame([e > 0 ? x1 - 0.008 : x0 + 0.008, y + 0.012, 0], [e, 0, 0])
      for (let i = 0; i < 4; i++) sztacheta(s, f, -0.147 + i * 0.098, 0.315 + (i % 2) * 0.008, c.body, i)
    }
  })
  // Trawa przy płocie
  s.as({gloss: 0}, () =>
    s.drobne(() => {
      for (let i = 0; i < 12; i++) {
        const h = hash(i, 88)
        const gx = -l + 0.03 + ((h & 63) / 63) * (2 * l - 0.06)
        s.cylinder(gx, y, (i % 2 ? 1 : -1) * 0.222, 0.016, 0.035 + ((h >>> 6) & 3) * 0.008, i % 3 ? '#8fc45a' : '#5f9a3a', {
          sides: 3,
          r2: 0
        })
      }
    })
  )
  for (const [i, [gx, h, gz]] of (
    [
      [-0.668, 0.5, 0.15],
      [-0.69, 0.66, -0.01],
      [-0.66, 0.43, -0.16]
    ] as const
  ).entries())
    slonecznik(s, gx, y, gz, h, i)
  skrzynkaNaListy(s, 0.672, y, 0.13, c.roof)
  krasnal(s, 0.665, y, -0.12, c.roof)
  kot(s, 0.337, y + 0.325, z - 0.006)
  for (const [x, w] of [
    [-0.207, 1],
    [-0.364, -1]
  ] as const)
    wrobel(s, x, y + 0.325, -z + 0.004, w)
  return s
}

/** Sztacheta z czubkiem, bez spodu, bo stoi w trawie */
function sztacheta(s: Bryla, f: Frame, a: number, h: number, kolor: string, i: number): void {
  const w = 0.028
  const kol = shade(kolor, [1, 1.1, 0.93, 1.05][i % 4]!)
  const q: readonly Punkt[] = [
    [a + w, 0],
    [a + w, h - 0.035],
    [a, h],
    [a - w, h - 0.035],
    [a - w, 0]
  ]
  fan(
    s,
    q.map(([u, v]) => place(f, u, v, 0.014)),
    kol
  )
  fan(
    s,
    q.toReversed().map(([u, v]) => place(f, u, v)),
    shade(kol, 0.8)
  )
  for (let k = 0; k < 4; k++)
    s.quad(place(f, ...q[k]!), place(f, ...q[k + 1]!), place(f, ...q[k + 1]!, 0.014), place(f, ...q[k]!, 0.014), shade(kolor, 1.35))
}

/** Jasna furtka z łukiem, zastrzałem, zawiasami i sercem tam, gdzie inni wieszają „zły pies” */
function furtka(s: Bryla, f: Frame, kolor: string, akcent: string, side: number): void {
  const luk = [0.3, 0.335, 0.335, 0.3]
  for (const [i, h] of luk.entries()) {
    const a = -0.0825 + i * 0.055
    plyta(
      s,
      f,
      [
        [a - 0.022, 0.01],
        [a + 0.022, 0.01],
        [a + 0.022, h - (i < 2 ? 0 : 0.02)],
        [a - 0.022, h - (i < 2 ? 0.02 : 0)]
      ],
      0.012,
      kolor,
      {brzeg: '#ffffff', tyl: shade(kolor, 0.85)}
    )
  }
  for (const b of [0.075, 0.235]) slat(s, {...f, o: place(f, 0, 0, 0.012)}, 0, b, 0.215, 0.024, 0.008, shade(kolor, 0.9))
  s.drobne(() => {
    belka(s, place(f, -0.095, 0.085, 0.014), place(f, 0.095, 0.225, 0.014), 0.022, 0.006, shade(kolor, 0.86), {gora: f.n})
    for (const b of [0.075, 0.235]) slat(s, {...f, o: place(f, 0, 0, 0.018)}, side * -0.105, b, 0.04, 0.014, 0.005, '#33363e')
    drum(s, {...f, o: place(f, side * 0.085, 0.155, 0.012)}, 0.012, 0.014, 6, GOLD)
    const g = {...f, o: place(f, 0, 0.17, 0.02)}
    plyta(
      s,
      g,
      [
        [0, -0.03],
        [0.03, 0.006],
        [0.026, 0.022],
        [0.012, 0.026],
        [0, 0.014],
        [-0.012, 0.026],
        [-0.026, 0.022],
        [-0.03, 0.006]
      ],
      0.005,
      akcent,
      {tyl: null}
    )
  })
}

/** Słonecznik kiwa się na wietrze; skrajne patrzą na boki, a środkowy do przodu, na maszynistę */
function slonecznik(s: Bryla, x: number, y: number, z: number, h: number, i: number): void {
  const gora: Vec = [x - 0.006, y + h, z]
  s.as({gloss: 0.05, sway: 0.02}, () => {
    s.tube([[x, y, z], [x + 0.008, y + h * 0.5, z + 0.004], gora], 0.009, '#5f9a3a', {sides: 3, caps: false})
    for (const [e, t] of [
      [1, 0.35],
      [-1, 0.55]
    ] as const) {
      const a: Vec = [x + 0.004, y + h * t, z]
      listek(
        s,
        [a, [a[0] + 0.012, a[1] + 0.01, z + e * 0.03], [a[0], a[1] + 0.035, z + e * 0.075], [a[0] - 0.02, a[1] + 0.03, z + e * 0.03]],
        '#6fae45'
      )
    }
    const strona = z > 0.05 ? 1 : z < -0.05 ? -1 : 0
    const f = frame([gora[0] + 0.004, gora[1] + 0.02, z], strona ? [0.12, 0.35, strona] : [0.75, 0.6, 0])
    const tyl: Frame = frame(f.o, [-f.n[0], -f.n[1], -f.n[2]])
    const r = 0.082 + (i % 2) * 0.014
    gwiazdka(s, f, r, 9, '#ffc91c', {wglebienie: 0.6, lift: 0.006})
    s.drobne(() => gwiazdka(s, f, r * 0.86, 9, '#ffe04a', {wglebienie: 0.55, lift: 0.01, obrot: 0.35}))
    gwiazdka(s, tyl, r, 9, '#f2b41c', {wglebienie: 0.6, lift: -0.004})
    s.drobne(() => drum(s, tyl, r * 0.35, 0.014, 6, '#5f9a3a'))
    drum(s, f, r * 0.48, 0.02, 8, '#4a2f1c', '#6b4526')
  })
}

/** Skrzynka na listy z podniesioną chorągiewką i gazetą, po którą nikt nie przyszedł */
function skrzynkaNaListy(s: Bryla, x: number, y: number, z: number, kolor: string): void {
  s.as({gloss: 0.7}, () => {
    s.box(x, y, z, 0.03, 0.27, 0.03, '#8a5a30')
    const [w, d, h] = [0.1, 0.17, 0.07]
    const dol = y + 0.27
    s.box(x, dol, z, w, h, d, kolor, {bottom: true})
    const n = 6
    const at = (i: number, e: number): Vec => {
      const a = (i / n) * Math.PI
      return [x + (Math.cos(a) * w) / 2, dol + h + Math.sin(a) * 0.045, z + (e * d) / 2]
    }
    for (let i = 0; i < n; i++) {
      s.quad(at(i, 1), at(i, -1), at(i + 1, -1), at(i + 1, 1), shade(kolor, 1.1 + (i % 2) * 0.12))
      s.tri(at(i, 1), at(i + 1, 1), [x, dol + h, z + d / 2], kolor).tri(at(i + 1, -1), at(i, -1), [x, dol + h, z - d / 2], kolor)
    }
    // Chorągiewka i drzwiczki
    const f = frame([x + w / 2, dol + 0.05, z], [1, 0, 0])
    belka(s, place(f, 0.03, -0.01, 0.006), place(f, 0.03, 0.085, 0.006), 0.008, 0.012, '#f4f1e8', {gora: f.n})
    pane(s, f, 0.006, 0.072, 0.045, 0.03, '#f2c41c', 0.01)
    s.drobne(() => {
      const g = frame([x, dol + 0.05, z + d / 2], [0, 0, 1])
      rim(s, g, 0, -0.012, 0.07, 0.05, 0.006, 0.006, shade(kolor, 1.3))
      drum(s, {...g, o: place(g, 0, 0.018)}, 0.008, 0.012, 5, GOLD)
      // Gazeta
      s.barrel(x - 0.006, dol + 0.072, z + d / 2, 0.02, 0.07, '#f7f3ea', {along: 'z', sides: 7, cap: '#c9c2b2'})
      s.barrel(x - 0.006, dol + 0.072, z + d / 2 + 0.006, 0.022, 0.012, '#3f6fa8', {along: 'z', sides: 7})
    })
  })
}

/** Krasnal ogrodowy: brzuch, broda do pasa i czapka, która zasłania mu oczy */
function krasnal(s: Bryla, x: number, y: number, z: number, czapka: string): void {
  s.as({gloss: 0.6}, () => {
    s.drobne(() => both(e => s.ico(x + 0.012, y + 0.016, z + e * 0.028, 0.03, '#3a2a22', {squash: 0.7, flat: 0.5})))
    s.lathe(
      x,
      y + 0.02,
      z,
      [
        [0.05, 0],
        [0.06, 0.045],
        [0.045, 0.105],
        [0, 0.11]
      ],
      ['#3f6fa8', '#4f82c0', '#4f82c0'],
      8
    )
    s.ico(x + 0.004, y + 0.145, z, 0.04, ['#f2bd94', '#f7cba6'])
    s.cylinder(x, y + 0.155, z, 0.052, 0.12, czapka, {sides: 8, r2: 0})
    // Broda i nos
    plyta(
      s,
      frame([x + 0.036, y + 0.14, z], [0.95, 0.1, 0]),
      [
        [-0.036, 0.01],
        [0, -0.075],
        [0.036, 0.01]
      ],
      0.016,
      '#f7f5ee'
    )
    s.drobne(() => {
      s.ico(x + 0.05, y + 0.152, z, 0.014, '#e8957a')
      for (const e of [1, -1])
        s.tube(
          [
            [x, y + 0.105, z + e * 0.045],
            [x + 0.03, y + 0.07, z + e * 0.065],
            [x + 0.058, y + 0.075, z + e * 0.03]
          ],
          0.014,
          '#4f82c0',
          {sides: 4, caps: false}
        )
      s.cylinder(x, y + 0.062, z, 0.061, 0.014, '#23252b', {sides: 8})
      s.box(x + 0.058, y + 0.062, z, 0.012, 0.016, 0.02, GOLD)
      // Grabki
      beam(s, [x + 0.06, y, z + 0.055], [x + 0.055, y + 0.2, z + 0.05], 0.009, '#b87a3a', 4)
    })
  })
}

/** Kot idzie po sztachetach, jakby płot był jego */
function kot(s: Bryla, x: number, y: number, z: number): void {
  const [futro, jasny] = ['#e08a3a', '#f4b46a']
  s.as({gloss: 0.1}, () => {
    tulow(
      s,
      [
        [x - 0.1, y + 0.066, 0.004, 0.004],
        [x - 0.088, y + 0.064, 0.03, 0.024],
        [x - 0.02, y + 0.062, 0.03, 0.03],
        [x + 0.06, y + 0.068, 0.032, 0.026],
        [x + 0.085, y + 0.078, 0.01, 0.01]
      ],
      k => (k % 2 ? futro : jasny),
      {n: 7, z}
    )
    for (const [dx, k] of [
      [-0.075, 1],
      [-0.045, -1],
      [0.03, 1],
      [0.058, -1]
    ] as const)
      beam(s, [x + dx, y + 0.055, z + k * 0.012], [x + dx + k * 0.012, y - 0.008, z + k * 0.01], 0.018, k > 0 ? futro : jasny)
    s.ico(x + 0.096, y + 0.108, z, 0.037, [futro, jasny], {squash: 0.88})
    for (const e of [1, -1]) s.cylinder(x + 0.088, y + 0.13, z + e * 0.02, 0.013, 0.03, futro, {sides: 4, r2: 0})
  })
  s.ruch('wahacz', x - 0.095, y + 0.07, 0.22, () =>
    s.tube(
      [
        [x - 0.092, y + 0.07, z],
        [x - 0.13, y + 0.11, z],
        [x - 0.125, y + 0.17, z],
        [x - 0.15, y + 0.2, z]
      ],
      0.011,
      futro,
      {sides: 5, r2: 0.008}
    )
  )
  s.drobne(() => {
    for (const e of [1, -1]) s.box(x + 0.126, y + 0.112, z + e * 0.014, 0.006, 0.011, 0.007, '#1d2a1a')
    s.ico(x + 0.134, y + 0.1, z, 0.006, '#e8707a')
    for (const e of [1, -1])
      for (const k of [0, 0.01])
        beam(s, [x + 0.128, y + 0.098 + k, z + e * 0.008], [x + 0.122, y + 0.096 + k * 2, z + e * 0.032], 0.0025, '#fff6e6')
  })
}

function wrobel(s: Bryla, x: number, y: number, z: number, way: number): void {
  s.drobne(() =>
    s.as({gloss: 0.05}, () => {
      s.ico(x, y + 0.028, z, 0.032, ['#8a6a4f', '#a3825f', '#c9b08a'], {squash: 0.95, seed: way + 3})
      s.ico(x + way * 0.022, y + 0.06, z, 0.021, ['#7a5a40', '#8f6d50'])
      beam(s, [x - way * 0.02, y + 0.03, z], [x - way * 0.06, y + 0.04, z], 0.014, '#6b4a33', 4)
      beam(s, [x + way * 0.038, y + 0.06, z], [x + way * 0.052, y + 0.057, z], 0.01, '#f0a83a')
    })
  )
}

export const DESKI: Projekty = {
  'towarowy-paleciak': {
    model: paleciak,
    towar: s =>
      sztapel(s, {x: -0.165, half: 0.395, dno: 0.3085, pasy: [-0.18, -0.06, 0.06, 0.18], szer: 0.113, warstwy: 9, tasma: [[0, 0.476]]})
  },
  'towarowy-pila': {
    model: pila,
    towar: s =>
      sztapel(s, {
        x: -0.08,
        half: 0.56,
        dno: 0.477,
        pasy: [-0.204, 0.204, -0.088, 0.088],
        szer: 0.11,
        warstwy: 6,
        tasma: [
          [0.146, 0.226],
          [-0.146, 0.226]
        ]
      })
  },
  'towarowy-plot': {
    model: plot,
    towar: s =>
      sztapel(s, {x: -0.01, half: 0.56, dno: 0.187, pasy: [-0.165, -0.055, 0.055, 0.165], szer: 0.104, warstwy: 11, tasma: [[0, 0.436]]})
  }
}
