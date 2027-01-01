import {kwotaTekstem, jestWaluta} from '../../../shared/ceny.ts'
import {type Analityka, analityka} from '../../analityka.ts'
import {data, dzienZ, polnoc, zDaty} from '../../analityka/dni.ts'
import type {Grupa, Kwoty, Widok} from '../../analityka/raporty.ts'
import type {Game} from '../../game.ts'
import type {Prosba} from '../index.ts'
import {type Html, html} from './html.ts'
import {liczba} from './wykresy.ts'
import type {Zakladka} from './zakladki.ts'

/**
 * Wspólna część wszystkich zakładek ze statystykami: zakres dni w adresie, przełącznik ludzie i roboty oraz tabele,
 * które każdą można pobrać jako CSV. Zakładka pisze tylko, o co pyta i co pokazuje.
 */

/** Zwykła komórka to napis albo liczba. Gdy na ekranie ma być coś więcej, `csv` mówi, co trafi do pliku. */
export type Komorka = string | number | null | {html: Html; csv: string | number | null}
export interface Tabela {
  /** Z tego robi się nazwa pliku i adres pobierania */
  id: string
  tytul: string
  opis?: string
  /** „#Wizyty” to kolumna z liczbami, „~Strona” z długim tekstem, a „=Kiedy” z takim, który się nie łamie */
  kolumny: readonly string[]
  wiersze: readonly (readonly Komorka[])[]
  pusto: string
  /** Numer kolumny, której wartość dostaje pasek: od razu widać, co jest największe */
  pasek?: number
}

export interface Kontekst {
  ask: Prosba
  g: Game
  form: string
  teraz: number
  dzis: number
  /** Wybrane doby i to, kogo liczyć */
  z: Widok
  pytaj: Analityka['pytaj']
  param(nazwa: string): string
  /** Adres tej zakładki z tym samym zakresem i zmienionymi parametrami; null usuwa parametr */
  adres(zmiany?: Record<string, string | number | null>, zakladka?: string): string
  tabela(t: Tabela): Html
}

const ZAKRESY: readonly [id: string, nazwa: string, dni: number][] = [
  ['dzis', 'Dziś', 1],
  ['wczoraj', 'Wczoraj', 1],
  ['7', '7 dni', 7],
  ['30', '30 dni', 30],
  ['90', '90 dni', 90],
  ['365', 'Rok', 365]
]
const ZWYKLE = '30'
const KTO: readonly [Grupa, string][] = [
  ['ludzie', 'Ludzie'],
  ['niepewni', 'Niepewni'],
  ['boty', 'Roboty'],
  ['wszyscy', 'Wszyscy']
]
/** Dłużej nie ma czego oglądać, a każda doba to osobny punkt na wykresie */
const NAJDLUZEJ = 1100
/** To, co zostaje w adresie przy przechodzeniu między zakładkami */
const WSPOLNE = ['dni', 'od', 'do', 'kto']

interface Zakres {
  od: number
  do: number
  /** Który przycisk świeci; null, gdy ktoś wpisał własne daty */
  przycisk: string | null
}
export function zakresZ(param: URLSearchParams, dzis: number): Zakres {
  const [a, b] = [zDaty(param.get('od')), zDaty(param.get('do'))]
  if (a !== null || b !== null) {
    const koniec = Math.min(b ?? dzis, dzis)
    const poczatek = Math.min(a ?? koniec, koniec)
    return {od: Math.max(poczatek, koniec - NAJDLUZEJ + 1), do: koniec, przycisk: null}
  }
  const [id, , dni] = ZAKRESY.find(([id]) => id === param.get('dni')) ?? ZAKRESY.find(([id]) => id === ZWYKLE)!
  const koniec = id === 'wczoraj' ? dzis - 1 : dzis
  return {od: koniec - dni + 1, do: koniec, przycisk: id}
}

interface Opis {
  id: string
  nazwa: string
  /** Bez zakresu dni, na przykład „Na żywo” */
  bezZakresu?: true
  /** Bez przełącznika ludzie i roboty, bo niczego by tu nie zmienił */
  bezKto?: true
  /** Co ile sekund strona ma się sama odświeżać */
  odswiez?: number
  widok(k: Kontekst): Html | Promise<Html>
  czynnosc?: Zakladka['czynnosc']
}

export function pulpit({id, nazwa, bezZakresu, bezKto, odswiez, widok, czynnosc}: Opis): Zakladka {
  const zloz = async (ask: Prosba, form: string): Promise<{calosc: Html; tabele: Map<string, Tabela>}> => {
    const a = analityka()
    const tabele = new Map<string, Tabela>()
    if (!a) return {calosc: klopot('Statystyki są wyłączone na tym serwerze.'), tabele}
    const param = ask.url.searchParams
    const teraz = Date.now()
    const dzis = dzienZ(teraz)
    const zakres = zakresZ(param, dzis)
    const kto = KTO.find(([g]) => g === param.get('kto'))?.[0] ?? 'ludzie'
    const k: Kontekst = {
      ask,
      g: ask.game,
      form,
      teraz,
      dzis,
      z: {od: zakres.od, do: zakres.do, kto},
      pytaj: (co, args) => a.pytaj(co, args),
      param: name => (param.get(name) ?? '').trim().slice(0, 200),
      adres: (zmiany = {}, gdzie = id) => adres(param, zmiany, gdzie, gdzie === id),
      tabela: t => {
        tabele.set(t.id, t)
        return narysuj(t, k.adres({csv: t.id}))
      }
    }
    try {
      const tresc = await widok(k)
      return {calosc: html`${filtry(k, zakres.przycisk, !bezZakresu, !bezKto)}${tresc}`, tabele}
    } catch (error) {
      console.error('[panel]', id, error instanceof Error ? error.message : error)
      const powod = error instanceof Error ? error.message : ''
      return {calosc: html`${filtry(k, zakres.przycisk, !bezZakresu, !bezKto)}${klopot(powod)}`, tabele}
    }
  }
  return {
    id,
    nazwa,
    wykresy: true,
    ...(odswiez && {odswiez}),
    widok: async (ask, form) => (await zloz(ask, form)).calosc,
    csv: async (ask, form, co) => {
      const t = (await zloz(ask, form)).tabele.get(co)
      return t ? doCsv(t) : null
    },
    ...(czynnosc && {czynnosc})
  }
}

function adres(param: URLSearchParams, zmiany: Record<string, string | number | null>, zakladka: string, ta: boolean): string {
  const out = new URLSearchParams()
  for (const [nazwa, wartosc] of param) if (nazwa !== 'csv' && (ta || WSPOLNE.includes(nazwa))) out.set(nazwa, wartosc)
  for (const [nazwa, wartosc] of Object.entries(zmiany)) {
    if (wartosc === null || wartosc === '') out.delete(nazwa)
    else out.set(nazwa, String(wartosc))
  }
  const reszta = out.toString()
  return `/admin/${zakladka}${reszta && `?${reszta}`}`
}
/** Zakres i filtr idą razem z człowiekiem do następnej zakładki */
export const wspolne = (url: URL): string => adres(url.searchParams, {}, '', false).slice('/admin/'.length)

const klopot = (powod: string): Html =>
  html`<section class="karta">
    <h2>Statystyki teraz nie odpowiadają</h2>
    <p>${powod} Gra działa dalej, a to, czego się nie zapisze, przepadnie. Szczegóły są w dzienniku serwera pod „[statystyki]”.</p>
  </section>`

/** Jeden z przycisków w rzędzie; `tu` to ten wciśnięty */
export const przycisk = (adres: string, nazwa: string, tu: boolean): Html =>
  html`<a href="${adres}" ${tu ? html` aria-current="true"` : null}>${nazwa}</a>`

function filtry(k: Kontekst, zakres: string | null, dni: boolean, kto: boolean): Html {
  // Nowy zakres to nowa lista, więc zaczyna się od pierwszej strony
  const od = {od: null, do: null, strona: null}
  const ukryte = ['kto', 'szukaj', 'kanal', 'gosc', 'id', 'sort'].flatMap(name => {
    const value = k.param(name)
    return value ? [html`<input type="hidden" name="${name}" value="${value}" />`] : []
  })
  return html`<div class="filtry">
    ${
      dni
        ? html`<nav class="segment" aria-label="Zakres dni">
              ${ZAKRESY.map(([id, nazwa]) => przycisk(k.adres({...od, dni: id}), nazwa, id === zakres))}
            </nav>
            <form method="get" class="rzad">
              ${ukryte}
              <input type="date" name="od" value="${data(k.z.od)}" max="${data(k.dzis)}" aria-label="Od dnia" />
              <input type="date" name="do" value="${data(k.z.do)}" max="${data(k.dzis)}" aria-label="Do dnia" />
              <button>Pokaż</button>
            </form>`
        : null
    }
    ${
      kto
        ? html`<nav class="segment" aria-label="Kogo liczyć">
            ${KTO.map(([id, nazwa]) => przycisk(k.adres({kto: id === 'ludzie' ? null : id, strona: null}), nazwa, id === k.z.kto))}
          </nav>`
        : null
    }
  </div>`
}

// --- Tabele ---

const wartosc = (c: Komorka): string | number | null => (c !== null && typeof c === 'object' ? c.csv : c)
const KLASY: Record<string, string> = {'#': 'liczba', '~': 'dluga', '=': 'krotka'}
const klasa = (kolumna: string): string => KLASY[kolumna[0]!] ?? ''
const nazwaKolumny = (kolumna: string): string => (klasa(kolumna) ? kolumna.slice(1) : kolumna)

function narysuj({tytul, opis, kolumny, wiersze, pusto, pasek}: Tabela, csv: string): Html {
  const max = pasek === undefined ? 0 : Math.max(0, ...wiersze.map(w => Number(wartosc(w[pasek]!)) || 0))
  const komorka = (c: Komorka, i: number): Html => {
    const tekst = c === null ? '–' : typeof c === 'number' ? liczba(c, 1) : typeof c === 'object' ? c.html : c
    const ile = i === pasek && max ? Number(wartosc(c)) / max : 0
    return html`<td class="${klasa(kolumny[i]!)}">
      ${tekst}${ile ? html`<i class="pasek" style="width:${Math.max(1, Math.round(ile * 100))}%"></i>` : null}
    </td>`
  }
  return html`<section class="tabela">
    <div class="nad-tabela">
      <h3>${tytul}</h3>
      ${wiersze.length ? html`<a href="${csv}" download>Pobierz CSV</a>` : null}
    </div>
    ${opis ? html`<p class="pusto">${opis}</p>` : null}
    ${
      wiersze.length
        ? html`<div class="przewin">
            <table>
              <tr>
                ${kolumny.map(c => html`<th class="${klasa(c)}">${nazwaKolumny(c)}</th>`)}
              </tr>
              ${wiersze.map(
                w =>
                  html`<tr>
                    ${w.map(komorka)}
                  </tr>`
              )}
            </table>
          </div>`
        : html`<p class="pusto">${pusto}</p>`
    }
  </section>`
}

/** Średnik i znacznik na początku, bo polski Excel inaczej wkłada wszystko do jednej kolumny i gubi ogonki */
export function doCsv({kolumny, wiersze}: Pick<Tabela, 'kolumny' | 'wiersze'>): string {
  const pole = (v: string | number | null): string => {
    if (v === null) return ''
    if (typeof v === 'number') return String(v).replace('.', ',')
    // Cudzy napis zaczęty od „=” arkusz wykonałby jak wzór
    const text = /^[=+\-@\t\r]/.test(v) ? `'${v}` : v
    return /[";\n\r]/.test(text) ? `"${text.replaceAll('"', '""')}"` : text
  }
  return `\uFEFF${[kolumny.map(nazwaKolumny), ...wiersze.map(w => w.map(wartosc))].map(w => w.map(pole).join(';')).join('\r\n')}\r\n`
}

// --- Napisy ---

const DZIEN = new Intl.DateTimeFormat('pl-PL', {weekday: 'short', day: 'numeric', month: 'short', timeZone: 'UTC'})
const DZIEN_OS = new Intl.DateTimeFormat('pl-PL', {day: 'numeric', month: 'numeric', timeZone: 'UTC'})
const GODZINA = new Intl.DateTimeFormat('pl-PL', {hour: '2-digit', minute: '2-digit', timeZone: 'Europe/Warsaw'})
const KIEDY = new Intl.DateTimeFormat('pl-PL', {
  day: 'numeric',
  month: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
  timeZone: 'Europe/Warsaw'
})
const CALE = new Intl.DateTimeFormat('pl-PL', {dateStyle: 'short', timeStyle: 'medium', timeZone: 'Europe/Warsaw'})
const ZEGAR = new Intl.DateTimeFormat('pl-PL', {timeStyle: 'medium', timeZone: 'Europe/Warsaw'})
const DOBA_MS = 86_400_000

/** Punkt na osi wykresu dla doby o tym numerze */
export const naOsi = (dzien: number): {os: string; pelny: string} => ({
  os: DZIEN_OS.format(dzien * DOBA_MS),
  pelny: DZIEN.format(dzien * DOBA_MS)
})
export const naOsiGodzin = (czas: number, dni: number): {os: string; pelny: string} => ({
  os: dni > 1 ? DZIEN_OS.format(dzienZ(czas) * DOBA_MS) : GODZINA.format(czas),
  pelny: KIEDY.format(czas)
})
export const dzienTekstem = (dzien: number): string => data(dzien)
export const godzina = (czas: number): string => GODZINA.format(czas)
export const kiedy = (czas: number): string => KIEDY.format(czas)
/** Do pliku CSV i do dymka: z rokiem i sekundami */
export const dokladnie = (czas: number): string => CALE.format(czas)
/** Na oś czasu: bez roku, za to z sekundami */
export const coDoSekundy = (czas: number): string => `${DZIEN_OS.format(dzienZ(czas) * DOBA_MS)}, ${ZEGAR.format(czas)}`
export const komorkaKiedy = (czas: number): Komorka => ({
  html: html`<span title="${dokladnie(czas)}">${kiedy(czas)}</span>`,
  csv: dokladnie(czas)
})

export function czasTekstem(sekundy: number): string {
  const s = Math.round(sekundy)
  if (s < 60) return `${s} s`
  const min = Math.round(s / 60)
  if (min < 60) return `${min} min`
  const h = Math.floor(min / 60)
  return h >= 100 || !(min % 60) ? `${liczba(h)} h` : `${h} h ${min % 60} min`
}
export const dawno = (czas: number, teraz: number): string =>
  teraz - czas < 60_000 ? 'przed chwilą' : `${czasTekstem((teraz - czas) / 1000)} temu`

/** Każda waluta osobno, bo kursu nikt tu nie zna */
export const kwotyTekstem = (k: Kwoty): string =>
  Object.entries(k)
    .flatMap(([w, suma]) => (jestWaluta(w) && suma ? [kwotaTekstem(suma, w, 'pl-PL')] : []))
    .join(' + ') || '0 zł'

const KRAJE = new Intl.DisplayNames('pl', {type: 'region', fallback: 'code'})
export const krajTekstem = (kraj: string | null, pewny: number | null = 1): string =>
  /^[a-z]{2}$/i.test(kraj ?? '') ? `${KRAJE.of(kraj!.toUpperCase())}${pewny ? '' : '?'}` : 'nie wiadomo'

/** Ile dób ma zakres */
export const dniZakresu = (z: {od: number; do: number}): number => z.do - z.od + 1
/** Każda doba zakresu po kolei */
export const doby = (z: {od: number; do: number}): number[] => Array.from({length: dniZakresu(z)}, (_, i) => z.od + i)
export const poczatek = polnoc
