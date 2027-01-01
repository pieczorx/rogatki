import {KANALY} from '../../analityka/gosc.ts'
import {type Krok, NA_STRONIE, type WizytaWiersz} from '../../analityka/raporty.ts'
import {type Html, html, token} from './html.ts'
import {coDoSekundy, czasTekstem, dokladnie, type Kontekst, krajTekstem, komorkaKiedy, kwotyTekstem, pulpit} from './pulpit.ts'
import {graczHtml, graczTekstem, kanalTekstem, opisZdarzenia, powodTekstem, zdarzenieTekstem} from './slowa.ts'
import {liczba} from './wykresy.ts'

/** Każda wizyta osobno, a po kliknięciu wszystko, co wiadomo o jednej przeglądarce */
export const odwiedziny = pulpit({
  id: 'odwiedziny',
  nazwa: 'Odwiedziny',
  async widok(k) {
    const id = Number(k.param('gosc'))
    if (Number.isSafeInteger(id) && id > 0) return jeden(k, id)
    const szukaj = k.param('szukaj')
    const kanal = Object.hasOwn(KANALY, k.param('kanal')) ? k.param('kanal') : ''
    const strona = Math.min(1000, Math.max(0, Math.trunc(Number(k.param('strona'))) || 0))
    const {razem, wizyty} = await k.pytaj('wizyty', {...k.z, szukaj, kanal, strona})
    const ukryte = ['dni', 'od', 'do', 'kto'].flatMap(name => {
      const value = k.param(name)
      return value ? [html`<input type="hidden" name="${name}" value="${value}" />`] : []
    })
    const stron = Math.ceil(razem / NA_STRONIE)
    return html`<form method="get" class="rzad">
        ${ukryte}
        <input type="search" name="szukaj" value="${szukaj}" placeholder="adres IP, /strona, źródło, kraj…" aria-label="Szukaj" />
        <select name="kanal" aria-label="Kanał">
          <option value="">Każdy kanał</option>
          ${Object.entries(KANALY).map(
            ([co, nazwa]) => html`<option value="${co}" ${co === kanal ? html` selected` : null}>${nazwa}</option>`
          )}
        </select>
        <button>Szukaj</button>
      </form>
      <p class="male">Zaczęte ukośnikiem, na przykład „/wiki”, szuka wśród wszystkich stron otwartych w czasie wizyty.</p>
      ${k.tabela(
        lista(k, {
          id: 'wizyty',
          tytul: `Wizyty: ${liczba(razem)}`,
          wizyty,
          pusto:
            szukaj || kanal
              ? 'Nic takiego nie ma w tych dniach. Spróbuj krótszego kawałka albo dłuższego zakresu.'
              : 'Tu będzie każda wizyta: skąd przyszła, z jakiego adresu IP i co ktoś otwierał.'
        })
      )}
      ${
        stron > 1
          ? html`<nav class="segment" aria-label="Następne wizyty">
              ${strona ? html`<a href="${k.adres({strona: strona - 1})}">Nowsze</a>` : null}
              <a aria-current="page">${strona + 1} z ${stron}</a>
              ${strona + 1 < stron ? html`<a href="${k.adres({strona: strona + 1})}">Starsze</a>` : null}
            </nav>`
          : null
      }`
  }
})

const lista = (
  k: Kontekst,
  {id, tytul, wizyty, pusto}: {id: string; tytul: string; wizyty: readonly WizytaWiersz[]; pusto: string}
): Parameters<Kontekst['tabela']>[0] => ({
  id,
  tytul,
  kolumny: ['=Kiedy', '=Adres IP', 'Kraj', 'Sprzęt', 'Skąd', '~Wejście', '#Stron', '=Czas', 'Gracz'],
  wiersze: wizyty.map(w => [
    komorkaKiedy(w.start),
    {html: html`<a href="/admin/odwiedziny?gosc=${w.gosc}">${w.adres || 'bez adresu'}</a>`, csv: w.adres},
    krajTekstem(w.kraj, w.pewny),
    w.bot || [w.urzadzenie, w.przegladarka, w.system].filter(Boolean).join(', '),
    [kanalTekstem(w.kanal), w.zrodlo, w.utm_campaign].filter(Boolean).join(': '),
    w.wejscie === w.wyjscie ? w.wejscie : {html: html`${w.wejscie}<br /><small>wyjście: ${w.wyjscie}</small>`, csv: w.wejscie},
    w.strony,
    czasTekstem((w.koniec - w.start) / 1000),
    {html: graczHtml(k.g, w.gracz), csv: graczTekstem(k.g, w.gracz)}
  ]),
  pusto
})

async function jeden(k: Kontekst, id: number): Promise<Html> {
  const g = await k.pytaj('gosc', {id})
  if (!g)
    return html`<section class="karta">
      <h2>Nie ma już takiego gościa</h2>
      <p>Jego dane skasowały porządki albo prośba o usunięcie. <a href="/admin/odwiedziny">Wróć do listy</a></p>
    </section>`
  const naglowki = (tekst: string | null): [string, string][] => Object.entries(JSON.parse(tekst ?? '{}') as Record<string, string>)
  const wierszami = (tekst: string): string =>
    naglowki(tekst)
      .map(([nazwa, wartosc]) => `${nazwa}: ${wartosc}`)
      .join('\n')
  const zrodlo = (tekst: string | null): string => {
    if (!tekst) return 'nie wiadomo'
    const z = JSON.parse(tekst) as {kanal: string; zrodlo: string; kampania: string | null}
    return [kanalTekstem(z.kanal), z.zrodlo, z.kampania].filter(Boolean).join(': ')
  }
  const zgody = g.osoby.map(
    o => `od ${dokladnie(o.pierwszy)}; pierwsze źródło: ${zrodlo(o.pierwsze_zrodlo)}, ostatnie: ${zrodlo(o.ostatnie_zrodlo)}`
  )
  const wizyty = {id: 'wizyty', tytul: `Wizyty: ${liczba(g.wizyty.length)}`, wizyty: g.wizyty, pusto: 'Nie było jeszcze żadnej wizyty.'}
  const kim = g.pominiety
    ? 'pominięty w statystykach'
    : g.bot
      ? `robot: ${g.bot}`
      : g.dowod
        ? `człowiek (${g.dowod & 2 ? 'grał' : 'odezwał się skrypt strony'})`
        : 'niepewny: żaden skrypt się nie odezwał'
  return html`<p><a href="${k.adres({gosc: null})}">← Wszystkie odwiedziny</a></p>
    <div class="siatka-2">
      <section class="tabela">
        <h3>${g.ip || 'Bez adresu IP'}</h3>
        <dl class="fakty">
          <dt>Kto to</dt>
          <dd>${kim}</dd>
          <dt>Kraj</dt>
          <dd>${krajTekstem(g.kraj, g.pewny)}${g.pewny ? '' : ' (zgadnięty z języka)'}</dd>
          <dt>Sprzęt</dt>
          <dd>${[g.urzadzenie, g.przegladarka, g.system].filter(Boolean).join(', ')}</dd>
          <dt>Język</dt>
          <dd>${g.jezyk || 'nie podany'}</dd>
          <dt>Pierwszy raz</dt>
          <dd>${dokladnie(g.pierwszy)}</dd>
          <dt>Ostatnio</dt>
          <dd>${dokladnie(g.ostatni)}</dd>
          <dt>Postacie</dt>
          <dd>${g.gracze.length ? g.gracze.flatMap((id, i) => [html`${i ? ', ' : ''}`, graczHtml(k.g, id)]) : 'żadnej'}</dd>
          <dt>Zgoda na statystyki</dt>
          <dd>${zgody.join('; ') || 'nie ma, więc wizyty łączy tylko adres IP z przeglądarką'}</dd>
        </dl>
        <div class="przyciski">
          <form method="post" action="/admin/wyklucz">
            ${token(k.form)}<input type="hidden" name="rodzaj" value="gosc" /><input type="hidden" name="wartosc" value="${id}" />
            <button name="tak" value="${g.pominiety ? '0' : '1'}">${g.pominiety ? 'Licz z powrotem' : 'Nie licz tej przeglądarki'}</button>
          </form>
          <details>
            <summary>Usuń wszystko o tej przeglądarce</summary>
            <form method="post" action="/admin/zapomnij">
              ${token(k.form)}<input type="hidden" name="rodzaj" value="gosc" /><input type="hidden" name="wartosc" value="${id}" />
              <p class="male">Znikną wizyty, nagłówki i to, co zebrała zgoda. Tego nie da się cofnąć.</p>
              <button class="nie">Usuń na zawsze</button>
            </form>
          </details>
        </div>
      </section>
      <section class="tabela">
        <h3>Nagłówki ostatniej prośby</h3>
        <dl class="fakty">${naglowki(g.naglowki).flatMap(([nazwa, wartosc]) => [html`<dt>${nazwa}</dt>`, html`<dd>${wartosc}</dd>`])}</dl>
        ${
          g.zestawy.length > 1
            ? html`<details>
                <summary>Inne zestawy nagłówków: ${g.zestawy.length - 1}</summary>
                ${g.zestawy
                  .filter(z => z.tekst !== g.naglowki)
                  .map(
                    z =>
                      html`<p class="male">${liczba(z.n)} razy, ostatnio ${dokladnie(z.ostatni)}</p>
                        <pre>${wierszami(z.tekst)}</pre>`
                  )}
              </details>`
            : null
        }
      </section>
    </div>
    ${
      g.inne.length
        ? k.tabela({
            id: 'inne',
            tytul: 'Ta sama osoba z innych miejsc',
            opis: 'Wiadomo to dzięki zgodzie: numer przeglądarki był ten sam, a adres IP inny.',
            kolumny: ['=Adres IP', 'Kraj', 'Sprzęt', '=Ostatnio'],
            wiersze: g.inne.map(i => [
              {html: html`<a href="/admin/odwiedziny?gosc=${i.id}">${i.ip}</a>`, csv: i.ip},
              krajTekstem(i.kraj),
              [i.urzadzenie, i.przegladarka, i.system].filter(Boolean).join(', '),
              komorkaKiedy(i.ostatni)
            ]),
            pusto: ''
          })
        : null
    }
    ${k.tabela(lista(k, wizyty))} ${osCzasu(g.os)}`
}

const ZNAKI: Record<Krok['skad'], string> = {adres: 'strona', gra: 'gra', zgoda: 'ruch', sesja: 'sesja'}
const SLADY: Record<string, string> = {
  klik: 'kliknięcie',
  przewijanie: 'przewinięcie, %',
  czas: 'czas, s',
  vital: 'pomiar',
  ekran: 'ekran',
  panel: 'panel',
  objasnienie: 'objaśnienie',
  klatki: 'klatki na sekundę',
  szukanie: 'szukanie w wiki'
}

/** Wszystko po kolei, od najnowszego. Ta sama oś jest przy gościu i przy graczu. */
export const osCzasu = (kroki: readonly Krok[]): Html =>
  html`<section class="tabela">
    <h3>Oś czasu</h3>
    ${
      kroki.length
        ? html`<ol class="os">
            ${kroki.map(
              o =>
                html`<li>
                  <time title="${dokladnie(o.czas)}">${coDoSekundy(o.czas)}</time>
                  <span class="znak">${ZNAKI[o.skad]}</span>
                  <span>${opisKroku(o)}</span>
                </li>`
            )}
          </ol>`
        : html`<p class="pusto">Jeszcze nic się nie wydarzyło.</p>`
    }
  </section>`

function opisKroku(o: Krok): Html {
  if (o.skad === 'adres') {
    const zle = o.status !== null && o.status >= 400
    return html`<b>${o.co}</b> ${zle ? html`<span class="zle">${o.status}</span>` : ''}
      <small>${[o.ms === null ? '' : `${o.ms} ms`, o.opis && `z: ${o.opis}`].filter(Boolean).join(', ')}</small>`
  }
  if (o.skad === 'sesja') {
    const [powod = '', poziom] = o.opis.split(' · ')
    return o.co === 'wejscie' ? html`<b>wejście do gry</b>, ${o.opis}` : html`<b>wyjście</b>: ${powodTekstem(powod)}, ${poziom ?? ''}`
  }
  if (o.skad === 'zgoda') return html`<b>${SLADY[o.co] ?? o.co}</b> ${o.opis}`
  const [, co = '', ile, grosze, waluta = ''] = /^(.*?)(?: × ([\d.]+))?(?: · (\d+) ([a-z]{3}))?$/s.exec(o.opis) ?? []
  const czego = [opisZdarzenia(o.co, co), o.co === 'cel' ? '' : ile].filter(Boolean).join(' × ')
  return html`<b>${zdarzenieTekstem(o.co)}</b> ${[czego, grosze && kwotyTekstem({[waluta]: Number(grosze)})].filter(Boolean).join(', ')}`
}
