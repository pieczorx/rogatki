import type {ServerResponse} from 'node:http'
import type {Game} from '../../game.ts'
import type {Zakladka} from './zakladki.ts'

/** Wspólne klocki panelu: zwykły HTML z formularzami. Skrypt, jeden i własny, mają tylko zakładki z wykresami. */
export class Html {
  readonly text: string
  constructor(text: string) {
    this.text = text
  }
}
export type Part = string | number | Html | Html[] | null
const ESCAPED: Record<string, string> = {'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}
const plain = (v: Part): string =>
  v === null
    ? ''
    : v instanceof Html
      ? v.text
      : Array.isArray(v)
        ? v.map(h => h.text).join('')
        : String(v).replaceAll(/[&<>"']/g, c => ESCAPED[c]!)
/** Każda wstawka jest cudzym tekstem, dopóki sama nie jest z `html` */
export const html = (parts: TemplateStringsArray, ...values: Part[]): Html =>
  new Html(parts.reduce((out, part, i) => out + plain(values[i - 1] ?? null) + part))

const STYLE = `
:root { color-scheme: light; --granat: #1d3560; --papier: #fbf6ea; --linia: #d3c8b0; }
* { box-sizing: border-box; }
body { margin: 0; background: #e9dfc8; color: #1b2338; font: 16px/1.45 system-ui, sans-serif; }
header { display: flex; align-items: center; gap: 16px; padding: 14px 20px; background: var(--granat); color: #fff; }
header h1 { flex: 1; margin: 0; font-size: 22px; }
nav.zakladki { display: flex; flex-wrap: wrap; gap: 4px; padding: 0 20px; background: var(--granat); }
nav.zakladki a { padding: 10px 14px; border-radius: 8px 8px 0 0; color: #fff; text-decoration: none; font-weight: 600; }
nav.zakladki a[aria-current] { background: #e9dfc8; color: #1b2338; }
main { display: grid; gap: 26px; max-width: 1180px; margin: 0 auto; padding: 20px; }
h2 { margin: 0 0 12px; font-size: 20px; }
.karty { display: grid; grid-template-columns: repeat(auto-fill, minmax(min(340px, 100%), 1fr)); gap: 16px; }
.karta { display: grid; align-content: start; gap: 10px; padding: 14px; border-radius: 10px; background: var(--papier); box-shadow: 0 3px 0 var(--linia); }
.karta img { display: block; max-width: 100%; max-height: 420px; margin: 0 auto; background: repeating-conic-gradient(#ddd 0 25%, #fff 0 50%) 0 / 20px 20px; }
.karta p, .karta ul { margin: 0; }
.karta ul { padding-left: 18px; }
.stara { opacity: 0.75; font-size: 14px; }
.stara img { max-height: 120px; }
form { display: grid; gap: 8px; margin: 0; }
button, select, input[type='text'], input[type='password'] { min-height: 44px; padding: 8px 14px; border: 1px solid #8d8a80; border-radius: 8px; background: #fff; font: inherit; }
textarea, input[type='number'], input[type='date'] { min-height: 44px; padding: 8px 14px; border: 1px solid #8d8a80; border-radius: 8px; background: #fff; font: inherit; }
textarea { width: 100%; font-family: ui-monospace, monospace; }
main > * { min-width: 0; }
.szeroka { overflow-x: auto; }
.szeroka td, .szeroka th { white-space: nowrap; }
button { border: 0; background: var(--granat); color: #fff; font-weight: 700; cursor: pointer; }
button.tak { background: #226b45; }
button.nie { background: #a8301f; }
button.cicho { background: transparent; color: inherit; text-decoration: underline; }
label.w-wierszu { display: flex; align-items: center; gap: 8px; }
label.w-wierszu input { width: 20px; height: 20px; }
summary { cursor: pointer; font-weight: 600; min-height: 32px; }
small, .male { color: #5c6275; font-size: 14px; }
.zle { color: #a8301f; font-weight: 700; }
table { width: 100%; border-collapse: collapse; background: var(--papier); font-size: 14px; }
td, th { padding: 7px 10px; border-bottom: 1px solid var(--linia); text-align: left; vertical-align: top; overflow-wrap: anywhere; }
.okno { max-width: 380px; margin: 12vh auto; }
@media (width < 700px) {
  nav.zakladki { flex-wrap: nowrap; overflow-x: auto; padding: 0 10px; }
  nav.zakladki a { flex: none; }
}
`

/** Bez skryptów, bez niczego z zewnątrz i bez osadzania w cudzej ramce */
const HEADERS = {
  'content-type': 'text/html; charset=utf-8',
  'cache-control': 'no-store',
  'content-security-policy':
    "default-src 'none'; img-src 'self'; style-src 'unsafe-inline'; form-action 'self'; base-uri 'none'; frame-ancestors 'none'",
  'x-content-type-options': 'nosniff',
  'x-frame-options': 'DENY',
  'referrer-policy': 'no-referrer',
  'x-robots-tag': 'noindex, nofollow',
  'cross-origin-opener-policy': 'same-origin'
}

/** Czego potrzebują wykresy: trochę stylu, plik ze skryptem z tego samego serwera i odświeżanie co tyle sekund */
export interface Dodatki {
  styl?: string
  skrypt?: string
  odswiez?: number | undefined
}

export function page(res: ServerResponse, status: number, inside: Html, {styl = '', skrypt, odswiez}: Dodatki = {}): true {
  const text = html`<!doctype html>
    <html lang="pl">
      <head>
        <meta charset="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <title>Wykolejka: panel</title>
        ${odswiez ? html`<meta http-equiv="refresh" content="${odswiez}" />` : null}
        <style>
          ${new Html(STYLE + styl)}
        </style>
        ${skrypt ? html`<script defer src="${skrypt}"></script>` : null}
      </head>
      <body>
        ${inside}
      </body>
    </html>`.text
  const csp = HEADERS['content-security-policy'] + (skrypt ? "; script-src 'self'" : '')
  res.writeHead(status, {...HEADERS, 'content-security-policy': csp}).end(text)
  return true
}

/** Plik do pobrania albo skrypt: też tylko dla zalogowanej osoby */
export function plik(res: ServerResponse, typ: string, tresc: string, nazwa?: string): true {
  const zalacznik = nazwa && {'content-disposition': `attachment; filename="${nazwa}"`}
  res.writeHead(200, {...HEADERS, 'content-type': `${typ}; charset=utf-8`, ...zalacznik}).end(tresc)
  return true
}

export const note = (text: string): Html =>
  html`<main class="okno">
    <section class="karta">
      <p>${text}</p>
      <p><a href="/admin">Wróć do panelu</a></p>
    </section>
  </main>`

export const WHEN = new Intl.DateTimeFormat('pl-PL', {dateStyle: 'short', timeStyle: 'short', timeZone: 'Europe/Warsaw'})
export const token = (form: string): Html => html`<input type="hidden" name="zeton" value="${form}" />`
export const who = (g: Game, id: number): string => `${g.world.players.get(id)?.name ?? 'nie ma już tego gracza'} (nr ${id})`

/** Cała strona panelu: nagłówek, zakładki i treść tej, na której się stoi. `wspolne` to zakres dni, który zostaje w adresie. */
export const rama = (zakladki: readonly Zakladka[], tu: Zakladka, form: string, inside: Html, wspolne = ''): Html =>
  html`<header>
      <h1>Wykolejka: ${tu.nazwa}</h1>
      <form method="post" action="/admin/wyjdz">${token(form)}<button class="cicho">Wyjdź</button></form>
    </header>
    <nav class="zakladki" aria-label="Działy panelu">
      ${zakladki.map(
        z => html`<a href="/admin/${z.id}${z.wykresy ? wspolne : ''}" ${z === tu ? html` aria-current="page"` : null}>${z.nazwa}</a>`
      )}
    </nav>
    <main>${inside}</main>`
