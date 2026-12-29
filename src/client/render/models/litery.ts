/** Litery z kresek na siatce 4×6: "x,y x,y; x,y x,y" to dwie kreski. Tekstur nie ma, więc napisy to zwykłe trójkąty. */
const STROKES: Readonly<Record<string, string>> = {
  '0': '0,0 0,6 4,6 4,0 0,0',
  '1': '0.8,4.6 2.4,6 2.4,0',
  '2': '0,6 4,6 4,3 0,3 0,0 4,0',
  '3': '0,6 4,6 4,0 0,0;0.8,3 4,3',
  '4': '0,6 0,2.4 4,2.4;3,4.4 3,0',
  '5': '4,6 0,6 0,3.2 4,3.2 4,0 0,0',
  '6': '4,6 0,6 0,0 4,0 4,3.2 0,3.2',
  '7': '0,6 4,6 1.6,0',
  '8': '0,0 0,6 4,6 4,0 0,0;0,3.1 4,3.1',
  '9': '4,2.8 0,2.8 0,6 4,6 4,0 0,0',
  A: '0,0 0,4 2,6 4,4 4,0;0,2.4 4,2.4',
  B: '0,0 0,6 3.4,6 3.4,3.2 0,3.2;3.4,3.2 4,2.6 4,0 0,0',
  C: '4,6 0,6 0,0 4,0',
  D: '0,0 0,6 2.6,6 4,4.6 4,1.4 2.6,0 0,0',
  E: '4,6 0,6 0,0 4,0;0,3.1 3.2,3.1',
  F: '4,6 0,6 0,0;0,3.1 3.2,3.1',
  G: '4,6 0,6 0,0 4,0 4,2.8 2.2,2.8',
  H: '0,0 0,6;4,0 4,6;0,3.1 4,3.1',
  I: '2,0 2,6',
  J: '4,6 4,0 0,0 0,2',
  K: '0,0 0,6;4,6 0,2.8;1.2,3.6 4,0',
  L: '0,6 0,0 4,0',
  M: '0,0 0,6 2,3 4,6 4,0',
  N: '0,0 0,6 4,0 4,6',
  O: '0,0 0,6 4,6 4,0 0,0',
  P: '0,0 0,6 4,6 4,2.8 0,2.8',
  Q: '0,0 0,6 4,6 4,0 0,0;2.4,1.6 4.4,-0.6',
  R: '0,0 0,6 4,6 4,3 0,3;1.6,3 4,0',
  S: '4,6 0,6 0,3.2 4,3.2 4,0 0,0',
  T: '0,6 4,6;2,6 2,0',
  U: '0,6 0,0 4,0 4,6',
  V: '0,6 2,0 4,6',
  W: '0,6 0.8,0 2,3.4 3.2,0 4,6',
  X: '0,0 4,6;0,6 4,0',
  Y: '0,6 2,3 4,6;2,3 2,0',
  Z: '0,6 4,6 0,0 4,0',
  k: '0,0 0,6;3.4,3.8 0,1.8;1.2,2.4 3.4,0',
  l: '1,6 1,0 2.4,0',
  '+': '0,3 4,3;2,5 2,1',
  '-': '0.4,3 3.6,3',
  '.': '1,0 1,1',
  '!': '2,6 2,3;2,0 2,0.4',
  '/': '0,0 4,6',
  ':': '1,1 1,2;1,4 1,5',
  '°': '0.6,4.4 0.6,6 2.2,6 2.2,4.4 0.6,4.4',
  '%': '0.4,0 3.6,6;0.4,5 1.2,5;2.8,1 3.6,1',
  '?': '0,4.6 0,6 4,6 4,3.4 2,3.2 2,2;2,0.9 2,0'
}
const ACUTE = '1.3,6.6 3,8'
/**
 * Znaki nad i pod literą, żeby było widać, że to po polsku. Sama litera robi się wtedy niższa (dół i wysokość na końcu),
 * bo znak przyklejony do pełnej litery z kilku metrów z nią się zlewa.
 */
const MARKS: Readonly<Record<string, readonly [base: string, mark: string, low?: number, tall?: number]>> = {
  Ą: ['A', '4,0.9 3,-0.8 4.2,-1.3', 0.9, 5.1],
  Ć: ['C', ACUTE, 0, 5.1],
  Ę: ['E', '3.2,0.9 2.2,-0.8 3.6,-1.3', 0.9, 5.1],
  Ł: ['L', '-0.7,2.4 1.5,3.8'],
  Ń: ['N', ACUTE, 0, 5.1],
  Ó: ['O', ACUTE, 0, 5.1],
  Ø: ['O', '-0.2,-0.5 4.2,6.5'],
  Ś: ['S', ACUTE, 0, 5.1],
  Ź: ['Z', ACUTE, 0, 5.1],
  Ż: ['Z', '1.5,6.9 2.5,6.9;1.5,7.7 2.5,7.7', 0, 5.1]
}

type Line = readonly (readonly [number, number])[]
const parsed = new Map<string, readonly Line[]>()

/** Kreski litery razem z ogonkiem albo kreską nad nią; nieznany znak nie ma żadnych */
export function linesOf(c: string): readonly Line[] {
  let lines = parsed.get(c)
  if (!lines) {
    const known = c in STROKES ? c : c.toLocaleUpperCase('pl')
    const [base, mark, low = 0, tall = 6] = MARKS[known] ?? [known, '']
    const read = (all = ''): Line[] =>
      all
        .split(';')
        .filter(Boolean)
        .map(line => line.split(' ').map(p => p.split(',').map(Number) as [number, number]))
    lines = [...read(STROKES[base]).map(line => line.map(([x, y]) => [x, low + (y * tall) / 6] as const)), ...read(mark)]
    parsed.set(c, lines)
  }
  return lines
}
