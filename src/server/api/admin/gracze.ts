import {CENY, kwotaTekstem, type Produkt} from '../../../shared/ceny.ts'
import type {Kwoty} from '../../analityka/raporty.ts'
import type {Game} from '../../game.ts'
import {accountWith} from '../../konta.ts'
import type {Player} from '../../types.ts'
import type {StanZakupu} from '../../zakupy.ts'
import {type Html, html, token} from './html.ts'
import {osCzasu} from './odwiedziny.ts'
import {czasTekstem, dawno, dokladnie, type Kontekst, komorkaKiedy, krajTekstem, kwotyTekstem, naOsi, przycisk, pulpit} from './pulpit.ts'
import {celTekstem, kanalTekstem, powodTekstem, rzeczTekstem} from './slowa.ts'
import {liczba, wykres} from './wykresy.ts'

/** Wszystkie postacie świata razem z tym, ile i jak grają, a po kliknięciu cała historia jednej */

interface Wiersz {
  p: Player
  sesje: number
  sekundy: number
  dni: number
  skad: string
  wydane: Kwoty
  /** Do sortowania: kwoty w różnych walutach dodane bez przeliczania */
  razem: number
}

const SORT = {
  ostatnio: ['Ostatnio', (a: Wiersz, b: Wiersz) => b.p.seen - a.p.seen],
  czas: ['Czas gry', (a: Wiersz, b: Wiersz) => (b.p.grane ?? 0) - (a.p.grane ?? 0)],
  poziom: ['Poziom', (a: Wiersz, b: Wiersz) => b.p.level - a.p.level || b.p.xp - a.p.xp],
  sesje: ['Sesje', (a: Wiersz, b: Wiersz) => b.sesje - a.sesje],
  wydane: ['Wydane', (a: Wiersz, b: Wiersz) => b.razem - a.razem]
} as const
const NAJWIECEJ = 500

/** Za prawdziwe pieniądze, bez prób i bez tego, co wróciło */
function wydane(g: Game): Map<number, Kwoty> {
  const out = new Map<number, Kwoty>()
  for (const z of g.world.zakupy.values()) {
    const ile = z.test ? 0 : z.status === 'zaplacone' ? z.amount : z.status === 'zwrot' ? z.amount - (z.back ?? z.amount) : 0
    if (!ile) continue
    const k = out.get(z.player) ?? {}
    k[z.currency] = (k[z.currency] ?? 0) + ile
    out.set(z.player, k)
  }
  return out
}

export const gracze = pulpit({
  id: 'gracze',
  nazwa: 'Gracze',
  bezZakresu: true,
  bezKto: true,
  async widok(k) {
    const id = Number(k.param('id'))
    if (Number.isSafeInteger(id) && id > 0) return jeden(k, id)
    const sort = Object.hasOwn(SORT, k.param('sort')) ? (k.param('sort') as keyof typeof SORT) : 'ostatnio'
    const szukaj = k.param('szukaj').toLowerCase()
    const znane = new Map((await k.pytaj('gracze', undefined as never)).map(r => [r.gracz, r]))
    const kwoty = wydane(k.g)
    const wszyscy = [...k.g.world.players.values()]
      .map((p): Wiersz => {
        const s = znane.get(p.id)
        const w = kwoty.get(p.id) ?? {}
        return {
          p,
          sesje: s?.sesje ?? 0,
          sekundy: s?.sekundy ?? 0,
          dni: s?.dni ?? 0,
          skad: s?.kanal ? [kanalTekstem(s.kanal), s.zrodlo].filter(Boolean).join(': ') : '',
          wydane: w,
          razem: Object.values(w).reduce((all, n) => all + n, 0)
        }
      })
      .filter(w => !szukaj || w.p.name.toLowerCase().includes(szukaj) || String(w.p.id) === szukaj)
      .sort(SORT[sort][1])
    return html`<div class="filtry">
        <nav class="segment" aria-label="Kolejność">
          ${Object.entries(SORT).map(([co, [nazwa]]) => przycisk(k.adres({sort: co}), nazwa, co === sort))}
        </nav>
        <form method="get" class="rzad">
          <input type="hidden" name="sort" value="${sort}" />
          <input type="search" name="szukaj" value="${k.param('szukaj')}" placeholder="imię albo numer" aria-label="Szukaj gracza" />
          <button>Szukaj</button>
        </form>
      </div>
      ${k.tabela({
        id: 'gracze',
        tytul: `Postacie: ${liczba(wszyscy.length)}`,
        opis: wszyscy.length > NAJWIECEJ ? `Widać pierwsze ${NAJWIECEJ}. Resztę znajdzie szukanie albo inna kolejność.` : '',
        kolumny: ['Gracz', '=Ostatnio', '#Poziom', '#Czas gry', '#Sesje', '#Dni', 'Konto', 'Kraj', 'Skąd', '#Wydane'],
        wiersze: wszyscy
          .slice(0, NAJWIECEJ)
          .map(w => [
            {html: html`<a href="/admin/gracze?id=${w.p.id}">${w.p.name}</a>`, csv: `${w.p.name} (nr ${w.p.id})`},
            {html: html`<span title="${dokladnie(w.p.seen)}">${dawno(w.p.seen, k.teraz)}</span>`, csv: dokladnie(w.p.seen)},
            w.p.level,
            {html: html`${czasTekstem(w.p.grane ?? w.sekundy)}`, csv: w.p.grane ?? w.sekundy},
            w.sesje,
            w.dni,
            accountWith(k.g.world, w.p) ? 'ma' : '',
            w.p.country ? krajTekstem(w.p.country) : '',
            w.skad,
            w.razem ? kwotyTekstem(w.wydane) : ''
          ]),
        pusto: szukaj ? 'Nikt się tak nie nazywa.' : 'Jeszcze nikt tu nie grał.'
      })}
      <p class="male">Sesje i dni liczą się od chwili, gdy włączyły się statystyki, a czas gry od początku postaci.</p>`
  }
})

const zBazy = (k: Kontekst, id: number) => k.pytaj('gracz', {id})

async function jeden(k: Kontekst, id: number): Promise<Html> {
  const r = await zBazy(k, id)
  const p = k.g.world.players.get(id)
  const zakupy = [...k.g.world.zakupy.values()].filter(z => z.player === id).sort((a, b) => b.at - a.at)
  const dni = new Map(r.dni.map(d => [d.dzien, d]))
  const ostatnie = Array.from({length: 30}, (_, i) => k.dzis - 29 + i)
  const konto = p && accountWith(k.g.world, p)
  return html`<p><a href="/admin/gracze">← Wszyscy gracze</a></p>
    <div class="siatka-2">
      <section class="tabela">
        <h3>${p?.name ?? 'Nie ma już tej postaci'} <small>nr ${id}</small></h3>
        <dl class="fakty">
          <dt>W statystykach</dt>
          <dd>dni w grze: ${r.dni.length}, sesje: ${r.sesje.length}</dd>
          ${
            p
              ? [
                  html`<dt>Poziom i kasa</dt>
                    <dd>${p.level}, ${liczba(p.money)} zł w grze</dd>`,
                  html`<dt>Cel, na którym stoi</dt>
                    <dd>${p.cel ? celTekstem(p.cel) : `numer ${p.goal}`}</dd>`,
                  html`<dt>Czas gry</dt>
                    <dd>${czasTekstem(p.grane ?? 0)}</dd>`,
                  html`<dt>Ostatnio w grze</dt>
                    <dd>${dokladnie(p.seen)}</dd>`,
                  html`<dt>Konto</dt>
                    <dd>${konto ? [...new Set(konto.ways.map(w => rzeczTekstem(w.kind)))].join(', ') : 'nie ma'}</dd>`,
                  html`<dt>Kraj</dt>
                    <dd>${p.country ? krajTekstem(p.country) : 'nie podany'}</dd>`
                ]
              : []
          }
          <dt>Skąd</dt>
          <dd>${skadTekstem(r.skad)}</dd>
        </dl>
        <div class="przyciski">
          <form method="post" action="/admin/wyklucz">
            ${token(k.form)}<input type="hidden" name="rodzaj" value="gracz" /><input type="hidden" name="wartosc" value="${id}" />
            <button name="tak" value="${r.pominiety ? '0' : '1'}">${r.pominiety ? 'Licz z powrotem' : 'Nie licz tego gracza'}</button>
          </form>
          <details>
            <summary>Usuń statystyki tej osoby</summary>
            <form method="post" action="/admin/zapomnij">
              ${token(k.form)}<input type="hidden" name="rodzaj" value="gracz" /><input type="hidden" name="wartosc" value="${id}" />
              <p class="male">Znikną wizyty, sesje i zdarzenia. Sama postać zostaje w grze. Tego nie da się cofnąć.</p>
              <button class="nie">Usuń na zawsze</button>
            </form>
          </details>
        </div>
      </section>
      ${wykres({
        tytul: 'Czas gry, ostatnie 30 dni',
        punkty: ostatnie.map(naOsi),
        serie: [{nazwa: 'Czas gry', wartosci: ostatnie.map(d => (dni.get(d)?.sekundy ?? 0) / 60)}],
        rodzaj: 'slupki',
        jednostka: m => czasTekstem(m * 60),
        pusto: 'Przez ostatnie 30 dni nie było ani jednej sesji.'
      })}
    </div>
    ${
      zakupy.length
        ? k.tabela({
            id: 'zakupy',
            tytul: 'Zakupy za prawdziwe pieniądze',
            kolumny: ['=Kiedy', 'Co', '#Kwota', 'Stan'],
            wiersze: zakupy.map(z => [
              komorkaKiedy(z.at),
              nazwaProduktu(z.product),
              kwotaTekstem(z.amount, z.currency, 'pl-PL'),
              `${STANY[z.status]}${z.test ? ' (próba)' : ''}`
            ]),
            pusto: ''
          })
        : null
    }
    ${k.tabela({
      id: 'sesje',
      tytul: 'Sesje',
      kolumny: ['=Wejście', '=Czas', 'Wyjście', '#Poziom', '=Adres IP', 'Sprzęt', 'Wersja'],
      wiersze: r.sesje.map(s => [
        komorkaKiedy(s.start),
        czasTekstem((s.koniec - s.start) / 1000),
        s.trwa ? 'jeszcze gra' : powodTekstem(s.powod),
        {html: html`${s.poziom_od === s.poziom_do ? s.poziom_od : `${s.poziom_od} → ${s.poziom_do}`}`, csv: s.poziom_do},
        {html: s.gosc === null ? html`–` : html`<a href="/admin/odwiedziny?gosc=${s.gosc}">${s.ip ?? ''}</a>`, csv: s.ip ?? ''},
        [s.urzadzenie, s.przegladarka].filter(Boolean).join(', '),
        s.wersja
      ]),
      pusto: 'Odkąd działają statystyki, ta osoba nie weszła do gry.'
    })}
    ${k.tabela({
      id: 'cele',
      tytul: 'Cele po kolei',
      kolumny: ['~Cel', '=Kiedy', '#Po takim czasie gry'],
      wiersze: r.cele.map(c => [celTekstem(c.co), komorkaKiedy(c.czas), {html: html`${czasTekstem(c.ile)}`, csv: c.ile}]),
      pusto: 'Odkąd działają statystyki, nie udał się żaden cel.'
    })}
    ${osCzasu(r.os)}`
}

function skadTekstem(skad: Awaited<ReturnType<typeof zBazy>>['skad']): string {
  if (!skad) return 'nie grała, odkąd działają statystyki'
  if (!skad.nowy) return 'postać jest starsza niż statystyki'
  const zrodlo = [kanalTekstem(skad.kanal), skad.zrodlo, skad.kampania].filter(Boolean).join(': ')
  return `${zrodlo}, pierwsza strona: ${skad.wejscie ?? '?'}, ${naOsi(skad.dzien).pelny}`
}
const STANY: Record<StanZakupu, string> = {
  czeka: 'czeka na wpłatę',
  zaplacone: 'zapłacone',
  spor: 'spór w banku',
  'do-zwrotu': 'do zwrotu',
  zwrot: 'oddane'
}
const nazwaProduktu = (p: Produkt): string => (Object.hasOwn(CENY, p) ? rzeczTekstem(p) : p)
