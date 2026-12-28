// Ujęcia do filmów. Każde jest funkcją własnego czasu, a scenariusz mówi tylko, od której sekundy i jak szybko je puścić.
import type {Vec} from '../../src/client/render/kit.ts'
import {gladko, los, mix, mixV} from '../../src/strona/klient/landing/klocki.ts'
import {DZIEN, mieszaj, type Nastroj, NOC, RANEK, type Ujecie, ZLOTA} from '../../src/strona/klient/landing/plan.ts'
import {KOREK, MIEJSCA, type Mina, type Sklad, type Stan, ZWYKLY} from './plac.ts'

const {sin, cos, abs, max, min, PI, hypot, floor, exp} = Math

export type Pora = 'rano' | 'poludnie' | 'zachod' | 'noc'
export type Opcje = Readonly<Record<string, string | number | boolean | undefined>>

/** Dźwięk z gry o chwili ujęcia: nazwa jak w `public/dzwieki`, głośność w decybelach */
export interface Dzwiek {
  t: number
  d: string
  g?: number
  /** Pętla trwająca do tej sekundy ujęcia */
  do?: number
  bok?: number
  /** Wysokość i tempo: 1 = jak nagrano */
  tempo?: number
}
export interface Kadr {
  ujecie: Ujecie
  nastroj: Nastroj
  stan: Partial<Stan>
}
export interface Ujecie3d {
  dlugosc: number
  /** Tyle sekund toczy się przed pierwszą klatką, żeby dym był już w powietrzu */
  rozbieg?: number
  chwile?: Readonly<Record<string, number>>
  dzwieki?: (o: Opcje) => readonly Dzwiek[]
  kadr: (t: number, o: Opcje) => Kadr
}

// --- Światło ---

const RANO: Nastroj = {...RANEK, azymut: -52, wysokosc: 27, gora: '#2a9aea', dol: '#fdf1de', nasycenie: 1.13, ekspozycja: 1.1}
export const PORY: Record<Pora, Nastroj> = {
  rano: RANO,
  poludnie: {...DZIEN, azymut: -24, wysokosc: 52, gora: '#2f93e6', dol: '#dff1fa', nasycenie: 1.12, ekspozycja: 1.08},
  zachod: {...ZLOTA, azymut: -44, wysokosc: 15, gora: '#5b74cf', dol: '#ffc58e', nasycenie: 1.12, ekspozycja: 1.12},
  noc: {
    ...mieszaj(NOC, ZLOTA, 0.18),
    azymut: -40,
    wysokosc: 34,
    slonce: '#a7b8ff',
    moc: 2,
    tlo: 2.1,
    niebo: '#7f97ee',
    ziemia: '#5a62a8',
    gora: '#142a78',
    dol: '#5f6fc4',
    noc: 0.95,
    ekspozycja: 1.2
  }
}
const pora = (o: Opcje, domyslna: Pora = 'rano'): Nastroj => PORY[(o.pora as Pora | undefined) ?? domyslna]

// --- Kamera ---

type Klucz = readonly [t: number, oko: Vec, cel: Vec, kat?: number]
/** Płynny przejazd przez klucze; pomiędzy nimi ruch przyspiesza i zwalnia */
function tor(t: number, klucze: readonly Klucz[]): {oko: Vec; cel: Vec; kat: number} {
  let i = 1
  while (i < klucze.length - 1 && klucze[i]![0] < t) i++
  const [a, b] = [klucze[i - 1]!, klucze[i] ?? klucze[i - 1]!]
  const k = gladko(a[0], b[0], t)
  return {oko: mixV(a[1], b[1], k), cel: mixV(a[2], b[2], k), kat: mix(a[3] ?? 32, b[3] ?? a[3] ?? 32, k)}
}
/** Ruch prosty bez wygaszania, do cięć w środku jazdy */
const wprost = (t: number, d: number, a: Klucz, b: Klucz): {oko: Vec; cel: Vec; kat: number} => {
  const k = max(0, min(1, t / d))
  return {oko: mixV(a[1], b[1], k), cel: mixV(a[2], b[2], k), kat: mix(a[3] ?? 32, b[3] ?? 32, k)}
}
/** Oddech operatora: kamera na statywie w grze o wsi wygląda martwo */
const reka = (v: Vec, t: number, s = 0.006): Vec => [v[0] + sin(t * 1.3) * s + sin(t * 2.9 + 1) * s * 0.4, v[1] + cos(t * 1.7) * s * 0.7, v[2] + sin(t * 0.9 + 2) * s]
const wstrzas = (v: Vec, po: number, s = 0.05): Vec => {
  if (po < 0 || po > 0.7) return v
  const k = s * exp(-po * 7)
  return [v[0] + sin(po * 97) * k, v[1] + cos(po * 83) * k, v[2]]
}
const ostro = (k: {oko: Vec; cel: Vec}): number => hypot(k.oko[0] - k.cel[0], k.oko[1] - k.cel[1], k.oko[2] - k.cel[2])

const blisko = (k: {oko: Vec; cel: Vec; kat: number}, t: number, o: Partial<Ujecie> = {}): Ujecie => {
  const oko = reka(k.oko, t)
  return {oko, cel: k.cel, kat: k.kat, ostrosc: ostro(k), przed: 0.5, za: 1.6, rozmycie: 0.95, mgla: [16, 70], cien: [0, 0, 0, 3.4], ...o}
}
const szeroko = (k: {oko: Vec; cel: Vec; kat: number}, t: number, o: Partial<Ujecie> = {}): Ujecie => {
  const oko = reka(k.oko, t, 0.01)
  return {oko, cel: k.cel, kat: k.kat, ostrosc: ostro(k), przed: 2.4, za: 11, rozmycie: 0.7, mgla: [20, 78], cien: [-0.5, 0, -1.5, 11], ...o}
}

// --- Aktorstwo Zenka ---

const mrug = (t: number, ...kiedy: number[]): number => max(0, ...kiedy.map(k => (t > k && t < k + 0.16 ? sin(((t - k) / 0.16) * PI) : 0)))
/** Oczy przeskakują, a nie płyną */
const skok = (t: number, lista: readonly (readonly [number, number, number])[]): [number, number] => {
  let [x, y] = [lista[0]![1], lista[0]![2]]
  for (const [od, a, b] of lista) {
    const k = gladko(od, od + 0.09, t)
    ;[x, y] = [mix(x, a, k), mix(y, b, k)]
  }
  return [x, y]
}

export type Gra = 'zamiera' | 'patrzy' | 'panikuje' | 'telefon' | 'ulga' | 'mysli' | 'udaje'
export function zagraj(gra: Gra, t: number): Mina {
  switch (gra) {
    case 'zamiera': {
      // Najpierw nic nie zauważa, a potem zauważa wszystko
      const oczy = skok(t, [[0, 0.2, 0], [0.55, 0, -0.75], [1.35, 0.9, 0], [1.95, -0.9, 0], [2.6, 0, -0.5], [3.4, 0, 0.1]])
      return t < 0.6
        ? {mina: 'luz', oczy, mruga: mrug(t, 0.2)}
        : {mina: 'szok', sila: gladko(0.6, 0.74, t), oczy, glowa: [0.05 - 0.09 * exp(-(t - 0.6) * 6), -oczy[0] * 0.25], mruga: mrug(t, 1.7, 3.1, 3.4)}
    }
    case 'patrzy':
      return {mina: 'zwykla', oczy: [0, -0.7], glowa: [0.1, 0, 0.12 * gladko(1, 1.5, t)], mruga: mrug(t, 0.7, 2.2, 2.45)}
    case 'panikuje':
      return {mina: 'szok', oczy: [sin(t * 5.2) * 0.8, 0], glowa: [0, sin(t * 5.2) * 0.42], macha: gladko(0, 0.25, t), gada: 1}
    case 'telefon':
      return {mina: t % 3.2 < 1.7 ? 'zwykla' : 'smutek', oczy: skok(t, [[0, 0.4, 0.4], [1.1, -0.3, 0], [2, 0.7, 0.1]]), telefon: true, gada: t % 1.9 < 1.15 ? 1 : 0, mruga: mrug(t, 0.9, 2.3), glowa: [0, 0.1]}
    case 'ulga':
      return {mina: 'smiech', sila: gladko(0, 0.2, t), macha: gladko(0.1, 0.35, t), glowa: [-0.12, sin(t * 4) * 0.15, sin(t * 8) * 0.08]}
    case 'mysli':
      return {mina: 'wysilek', oczy: skok(t, [[0, 0.6, 0.7], [1.3, -0.6, 0.7], [2.2, 0, -0.6]]), glowa: [-0.1 + 0.18 * gladko(2.1, 2.4, t), 0, 0.16 * sin(t * 1.4)], mruga: mrug(t, 1.15, 2.1)}
    case 'udaje':
      return {mina: 'luz', oczy: skok(t, [[0, 0.85, 0.2], [1.6, 0, -0.5], [1.95, 0.85, 0.3]]), glowa: [-0.06, 0.34 - 0.3 * (gladko(1.6, 1.7, t) - gladko(1.95, 2.05, t)), 0.05 * sin(t * 2)], mruga: mrug(t, 1)}
  }
}

/** Przekaźnik kierunkowskazów w rytm świateł awaryjnych z `plac.ts` */
const TYKA = (sekund: number, g = -9): Dzwiek[] =>
  Array.from({length: floor(sekund * 3)}, (_, i) => ({t: i / 3, d: `ui-klik-${1 + (i % 2)}`, g, tempo: i % 2 ? 0.72 : 0.86}))

const DZWONI = (od: number, dokad: number, g = -16): Dzwiek => ({t: od, d: 'przejazd', do: dokad, g})

/** Zbliżenie musi pamiętać, co było przed nim: wyłamany szlaban albo miasto zamiast wsi */
const tlo = (o: Opcje): Partial<Stan> => ({...(o.wolny && {szlaban: [0, 0]}), ...(o.miasto && {miasto: 1, wies: 0})})

/** Do przodu, do tyłu, i tak w kółko: sprawdza, czy szlaban nadal tam jest */
const wacha = (t: number, o = 1): number => sin(t * 2.1) * 0.062 * o * gladko(0, 0.8, t)

export const UJECIA: Record<string, Ujecie3d> = {
  // --- Twarze ---

  /** Zbliżenie na Zenka zza szlabanu */
  mina: {
    dlugosc: 5,
    dzwieki: o => [...(o.wolny ? [] : [DZWONI(0, 5, -20)]), ...(o.awaryjne ? TYKA(5) : [])],
    kadr(t, o) {
      const z = o.z === undefined ? 1 : Number(o.z)
      const k = wprost(t, 5, [0, [0.3, 0.44, 1.72 * z], [0, 0.475, 0], 28], [0, [0.17, 0.42, 1.36 * z], [0, 0.465, 0], 28])
      return {
        ujecie: blisko(k, t, {przed: 0.34, za: 0.9}),
        nastroj: pora(o),
        stan: {zenek: zagraj((o.gra as Gra | undefined) ?? 'zamiera', t), auto: {z: 0.02, trzesie: 0.5, awaryjne: Boolean(o.awaryjne)}, ...tlo(o)}
      }
    }
  },

  /** Oczy na całą szerokość ekranu: do uderzeń montażowych */
  oczy: {
    dlugosc: 3,
    kadr(t, o) {
      const k = wprost(t, 3, [0, [0.03, 0.42, 0.98], [0, 0.46, 0], 27], [0, [0.03, 0.42, 0.84], [0, 0.45, 0], 26])
      return {ujecie: blisko(k, t, {przed: 0.16, za: 0.3}), nastroj: pora(o), stan: {zenek: zagraj((o.gra as Gra | undefined) ?? 'zamiera', t), auto: {z: 0, trzesie: 0.3}, ...tlo(o)}}
    }
  },

  // --- Szlaban ---

  /** Szlaban opada prosto przed kamerą i odbija się jak linijka od ławki */
  opada: {
    dlugosc: 4,
    chwile: {rusza: 0.3, trzask: 1.12},
    dzwieki: () => [DZWONI(0, 4, -13), {t: 1.08, d: 'semafor', g: -3}, {t: 1.1, d: 'pukanie-1', g: -8}],
    kadr(t, o) {
      const pada = gladko(0.3, 1.12, t) ** 1.6
      const drzy = t > 1.12 ? sin((t - 1.12) * 24) * 0.05 * exp(-(t - 1.12) * 4.6) : 0
      const k = wprost(t, 4, [0, [-0.12, 0.36, 2.0], [0.07, 0.56, 0.3], 36], [0, [0.02, 0.35, 1.66], [0.08, 0.5, 0.3], 35])
      return {
        ujecie: blisko({...k, oko: wstrzas(k.oko, t - 1.12, 0.012)}, t, {przed: 0.5, za: 1.1}),
        nastroj: pora(o),
        stan: {szlaban: [pada - abs(drzy), 1], zenek: zagraj('zamiera', t), auto: o.pusto ? null : {z: -0.02}}
      }
    }
  },

  /** Tabliczka „WYŁAM MNIE!”, a potem ostrość idzie na tego, kto jej nie czyta */
  tabliczka: {
    dlugosc: 5,
    chwile: {ostrosc: 1.7},
    dzwieki: () => [DZWONI(0, 5, -20)],
    kadr(t, o) {
      const k = wprost(t, 5, [0, [1.12, 0.42, 2.8], [0.38, 0.5, 0.5], 34], [0, [1.04, 0.41, 2.55], [0.36, 0.48, 0.5], 34])
      const p = o.stoi ? 0 : gladko(1.7, 2.1, t)
      return {
        ujecie: blisko(k, t, {ostrosc: mix(2.16, 2.85, p), przed: mix(0.5, 0.3, p), za: mix(0.36, 1, p)}),
        nastroj: pora(o),
        stan: {zenek: zagraj((o.gra as Gra | undefined) ?? 'udaje', t), auto: o.pusto ? null : {z: 0, trzesie: 0.4, awaryjne: Boolean(o.awaryjne)}}
      }
    }
  },

  /** Dwa czerwone światła jak oczy, a tabliczka jak usta: tak patrzy szlaban */
  swiatla: {
    dlugosc: 4,
    dzwieki: () => [DZWONI(0, 4, -14)],
    kadr(t, o) {
      const k = wprost(t, 4, [0, [0.34, 0.44, 2.25], [0.5, 0.58, 0.6], 31], [0, [0.38, 0.46, 1.9], [0.5, 0.58, 0.6], 31])
      return {ujecie: blisko(k, t, {przed: 0.4, za: 0.9}), nastroj: pora(o), stan: {auto: null}}
    }
  },

  /** Kamera przykręcona do szlabanu: tak wygląda świat, gdy się opada */
  oczamiszlabanu: {
    dlugosc: 4,
    chwile: {trzask: 1.3},
    dzwieki: () => [DZWONI(0, 4), {t: 1.26, d: 'semafor', g: -3}],
    kadr(t, o) {
      const pada = gladko(0.35, 1.3, t) ** 1.5
      const kat = (1 - pada) * 1.42
      const r = 0.42
      const [x, y] = [0.46 - cos(kat) * r, 0.36 + sin(kat) * r]
      const k = {oko: [x + 0.02, y + 0.02, 0.62] as Vec, cel: [mix(-0.4, 0, pada), mix(1.0, 0.36, pada), 0] as Vec, kat: 52}
      return {
        ujecie: blisko({...k, oko: wstrzas(k.oko, t - 1.3, 0.02)}, t, {przed: 0.4, za: 3, ostrosc: 0.7}),
        nastroj: pora(o),
        stan: {szlaban: [pada, 1], zenek: zagraj('zamiera', t - 0.7), auto: {z: -0.05}}
      }
    }
  },

  // --- Wjazd i czekanie ---

  /** Auto wjeżdża ze wsi, z przodu i z tyłu opadają szlabany */
  wjazd: {
    dlugosc: 5,
    chwile: {wjezdza: 1.45, przod: 1.75, tyl: 2.5},
    dzwieki: () => [
      {t: 0, d: 'silnik', do: 1.6, g: -9},
      DZWONI(0.5, 5, -13),
      {t: 1.42, d: 'hamulec', g: -13, tempo: 1.3},
      {t: 1.75, d: 'semafor', g: -4},
      {t: 2.5, d: 'semafor', g: -4}
    ],
    kadr(t, o) {
      const z = t < 1.5 ? -7.6 * (1 - t / 1.5) ** 1.7 : 0
      const nurek = t < 1.5 ? 0 : -0.09 * sin((t - 1.5) * 13) * exp(-(t - 1.5) * 5)
      const k = tor(t, [
        [0, [-0.18, 0.36, 2.35], [0.02, 0.6, -1.4], 37],
        [2.2, [-0.3, 0.44, 2.15], [0.02, 0.56, 0], 36],
        [5, [-0.26, 0.44, 1.95], [0.02, 0.53, 0], 35]
      ])
      return {
        ujecie: szeroko(k, t, {przed: 1.4, za: 6, cien: [0, 0, -1, 7]}),
        nastroj: pora(o),
        stan: {
          auto: {z, nurek, trzesie: t > 1.5 ? 0.6 : 1},
          szlaban: [gladko(0.95, 1.75, t) ** 1.5, gladko(1.7, 2.5, t) ** 1.5],
          zenek: t < 1.7 ? {mina: 'luz'} : zagraj('zamiera', t - 1.2),
          widzow: Number(o.widzow ?? 0)
        }
      }
    }
  },

  /** Plan ogólny z bohaterem, pociągiem w tle i tym całym wahaniem */
  waha: {
    dlugosc: 8,
    rozbieg: 2.5,
    chwile: {klakson: 1.2},
    dzwieki: () => [DZWONI(0, 8), {t: 1.2, d: 'klakson-2', g: -9}, {t: 3.1, d: 'klakson-3', g: -10}, {t: 0, d: 'silnik', do: 8, g: -22}],
    kadr(t, o) {
      const k = wprost(t, 8, [0, [-2.35, 1.05, 2.6], [0.3, 0.72, -0.4], 41], [0, [-1.75, 0.82, 2.15], [0.2, 0.55, -0.25], 39])
      const z = wacha(t)
      return {
        ujecie: szeroko(k, t),
        nastroj: pora(o),
        stan: {
          auto: {z, trzesie: 1, awaryjne: Boolean(o.awaryjne)},
          zenek: zagraj((o.gra as Gra | undefined) ?? 'panikuje', t),
          widzow: Number(o.widzow ?? 4),
          gesty: [{kto: 0, od: 0.5, co: 'krzyk'}, {kto: 3, od: 1.2, co: 'smieje'}, {kto: 0, od: 2.4, co: 'krzyk'}, {kto: 0, od: 4.6, co: 'krzyk'}, {kto: 3, od: 5, co: 'smieje'}],
          pociag: {sklad: (o.sklad as Sklad | undefined) ?? 'parowoz', s: Number(o.s ?? -13.5) + t * 1.3, tempo: 2}
        }
      }
    }
  },

  /** Zenek ostrożnie dotyka szlabanu zderzakiem i natychmiast przeprasza */
  dotyka: {
    dlugosc: 4,
    chwile: {styk: 1.05},
    dzwieki: () => [DZWONI(0, 4), {t: 1.05, d: 'pukanie-2', g: -6}, {t: 1.5, d: 'klakson-2', g: -12}],
    kadr(t, o) {
      const z = 0.19 * gladko(0.1, 1.05, t) - 0.28 * gladko(1.1, 1.45, t) + 0.02 * sin(max(0, t - 1.5) * 3)
      const k = wprost(t, 4, [0, [-1.3, 0.4, 1.25], [0, 0.42, 0.2], 32], [0, [-1.18, 0.4, 1.3], [0, 0.42, 0.18], 32])
      const drgnal = t > 1.05 ? sin((t - 1.05) * 26) * 0.045 * exp(-(t - 1.05) * 5) : 0
      return {
        ujecie: blisko(k, t, {przed: 0.6, za: 1.6}),
        nastroj: pora(o),
        stan: {auto: {z, trzesie: 0.5}, szlaban: [1 - abs(drgnal), 1], zenek: t < 1.05 ? {mina: 'wysilek', oczy: [0, -0.6]} : {mina: 'szok', sila: 1, macha: gladko(1.2, 1.4, t) * 0.7, glowa: [0, 0]}}
      }
    }
  },

  // --- Pociąg ---

  /** Długi obiektyw wzdłuż toru: za małym czerwonym autem rośnie lokomotywa */
  pociag: {
    dlugosc: 9,
    rozbieg: 3,
    chwile: {gwizd: 1.4},
    dzwieki: () => [{t: 1.4, d: 'gwizd-parowy', g: -7}, {t: 0, d: 'para', do: 9, g: -13}, DZWONI(0, 9, -18)],
    kadr(t, o) {
      const s = Number(o.s ?? -9.2) + t * Number(o.v ?? 0.86)
      const k = wprost(t, 9, [0, [-3.3, 0.62, 0.5], [0.4, 0.5, -0.02], 20], [0, [-2.9, 0.56, 0.42], [0.4, 0.47, -0.02], 20])
      return {
        ujecie: szeroko(k, t, {ostrosc: mix(3, 3.6, gladko(0, 5, t)), przed: 1.2, za: 5, rozmycie: 0.6, mgla: [12, 60], cien: [2, 0, -0.5, 6]}),
        nastroj: pora(o),
        stan: {auto: {z: wacha(t), trzesie: 1, awaryjne: Boolean(o.awaryjne)}, zenek: zagraj('panikuje', t), pociag: {sklad: (o.sklad as Sklad | undefined) ?? 'parowoz', s, tempo: 2.4}}
      }
    }
  },

  /** Pociąg wychodzi zza drzew, a szlabany już leżą */
  nadjezdza: {
    dlugosc: 7,
    rozbieg: 3,
    chwile: {gwizd: 0.5},
    dzwieki: () => [{t: 0.5, d: 'gwizd-parowy', g: -9}, {t: 0, d: 'para', do: 7, g: -15}, {t: 0, d: 'tory', do: 7, g: -18}],
    kadr(t, o) {
      const k = wprost(t, 7, [0, [4.2, 0.55, 1.25], [6.6, 1.05, -5.4], 36], [0, [4.0, 0.62, 1.3], [5.4, 0.85, -3.4], 36])
      return {ujecie: szeroko(k, t, {przed: 5, za: 12, cien: [6, 0, -5, 9]}), nastroj: pora(o), stan: {auto: null, pociag: {sklad: (o.sklad as Sklad | undefined) ?? 'parowoz', s: -12.5 + t * 1.7, tempo: 2.4}}}
    }
  },

  /** Skład przelatuje przez pusty przejazd, a Zenek oddycha już po drugiej stronie */
  mija: {
    dlugosc: 5,
    rozbieg: 1.4,
    dzwieki: () => [{t: 0, d: 'tory', do: 5, g: -7}, {t: 0, d: 'para', do: 5, g: -9}, {t: 0.2, d: 'gwizd-parowy', g: -9}, {t: 1.6, d: 'oklaski', g: -11}],
    kadr(t, o) {
      const k = wprost(t, 5, [0, [0.62, 0.46, 3.85], [0.04, 0.54, 1.62], 35], [0, [0.46, 0.46, 3.6], [0.03, 0.52, 1.62], 34])
      return {
        ujecie: blisko(k, t, {przed: 0.9, za: 2.6, rozmycie: 0.8, cien: [0, 0, 0, 6], ostrosc: 2.15}),
        nastroj: pora(o),
        stan: {
          auto: {z: 1.62, trzesie: 0.6, kat: -PI / 2 + 0.12},
          trzask: t + 1.2,
          zenek: zagraj('ulga', t),
          widzow: Number(o.widzow ?? 9),
          gesty: Array.from({length: 9}, (_, i) => ({kto: i, od: 0.1 + los(i, 51) * 0.5, co: i % 3 === 1 ? 'tanczy' : 'kibicuje'}) as const),
          pociag: {sklad: (o.sklad as Sklad | undefined) ?? 'parowoz', s: 1.2 + t * 4.4, tempo: 4.4}
        }
      }
    }
  },

  // --- Wyłamanie ---

  /** To, na co wszyscy czekają. Trzask jest w 1,2 s, a reszta ma sens w zwolnieniu. */
  wylamanie: {
    dlugosc: 4,
    chwile: {rusza: 0.7, trzask: 1.2},
    dzwieki: () => [
      DZWONI(0, 1.2, -14),
      {t: 0.55, d: 'poslizg-1', g: -8},
      {t: 1.17, d: 'szlaban-trzask-1', g: 9},
      {t: 1.2, d: 'szczatki-1', g: 1},
      {t: 0.7, d: 'silnik', do: 2.6, g: -7, tempo: 1.35}
    ],
    kadr(t, o) {
      const g = max(0, t - 0.7)
      // Do szlabanu coraz szybciej, a za nim już tylko siłą rozpędu
      const z = t < 1.2 ? -0.02 - 0.05 * gladko(0.2, 0.6, t) + 1.02 * g ** 2.05 : 0.177 + 0.98 * (t - 1.2) - 0.09 * (t - 1.2) ** 2
      const po = t - 1.2
      const zBoku = o.z === 'boku'
      const k = zBoku
        ? tor(t, [[0, [1.5, 0.36, 1.15], [0.02, 0.3, 0.12], 33], [1.2, [1.42, 0.34, 1.4], [0.02, 0.36, 0.4], 34], [2.8, [1.25, 0.42, 2.9], [0.02, 0.42, 1.55], 35]])
        : tor(t, [[0, [-0.4, 0.33, 2.05], [0.02, 0.47, 0.1], 35], [1.2, [-0.44, 0.31, 1.95], [0.02, 0.46, 0.25], 35], [2.8, [-0.62, 0.42, 3.5], [0.02, 0.5, 1.6], 36]])
      return {
        ujecie: blisko({...k, oko: wstrzas(k.oko, po, 0.05)}, t, {przed: 0.9, za: 2.2, rozmycie: 0.8, cien: [0, 0, 0.8, 4.6]}),
        nastroj: pora(o),
        stan: {
          auto: {z, trzesie: 1, nurek: t > 0.7 && t < 1.2 ? 0.05 : -0.05 * exp(-max(0, po) * 5) * gladko(1.2, 1.25, t), x: -0.02},
          trzask: po,
          zenek: t < 1.15 ? {mina: 'placz', sila: 1, glowa: [0.12, 0]} : t < 1.75 ? {mina: 'szok', glowa: [-0.1, 0], macha: gladko(1.2, 1.4, t)} : zagraj('ulga', t - 1.75),
          widzow: Number(o.widzow ?? 0),
          gesty: Array.from({length: 10}, (_, i) => ({kto: i, od: 1.25 + los(i, 52) * 0.3, co: 'kibicuje'}) as const),
          odlamki: zBoku ? [0.5, 0.9] : [-0.35, 1.25],
          pociag: o.pociag ? {sklad: 'parowoz', s: -5.5 + t * 2, tempo: 3} : null
        }
      }
    }
  },

  /** Sam moment trzasku, od pierwszej klatki, kamera przy ziemi: otwarcie, które zatrzymuje kciuk */
  trzask: {
    dlugosc: 3,
    rozbieg: 0.5,
    chwile: {trzask: 0.06},
    dzwieki: () => [{t: 0.03, d: 'szlaban-trzask-2', g: 9}, {t: 0.06, d: 'szczatki-2', g: -1}, {t: 0, d: 'silnik', do: 2.4, g: -8, tempo: 1.3}],
    kadr(t, o) {
      const z = 0.17 + max(0, t + 0.12) * 0.98 - 0.08 * max(0, t) ** 2
      const k = tor(t, [[0, [0.3, 0.2, 1.62], [0, 0.44, 0.3], 41], [1.6, [0.56, 0.26, 3.2], [0, 0.46, 1.5], 40]])
      return {
        ujecie: blisko({...k, oko: wstrzas(k.oko, t - 0.06, 0.03)}, t, {przed: 0.8, za: 2.4, rozmycie: 0.85, cien: [0, 0, 0.8, 4.4]}),
        nastroj: pora(o, 'zachod'),
        stan: {auto: {z, trzesie: 1, nurek: 0.04}, trzask: t - 0.06, odlamki: [0.15, 1.1], zenek: {mina: 'szok', macha: 1, glowa: [-0.12, 0]}, widzow: Number(o.widzow ?? 0), gesty: [0, 2, 3].map(kto => ({kto, od: 0.1, co: 'kibicuje'}) as const)}
      }
    }
  },

  // --- Tłum i krowa ---

  /** Wieś, która wie, co trzeba zrobić, i mówi o tym głośno */
  gapie: {
    dlugosc: 5,
    chwile: {krzyk: 0.45},
    dzwieki: o => (o.tlum ? [{t: 0.1, d: 'oklaski', g: -7}, {t: 1.2, d: 'smiech-2', g: -10}] : [DZWONI(0, 5, -19), {t: 0.45, d: 'mamrot-1', g: -9}, {t: 1.1, d: 'mamrot-3', g: -9, bok: 0.4}, {t: 2, d: 'smiech-1', g: -11}]),
    kadr(t, o) {
      // `tlum`: szerzej i już po wszystkim, więc zamiast krzyku są brawa
      const k = o.tlum
        ? wprost(t, 5, [0, [-0.06, 0.6, 0.56], [1.4, 0.5, -0.9], 54], [0, [0.06, 0.58, 0.44], [1.42, 0.5, -0.92], 53])
        : wprost(t, 5, [0, [-0.1, 0.44, 0.95], [1.18, 0.52, -0.86], 37], [0, [0.1, 0.44, 0.72], [1.2, 0.5, -0.86], 36])
      const dym = o.dymek === undefined ? 'WYŁAM SZLABAN!' : String(o.dymek)
      return {
        ujecie: blisko(k, t, {ostrosc: o.tlum ? 2 : 2.1, przed: 0.7, za: 1.5, rozmycie: 0.8}),
        nastroj: pora(o),
        stan: {
          auto: o.tlum ? null : {z: 0, trzesie: 0.5},
          widzow: 10,
          ...(o.tlum && {trzask: t + 4}),
          gesty: o.tlum
            ? [2, 3, 9, 7, 1].flatMap(kto => [{kto, od: 0.05 + los(kto, 53) * 0.3, co: 'kibicuje'}, {kto, od: 1.7 + los(kto, 54) * 0.3, co: 'tanczy'}] as const)
            : [{kto: 2, od: 0.45, co: 'krzyk'}, {kto: 3, od: 0.9, co: 'smieje'}, {kto: 9, od: 0.6, co: 'krzyk'}, {kto: 2, od: 2, co: 'krzyk'}, {kto: 9, od: 2.4, co: 'krzyk'}],
          dymki: dym && !o.tlum ? [{tekst: dym, x: 1.2, y: 0.52, z: -0.86, k: gladko(0.4, 0.62, t), tall: 0.15}] : [],
          zenek: zagraj('udaje', t)
        }
      }
    }
  },

  /** Krowa na torach: ktoś krzyczy, krowa schodzi. Całość trwa tyle, ile powinna. */
  krowa: {
    dlugosc: 6,
    chwile: {krzyk: 1.5, schodzi: 2},
    dzwieki: () => [{t: 0.15, d: 'krowa-1', g: -4}, {t: 1.5, d: 'mamrot-2', g: -6}, {t: 2.1, d: 'krowa-3', g: -10}],
    kadr(t, o) {
      const idzie = gladko(2, 3.6, t)
      const k = tor(t, [[0, [0.36, 0.38, 1.55], [0, 0.31, 0], 32], [1.4, [0.28, 0.38, 1.42], [0, 0.29, 0], 32], [3.4, [-0.25, 0.62, 3.1], [-0.95, 0.52, 0.5], 40]])
      return {
        ujecie: blisko(k, t, {przed: 0.8, za: 2.6, rozmycie: 0.85}),
        nastroj: pora(o),
        stan: {
          auto: null,
          szlaban: [0, 0],
          krowa: {x: mix(0, -1.15, idzie), z: mix(0, 0.62, idzie), kat: mix(-PI / 2 + 0.35, -PI + 0.55, gladko(1.7, 2.4, t)), krok: idzie > 0 && idzie < 1 ? 1 : 0, glowa: 0},
          widzow: 2,
          gesty: [{kto: 1, od: 1.5, co: 'krzyk'}]
        }
      }
    }
  },

  /** Ta sama krowa wróciła i patrzy w obiektyw, a za nią ktoś z prawem jazdy macha rękami */
  krowapatrzy: {
    dlugosc: 5,
    dzwieki: o => [...(o.sama ? [] : [DZWONI(0, 5, -20)]), {t: 2.4, d: 'krowa-2', g: -9}],
    kadr(t, o) {
      const k = wprost(t, 5, [0, [-0.02, 0.56, 3.45], [-0.14, 0.55, 0.6], 40], [0, [0, 0.54, 3.2], [-0.14, 0.54, 0.6], 40])
      return {ujecie: blisko(k, t, {ostrosc: 2, przed: 0.8, za: 1.8, rozmycie: 0.8, cien: [0, 0, 0.8, 4.6]}), nastroj: pora(o), stan: {auto: o.sama ? null : {z: wacha(t), trzesie: 1, awaryjne: true}, ...(o.sama && {trzask: t + 5}), zenek: zagraj('panikuje', t), krowa: {x: -0.3, z: 1.15, kat: -PI / 2 + 0.3 + 0.08 * sin(t * 1.4), glowa: 0.05 + 0.03 * sin(t * 2.2)}}}
    }
  },

  // --- Korek ---

  /** Jazda wzdłuż kolejki od końca do tego, przez kogo wszyscy stoją */
  korek: {
    dlugosc: 9,
    chwile: {pierwszy: 6.4},
    dzwieki: () => [0.15, 0.7, 1.5, 2.1, 2.9, 3.6, 4.3, 5].map((t, i) => ({t, d: `klakson-${(i % 3) + 1}`, g: -9 - (i % 2) * 3, bok: i % 2 ? 0.3 : -0.3, tempo: 0.86 + (i % 4) * 0.12})),
    kadr(t, o) {
      const koniec = MIEJSCA[KOREK.length - 1]!
      const p = gladko(0, 6.6, t)
      const z = mix(koniec + 0.1, -0.1, p)
      // Pasem obok, przodem do twarzy; przed przejazdem omija maszt
      const k = {oko: [mix(0.46, 0.1, gladko(-0.7, -0.1, z)), 0.62 + 0.5 * gladko(-2.4, -1.5, z) * (1 - gladko(-0.9, -0.3, z)), z + 1.45] as Vec, cel: [mix(-0.12, 0, p), 0.5, z] as Vec, kat: 42}
      const trabi: Record<number, number> = {}
      ;[0.15, 0.7, 1.5, 2.1, 2.9, 3.6, 4.3, 5].forEach((od, i) => {
        const kto = KOREK.length - 1 - i
        trabi[kto] = t > od && t < od + 0.6 ? sin(((t - od) / 0.6) * PI) : 0
      })
      return {
        ujecie: blisko(k, t, {przed: 1, za: 3, rozmycie: 0.7, cien: [0, 0, z, 5]}),
        nastroj: pora(o),
        stan: {korek: KOREK.length, trabi, auto: {z: 0, trzesie: 0.4, awaryjne: true}, zenek: zagraj('udaje', max(0, t - 5.4)), wies: 1}
      }
    }
  },

  /** Kolejka od tyłu, z okna ostatniego: nikt nie wie, na co się czeka */
  koniec: {
    dlugosc: 4,
    dzwieki: () => [{t: 0.1, d: 'klakson-1', g: -7}, {t: 0.8, d: 'klakson-3', g: -9, bok: -0.3}, {t: 1.5, d: 'klakson-2', g: -9, bok: 0.4}, {t: 2.1, d: 'trabka-tir', g: -13}],
    kadr(t, o) {
      const z = MIEJSCA[KOREK.length - 1]!
      const k = wprost(t, 4, [0, [-0.36, 0.8, z - 1.5], [0.04, 0.5, z + 2.6], 40], [0, [-0.34, 1.05, z - 1.25], [0.04, 0.42, z + 2.8], 40])
      return {
        ujecie: szeroko(k, t, {przed: 1.4, za: 7, ostrosc: 1.6, cien: [0, 0, z + 2, 7]}),
        nastroj: pora(o),
        stan: {korek: KOREK.length, trabi: Object.fromEntries(KOREK.map((_, i) => [i, max(0, sin(t * 3 + i * 1.7)) ** 3])), auto: {z: 0}}
      }
    }
  },

  /** Z góry: przejazd, kolejka i wieś, przez którą ona idzie */
  zgory: {
    dlugosc: 6,
    dzwieki: () => [DZWONI(0, 6, -22), {t: 0.6, d: 'klakson-1', g: -16}, {t: 1.7, d: 'klakson-3', g: -18}, {t: 2.4, d: 'trabka-tir', g: -20}],
    kadr(t, o) {
      const k = tor(t, [[0, [0.7, 1.5, 1.7], [0, 0.2, -0.2], 38], [5, [2.5, 6.2, 3.8], [-0.05, 0, -2.5], 42]])
      return {
        ujecie: szeroko(k, t, {przed: 4, za: 14, rozmycie: 0.4, cien: [0, 0, -4, 12]}),
        nastroj: pora(o),
        stan: {korek: Number(o.korek ?? KOREK.length), trabi: Object.fromEntries(KOREK.map((_, i) => [i, max(0, sin(t * 3 + i * 1.7)) ** 3])), auto: {z: wacha(t), awaryjne: true}, zenek: zagraj('panikuje', t), widzow: Number(o.widzow ?? 4)}
      }
    }
  },

  // --- Świat ---

  /** Kadr stoi, Zenek stoi, a za nim łąka zamienia się w metropolię. `od` i `do` to etapy 0..1, a `czeka` to sekundy przed pierwszą budową. */
  miasto: {
    dlugosc: 12,
    dzwieki: () => [DZWONI(0, 12, -24), {t: 0.4, d: 'mlotek-1', g: -12}, {t: 1.6, d: 'mlotek-2', g: -12}, {t: 3, d: 'mlotek-3', g: -11}, {t: 4.6, d: 'zburz-1', g: -14}, {t: 6.4, d: 'dzwig', do: 9, g: -15}, {t: 10, d: 'miasto', do: 12, g: -14}],
    kadr(t, o) {
      const p = Number(o.od ?? 0) + (Number(o.do ?? 1) - Number(o.od ?? 0)) * max(0, min(1, (t - Number(o.czeka ?? 0)) / Number(o.czas ?? 11)))
      const k = tor(p, [[0, [0.6, 0.62, 2.85], [0.14, 0.86, -0.4], 42], [0.5, [0.62, 0.62, 3.05], [0.14, 1.02, -0.4], 44], [1, [0.66, 0.6, 3.4], [0.14, 1.3, -0.5], 48]])
      const dzien = p < 0.4 ? mieszaj(PORY.rano, PORY.poludnie, gladko(0, 0.4, p)) : p < 0.75 ? mieszaj(PORY.poludnie, PORY.zachod, gladko(0.45, 0.72, p)) : mieszaj(PORY.zachod, PORY.noc, gladko(0.76, 0.94, p))
      return {
        ujecie: szeroko(k, t, {przed: 2.2, za: 12, rozmycie: 0.45, mgla: [26, 90], cien: [0, 0, -4, 14], ostrosc: 3.4}),
        nastroj: dzien,
        stan: {miasto: p, wies: 0, auto: {z: wacha(t, 0.4), trzesie: 0.5, awaryjne: true}, zenek: zagraj((o.gra as Gra | undefined) ?? 'udaje', t % 4), widzow: Number(o.widzow ?? 0)}
      }
    }
  },

  /** Świat składa się z niczego: tor, droga, szlabany, na końcu kierowca */
  buduje: {
    dlugosc: 12,
    rozbieg: 1,
    chwile: {tor: 0.4, droga: 1.5, pociag: 2.2, szlaban: 5, wies: 5.8, auto: 7.6, stoi: 9},
    dzwieki: () => [
      {t: 0.4, d: 'trakcja-1', g: -4},
      {t: 0.55, d: 'mlotek-1', g: -6},
      {t: 1.5, d: 'zburz-2', g: -9},
      {t: 2.2, d: 'gwizd-parowy', g: -8},
      {t: 2.1, d: 'tory', do: 5.2, g: -9},
      {t: 2.1, d: 'para', do: 5.2, g: -11},
      {t: 5.02, d: 'pukanie-1', g: -2},
      {t: 5.05, d: 'szczatki-3', g: -10},
      {t: 5.8, d: 'zbierz-1', g: -8},
      {t: 7.62, d: 'drzwi-auta-1', g: 0},
      {t: 8.1, d: 'klakson-2', g: -8},
      DZWONI(8.2, 12, -13),
      {t: 9, d: 'semafor', g: -3}
    ],
    kadr(t, o) {
      const spada = (od: number): number => {
        const k = t - od
        if (k < 0) return 3
        const g = max(0, 2.2 - 14 * k * k)
        if (g > 0) return g
        const po = k - Math.sqrt(2.2 / 14)
        return max(0, abs(sin(po * 15)) * 0.16 * exp(-po * 6))
      }
      const k = tor(t, [
        [0, [-0.9, 0.85, 3.3], [0.1, 0.62, -0.6], 38],
        [4.8, [-1.05, 0.8, 3.2], [0.1, 0.62, -0.5], 37],
        [7.4, [0.45, 0.56, 2.35], [0.02, 0.5, -0.1], 35],
        [9.2, [0.34, 0.47, 1.75], [0, 0.42, 0], 32],
        [12, [0.24, 0.44, 1.35], [0, 0.4, 0], 29]
      ])
      const y = spada(7.25)
      return {
        ujecie: szeroko({...k, oko: wstrzas(wstrzas(k.oko, t - 5.02, 0.03), t - 7.63, 0.03)}, t, {przed: 1.4, za: mix(9, 2.2, gladko(7, 10, t)), rozmycie: 0.7, cien: [0, 0, -1, 8]}),
        nastroj: pora(o),
        stan: {
          tor: gladko(0.4, 0.85, t),
          ulica: gladko(1.5, 1.8, t),
          przejazd: max(0, min(1, (t - 4.7) / 0.62)),
          wies: max(0, min(1, (t - 5.8) / 0.8)),
          szlaban: [gladko(8.3, 9, t) ** 1.6, gladko(8.45, 9.15, t) ** 1.6],
          auto: t < 7.25 ? null : {z: 0, y, trzesie: 0.6},
          zenek: t < 9 ? {mina: 'radosc', macha: gladko(7.8, 8, t) * (1 - gladko(8.6, 8.8, t))} : zagraj('zamiera', t - 8.7),
          pociag: t > 1.9 && t < 6 ? {sklad: (o.sklad as Sklad | undefined) ?? 'parowoz', s: -1.4 + (t - 2.2) * 5.4, tempo: 4.4} : null
        }
      }
    }
  },

  /** Pod planszę końcową: ten sam przejazd, tylko już wolny. Albo wcale nie. */
  final: {
    dlugosc: 6,
    dzwieki: () => [],
    kadr(t, o) {
      const k = wprost(t, 6, [0, [0, 0.92, 4.1], [0, 0.98, -1], 44], [0, [0, 0.9, 3.7], [0, 0.94, -1], 44])
      return {
        ujecie: szeroko(k, t, {ostrosc: 3.6, przed: 1.6, za: 14, rozmycie: 0.6, cien: [0, 0, -2, 9]}),
        nastroj: pora(o, 'zachod'),
        stan: {auto: {z: o.wolny ? 0.8 : 0, trzesie: 0.4, awaryjne: !o.wolny}, szlaban: o.wolny ? [0, 0] : [1, 1], zenek: o.wolny ? {mina: 'radosc', macha: 0.5 + 0.5 * sin(t * 2)} : zagraj('udaje', t), widzow: Number(o.widzow ?? 4), gesty: [{kto: 0, od: 0.2, co: 'macha'}, {kto: 3, od: 0.5, co: 'macha'}]}
      }
    }
  }
}

export const pelny = (s: Partial<Stan>): Stan => ({...ZWYKLY, ...s})
export const zaokraglij = (v: number): number => floor(v * 1000) / 1000
