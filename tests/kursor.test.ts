import {existsSync, globSync, readFileSync} from 'node:fs'
import {describe, expect, it} from 'vitest'

const FOLDER = 'src/client/mysz'
const css = readFileSync(`${FOLDER}/mysz.css`, 'utf8')
const myszy = [...css.matchAll(/(--mysz[a-z-]*): url\('\.\/([a-z-]+\.svg)'\) (\d+) (\d+), ([a-z-]+);/g)].map(m => ({
  zmienna: m[1]!,
  plik: m[2]!,
  x: Number(m[3]),
  y: Number(m[4])
}))

describe('własna mysz', () => {
  it('każdy obrazek istnieje, mieści się w 32 px i klika się nim w środku', () => {
    expect(myszy.length).toBe(globSync(`${FOLDER}/*.svg`).length)
    for (const {plik, x, y} of myszy) {
      expect(existsSync(`${FOLDER}/${plik}`), plik).toBe(true)
      const [, w, h] = /<svg [^>]*width="(\d+)" height="(\d+)"/.exec(readFileSync(`${FOLDER}/${plik}`, 'utf8')) ?? []
      // Większy obrazek Chrome przy brzegu strony podmienia na zwykłą strzałkę
      expect(Math.max(Number(w), Number(h)), plik).toBeLessThanOrEqual(32)
      expect(x < Number(w) && y < Number(h), plik).toBe(true)
    }
  })

  it('ma granatowy brzeg na śnieg i kremowy na noc', () => {
    for (const {plik} of myszy) {
      const svg = readFileSync(`${FOLDER}/${plik}`, 'utf8')
      const brzeg = (kolor: string): number => Number(new RegExp(`stroke="${kolor}" stroke-width="([\\d.]+)"`).exec(svg)?.[1])
      expect(brzeg('#101f3c'), plik).toBeGreaterThanOrEqual(3)
      expect(brzeg('#fff8e6'), plik).toBeGreaterThan(brzeg('#101f3c') + 1)
    }
  })

  it('nigdzie w grze nie wraca mysz z systemu', () => {
    const znane = new Set(myszy.map(m => m.zmienna))
    for (const plik of globSync('src/client/**/*.{css,vue}')) {
      const style = plik.endsWith('.vue') ? readFileSync(plik, 'utf8').split('<style').slice(1).join('') : readFileSync(plik, 'utf8')
      for (const [, wartosc] of style.matchAll(/\bcursor:\s*([^;]+);/g)) {
        if (wartosc === 'inherit') continue
        expect(znane, `${plik}: cursor: ${wartosc}, patrz „Mysz” w docs/KLIENT.md`).toContain(
          /^var\((--mysz[a-z-]*)\)$/.exec(wartosc!)?.[1]
        )
      }
    }
  })
})
