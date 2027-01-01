import {isIP} from 'node:net'
import {analityka} from '../../analityka.ts'
import {ktoPyta, POMIN} from '../../analityka/czysto.ts'
import {USTAWIENIA, type Ustawienie, WYKLUCZENIA, type Wykluczenie} from '../../analityka/wpisy.ts'
import {type Html, html, token} from './html.ts'
import {dokladnie, type Kontekst, komorkaKiedy, pulpit} from './pulpit.ts'
import {graczTekstem} from './slowa.ts'
import {liczba} from './wykresy.ts'

const NAZWY: Record<Ustawienie, {nazwa: string; opis: string; jednostka: string}> = {
  surowe: {
    nazwa: 'Wizyty, adresy IP, sesje i zdarzenia',
    opis: 'Polityka prywatności obiecuje najwyżej 12 miesięcy, więc dłużej się nie da.',
    jednostka: 'dni'
  },
  zachowania: {nazwa: 'To, co zebrała zgoda', opis: 'Polityka prywatności obiecuje najwyżej 13 miesięcy.', jednostka: 'dni'},
  limitMb: {
    nazwa: 'Największy rozmiar bazy',
    opis: 'Gdy się zapełni, znikają najstarsze szczegóły. Sumy każdego dnia zostają na zawsze.',
    jednostka: 'MB'
  }
}
const RODZAJE: Record<Wykluczenie, string> = {ip: 'Adres IP', gosc: 'Przeglądarka', gracz: 'Gracz'}
const TABELE: Record<string, string> = {
  zadania: 'Otwarte adresy i pytania do serwera',
  wizyty: 'Wizyty',
  goscie: 'Przeglądarki z adresami IP',
  sesje: 'Sesje gry',
  zdarzenia: 'Zdarzenia z gry',
  zachowania: 'To, co zebrała zgoda',
  osoby: 'Przeglądarki ze zgodą',
  zgody: 'Dziennik zgód',
  bledy: 'Błędy',
  zdrowie: 'Pomiary serwera',
  dni: 'Sumy dni'
}
const ROK = 365 * 86_400

/** Czego nie liczyć, jak długo trzymać i ile to zajmuje. Formularze z innych zakładek też trafiają tutaj. */
export const ustawienia = pulpit({
  id: 'ustawienia',
  nazwa: 'Ustawienia',
  bezZakresu: true,
  bezKto: true,
  widok,
  czynnosc({req, res}, co, form) {
    const a = analityka()
    if (!a || !['wyklucz', 'zapomnij', 'ustaw', 'porzadki', 'to-urzadzenie'].includes(co)) return false
    const czas = Date.now()
    if (co === 'porzadki') a.polecenie(['sprzataj', {czas}])
    else if (co === 'ustaw') {
      for (const u of Object.keys(USTAWIENIA) as Ustawienie[]) {
        const ile = Number(form.get(u))
        if (!Number.isInteger(ile) || ile < USTAWIENIA[u].od || ile > USTAWIENIA[u].do)
          return `${NAZWY[u].nazwa}: wpisz liczbę od ${USTAWIENIA[u].od} do ${USTAWIENIA[u].do}.`
      }
      for (const u of Object.keys(USTAWIENIA) as Ustawienie[]) a.polecenie(['ustaw', {co: u, ile: Number(form.get(u))}])
    } else if (co === 'to-urzadzenie') {
      const tak = form.get('tak') === '1'
      const proto = req.headers['x-forwarded-proto'] === 'https' ? '; Secure' : ''
      // Ciasteczko działa na całej stronie, a nie tylko w panelu, i zna je też wątek sieci
      res.setHeader('set-cookie', `${POMIN}=1; Path=/; HttpOnly; SameSite=Lax; Max-Age=${tak ? ROK : 0}${proto}`)
    } else {
      const rodzaj = WYKLUCZENIA.find(r => r === form.get('rodzaj'))
      const wartosc = (form.get('wartosc') ?? '').trim()
      const dobra = rodzaj === 'ip' ? isIP(wartosc) > 0 : /^[1-9]\d{0,14}$/.test(wartosc)
      if (!rodzaj || !dobra) return rodzaj === 'ip' ? 'To nie wygląda na adres IP.' : 'Wpisz sam numer, na przykład 7.'
      if (co === 'zapomnij') a.polecenie(['zapomnij', {rodzaj, wartosc}])
      else a.polecenie(['wyklucz', {rodzaj, wartosc, tak: form.get('tak') !== '0', czas}])
    }
    // Zanim przeglądarka zapyta o stronę, zmiana ma być już w bazie
    a.oddaj()
    return true
  }
})

async function widok(k: Kontekst): Promise<Html> {
  const r = await k.pytaj('ustawienia', undefined as never)
  const ja = ktoPyta(k.ask.req.headers)
  const formularz = (co: string, tresc: Html): Html =>
    html`<form method="post" action="/admin/${co}" class="rzad">${token(k.form)}${tresc}</form>`
  const limit = r.wartosci.limitMb * 1024 * 1024
  const moj = html`<input type="hidden" name="rodzaj" value="ip" /><input type="hidden" name="wartosc" value="${ja.ip}" />`
  const mb = (bajty: number): string => `${liczba(bajty / 1024 / 1024, bajty < 10 * 1024 * 1024 ? 1 : 0)} MB`
  return html`<div class="siatka-2">
      <section class="tabela">
        <h3>Nie licz mnie</h3>
        <p class="pusto">Twój adres IP: ${ja.ip || 'nieznany'}. Nic nowego się nie zapisze, a to, co już jest, zniknie z wykresów.</p>
        ${formularz(
          'to-urzadzenie',
          html`<button name="tak" value="${ja.pomin ? '0' : '1'}">${ja.pomin ? 'Licz to urządzenie' : 'Nie licz tego urządzenia'}</button>`
        )}
        ${ja.ip ? formularz('wyklucz', html`${moj}<button>Nie licz mojego adresu IP</button>`) : null}
        ${formularz(
          'wyklucz',
          html`<select name="rodzaj" aria-label="Kogo nie liczyć">
              <option value="gracz">Gracz, numer</option>
              <option value="ip">Adres IP</option>
            </select>
            <input type="text" name="wartosc" required maxlength="45" placeholder="7 albo 203.0.113.7" aria-label="Numer albo adres IP" />
            <button>Nie licz</button>`
        )}
      </section>
      <section class="tabela">
        <h3>Usuń czyjeś dane</h3>
        <p class="pusto">
          Na czyjąś prośbę albo po sprzeciwie. Sprzeciw znajdziesz w Odwiedzinach, szukając „/sprzeciw-” i słowa ze zgłoszenia. Najpierw
          wyłącz tę przeglądarkę albo adres z liczenia, potem usuń.
        </p>
        ${formularz(
          'zapomnij',
          html`<select name="rodzaj" aria-label="Czyje dane usunąć">
              <option value="ip">Adres IP</option>
              <option value="gracz">Gracz, numer</option>
            </select>
            <input type="text" name="wartosc" required maxlength="45" aria-label="Adres IP albo numer gracza" />
            <label class="w-wierszu"><input type="checkbox" required /> Wiem, że tego nie da się cofnąć</label>
            <button class="nie">Usuń na zawsze</button>`
        )}
      </section>
    </div>
    ${k.tabela({
      id: 'wykluczenia',
      tytul: 'Kogo nie liczymy',
      kolumny: ['Co', '~Kto', '=Od', ''],
      wiersze: r.wykluczenia.map(w => [
        RODZAJE[w.rodzaj],
        w.rodzaj === 'gracz' ? graczTekstem(k.g, Number(w.wartosc)) : (w.opis ?? w.wartosc),
        komorkaKiedy(w.czas),
        {
          html: formularz(
            'wyklucz',
            html`<input type="hidden" name="rodzaj" value="${w.rodzaj}" /><input type="hidden" name="wartosc" value="${w.wartosc}" />
              <button name="tak" value="0">Licz z powrotem</button>`
          ),
          csv: null
        }
      ]),
      pusto: 'Liczymy wszystkich, także ciebie.'
    })}
    <div class="siatka-2">
      <section class="tabela">
        <h3>Jak długo trzymać</h3>
        <form method="post" action="/admin/ustaw">
          ${token(k.form)}
          ${(Object.keys(USTAWIENIA) as Ustawienie[]).map(u => {
            const granice = USTAWIENIA[u]
            return html`<label for="${u}">${NAZWY[u].nazwa}, ${NAZWY[u].jednostka}</label>
              <input type="number" id="${u}" name="${u}" value="${r.wartosci[u]}" min="${granice.od}" max="${granice.do}" required />
              <small>${NAZWY[u].opis}</small>`
          })}
          <button>Zapisz</button>
        </form>
      </section>
      <section class="tabela">
        <h3>Miejsce na dysku</h3>
        <dl class="fakty">
          <dt>Baza zajmuje</dt>
          <dd>${mb(r.miejsce.razem - r.miejsce.wolne)} z ${mb(limit)}</dd>
          <dt>Wolne w pliku</dt>
          <dd>${mb(r.miejsce.wolne)}, zajmą je następne wpisy</dd>
          <dt>Plik</dt>
          <dd>${analityka()?.plik ?? ''}</dd>
          <dt>Kraje</dt>
          <dd>
            ${
              r.krajeZPliku
                ? `z pliku kraje.csv, przeglądarek: ${liczba(r.krajeZPliku)}`
                : 'zgadywane z języka. Dokładne będą po dołożeniu pliku kraje.csv, co opisuje docs/ANALITYKA.md'
            }
          </dd>
          <dt>Teraz</dt>
          <dd>${dokladnie(k.teraz)}</dd>
        </dl>
        ${formularz('porzadki', html`<button>Posprzątaj teraz</button>`)}
        <p class="male">Porządki robią się same co godzinę: liczą sumy dni i kasują to, co za stare.</p>
      </section>
    </div>
    ${k.tabela({
      id: 'tabele',
      tytul: 'Co leży w bazie',
      kolumny: ['Co', '#Wierszy', '#Miejsce', '=Od dnia'],
      wiersze: r.tabele.map(t => [TABELE[t.tabela] ?? t.tabela, t.wiersze, {html: html`${mb(t.bajty)}`, csv: t.bajty}, t.od]),
      pusto: '',
      pasek: 2
    })}`
}
