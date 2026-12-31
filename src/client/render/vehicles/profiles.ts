import type {Levels, Nose, Profile} from './hull.ts'

// Każdy przekrój ma te same poziomy: próg, podłoga, dół okien, góra okien, okap, krawędź dachu, oś dachu.
// Dzięki temu czoła i malowania pasują do każdego pudła.
export const LV: Levels = {belt: 2, top: 3, eave: 4, edge: 5}

export const NOWY: Profile = [
  [0.228, 0.07],
  [0.25, 0.13],
  [0.25, 0.285],
  [0.243, 0.455],
  [0.23, 0.515],
  [0.16, 0.595],
  [0, 0.615]
]
export const KIBEL: Profile = [
  [0.238, 0.135],
  [0.25, 0.16],
  [0.25, 0.33],
  [0.25, 0.47],
  [0.243, 0.515],
  [0.168, 0.6],
  [0, 0.632]
]
export const SZYBKI: Profile = [
  [0.22, 0.055],
  [0.25, 0.125],
  [0.25, 0.27],
  [0.236, 0.41],
  [0.214, 0.475],
  [0.145, 0.55],
  [0, 0.572]
]
export const LOKOMOTYWA: Profile = [
  [0.235, 0.12],
  [0.25, 0.15],
  [0.25, 0.34],
  [0.247, 0.475],
  [0.24, 0.52],
  [0.172, 0.6],
  [0, 0.62]
]
export const TRAMWAJ_STARY: Profile = [
  [0.205, 0.1],
  [0.222, 0.14],
  [0.222, 0.3],
  [0.22, 0.45],
  [0.214, 0.495],
  [0.15, 0.58],
  [0, 0.612]
]
export const TRAMWAJ_KANCIASTY: Profile = [
  [0.22, 0.08],
  [0.23, 0.115],
  [0.23, 0.275],
  [0.227, 0.465],
  [0.222, 0.525],
  [0.185, 0.575],
  [0, 0.585]
]
export const TRAMWAJ_NISKI: Profile = [
  [0.222, 0.04],
  [0.232, 0.085],
  [0.232, 0.225],
  [0.226, 0.45],
  [0.214, 0.515],
  [0.16, 0.578],
  [0, 0.592]
]

const flat = (n: number, v: number): number[] => Array.from({length: n}, () => v)

/** Płaska twarz EN57, siódemki i wagonu: tylko ścięte naroża */
export const PLASKI: Nose = {
  length: 0.075,
  rings: [
    {back: [0.015, 0, 0, 0.006, 0.015, 0.05, 0.075], w: 0},
    {back: [0.015, 0, 0, 0.006, 0.015, 0.05, 0.075], w: 0.84}
  ]
}
/** Lekko pochylone czoło lokomotyw i starych tramwajów kanciastych */
export const POCHYLY: Nose = {
  length: 0.17,
  rings: [
    {back: [0.05, 0.012, 0, 0.075, 0.095, 0.135, 0.16], w: 0},
    {back: [0.05, 0.012, 0, 0.075, 0.095, 0.135, 0.16], w: 0.8}
  ]
}
export const SKOSNY: Nose = {
  length: 0.3,
  rings: [
    {back: [0.05, 0, 0.012, 0.13, 0.175, 0.24, 0.28], w: 0},
    {back: [0.05, 0.004, 0.018, 0.135, 0.18, 0.245, 0.28], w: 0.7},
    {back: [0.12, 0.075, 0.085, 0.185, 0.22, 0.265, 0.29], w: 0.95}
  ]
}
export const OPLY: Nose = {
  length: 0.34,
  rings: [
    {back: [0.05, 0, 0.004, 0.085, 0.15, 0.25, 0.31], w: 0, drop: [0, 0, 0, 0.005, 0.01, 0.015, 0.012]},
    {back: [0.065, 0.016, 0.02, 0.1, 0.165, 0.26, 0.31], w: 0.5, drop: [0, 0, 0, 0.005, 0.01, 0.015, 0.012]},
    {back: [0.135, 0.09, 0.095, 0.17, 0.22, 0.295, 0.32], w: 0.87, drop: [0, 0, 0, 0, 0.005, 0.008, 0.006]}
  ]
}
export const SZPIC: Nose = {
  length: 0.46,
  rings: [
    {back: [0.05, 0, 0.07, 0.24, 0.3, 0.38, 0.42], w: 0, drop: [0, 0, 0.045, 0.02, 0.012, 0.01, 0.008]},
    {back: [0.075, 0.03, 0.095, 0.255, 0.315, 0.39, 0.42], w: 0.5, drop: [0, 0, 0.045, 0.02, 0.012, 0.01, 0.008]},
    {back: [0.2, 0.15, 0.2, 0.32, 0.36, 0.42, 0.44], w: 0.86, drop: [0, 0, 0.02, 0.008, 0.005, 0.004, 0.004]}
  ]
}
/** ET21: czoło miękkie jak obudowa starego telewizora */
export const TELEWIZOR: Nose = {
  length: 0.13,
  rings: [
    {back: [0.03, 0, 0, 0.035, 0.055, 0.1, 0.125], w: 0},
    {back: [0.034, 0.006, 0.006, 0.04, 0.06, 0.103, 0.125], w: 0.66},
    {back: [0.075, 0.05, 0.05, 0.078, 0.09, 0.117, 0.128], w: 0.93}
  ]
}
/** ST43: dolna warga do przodu, szyby odchylone, naroża okrągłe */
export const RUMUNSKI: Nose = {
  length: 0.21,
  rings: [
    {back: [0.05, 0, 0, 0.085, 0.115, 0.165, 0.2], w: 0, drop: [0, 0, 0, 0, 0.006, 0.014, 0.008]},
    {back: [0.058, 0.01, 0.01, 0.092, 0.121, 0.17, 0.2], w: 0.62, drop: [0, 0, 0, 0, 0.006, 0.014, 0.008]},
    {back: [0.118, 0.078, 0.078, 0.14, 0.157, 0.187, 0.204], w: 0.93}
  ]
}
/** SP45: krawędź pod szybami wystaje najdalej, a dół ucieka pod spód */
export const DZIOB_FIATA: Nose = {
  length: 0.16,
  rings: [
    {back: [0.095, 0.05, 0, 0.075, 0.095, 0.13, 0.152], w: 0},
    {back: [0.095, 0.05, 0, 0.075, 0.095, 0.13, 0.152], w: 0.84}
  ]
}
/** Vectron: pionowa krata, szyba odchylona i naroża ścięte pod linijkę */
export const KANT: Nose = {
  length: 0.19,
  rings: [
    {back: [0.045, 0, 0.012, 0.11, 0.135, 0.165, 0.185], w: 0},
    {back: [0.05, 0.005, 0.017, 0.114, 0.138, 0.167, 0.185], w: 0.74},
    {back: [0.1, 0.066, 0.076, 0.155, 0.168, 0.181, 0.188], w: 0.96}
  ]
}
/** Euro9000: wielka szyba położona prawie jak w pociągu */
export const STROMY: Nose = {
  length: 0.3,
  rings: [
    {back: [0.05, 0, 0.018, 0.16, 0.205, 0.255, 0.285], w: 0, drop: [0, 0, 0, 0, 0.004, 0.008, 0.006]},
    {back: [0.062, 0.014, 0.032, 0.17, 0.213, 0.26, 0.285], w: 0.64, drop: [0, 0, 0, 0, 0.004, 0.008, 0.006]},
    {back: [0.13, 0.09, 0.105, 0.215, 0.245, 0.278, 0.295], w: 0.94}
  ]
}
/** Zimorodek: długi dziób, a szyba dopiero za nim */
export const DZIOBEK: Nose = {
  length: 0.54,
  rings: [
    {back: [0.03, 0, 0.21, 0.35, 0.4, 0.46, 0.5], w: 0, drop: [0, 0, 0.07, 0.02, 0.008, 0.006, 0.004]},
    {
      back: [0.05, 0.02, 0.225, 0.36, 0.407, 0.464, 0.5],
      w: [0.6, 0.42, 0.46, 0.56, 0.6, 0.62, 0],
      drop: [0, 0, 0.07, 0.02, 0.008, 0.006, 0.004]
    },
    {
      back: [0.14, 0.15, 0.31, 0.42, 0.45, 0.49, 0.52],
      w: [0.95, 0.88, 0.86, 0.87, 0.87, 0.87, 0],
      drop: [0, 0, 0.03, 0.008, 0.004, 0.003, 0.002]
    }
  ]
}
/** Dziób Pendolino: długa, niska maska i szyba daleko z tyłu */
export const DZIOB: Nose = {
  length: 0.8,
  rings: [
    {back: [0.06, 0, 0.1, 0.42, 0.52, 0.66, 0.74], w: 0, drop: [0, 0.02, 0.09, 0.035, 0.012, 0.006, 0.004]},
    {
      back: [0.1, 0.045, 0.14, 0.44, 0.535, 0.665, 0.74],
      w: [0.42, 0.42, 0.44, 0.56, 0.62, 0.66, 0],
      drop: [0, 0.02, 0.09, 0.035, 0.012, 0.006, 0.004]
    },
    {back: [0.34, 0.29, 0.34, 0.54, 0.61, 0.71, 0.76], w: 0.83, drop: [0, 0.01, 0.045, 0.015, 0.006, 0.004, 0.002]}
  ]
}
/** Luksusowa torpeda z lat 30.: jajko z obu stron */
export const JAJKO: Nose = {
  length: 0.42,
  rings: [
    {back: [0.08, 0.02, 0, 0.07, 0.13, 0.25, 0.36], w: 0, drop: [0, 0, 0, 0.012, 0.02, 0.03, 0.02]},
    {back: [0.1, 0.045, 0.028, 0.095, 0.155, 0.265, 0.36], w: 0.46, drop: [0, 0, 0, 0.012, 0.02, 0.03, 0.02]},
    {back: [0.19, 0.15, 0.14, 0.2, 0.245, 0.32, 0.38], w: 0.82, drop: [0, 0, 0, 0.006, 0.01, 0.014, 0.01]}
  ]
}
/** Zaokrąglona Škoda: jak PLASKI, tylko bez kantów */
export const KLUSKA: Nose = {
  length: 0.2,
  rings: [
    {back: [0.04, 0, 0, 0.05, 0.08, 0.14, 0.19], w: 0, drop: [0, 0, 0, 0, 0.006, 0.014, 0.008]},
    {back: [0.055, 0.018, 0.018, 0.066, 0.096, 0.15, 0.19], w: 0.55, drop: [0, 0, 0, 0, 0.006, 0.014, 0.008]},
    {back: [0.11, 0.08, 0.08, 0.115, 0.135, 0.17, 0.195], w: 0.9}
  ]
}
/** Zwężony pomost tramwaju sprzed wojny */
export const POMOST: Nose = {
  length: 0.2,
  rings: [
    {back: [0.02, 0, 0, 0.004, 0.008, 0.05, 0.1], w: 0},
    {back: [0.03, 0.012, 0.012, 0.016, 0.02, 0.06, 0.1], w: 0.74}
  ]
}
/** Parówka i Te Trójka: półkole w planie, miękkie czoło */
export const PAROWKA: Nose = {
  length: 0.27,
  rings: [
    {back: [0.03, 0, 0, 0.05, 0.085, 0.17, 0.25], w: 0, drop: [0, 0, 0, 0, 0.006, 0.014, 0.01]},
    {back: [0.05, 0.022, 0.022, 0.07, 0.105, 0.18, 0.25], w: 0.52, drop: [0, 0, 0, 0, 0.006, 0.014, 0.01]},
    {back: [0.12, 0.1, 0.1, 0.14, 0.165, 0.215, 0.255], w: 0.86}
  ]
}
/** Czoła krótkich tramwajów niskopodłogowych */
export const NISKI_SKOSNY: Nose = {
  length: 0.24,
  rings: [
    {back: [0.03, 0, 0.02, 0.12, 0.145, 0.19, 0.22], w: 0},
    {back: [0.03, 0.004, 0.026, 0.125, 0.15, 0.195, 0.22], w: 0.74},
    {back: [0.1, 0.075, 0.09, 0.165, 0.185, 0.215, 0.23], w: 0.95}
  ]
}
export const NISKI_OPLY: Nose = {
  length: 0.28,
  rings: [
    {back: [0.03, 0, 0.012, 0.1, 0.14, 0.21, 0.255], w: 0, drop: [0, 0, 0, 0, 0.006, 0.012, 0.01]},
    {back: [0.045, 0.018, 0.028, 0.115, 0.155, 0.22, 0.255], w: 0.54, drop: [0, 0, 0, 0, 0.006, 0.012, 0.01]},
    {back: [0.125, 0.1, 0.108, 0.17, 0.2, 0.245, 0.265], w: 0.88}
  ]
}
export const NISKI_SZPIC: Nose = {
  length: 0.36,
  rings: [
    {back: [0.03, 0, 0.05, 0.2, 0.245, 0.3, 0.33], w: 0, drop: [0, 0, 0.012, 0.008, 0.008, 0.008, 0.006]},
    {back: [0.05, 0.024, 0.072, 0.215, 0.255, 0.31, 0.33], w: 0.54, drop: [0, 0, 0.012, 0.008, 0.008, 0.008, 0.006]},
    {back: [0.15, 0.125, 0.155, 0.26, 0.285, 0.33, 0.345], w: 0.88}
  ]
}

/** Piętrowe: próg, podłoga, dół i góra okien na dole, dół i góra okien na piętrze, okap, krawędź, oś */
export const LV_PIETRO: Levels = {belt: 4, top: 5, eave: 6, edge: 7}
export const PIETRO: Profile = [
  [0.225, 0.075],
  [0.25, 0.125],
  [0.25, 0.2],
  [0.25, 0.37],
  [0.25, 0.505],
  [0.243, 0.68],
  [0.232, 0.74],
  [0.155, 0.82],
  [0, 0.842]
]
export const PIETRO_PLASKI: Nose = {
  length: 0.07,
  rings: [
    {back: [...flat(6, 0), 0.01, 0.04, 0.06], w: 0},
    {back: [...flat(6, 0), 0.01, 0.04, 0.06], w: 0.84}
  ]
}
export const PIETRO_OPLY: Nose = {
  length: 0.32,
  rings: [
    {back: [0.04, 0, 0, 0.02, 0.04, 0.09, 0.13, 0.23, 0.3], w: 0, drop: [0, 0, 0, 0, 0, 0, 0.008, 0.016, 0.01]},
    {back: [0.06, 0.024, 0.024, 0.042, 0.06, 0.108, 0.145, 0.24, 0.3], w: 0.52, drop: [0, 0, 0, 0, 0, 0, 0.008, 0.016, 0.01]},
    {back: [0.14, 0.115, 0.115, 0.13, 0.145, 0.18, 0.21, 0.27, 0.31], w: 0.86}
  ]
}
