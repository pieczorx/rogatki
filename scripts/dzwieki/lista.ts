/** Robi src/client/audio/names.ts z plików w public/dzwieki: node scripts/dzwieki/lista.ts */
import {createHash} from 'node:crypto'
import {readdirSync, readFileSync, writeFileSync} from 'node:fs'

const FOLDER = new URL('../../public/dzwieki/', import.meta.url)
const files = readdirSync(FOLDER)
  .filter(f => f.endsWith('.mp3'))
  .toSorted()

const takes = new Map<string, number[]>()
for (const file of files) {
  const [, name, nr] = /^(.+?)(?:-(\d+))?\.mp3$/.exec(file)!
  takes.set(name!, [...(takes.get(name!) ?? []), nr ? Number(nr) : 0])
}
for (const [name, numbers] of takes) {
  numbers.sort((a, b) => a - b)
  const good = numbers.length === 1 ? numbers[0] === 0 : numbers.every((n, i) => n === i + 1)
  if (!good) throw new Error(`${name}: warianty mają się nazywać ${name}-1, ${name}-2..., a jeden plik ${name}.mp3`)
}

const loops = JSON.parse(readFileSync(new URL('petle.json', import.meta.url), 'utf8')) as Record<string, number>
const hash = createHash('sha256')
for (const file of files) hash.update(file).update(readFileSync(new URL(file, FOLDER)))

const rows = (list: [string, number][]): string =>
  list
    .toSorted(([a], [b]) => (a < b ? -1 : 1))
    .map(([k, v]) => `  ${/^[a-z]+$/.test(k) ? k : `'${k}'`}: ${v}`)
    .join(',\n')
const sounds = [...takes].filter(([name]) => !(name in loops)).map(([name, n]): [string, number] => [name, n.length])
const long = Object.entries(loops).filter(([name]) => takes.has(name))

writeFileSync(
  new URL('../../src/client/audio/names.ts', import.meta.url),
  `// Ten plik robi scripts/dzwieki/lista.ts. Nie zmieniaj go ręcznie.

/** Nazwa dźwięku i liczba wariantów. Jeden wariant to plik nazwa.mp3, więcej to nazwa-1.mp3, nazwa-2.mp3... */
export const SOUNDS = {
${rows(sounds)}
} as const

/** Pętla i jej długość w sekundach. Plik ma jeszcze 0.1 s dźwięku przed pętlą i za nią */
export const LOOPS = {
${rows(long)}
} as const

export type SoundName = keyof typeof SOUNDS
export type LoopName = keyof typeof LOOPS

/** Skrót zawartości plików: po zmianie dźwięków przeglądarka nie weźmie starych z pamięci */
export const VERSION = '${hash.digest('hex').slice(0, 8)}'
`
)
console.log(`${sounds.length} dźwięków, ${long.length} pętli, ${files.length} plików`)
