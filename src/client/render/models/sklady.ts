// Gdzie na magazynach, w zakładach i na rampach leży towar. Same liczby, w układzie modelu: front na +Z, a przy przystanku tor
// albo jezdnia przez z = 0. Model zostawia tu wolne miejsce, a sterty, hałdy i światła dokłada `render/zapasy.ts`.

/** Rozmiary stanowisk: bok i wysokość sterty. Są tylko trzy, bo każda sterta to osobna siatka dla każdego towaru. */
export const ROZMIARY = {s: [0.3, 0.26], m: [0.44, 0.42], l: [0.54, 0.54]} as const

/** Stanowisko na jedną stertę */
export interface Stos {
  x: number
  z: number
  /** Na czym leży; brak = na ziemi albo na wierzchu rampy */
  y?: number
  duzy: keyof typeof ROZMIARY
}
export interface Halda {
  x: number
  z: number
  r: number
  h: number
}
/** Prostokąt na ścianie, która przechodzi przez (x, z): słupek poziomu albo światło w bramie; `turn` jak w `wall` z klocków */
export interface Pole {
  x: number
  y: number
  z: number
  w: number
  h: number
  turn?: number
  color?: string
}

/** Suwnica bramowa: most jeździ wzdłuż X, a wózek po moście, od toru do składu */
export interface Suwnica {
  typ: 'suwnica'
  x: readonly [number, number]
  /** Nogi mostu i zasięg wózka: nad torem i nad składem */
  nogi: readonly [number, number]
  wozek: readonly [number, number]
  h: number
  kolor: string
  /** Wysięgnik nad wodą zamiast nogi */
  wysiegnik?: true
  kontener?: true
}
/** Żuraw, który obraca się na wieży */
export interface Zuraw {
  typ: 'zuraw'
  x: number
  z: number
  y: number
  zasieg: number
  h: number
  /** Kąty: nad statkiem i nad składem, w radianach od +X w stronę -Z */
  kat: readonly [number, number]
  kolor: string
}
/** Wózek widłowy, który kursuje tam i z powrotem */
export interface Wozek {
  typ: 'wozek'
  z: number
  x: readonly [number, number]
  kolor: string
}
export type Maszyna = Suwnica | Zuraw | Wozek

export interface Sklad {
  stosy?: readonly Stos[]
  /** Układy hałd: na jeden towar, na dwa i na więcej */
  haldy?: readonly (readonly Halda[])[]
  /** Słupki poziomu: pierwszy pokazuje to, czego jest najwięcej */
  slupki?: readonly Pole[]
  /** Światła, które zapalają się po kolei, im więcej jest w środku */
  swiatla?: readonly Pole[]
  maszyny?: readonly Maszyna[]
}

const rzad = (n: number, x0: number, x1: number, z: number, duzy: Stos['duzy']): Stos[] =>
  Array.from({length: n}, (_, i) => ({x: x0 + (i * (x1 - x0)) / (n - 1), z, duzy}))

/** Okna spichlerza: rzędy od dołu, tak jak zapełnia się piętra */
export const OKNA_SPICHLERZA: readonly Pole[] = [0.62, 0.98, 1.34].flatMap(y =>
  [-0.98, -0.66, -0.34, 0.24, 0.58, 0.92].map(x => ({x, y, z: x < 0 ? 0.39 : 0.29, w: 0.15, h: 0.19}))
)

export const SKLADY: Readonly<Record<string, Sklad>> = {
  'plac-skladowy': {
    stosy: [
      {x: -0.62, z: 0.52, duzy: 'm'},
      {x: 0.64, z: 0.52, duzy: 'm'},
      {x: -0.62, z: 0.02, duzy: 'm'},
      {x: 0.64, z: 0.02, duzy: 'm'},
      {x: 0.02, z: -0.62, duzy: 'm'},
      {x: 0.58, z: -0.62, duzy: 'm'}
    ]
  },
  halda: {
    haldy: [
      [{x: 0.12, z: 0.02, r: 0.74, h: 0.76}],
      [
        {x: -0.3, z: 0.1, r: 0.5, h: 0.52},
        {x: 0.5, z: -0.18, r: 0.44, h: 0.48}
      ],
      [
        {x: -0.38, z: 0.34, r: 0.42, h: 0.44},
        {x: 0.5, z: 0.3, r: 0.42, h: 0.44},
        {x: 0.5, z: -0.46, r: 0.4, h: 0.42},
        {x: -0.32, z: -0.42, r: 0.4, h: 0.42}
      ]
    ]
  },
  silos: {
    slupki: [0, -0.52, 0.52].map(kat => ({
      x: -0.09 + Math.sin(kat) * 0.338,
      z: -0.08 + Math.cos(kat) * 0.338,
      y: 0.26,
      w: 0.055,
      h: 0.96,
      turn: kat
    }))
  },
  // Ścianka szesnastokątnego zbiornika, która patrzy w +Z, leży o r·cos(π/16) od jego osi; przed nią jest jeszcze ramka
  'zbiorniki-paliw': {
    slupki: [
      {x: -0.47, z: -0.42 + 0.45 * Math.cos(Math.PI / 16) + 0.016, y: 0.2, w: 0.1, h: 0.56},
      {x: 0.5, z: -0.46 + 0.41 * Math.cos(Math.PI / 16) + 0.016, y: 0.2, w: 0.1, h: 0.76}
    ]
  },
  chlodnia: {
    swiatla: [-0.56, 0, 0.56].map(x => ({x, y: 0.12, z: 0.18, w: 0.3, h: 0.36, color: '#bfe9ff'})),
    stosy: rzad(2, -0.7, -0.24, 0.7, 'm')
  },
  sejf: {
    swiatla: [-0.2, -0.1, 0, 0.1, 0.2].map(x => ({x, y: 0.12, z: 0.25, w: 0.055, h: 0.04, color: '#ffd84a'}))
  },
  'hala-magazyn': {
    swiatla: [-0.96, -0.32, 0.32, 0.96].map(x => ({x, y: 0.03, z: 0.36, w: 0.38, h: 0.44, color: '#ffd89a'})),
    stosy: [
      {x: -1.16, z: 1.1, duzy: 'm'},
      {x: -0.64, z: 1.1, duzy: 'm'},
      {x: 0.64, z: 1.1, duzy: 'm'},
      {x: 1.16, z: 1.1, duzy: 'm'}
    ]
  },
  // Meblościan: rolety idą w górę razem z zapasem, a co się nie zmieściło, stoi na rogu parkingu
  magazyn: {
    swiatla: [-1.04, -0.46, 0.12].map(x => ({x, y: 0.05, z: 0.57, w: 0.4, h: 0.41, color: '#ffe0a8'})),
    stosy: [
      {x: -1.2, z: 0.84, duzy: 'm'},
      {x: -1.2, z: 1.2, duzy: 's'},
      {x: -0.8, z: 1.2, duzy: 's'}
    ]
  },
  'magazyn-port': {
    swiatla: OKNA_SPICHLERZA.map(o => ({...o, color: '#ffcf86'})),
    stosy: [
      {x: -1.14, z: 1.08, duzy: 'm'},
      {x: -0.6, z: 1.08, duzy: 'm'},
      {x: 0.12, z: 1.08, duzy: 'm'}
    ]
  },
  'centrum-log': {
    swiatla: [-1.4, -0.98, -0.56, -0.14, 0.28, 0.7].map(x => ({x, y: 0.13, z: 0.36, w: 0.27, h: 0.32, color: '#fff0c0'})),
    stosy: [...rzad(3, -1.6, -0.6, 1.62, 'm'), {x: 1.2, z: 1.0, duzy: 'm'}, {x: 1.68, z: 1.0, duzy: 'm'}]
  },
  traczka: {
    stosy: [
      {x: -0.66, z: 0.62, duzy: 'm'},
      {x: 0.66, z: 0.62, duzy: 'm'}
    ]
  },
  cegielnia: {
    stosy: [
      {x: -0.7, z: 0.68, duzy: 'm'},
      {x: -0.22, z: 0.68, duzy: 'm'}
    ]
  },
  maszynownia: {
    stosy: [
      {x: -1.14, z: 1.08, duzy: 'm'},
      {x: -0.62, z: 1.08, duzy: 'm'},
      {x: 1.14, z: 1.08, duzy: 'm'}
    ]
  },

  // --- Rampy: y = 0 to wierzch rampy ---
  'rail-ladownia': {
    stosy: [...rzad(5, -2.45, 1.3, 0.86, 'l'), ...rzad(5, -2.45, 1.3, 1.62, 'l')],
    maszyny: [{typ: 'suwnica', x: [-2.6, 1.5], nogi: [-0.43, 2.2], wozek: [0, 1.62], h: 1.42, kolor: '#d9a42a'}]
  },
  'rail-terminal': {
    stosy: [...rzad(8, -4.6, 2.6, 0.9, 'l'), ...rzad(8, -4.6, 2.6, 1.72, 'l')],
    maszyny: [
      {typ: 'suwnica', x: [-4.8, -1.4], nogi: [-0.43, 2.5], wozek: [0, 1.72], h: 1.72, kolor: '#e0502c', kontener: true},
      {typ: 'suwnica', x: [-0.4, 3], nogi: [-0.43, 2.5], wozek: [0, 1.72], h: 1.72, kolor: '#2f78b0', kontener: true}
    ]
  },
  'bus-rampa': {
    stosy: [
      {x: -0.27, z: 0.62, duzy: 's', y: 0.05},
      {x: 0.27, z: 0.62, duzy: 's', y: 0.05}
    ]
  },
  'bus-arbuz': {
    stosy: [
      {x: -1.19, z: 0.76, duzy: 'm', y: 0.05},
      {x: -0.71, z: 0.76, duzy: 'm', y: 0.05},
      {x: -1.19, z: 1.21, duzy: 'm', y: 0.05},
      {x: -0.71, z: 1.21, duzy: 'm', y: 0.05}
    ]
  },
  'bus-karton': {
    stosy: [1.26, 1.94, 2.62].flatMap(z => rzad(3, -2.15, -0.95, z, 'l')),
    maszyny: [
      {typ: 'wozek', z: 0.62, x: [-2.2, -0.2], kolor: '#f0a82a'},
      {typ: 'wozek', z: 0.62, x: [0.5, 2.2], kolor: '#2f78b0'}
    ]
  },
  'bus-baza': {
    stosy: [
      {x: -1.22, z: 1.42, duzy: 'm'},
      {x: -0.74, z: 1.42, duzy: 'm'},
      {x: -1.22, z: 0.86, duzy: 'm'},
      {x: -0.74, z: 0.86, duzy: 'm'}
    ],
    maszyny: [
      {typ: 'wozek', z: 0.56, x: [-1.2, 0.5], kolor: '#f0a82a'},
      {typ: 'wozek', z: 1.14, x: [-0.4, 0.5], kolor: '#d8432f'}
    ]
  },
  'woda-nabrzeze': {
    stosy: [
      {x: -1.2, z: 1.0, duzy: 'm'},
      {x: -0.72, z: 1.0, duzy: 'm'},
      {x: -1.2, z: 1.72, duzy: 'm'},
      {x: -0.72, z: 1.72, duzy: 'm'},
      {x: 1.2, z: 1.9, duzy: 'm'}
    ],
    maszyny: [{typ: 'zuraw', x: 1.06, z: 0.98, y: 1.02, zasieg: 1.75, h: 0.95, kat: [2, 3.55], kolor: '#d8432f'}]
  },
  'woda-kontenery': {
    stosy: [
      ...rzad(3, -2.2, -1.04, 1.5, 'l'),
      ...rzad(3, 1.04, 2.2, 1.5, 'l'),
      ...rzad(3, -2.2, -1.04, 2.2, 'l'),
      ...rzad(3, 1.04, 2.2, 2.2, 'l')
    ],
    maszyny: [
      {
        typ: 'suwnica',
        x: [-1.9, -1.2],
        nogi: [0.66, 1.16],
        wozek: [-0.95, 1.5],
        h: 1.95,
        kolor: '#2f8a8a',
        wysiegnik: true,
        kontener: true
      },
      {typ: 'suwnica', x: [1.2, 1.9], nogi: [0.66, 1.16], wozek: [-0.95, 1.5], h: 1.95, kolor: '#e0a02a', wysiegnik: true, kontener: true}
    ]
  }
}
