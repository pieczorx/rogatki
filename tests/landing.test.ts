import {describe, expect, it} from 'vitest'
import {START_MONEY} from '../src/shared/balance.ts'
import {BILET_OD, ILE_NA_BILET, naBilet} from '../src/shared/bilet.ts'
import {statekType} from '../src/shared/catalog/statki.ts'
import {garment} from '../src/shared/catalog/ubrania.ts'
import {zBiletem} from '../src/strona/baza/bilet.ts'
import {sectionOf} from '../src/strona/baza/dzialy.ts'
import type {SectionId} from '../src/strona/baza/typy.ts'
import {GOSC, STATKI} from '../src/strona/klient/landing/gosc.ts'
import {SCENY} from '../src/strona/klient/landing/sceny.ts'
import {STROJE} from '../src/strona/klient/landing/stroje.ts'
import {pages, render} from '../src/strona/render.ts'
import {CENA} from '../src/strona/tresc/bilet.ts'
import {ILE, KONTO, TRESC} from '../src/strona/tresc/landing.ts'

const JEZYKI = ['pl', 'en'] as const
const strona = (lang: 'pl' | 'en'): Promise<string> => render(pages.get('start')!, lang, () => '')

describe('strona główna mówi prawdę o grze', () => {
  it('na paragonie z zerami jest to, co widać w bazie, ale bez rzeczy na bilet', async () => {
    const wBazie = (...id: SectionId[]): number => id.reduce((n, d) => n + sectionOf(d).items.filter(i => !zBiletem(d, i.id)).length, 0)
    const liczby = [
      wBazie('stroje'),
      wBazie('pociagi', 'tramwaje'),
      wBazie('auta'),
      wBazie('statki'),
      wBazie('domy', 'sklepy', 'cuda'),
      wBazie('krainy')
    ]
    for (const lang of JEZYKI) {
      const paragon = /<div class="paragon">[\s\S]*?<\/ul>/.exec(await strona(lang))![0]
      const naParagonie = [...paragon.matchAll(/<b>(\d+)<\/b>/g)].map(m => Number(m[1]))
      expect(naParagonie).toEqual(expect.arrayContaining(liczby))
      expect(TRESC[lang].paragon.dopisek).toContain(String(ILE_NA_BILET))
      for (const ile of [ILE.statki, ILE.ubrania]) expect(TRESC[lang].port.tekst).toContain(String(ile))
    }
  })

  it('w porcie wiszą prawdziwe ciuchy i cumują prawdziwe statki', async () => {
    for (const {id, ubrania} of STROJE)
      expect(
        ubrania.filter(u => !garment(`u:${u}`)),
        id
      ).toEqual([])
    for (const id of STATKI) {
      expect(statekType(id).id).toBe(id)
      // Strona zaprasza do gry za darmo, więc nie kusi tym, co jest na bilet
      expect(naBilet('statek', id), id).toBe(false)
    }
    expect(STROJE.map(s => s.id)).toContain(GOSC.stroj)
    expect(STATKI).toContain(GOSC.statek)
    for (const lang of JEZYKI) {
      const html = await strona(lang)
      for (const id of [...STATKI, ...STROJE.map(s => s.id), 'los']) expect(html).toContain(`data-wartosc="${id}"`)
    }
  })

  it('pytanie, czy to za darmo, od razu mówi też o bilecie i jego cenie', () => {
    for (const lang of JEZYKI) {
      const [, odpowiedz] = TRESC[lang].pytania.lista[0]!
      for (const co of [CENA[lang], String(ILE_NA_BILET), String(BILET_OD - 1)]) expect(odpowiedz, lang).toContain(co)
    }
  })

  it('konto rusza od zera i rośnie z każdym krokiem do metropolii', () => {
    expect(KONTO[0]).toBe(START_MONEY)
    expect([...new Set(KONTO)].toSorted((a, b) => a - b)).toEqual(KONTO)
    for (const lang of JEZYKI) expect(TRESC[lang].imperium.kroki).toHaveLength(KONTO.length)
  })

  it('każdy rozdział ma swoją scenę, a każda scena swój rozdział', async () => {
    for (const lang of JEZYKI) {
      const naStronie = [...(await strona(lang)).matchAll(/data-scena="(\w+)"/g)].map(m => m[1]!)
      expect(naStronie.toSorted()).toEqual(Object.keys(SCENY).toSorted())
      // Zaczyna się od rogatek i pociągów, a miasto jest dopiero dodatkiem
      expect(naStronie[0]).toBe('hero')
      expect(naStronie.indexOf('imperium')).toBeGreaterThan(naStronie.indexOf('kraksa'))
    }
  })

  it('każdy krok ma swój obraz i swój opis', () => {
    for (const lang of JEZYKI)
      for (const {kroki, obrazy} of [TRESC[lang].podroz, TRESC[lang].kraksa, TRESC[lang].imperium])
        expect(obrazy).toHaveLength(kroki.length)
  })
})
