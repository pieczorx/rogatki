import {CENA_BILETU} from '../../../shared/bilet.ts'
import {kwotaTekstem, WALUTY, type Waluta} from '../../../shared/ceny.ts'
import {msg} from '../../../shared/i18n/tlumacz.ts'
import {KODY_MIESIACE} from '../../../shared/moj-bilet.ts'
import type {Koniec} from '../../abonament.ts'
import {tell} from '../../banery.ts'
import {abonamentOf, type Bilet, miesiecznie, mojBilet, skadBilet} from '../../bilet-stan.ts'
import {podaruj} from '../../bilet.ts'
import type {Game} from '../../game.ts'
import {KLUCZE, otwarte} from '../../klucze.ts'
import {type Kod, martwy, wylaczKod, zrobKody} from '../../kody.ts'
import type {Player} from '../../types.ts'
import {ERASED} from '../../world.ts'
import {type Html, html, type Part, token, WHEN, who} from './html.ts'
import type {Zakladka} from './zakladki.ts'

/** Kto ma bilet miesięczny, ile to przynosi i kody do rozdania */
export const bilety: Zakladka = {
  id: 'bilety',
  nazwa: 'Bilety',
  widok: ({game}, form) => panel(game, form),
  czynnosc({game: g}, co, form) {
    const done = CO.get(co)?.(g, form) ?? false
    if (done === true) g.world.save()
    return done
  }
}

const MONTH_MS = 30 * 24 * 60 * 60_000
const DAY = new Intl.DateTimeFormat('pl-PL', {dateStyle: 'medium', timeZone: 'Europe/Warsaw'})
/** Tyle wierszy mieści jedna strona, żeby dało się ją otworzyć także z telefonu */
const SHOWN = 300

// --- Czynności ---

const NAJWIECEJ_KODOW = 500
const NAJWIECEJ_OSOB = 100_000
/** Kody z ostatniego formularza stoją na górze, gotowe do skopiowania. Po restarcie są już tylko na liście. */
let swieze: number[] = []

const liczba = (text: string | null, most: number): number | null => {
  const n = Number(text)
  return Number.isInteger(n) && n >= 1 && n <= most ? n : null
}
const miesiecy = (form: URLSearchParams): number | null => KODY_MIESIACE.find(n => String(n) === form.get('miesiace')) ?? null

function zrob(g: Game, form: URLSearchParams): true | string {
  const months = miesiecy(form)
  const ile = liczba(form.get('ile'), NAJWIECEJ_KODOW)
  const most = liczba(form.get('osob'), NAJWIECEJ_OSOB)
  if (!months || !ile || !most) return `Kodów naraz może być od 1 do ${NAJWIECEJ_KODOW}, a osób na kod od 1 do ${NAJWIECEJ_OSOB}.`
  const day = form.get('do') ?? ''
  // Do końca tego dnia w Polsce, latem godzinę dłużej
  const until = day ? Date.parse(`${day}T22:59:59Z`) : undefined
  if (until !== undefined && !(until > Date.now())) return 'Ten dzień już minął, więc kod nie zadziałałby ani razu.'
  const note = (form.get('dopisek') ?? '').trim().slice(0, 120)
  swieze = zrobKody(g, ile, {months, most, ...(until && {until}), ...(note && {note})}).map(k => k.id)
  return true
}

const wylacz = (g: Game, form: URLSearchParams): true | string =>
  wylaczKod(g, Number(form.get('kod'))) || 'Ten kod był już wyłączony albo go nie ma.'

/** Numer jest pewny, a imię nie: dwie osoby mogą nazywać się tak samo */
function gracz(g: Game, text: string): Player | string {
  const all = [...g.world.players.values()].filter(p => !p.key.startsWith(ERASED))
  const same = (a: string): string => a.trim().toLocaleLowerCase('pl')
  const named = all.filter(p => same(p.name) === same(text))
  const numbered = /^\d+$/.test(text.trim()) ? all.filter(p => p.id === Number(text)) : []
  const found = [...new Set([...numbered, ...named])]
  if (found.length === 1) return found[0]!
  return found.length
    ? `Takich osób jest więcej, podaj numer: ${found.map(p => `${p.id} (${p.name}, poziom ${p.level})`).join(', ')}`
    : 'Nie ma takiego gracza. Wpisz dokładne imię albo numer.'
}

function daj(g: Game, form: URLSearchParams): true | string {
  const months = miesiecy(form)
  const p = gracz(g, form.get('gracz') ?? '')
  if (typeof p === 'string') return p
  if (!months) return 'Wybierz, na ile miesięcy.'
  podaruj(g, p.id, 'dar', `dar-${g.world.newId()}`, months)
  tell(g, p.id, msg('Dostajesz bilet miesięczny w prezencie: {n} {n|miesiąc|miesiące|miesięcy}.', {n: months}), 'dobrze')
  return true
}

const CO = new Map([
  ['zrob-kody', zrob],
  ['wylacz-kod', wylacz],
  ['daj-bilet', daj]
])

// --- Widok ---

const SKAD = {abonament: 'abonament', raz: 'jeden miesiąc', kod: 'z kodu', dar: 'od nas'} as const
const KONIEC: Record<Koniec, string> = {
  gracz: 'rezygnacja',
  zalega: 'bank odmawiał opłaty',
  stripe: 'zakończony w Stripe',
  zwrot: 'odstąpienie albo zwrot',
  spor: 'spór w banku',
  konto: 'usunięte konto',
  drugi: 'drugi abonament tej samej osoby',
  'bez-gracza': 'nie ma już tego gracza'
}
const kwota = (n: number, w: Waluta): string => kwotaTekstem(n, w, 'pl-PL')

const wiersz = (...cells: Part[]): Html =>
  html`<tr>
    ${cells.map(c => html`<td>${c}</td>`)}
  </tr>`
const tabela = (head: string[], rows: Html[]): Html => {
  const names = head.map(h => html`<th>${h}</th>`)
  return html`<div class="szeroka">
    <table>
      <tr>
        ${names}
      </tr>
      ${rows.slice(0, SHOWN)}
    </table>
  </div>`
}

function uwagi(g: Game): Html[] {
  const {kasa, bilet} = otwarte()
  const list = [...g.world.abonamenty.values()]
    .filter(a => a.trouble)
    .map(a => `Stripe nie przyjął zmiany w umowie ${a.sub} (${who(g, a.player)}): ${a.trouble}. Próbujemy dalej.`)
  if (/^[rs]k_test_/.test(KLUCZE.stripe ?? '')) list.unshift('Kasa ma klucze próbne, więc nikt naprawdę nie płaci.')
  if (!bilet) list.unshift(`Bilety są wyłączone i w grze wszystko jest dla wszystkich: brakuje ${kasa ? 'logowania' : 'kluczy Stripe'}.`)
  return list.map(text => html`<p class="zle">${text}</p>`)
}

function przychod(g: Game): Html {
  const razem = miesiecznie(g)
  const proby = miesiecznie(g, true)
  const ile = (w: Waluta): number =>
    [...g.world.abonamenty.values()].filter(a => a.shut === undefined && a.stop === undefined && !a.test && a.currency === w).length
  const rows = WALUTY.map(w => wiersz(`${w.toUpperCase()}, po ${kwota(CENA_BILETU[w], w)}`, ile(w), kwota(razem[w] ?? 0, w)))
  const probne = WALUTY.flatMap(w => (proby[w] ? [kwota(proby[w], w)] : []))
  return html`<section class="karta">
    <h2>Co miesiąc z abonamentów</h2>
    ${tabela(['Waluta', 'Odnowi się', 'Razem'], rows)}
    <p class="male">Przed opłatami Stripe i bez umów po rezygnacji.</p>
    ${probne.length ? html`<p class="male">Próbne, poza sumą: ${probne.join(', ')}</p>` : null}
  </section>`
}

function ruch(g: Game, now: number): Html {
  const umowy = [...g.world.abonamenty.values()]
  const odeszli = umowy.filter(a => (a.stop ?? a.shut ?? 0) > now - MONTH_MS)
  const powody = [...Map.groupBy(odeszli, a => a.why ?? 'gracz')]
  const rows = [
    wiersz('nowe', umowy.filter(a => a.since > now - MONTH_MS).length),
    wiersz('zrezygnowano albo skończone', odeszli.length),
    ...powody.map(([why, list]) => wiersz(`w tym ${KONIEC[why]}`, list.length))
  ]
  return html`<section class="karta">
    <h2>Abonamenty, ostatnie 30 dni</h2>
    ${tabela([], rows)}
  </section>`
}

const naIle = (): Html => {
  const nazwa = (n: number): string => (n === 1 ? 'miesiąc' : n < 5 ? `${n} miesiące` : `${n} miesięcy`)
  return html`<select name="miesiace" aria-label="Na ile" required>
    ${KODY_MIESIACE.map(n => html`<option value="${n}">${nazwa(n)}</option>`)}
  </select>`
}

function rozdaj(g: Game, form: string): Html {
  const nowe = swieze.flatMap(id => g.world.kody.get(id)?.code ?? [])
  const gotowe = html`<div class="karta">
    <b>Ostatnio zrobione: ${nowe.length}</b>
    <textarea readonly rows="${Math.min(12, nowe.length + 1)}" aria-label="Kody do skopiowania">${nowe.join('\n')}</textarea>
    <small>Kliknij w pole, zaznacz wszystko i skopiuj. Gracz wpisuje kod w ustawieniach gry, pod „Bilet miesięczny”.</small>
  </div>`
  return html`<section>
    <h2>Rozdaj</h2>
    <div class="karty">
      <form class="karta" method="post" action="/admin/zrob-kody">
        ${token(form)}
        <b>Nowe kody</b>
        ${naIle()}
        <label for="ile">Ile kodów</label>
        <input type="number" id="ile" name="ile" value="1" min="1" max="${NAJWIECEJ_KODOW}" required />
        <label for="osob">Ile osób może użyć każdego</label>
        <input type="number" id="osob" name="osob" value="1" min="1" max="${NAJWIECEJ_OSOB}" required />
        <label for="do">Ważny do (puste: bez terminu)</label>
        <input type="date" id="do" name="do" />
        <label for="dopisek">Dopisek dla ciebie</label>
        <input type="text" id="dopisek" name="dopisek" maxlength="120" placeholder="Na przykład: stream 5 stycznia" />
        <button class="tak">Zrób kody</button>
      </form>
      ${nowe.length ? gotowe : null}
      <form class="karta" method="post" action="/admin/daj-bilet">
        ${token(form)}
        <b>Bilet od razu dla gracza</b>
        <input type="text" name="gracz" required maxlength="60" placeholder="Imię albo numer" aria-label="Imię albo numer" />
        ${naIle()}
        <button class="tak">Daj bilet</button>
        <small>Gracz dostanie wiadomość. Komuś z abonamentem prezent poczeka, aż abonament się skończy.</small>
      </form>
    </div>
  </section>`
}

function stan(g: Game, b: Bilet): string {
  const a = abonamentOf(g, b)
  if (!a) return 'skończy się sam'
  if (a.stop !== undefined) return `bez odnowienia, rezygnacja ${DAY.format(a.stop)}`
  if (a.dlug) return `bank odmówił ${DAY.format(a.dlug.at)}, czekamy na wpłatę`
  return `odnowi się za ${kwota(a.amount, a.currency)}`
}

const WYLACZ = (k: Kod, form: string): Html =>
  html`<form method="post" action="/admin/wylacz-kod">
    ${token(form)}<input type="hidden" name="kod" value="${k.id}" /><button class="nie">Wyłącz</button>
  </form>`

function kod(g: Game, k: Kod, form: string): Html {
  const stanKodu = k.revoked !== undefined ? `wyłączony ${DAY.format(k.revoked)}` : k.used.length >= k.most ? 'wykorzystany' : 'po terminie'
  const kto = k.used.slice(-50).map(u => html`<li>${who(g, u.player)}, ${WHEN.format(u.at)}</li>`)
  const uzyty = html`<details>
    <summary>${k.used.length} z ${k.most}</summary>
    <ul>
      ${kto}
    </ul>
  </details>`
  return wiersz(
    html`<b>${k.code}</b><br /><small>${k.note ?? ''}</small>`,
    `${k.months} mies.`,
    k.used.length ? uzyty : `0 z ${k.most}`,
    k.until ? DAY.format(k.until) : 'bez terminu',
    DAY.format(k.made),
    martwy(k) ? stanKodu : WYLACZ(k, form)
  )
}

function kody(g: Game, form: string): Html {
  const list = [...g.world.kody.values()].toSorted((a, b) => b.made - a.made || b.id - a.id)
  const spis = (some: Kod[]): Html =>
    tabela(
      ['Kod', 'Daje', 'Użyty', 'Ważny do', 'Zrobiony', 'Stan'],
      some.map(k => kod(g, k, form))
    )
  const zywe = list.filter(k => !martwy(k))
  const stare = list.filter(k => martwy(k))
  return html`<section>
    <h2>Kody, które działają: ${zywe.length}</h2>
    ${zywe.length ? spis(zywe) : null}
    <details>
      <summary>Wykorzystane, wyłączone i po terminie: ${stare.length}</summary>
      ${spis(stare)}
    </details>
  </section>`
}

function panel(g: Game, form: string): Html {
  const now = Date.now()
  const wazne = [...g.world.bilety.values()]
    .flatMap(b => {
      const skad = skadBilet(g, b, now)
      return skad ? [{b, skad, until: mojBilet(g, b.id)?.until ?? now}] : []
    })
    .toSorted((x, y) => x.until - y.until)
  const ile = Object.entries(SKAD).map(([id, nazwa]) => wiersz(nazwa, wazne.filter(w => w.skad === id).length))
  const kto = wazne.map(({b, skad, until}) => wiersz(who(g, b.id), SKAD[skad], DAY.format(until), stan(g, b)))
  return html`${uwagi(g)}
    <div class="karty">
      <section class="karta">
        <h2>Działa teraz: ${wazne.length}</h2>
        ${tabela([], ile)}
      </section>
      ${przychod(g)} ${ruch(g, now)}
    </div>
    ${rozdaj(g, form)}
    <section>
      <h2>Kto ma bilet${wazne.length > SHOWN ? `, pierwsze ${SHOWN}` : ''}</h2>
      ${kto.length ? tabela(['Gracz', 'Skąd', 'Działa do', 'Stan'], kto) : html`<p>Jeszcze nikt.</p>`}
    </section>
    ${kody(g, form)}`
}
