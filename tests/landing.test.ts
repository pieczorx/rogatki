import {describe, expect, it} from 'vitest'
import {START_MONEY} from '../src/shared/balance.ts'
import {statekType} from '../src/shared/catalog/statki.ts'
import {garment} from '../src/shared/catalog/ubrania.ts'
import {GOALS} from '../src/shared/goals.ts'
import {sequence} from '../src/shared/random.ts'
import {typWezla} from '../src/shared/wezly.ts'
import {sectionOf} from '../src/strona/baza/dzialy.ts'
import type {SectionId} from '../src/strona/baza/typy.ts'
import {KROKI, miejsceW, przewiniecieDo, STATKI, WEZLY, zegar, zZegara} from '../src/strona/klient/landing/opowiesc.ts'
import {OBIEG, wezel} from '../src/strona/klient/landing/drogi.ts'
import {cenaStroju, STROJE} from '../src/strona/klient/landing/stroje.ts'
import {pages, render} from '../src/strona/render.ts'
import {cenaNaMapie, ILE, KONTO, TRESC} from '../src/strona/tresc/landing.ts'

const strona = (lang: 'pl' | 'en'): Promise<string> => render(pages.get('start')!, lang, () => '')

describe('strona główna mówi prawdę o grze', () => {
  it('na paragonie są te same liczby, które widać w bazie', async () => {
    const wBazie = (...id: SectionId[]): number => id.reduce((n, d) => n + sectionOf(d).items.length, 0)
    const liczby = [
      wBazie('stroje'),
      wBazie('pociagi', 'tramwaje'),
      wBazie('auta'),
      wBazie('statki'),
      wBazie('domy', 'sklepy', 'cuda'),
      wBazie('krainy')
    ]
    for (const lang of ['pl', 'en'] as const) {
      const paragon = /<div class="paragon">[\s\S]*?<\/ul>/.exec(await strona(lang))![0]
      const naParagonie = [...paragon.matchAll(/<b>(\d+)<\/b>/g)].map(m => Number(m[1]))
      expect(naParagonie).toEqual(expect.arrayContaining(liczby))
      expect(TRESC[lang].opowiesc.kroki.przymierzalnia.tekst).toContain(String(ILE.ubrania))
    }
  })

  it('stroje i statki kosztują tyle, co w sklepach gry', async () => {
    const html = await strona('pl')
    for (const {id, ubrania} of STROJE) {
      expect(
        ubrania.filter(u => !garment(`u:${u}`)),
        id
      ).toEqual([])
      expect(html).toMatch(new RegExp(`data-wartosc="${id}" data-kosztuje="${cenaStroju(id)}"`))
    }
    for (const id of STATKI) expect(html).toMatch(new RegExp(`data-wartosc="${id}" data-kosztuje="${statekType(id).price}"`))
  })

  it('konto rusza od zera, rośnie z każdym krokiem i starcza na każdy statek', () => {
    const kwoty = KROKI.map(k => KONTO[k.id])
    expect(kwoty[0]).toBe(START_MONEY)
    expect(KONTO.rogatki).toBe(START_MONEY + GOALS[0]!.reward)
    expect(kwoty).toEqual(kwoty.toSorted((a, b) => a - b))
    for (const id of STATKI) expect(KONTO.port).toBeGreaterThanOrEqual(statekType(id).price)
  })

  it('na każdy węzeł starcza, a cennik i żart przychodzą z gry', async () => {
    const html = await strona('pl')
    for (const id of WEZLY) {
      const {name, joke, extra} = typWezla(id)!
      expect(cenaNaMapie(id)).toBeGreaterThan(extra)
      expect(KONTO.wezel).toBeGreaterThanOrEqual(cenaNaMapie(id))
      expect(html).toContain(name)
      expect(html).toContain(joke)
    }
  })

  it('zegar miasta staje na węźle i rusza dalej bez przeskoku', () => {
    for (let u = 0; u < KROKI.length; u += 0.05) {
      expect(zegar(u + 0.05) - zegar(u)).toBeGreaterThanOrEqual(0)
      expect(zegar(u + 0.05) - zegar(u)).toBeLessThan(0.051)
      expect(zZegara(zegar(u))).toBeGreaterThanOrEqual(u - 1e-9)
    }
    expect(zegar(KROKI.length)).toBe(KROKI.length - 1)
  })

  it('auta na węźle przejeżdżają całą trasę i nikt na nikogo nie wpada', () => {
    const budowa = wezel('swindon', 24, 21, 22, sequence(11))
    let krok = budowa.next()
    while (!krok.done) krok = budowa.next()
    const {trasy} = krok.value
    expect(trasy.length).toBeGreaterThan(16)
    const auta = trasy.map(() => ({x: 0, y: 0, z: 0, angle: 0}))
    for (let t = 0; t < OBIEG; t += 0.3) {
      const jada = trasy.flatMap((trasa, i) => {
        const g = (t + trasa.start) % OBIEG
        return g < trasa.dlugosc ? [trasa.w(g, auta[i]!)] : []
      })
      for (const [i, a] of jada.entries()) for (const b of jada.slice(i + 1)) expect(Math.hypot(a.x - b.x, a.y - b.y)).toBeGreaterThan(0.16)
    }
  })

  it('przewinięcie i miejsce opowieści to ta sama droga w dwie strony', () => {
    for (let u = 0.1; u < KROKI.length; u += 0.3) expect(miejsceW(przewiniecieDo(u))).toBeCloseTo(u, 6)
  })
})
