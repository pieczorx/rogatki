import {type Html, html} from './html.ts'

/**
 * Wykresy panelu: SVG złożone na serwerze. Położenia są w procentach, więc ten sam wykres pasuje na telefon i na monitor,
 * a napisy stoją obok w zwykłym HTML i nigdy się nie skalują. Dymek po najechaniu pokazuje `SKRYPT`, jedyny skrypt panelu.
 */

/** Zawsze w tej kolejności: sprawdzona tak, żeby dało się ją rozróżnić także bez widzenia barw */
const KOLORY = ['#2f5fae', '#d9622b', '#1f8f7a', '#b98500', '#b3477f', '#4d8a1f'] as const

export const liczba = (n: number, po = 0): string => n.toLocaleString('pl-PL', {maximumFractionDigits: po})

export interface Seria {
  nazwa: string
  wartosci: readonly (number | null)[]
}
export interface Wykres {
  tytul: string
  /** Czego dotyczy jeden punkt, na przykład „pon., 28 gru”; krótszy napis trafia na oś */
  punkty: readonly {os: string; pelny: string}[]
  serie: readonly Seria[]
  rodzaj?: 'slupki' | 'linie'
  /** Słupki jeden na drugim zamiast obok siebie */
  razem?: boolean
  jednostka?: (n: number) => string
  /** Co napisać, gdy nie ma czego pokazać */
  pusto: string
}

/** Górna granica osi i odstęp podziałki, oba okrągłe */
function podzialka(max: number): {krok: number; gora: number} {
  const surowy = Math.max(max, Number.EPSILON) / 4
  const rzad = 10 ** Math.floor(Math.log10(surowy))
  const krok = rzad * [1, 2, 2.5, 5, 10].find(m => m * rzad >= surowy)!
  const caly = max >= 4 ? Math.max(1, krok === 2.5 ? 5 : krok) : max > 1 ? 1 : krok
  return {krok: caly, gora: Math.ceil(max / caly - 1e-9) * caly}
}

const p = (n: number): string => `${Math.round(n * 1000) / 1000}%`
const r = (n: number): number => Math.round(n * 100) / 100

/** Ile słupków mieści się tak, żeby dało się je od siebie odróżnić */
const SLUPKOW = 45

export function wykres({tytul, punkty, serie, rodzaj, razem = false, jednostka = liczba, pusto}: Wykres): Html {
  const n = punkty.length
  const suma = punkty.map((_, i) => serie.reduce((all, s) => all + (s.wartosci[i] ?? 0), 0))
  const max = razem ? Math.max(0, ...suma) : Math.max(0, ...serie.flatMap(s => s.wartosci.map(v => v ?? 0)))
  const naglowek = html`<h3>${tytul}</h3>`
  if (!n || max <= 0)
    return html`<figure class="wykres">
      ${naglowek}
      <p class="pusto">${pusto}</p>
    </figure>`
  const {krok, gora} = podzialka(max)
  const linie = (rodzaj ?? (n > SLUPKOW ? 'linie' : 'slupki')) === 'linie' && n > 1
  const y = (v: number): number => 100 - (v / gora) * 100
  const kreski = Array.from({length: Math.round(gora / krok) + 1}, (_, i) => i * krok)

  const rysunek = linie ? narysujLinie(serie, n, y) : narysujSlupki(serie, n, gora, razem)
  const tekst = (v: number | null | undefined): string => (v == null ? 'brak danych' : jednostka(v))
  const opis = (i: number): string => [punkty[i]!.pelny, ...serie.map(s => `${s.nazwa}: ${tekst(s.wartosci[i])}`)].join('\n')
  const co = Math.ceil(n / 7)
  return html`<figure class="wykres">
    ${naglowek}
    ${
      serie.length > 1
        ? html`<ul class="legenda">
            ${serie.map((s, i) => html`<li><i style="background:${KOLORY[i]!}"></i>${s.nazwa}</li>`)}
          </ul>`
        : null
    }
    <div class="uklad">
      <div class="os-y" aria-hidden="true">
        <b>${jednostka(gora)}</b>${kreski.map(v => html`<span style="top:${p(y(v))}">${jednostka(v)}</span>`)}
      </div>
      <svg class="pole" role="img" aria-label="${tytul}. Liczby są w tabeli poniżej.">
        ${kreski.map(v => html`<line class="siatka" x1="0" x2="100%" y1="${p(y(v))}" y2="${p(y(v))}" />`)} ${rysunek}
        ${punkty.map(
          (_, i) => html`<rect class="punkt" x="${p((i / n) * 100)}" width="${p(100 / n)}" y="0" height="100%" data-t="${opis(i)}" />`
        )}
      </svg>
      <div class="os-x" aria-hidden="true">
        ${punkty.flatMap(({os}, i) =>
          i % co ? [] : [html`<span${(i / co) % 2 ? html` class="rzadziej"` : null} style="left:${p(((i + 0.5) / n) * 100)}">${os}</span>`]
        )}
      </div>
    </div>
    <details>
      <summary>Liczby w tabeli</summary>
      <div class="przewin">
        <table>
          <tr>
            <th></th>
            ${serie.map(s => html`<th class="liczba">${s.nazwa}</th>`)}
          </tr>
          ${punkty
            .map(
              ({pelny}, i) =>
                html`<tr>
                  <td>${pelny}</td>
                  ${serie.map(s => html`<td class="liczba">${s.wartosci[i] == null ? '–' : jednostka(s.wartosci[i])}</td>`)}
                </tr>`
            )
            .toReversed()}
        </table>
      </div>
    </details>
  </figure>`
}

function narysujLinie(serie: readonly Seria[], n: number, y: (v: number) => number): Html[] {
  const x = (i: number): number => r(((i + 0.5) / n) * 100)
  return serie.map(({wartosci}, k) => {
    // Przerwa w danych to przerwa w linii, a nie spadek do zera
    const kawalki: number[][] = []
    for (const [i, v] of wartosci.entries()) {
      if (v === null) continue
      const ostatni = kawalki.at(-1)
      if (ostatni?.at(-1) === i - 1) ostatni.push(i)
      else kawalki.push([i])
    }
    const punkty = (kawalek: number[]): string => kawalek.map(i => `${x(i)} ${r(y(wartosci[i]!))}`).join('L')
    const linia = kawalki.map(c => `M${punkty(c)}${c.length === 1 ? 'h0.01' : ''}`).join('')
    const pole = kawalki.map(c => `M${x(c[0]!)} 100L${punkty(c)}L${x(c.at(-1)!)} 100Z`).join('')
    return html`<svg viewBox="0 0 100 100" preserveAspectRatio="none" width="100%" height="100%">
      ${serie.length === 1 ? html`<path d="${pole}" fill="${KOLORY[k]!}" fill-opacity="0.1" />` : null}
      <path class="linia" d="${linia}" stroke="${KOLORY[k]!}" />
    </svg>`
  })
}

function narysujSlupki(serie: readonly Seria[], n: number, gora: number, razem: boolean): Html[] {
  const obok = razem ? 1 : serie.length
  const szerokosc = `min(${p(72 / n / obok)}, 24px)`
  const stoja = Array.from({length: n}, () => 0)
  return serie.flatMap(({wartosci}, k) =>
    wartosci.flatMap((v, i) => {
      if (!v) return []
      const wysokosc = (v / gora) * 100
      const pod = razem ? stoja[i]! : 0
      stoja[i] = pod + wysokosc
      const przesun = `calc(${r((razem ? 0 : k) - obok / 2)} * (100% + 2px) + 1px)`
      // Zaokrąglona jest tylko góra: dół wychodzi pod oś i tam się obcina. W stosie robi to sama szpara między kawałkami.
      const dol = pod ? ' - 2px' : ' + 6px'
      return [
        html`<rect
          class="slupek"
          x="${p(((i + 0.5) / n) * 100)}"
          y="${p(100 - pod - wysokosc)}"
          rx="${razem ? 0 : 4}"
          fill="${KOLORY[k]!}"
          style="width:${szerokosc};height:max(calc(${p(wysokosc)}${dol}), 2px);transform:translateX(${przesun})"
        />`
      ]
    })
  )
}

/** Lejek: każdy krok to pasek tej samej barwy, a obok stoi, ilu odpadło */
export function lejek(tytul: string, kroki: readonly {nazwa: string; ile: number; dopisek?: string}[], pusto: string): Html {
  const pierwszy = kroki[0]?.ile ?? 0
  return html`<figure class="wykres">
    <h3>${tytul}</h3>
    ${
      pierwszy
        ? html`<ol class="lejek">
            ${kroki.map(({nazwa, ile, dopisek}, i) => {
              const ubylo = i ? kroki[i - 1]!.ile - ile : 0
              const obok = [udzial(ile, pierwszy), ubylo > 0 ? `odpadło ${liczba(ubylo)}` : '', dopisek].filter(Boolean).join(', ')
              return html`<li>
                <span>${nazwa}</span>
                <i style="width:${p((Math.min(ile, pierwszy) / pierwszy) * 100)}"></i>
                <b>${liczba(ile)}</b>
                <small>${obok}</small>
              </li>`
            })}
          </ol>`
        : html`<p class="pusto">${pusto}</p>`
    }
  </figure>`
}

/** Od tylu osób procent coś znaczy. Poniżej stoją same liczby: „1 z 2” to nie „połowa”. */
export const PROG = 20
export const udzial = (ile: number, z: number): string =>
  z >= PROG ? `${liczba((ile / z) * 100, ile && ile / z < 0.1 ? 1 : 0)}%` : z ? `${liczba(ile)} z ${liczba(z)}` : ''

/** Liczba na górze strony razem z tym, ile było w poprzednim takim samym okresie */
export function kafel(
  nazwa: string,
  wartosc: string,
  porownaj?: {teraz: number; przedtem: number | null; bylo?: string; im?: 'wiecej' | 'mniej' | 'obojetnie'}
): Html {
  return html`<div class="kafel">
    <span>${nazwa}</span>
    <b>${wartosc}</b>
    ${porownaj ? zmiana(porownaj) : null}
  </div>`
}
function zmiana({teraz, przedtem, bylo, im = 'wiecej'}: NonNullable<Parameters<typeof kafel>[2]>): Html {
  if (przedtem === null) return html`<small>wcześniej nikt nie liczył</small>`
  const stare = bylo ?? liczba(przedtem)
  if (Math.min(teraz, przedtem) < PROG || teraz === przedtem) return html`<small>poprzednio ${stare}</small>`
  const o = teraz / przedtem - 1
  const dobrze = im === 'obojetnie' ? '' : o > 0 === (im === 'wiecej') ? 'lepiej' : 'gorzej'
  return html`<small><em class="${dobrze}">${o > 0 ? '▲' : '▼'} ${liczba(Math.abs(o) * 100)}%</em> poprzednio ${stare}</small>`
}

export const STYL = `
.filtry { display: flex; flex-wrap: wrap; align-items: center; gap: 10px 18px; }
.segment { display: flex; flex-wrap: wrap; gap: 2px; padding: 3px; border-radius: 10px; background: #d9cdb1; }
.segment a { display: grid; place-items: center; min-height: 38px; padding: 0 12px; border-radius: 8px; color: inherit; font-weight: 600; text-decoration: none; }
.segment a[aria-current] { background: var(--granat); color: #fff; }
form.rzad { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; }
input[type='date'], input[type='number'], input[type='search'] { min-height: 44px; padding: 8px 12px; border: 1px solid #8d8a80; border-radius: 8px; background: #fff; font: inherit; }
main > section, main > .siatka-2 > section { min-width: 0; }
.siatka-2 { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(460px, 100%), 1fr)); gap: 26px 20px; align-items: start; }
.kafle { display: grid; grid-template-columns: repeat(auto-fill, minmax(min(190px, 46%), 1fr)); gap: 12px; }
.kafel { display: grid; align-content: start; gap: 2px; padding: 12px 14px; border-radius: 10px; background: var(--papier); box-shadow: 0 3px 0 var(--linia); }
.kafel span { font-size: 14px; }
.kafel b { font-size: 26px; line-height: 1.15; }
.kafel em { font-style: normal; font-weight: 700; }
.lepiej { color: #006c10; }
.gorzej { color: #a8301f; }
.wykres, .tabela { display: grid; align-content: start; gap: 10px; min-width: 0; margin: 0; padding: 14px; border-radius: 10px; background: var(--papier); box-shadow: 0 3px 0 var(--linia); }
h3 { margin: 0; font-size: 17px; }
.pusto { margin: 0; color: #5c6275; max-width: 62ch; }
.legenda { display: flex; flex-wrap: wrap; gap: 4px 16px; margin: 0; padding: 0; list-style: none; font-size: 14px; }
.legenda i { display: inline-block; width: 12px; height: 12px; margin-right: 6px; border-radius: 3px; vertical-align: -1px; }
.uklad { display: grid; grid-template-columns: auto minmax(0, 1fr); grid-template-rows: 200px 22px; column-gap: 8px; padding-top: 8px; }
.os-y { position: relative; min-width: 14px; color: #5c6275; font-size: 12px; text-align: right; white-space: nowrap; }
.os-y b { visibility: hidden; font-weight: 400; }
.os-y span { position: absolute; right: 0; transform: translateY(-50%); }
.os-x { position: relative; grid-column: 2; color: #5c6275; font-size: 12px; }
.os-x span { position: absolute; top: 5px; transform: translateX(-50%); white-space: nowrap; }
.pole { display: block; width: 100%; height: 100%; overflow: hidden; }
.siatka { stroke: #ddd3bd; stroke-width: 1; shape-rendering: crispEdges; }
.linia { fill: none; stroke-width: 2; stroke-linecap: round; stroke-linejoin: round; vector-effect: non-scaling-stroke; }
.slupek { transform-box: fill-box; }
.punkt { fill: transparent; }
.punkt:hover, .punkt.w { fill: rgb(27 35 56 / 0.08); }
.lejek { display: grid; gap: 10px; max-height: 760px; margin: 0; padding: 0 8px 0 0; overflow-y: auto; list-style: none; }
.lejek li { display: grid; grid-template-columns: minmax(0, 1fr) auto; gap: 2px 10px; }
.lejek i { grid-column: 1 / -1; grid-row: 2; height: 14px; min-width: 2px; border-radius: 0 4px 4px 0; background: #2f5fae; }
.lejek small { grid-column: 1 / -1; }
.przewin { max-height: 560px; overflow: auto; overscroll-behavior: auto; }
.przewin table { min-width: 100%; }
.przewin th { position: sticky; z-index: 1; top: 0; overflow-wrap: normal; background: var(--papier); box-shadow: inset 0 -1px 0 var(--linia); }
.przewin td { max-width: 300px; overflow-wrap: break-word; }
.tabela table, .wykres table { background: none; }
.tabela tr:last-child td { border-bottom: 0; }
th { font-size: 13px; }
th a { color: inherit; }
td.liczba, th.liczba { text-align: right; white-space: nowrap; font-variant-numeric: tabular-nums; }
.przewin td.dluga { min-width: 220px; max-width: 520px; overflow-wrap: anywhere; }
td.krotka { white-space: nowrap; overflow-wrap: normal; }
.siatka-2 td, .siatka-2 th { padding-inline: 6px; }
.siatka-2 .przewin td.dluga { min-width: 130px; }
.siatka-2 th.liczba { white-space: normal; overflow-wrap: normal; }
main a:not([aria-current]) { color: var(--granat); }
.segment a:not([aria-current]) { color: inherit; }
td .pasek { display: block; height: 4px; margin-top: 4px; min-width: 2px; border-radius: 0 2px 2px 0; background: #2f5fae; }
.nad-tabela { display: flex; flex-wrap: wrap; align-items: baseline; justify-content: space-between; gap: 4px 16px; }
.nad-tabela a { font-size: 14px; }
.fakty { display: grid; grid-template-columns: minmax(110px, max-content) minmax(0, 1fr); gap: 4px 16px; margin: 0; }
.fakty dt { color: #5c6275; }
.fakty dd { margin: 0; overflow-wrap: anywhere; }
.os { display: grid; gap: 0; max-height: 720px; margin: 0; padding: 0; overflow-y: auto; list-style: none; font-size: 14px; }
.os li { display: grid; grid-template-columns: 104px 70px minmax(0, 1fr); gap: 2px 10px; padding: 6px 0; border-bottom: 1px solid var(--linia); overflow-wrap: anywhere; }
.os small { display: block; }
.znak { align-self: start; justify-self: start; padding: 1px 7px; border-radius: 6px; background: #e4dac2; font-size: 12px; font-weight: 600; }
pre { margin: 0; overflow-x: auto; font: 12px/1.5 ui-monospace, Consolas, monospace; white-space: pre-wrap; overflow-wrap: anywhere; }
.wrocilo { text-align: center; }
.przyciski { display: flex; flex-wrap: wrap; align-items: start; gap: 10px; }
.dymek { position: fixed; z-index: 9; left: 0; top: 0; max-width: 260px; padding: 8px 11px; border-radius: 8px; background: #1b2338; color: #fff; font-size: 14px; line-height: 1.4; white-space: pre-line; pointer-events: none; }
.dymek[hidden] { display: none; }
@media (width < 700px) {
  main { padding: 14px 10px; gap: 18px; }

  .os-x .rzadziej { display: none; }
  .os li { grid-template-columns: auto 1fr; }
  .os li > :last-child { grid-column: 1 / -1; }
  .kafel b { font-size: 22px; }
  .uklad { grid-template-rows: 170px 22px; }
  .filtry form.rzad > input { flex: 1 1 130px; min-width: 0; }
  .fakty { grid-template-columns: 1fr; gap: 0; }
  .fakty dd { margin-bottom: 8px; }
}
`

/** Dymek nad wykresem i zakładka przewinięta tak, żeby było widać tę otwartą. Podaje go /admin/panel.js. */
export const SKRYPT = `'use strict'
const dymek = document.createElement('div')
dymek.className = 'dymek'
dymek.hidden = true
document.body.append(dymek)
let w = null
const pokaz = e => {
  const t = e.target instanceof Element ? e.target.closest('[data-t]') : null
  if (w !== t) {
    w?.classList.remove('w')
    w = t
    w?.classList.add('w')
    dymek.hidden = !t
    if (t) dymek.textContent = t.dataset.t
  }
  if (!t) return
  const {offsetWidth: s, offsetHeight: h} = dymek
  const x = Math.min(Math.max(8, e.clientX + 14), innerWidth - s - 8)
  const y = e.clientY - h - 14
  dymek.style.transform = 'translate(' + x + 'px,' + (y < 8 ? e.clientY + 18 : y) + 'px)'
}
for (const co of ['pointermove', 'pointerdown']) addEventListener(co, pokaz, {passive: true})
document.addEventListener('pointerleave', () => pokaz({target: null}))
addEventListener('scroll', () => pokaz({target: null}), {passive: true})
document.querySelector('nav.zakladki [aria-current]')?.scrollIntoView({block: 'nearest', inline: 'center'})
`
