import {existsSync} from 'node:fs'
import {afterEach, describe, expect, it, vi} from 'vitest'
import {openPanel, ui} from '../src/client/state.ts'
import {otworzPanelZAdresu, panelZ} from '../src/client/panelZAdresu.ts'
import {BILET_OD, CENA_BILETU, DLA_WSZYSTKICH, ILE_NA_BILET, naBilet} from '../src/shared/bilet.ts'
import {addressOf} from '../src/shared/i18n/adresy.ts'
import {inserts} from '../src/server/strona.ts'
import {ROZKLAD, SZYBSZE, W_KATALOGU, ZA_DARMO} from '../src/strona/baza/bilet.ts'
import {imageOf, slugOf, splitRef} from '../src/strona/baza/dzialy.ts'
import {headOf} from '../src/strona/glowa.ts'
import {KROKOW, OKAZY} from '../src/strona/klient/bilet/okazy.ts'
import {SCENY_BILETU} from '../src/strona/klient/bilet/sceny.ts'
import {pages, render} from '../src/strona/render.ts'
import {CENA, TRESC_BILETU} from '../src/strona/tresc/bilet.ts'
import {ZAMKNIETE} from '../src/strona/tresc/zamkniete.ts'

const JEZYKI = ['pl', 'en'] as const
const strona = (lang: 'pl' | 'en'): Promise<string> => render(pages.get('bilet')!, lang, () => '')
const ile = (html: string, co: RegExp): number => [...html.matchAll(co)].length

describe('strona o bilecie miesięcznym', () => {
  it('od razu mówi, co to jest, ile kosztuje i że gra zostaje za darmo', async () => {
    expect(CENA.pl).toContain('14,99')
    expect(CENA.en).toContain((CENA_BILETU.eur / 100).toFixed(2))
    expect(CENA.en).toContain((CENA_BILETU.usd / 100).toFixed(2))
    for (const lang of JEZYKI) {
      const html = await strona(lang)
      const pierwszy = html.slice(html.indexOf('<h1'), html.indexOf('data-wagon'))
      const powitanie = pierwszy.slice(0, pierwszy.indexOf('class="krok"'))
      for (const co of [TRESC_BILETU[lang].hero.tytul, CENA[lang], String(ILE_NA_BILET), lang === 'pl' ? 'za darmo' : 'free'])
        expect(powitanie, `${lang}: ${co}`).toContain(co)
      expect(html).not.toMatch(/undefined|NaN/)
    }
  })

  it('w składzie jadą tylko rzeczy na bilet, a każdy krok ma plakat na komputer i na telefon', async () => {
    for (const {id, polka} of OKAZY) expect(naBilet(polka, id), id).toBe(true)
    for (let i = 1; i <= KROKOW; i++)
      for (const ksztalt of ['poziom', 'pion'])
        expect(existsSync(`public/obrazy/landing/sklad-${i}-${ksztalt}.webp`), `${i} ${ksztalt}`).toBe(true)
    for (const lang of JEZYKI) {
      const html = await strona(lang)
      expect([...html.matchAll(/data-scena="(\w+)"/g)].map(m => m[1])).toEqual(Object.keys(SCENY_BILETU))
      expect(ile(html, /class="krok[ "]/g)).toBe(KROKOW)
      expect(ile(html, /data-wagon="\d+"/g)).toBe(OKAZY.length)
    }
  })

  it('na rozkładzie wisi cała lista z kodu, a każdy odnośnik prowadzi do rzeczy z bazy', async () => {
    const [bilet, wolne] = [ROZKLAD.flatMap(r => r.bilet), ROZKLAD.flatMap(r => r.wolne)]
    expect(bilet).toHaveLength(ILE_NA_BILET)
    expect(wolne).toHaveLength(Object.values(DLA_WSZYSTKICH).reduce((n, s) => n + s.size, 0))
    expect(ROZKLAD[0]!.poziom).toBe(BILET_OD)
    for (const r of ROZKLAD) expect(r.wolne.length, `poziom ${r.poziom}`).toBeGreaterThan(0)
    for (const lang of JEZYKI) {
      const html = await strona(lang)
      const tablica = html.slice(html.indexOf('<table'), html.indexOf('</table>'))
      // Żart pod tablicą jest o statku, który naprawdę na niej wisi
      expect([...tablica.matchAll(/<a [^>]*>([^<]+)</g)].some(([, nazwa]) => TRESC_BILETU[lang].rozklad.uwaga.includes(nazwa!))).toBe(true)
      const adresy = new Set([...tablica.matchAll(/href="([^"]+)"/g)].map(m => m[1]!))
      expect(adresy.size).toBe(bilet.length + wolne.length)
      for (const r of [...bilet, ...wolne]) {
        const {section} = splitRef(r.ref)
        expect(
          [...adresy].some(a => a.endsWith(`/${slugOf(section, r.item, lang)}`) || a.endsWith(`#${r.item.id}`)),
          r.ref
        ).toBe(true)
        expect(existsSync(`public${imageOf(section, r.item)}`), r.ref).toBe(true)
      }
    }
  })

  it('tor z katalogu ma tyle podkładów, ile jest rzeczy, i tyle żółtych, ile jest na bilet', async () => {
    expect(W_KATALOGU - ZA_DARMO).toBe(ILE_NA_BILET)
    const html = await strona('pl')
    const podklady = (klasa: string): number =>
      [...html.matchAll(new RegExp(`<line class="${klasa}" x1="([\\d.]+)" x2="([\\d.]+)"[^>]*>`, 'g'))].reduce(
        (n, [, x1, x2]) => n + Math.round((Number(x2) - Number(x1) + 6) / 14),
        0
      )
    expect(podklady('wolne')).toBe(ZA_DARMO)
    expect(podklady('na-bilet')).toBe(ILE_NA_BILET)
    for (const lang of JEZYKI) for (const n of [W_KATALOGU, ILE_NA_BILET]) expect(TRESC_BILETU[lang].perony.tytul).toContain(String(n))
  })

  it('przyznaje, że najszybsze rzeczy są na bilet, i to z liczbami z katalogu', () => {
    for (const lang of JEZYKI) {
      const uczciwie = TRESC_BILETU[lang].pytania.lista.find(([pytanie]) => pytanie.includes('pay-to-win'))![1]
      for (const n of [SZYBSZE.pociag, SZYBSZE.auto]) {
        expect(n).toBeGreaterThan(0)
        expect(uczciwie).toContain(`${n}%`)
      }
    }
  })

  it('oba bilety kosztują tyle samo, a wyszukiwarka zna tę samą cenę', async () => {
    for (const lang of JEZYKI) {
      const html = await strona(lang)
      const kasa = html.slice(html.indexOf('id="kasa"'), html.indexOf('class="zostaje"'))
      expect(kasa.split(CENA[lang])).toHaveLength(3)
      const ceny = [...headOf(pages, pages.get('bilet')!, lang).matchAll(/"price":"([\d.]+)","priceCurrency":"(\w+)"/g)]
      expect(ceny.map(m => [m[2], m[1]])).toEqual(
        (lang === 'pl' ? (['pln'] as const) : (['eur', 'usd'] as const)).map(w => [w.toUpperCase(), (CENA_BILETU[w] / 100).toFixed(2)])
      )
    }
  })

  it('przycisk prowadzi do panelu w grze, a serwer bez biletów mówi o tym spokojnie', async () => {
    const notatka = inserts(() => null as never).bilet!
    for (const lang of JEZYKI) {
      const html = await strona(lang)
      expect(ile(html, new RegExp(`href="${addressOf('gra', lang)}\\?panel=bilet"`, 'g'))).toBe(2)
      expect(ile(html, /data-wstawka="bilet"/g)).toBe(2)
      expect(notatka(lang)).toBe(`<p>${ZAMKNIETE.bilet[lang]}</p>`)
    }
  })

  it('w bazie bilecik stoi przy każdej rzeczy na bilet i przy żadnej innej', async () => {
    for (const dzial of ['auta', 'statki', 'pociagi', 'cuda'] as const) {
      const html = await render(pages.get(`baza/${dzial}`)!, 'pl', () => '')
      expect(ile(html, /class="na-bilet"/g), dzial).toBe(ROZKLAD.flatMap(r => r.bilet).filter(r => r.ref.startsWith(`${dzial}/`)).length)
    }
    const [burdz, ajfel] = await Promise.all(['burdz-halina', 'ajfel'].map(id => render(pages.get(`baza/cuda/${id}`)!, 'pl', () => '')))
    expect(burdz).toContain(`class="na-bilet" href="${addressOf('bilet', 'pl')}"`)
    expect(ajfel).not.toContain('na-bilet')
  })
})

describe('panel otwarty z adresu gry', () => {
  afterEach(() => {
    vi.unstubAllGlobals()
    openPanel(null)
  })
  const wejdz = (adres: string, panele: object): string => {
    let teraz = adres
    vi.stubGlobal('location', {href: adres})
    vi.stubGlobal('history', {state: null, replaceState: (_: unknown, __: string, nowy: URL) => (teraz = nowy.href)})
    otworzPanelZAdresu(panele)
    return teraz
  }

  it('otwiera się raz i znika z adresu, a reszta adresu zostaje', () => {
    expect(wejdz('https://gra.test/graj?od=7&panel=bilet', {bilet: {}})).toBe('https://gra.test/graj?od=7')
    expect(ui.panel).toEqual({kind: 'bilet'})
  })

  it('nieznany, niedozwolony i jeszcze niezrobiony panel nic nie robi', () => {
    for (const adres of ['?panel=bilet', '?panel=ustawienia', '?panel=__proto__', '?panel=', '?panel=constructor']) {
      expect(wejdz(`https://gra.test/graj${adres}`, {ustawienia: {}})).toBe('https://gra.test/graj')
      expect(ui.panel, adres).toBeNull()
    }
    expect(panelZ('?co=innego', {bilet: {}})).toBeNull()
  })
})
