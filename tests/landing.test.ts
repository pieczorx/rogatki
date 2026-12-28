import {describe, expect, it} from 'vitest'
import {START_MONEY} from '../src/shared/balance.ts'
import {statekType} from '../src/shared/catalog/statki.ts'
import {garment} from '../src/shared/catalog/ubrania.ts'
import {GOALS} from '../src/shared/goals.ts'
import {sectionOf} from '../src/strona/baza/dzialy.ts'
import type {SectionId} from '../src/strona/baza/typy.ts'
import {KROKI, miejsceW, przewiniecieDo, STATKI} from '../src/strona/klient/landing/opowiesc.ts'
import {cenaStroju, STROJE} from '../src/strona/klient/landing/stroje.ts'
import {pages, render} from '../src/strona/render.ts'
import {ILE, KONTO, TRESC} from '../src/strona/tresc/landing.ts'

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

  it('przewinięcie i miejsce opowieści to ta sama droga w dwie strony', () => {
    for (let u = 0.1; u < KROKI.length; u += 0.3) expect(miejsceW(przewiniecieDo(u))).toBeCloseTo(u, 6)
  })
})
