import {type Html, html} from './html.ts'
import {dniZakresu, dokladnie, komorkaKiedy, naOsiGodzin, pulpit} from './pulpit.ts'
import {liczba, wykres} from './wykresy.ts'

/** Progi Google dla trzech czwartych odwiedzin (web.dev/articles/vitals): do pierwszej jest dobrze, od drugiej źle */
const VITALS: Record<string, {nazwa: string; dobrze: number; zle: number; tekst: (n: number) => string}> = {
  LCP: {nazwa: 'Największy obraz na ekranie', dobrze: 2500, zle: 4000, tekst: n => `${liczba(n / 1000, 1)} s`},
  INP: {nazwa: 'Odpowiedź na kliknięcie', dobrze: 200, zle: 500, tekst: n => `${liczba(n)} ms`},
  CLS: {nazwa: 'Skakanie układu', dobrze: 0.1, zle: 0.25, tekst: n => liczba(n, 2)},
  TTFB: {nazwa: 'Pierwszy bajt z serwera', dobrze: 800, zle: 1800, tekst: n => `${liczba(n)} ms`}
}

/** Co się psuje i co jest wolne: w przeglądarkach i na serwerze */
export const technika = pulpit({
  id: 'technika',
  nazwa: 'Technika',
  async widok(k) {
    const r = await k.pytaj('technika', k.z)
    const punkty = r.zdrowie.map(z => naOsiGodzin(z.kiedy, dniZakresu(k.z)))
    const ms = (n: number): string => `${liczba(n, n < 10 ? 1 : 0)} ms`
    const ilu = (id: string, tytul: string, kolumna: string, wiersze: {co: string; goscie: number; wizyty: number}[]): Html =>
      k.tabela({
        id,
        tytul,
        kolumny: [kolumna, '#Osoby', '#Wizyty'],
        wiersze: wiersze.map(w => [w.co || 'nie wiadomo', w.goscie, w.wizyty]),
        pusto: 'W tych dniach nikogo nie było.',
        pasek: 1
      })
    return html`${k.tabela({
        id: 'bledy',
        tytul: 'Błędy skryptów na stronach i w grze',
        opis: 'Ten sam błąd to jeden wiersz. Nie wiadomo, komu się przydarzył.',
        kolumny: ['~Błąd', 'Gdzie', '#Razy', '=Ostatnio', '=Pierwszy raz', 'Przeglądarka', 'Wersja'],
        wiersze: r.bledy.map(b => [
          {
            html: html`<b>${b.tekst}</b>${b.stos ? stos(b.stos) : null}`,
            csv: b.tekst
          },
          `${b.gdzie === 'gra' ? 'gra' : 'strony'}, ${b.sciezka}`,
          b.n,
          komorkaKiedy(b.ostatni),
          komorkaKiedy(b.pierwszy),
          b.przegladarka,
          b.wersja
        ]),
        pusto: 'Żadnego błędu w tych dniach. Oby tak dalej.'
      })}
      <section class="tabela">
        <h3>Szybkość stron</h3>
        <p class="pusto">Trzy czwarte odwiedzin miało tyle albo lepiej. Tylko od osób, które zgodziły się na statystyki.</p>
        ${
          r.vitals.length
            ? html`<div class="przewin">
                <table>
                  <tr>
                    <th>Pomiar</th>
                    <th class="liczba">Strony</th>
                    <th class="liczba">Gra</th>
                  </tr>
                  ${Object.entries(VITALS).map(
                    ([co, v]) =>
                      html`<tr>
                        <td>${v.nazwa} <small>${co}, dobrze do ${v.tekst(v.dobrze)}</small></td>
                        ${[0, 1].map(wgrze =>
                          pomiar(
                            v,
                            r.vitals.find(x => x.co === co && x.wgrze === wgrze)
                          )
                        )}
                      </tr>`
                  )}
                </table>
              </div>`
            : html`<p class="pusto">Pomiary pojawią się, gdy ktoś zgodzi się na statystyki.</p>`
        }
      </section>
      <div class="siatka-2">
        ${wykres({
          tytul: 'Ile trwa takt serwera',
          punkty,
          serie: [
            {nazwa: 'Średnio', wartosci: r.zdrowie.map(z => z.takt)},
            {nazwa: '99 na 100 mieści się w', wartosci: r.zdrowie.map(z => z.p99)}
          ],
          rodzaj: 'linie',
          jednostka: ms,
          pusto: 'Serwer zapisuje to co minutę. W tych dniach nie ma żadnego pomiaru.'
        })}
        ${wykres({
          tytul: 'Pamięć serwera',
          punkty,
          serie: [
            {nazwa: 'Cały proces', wartosci: r.zdrowie.map(z => z.pamiec)},
            {nazwa: 'Sterta gry', wartosci: r.zdrowie.map(z => z.sterta)}
          ],
          rodzaj: 'linie',
          jednostka: n => `${liczba(n)} MB`,
          pusto: 'Serwer zapisuje to co minutę. W tych dniach nie ma żadnego pomiaru.'
        })}
        ${wykres({
          tytul: 'Zajęty procesor, część jednego rdzenia',
          punkty,
          serie: [{nazwa: 'Procesor', wartosci: r.zdrowie.map(z => z.cpu * 100)}],
          rodzaj: 'linie',
          jednostka: n => `${liczba(n, n < 10 ? 1 : 0)}%`,
          pusto: 'Serwer zapisuje to co minutę. W tych dniach nie ma żadnego pomiaru.'
        })}
        ${wykres({
          tytul: 'Najdłuższe zacięcie serwera',
          punkty,
          serie: [{nazwa: 'Opóźnienie', wartosci: r.zdrowie.map(z => z.opoznienie)}],
          rodzaj: 'linie',
          jednostka: ms,
          pusto: 'Serwer zapisuje to co minutę. W tych dniach nie ma żadnego pomiaru.'
        })}
      </div>
      ${zgubione(r.zdrowie.reduce((all, z) => all + z.zgubione, 0))}
      ${k.tabela({
        id: 'api',
        tytul: 'Najwolniejsze pytania do serwera',
        kolumny: ['~Adres', 'Metoda', '#Razy', '#Zwykle, ms', '#95 na 100 do, ms', '#Błędy serwera'],
        wiersze: r.api.map(a => [a.sciezka, a.metoda, a.n, Math.round(a.polowa), Math.round(a.p95), a.zle]),
        pusto: 'W tych dniach nikt o nic nie pytał.',
        pasek: 4
      })}
      <div class="siatka-2">
        ${k.tabela({
          id: 'klatki',
          tytul: 'Klatki na sekundę w grze',
          opis: 'Próbka co minutę, tylko za zgodą. „Najsłabsze” to jedna próbka na dziesięć.',
          kolumny: ['Jakość obrazu', '#Zwykle', '#Najsłabsze', '#Próbki', '#Osoby'],
          wiersze: r.klatki.map(x => [x.co === 'sama' ? 'dobiera sama' : x.co, Math.round(x.polowa), Math.round(x.slabe), x.n, x.osoby]),
          pusto: 'Próbki pojawią się, gdy ktoś z grających zgodzi się na statystyki.'
        })}
        ${ilu('przegladarki', 'Przeglądarki', 'Przeglądarka', r.przegladarki)}
        ${ilu('urzadzenia', 'Urządzenia', 'Urządzenie', r.urzadzenia)} ${ilu('systemy', 'Systemy', 'System', r.systemy)}
        ${ilu('jezyki', 'Języki przeglądarek', 'Język', r.jezyki)}
        ${k.tabela({
          id: 'ekrany',
          tytul: 'Rozmiary okna',
          kolumny: ['Okno', '#Osoby'],
          wiersze: r.ekrany.map(x => [x.co, x.osoby]),
          pusto: 'Rozmiary znamy tylko od osób, które zgodziły się na statystyki.',
          pasek: 1
        })}
        ${k.tabela({
          id: 'boty',
          tytul: 'Roboty',
          kolumny: ['Robot', '#Adresy IP', '#Pytania', '=Ostatnio'],
          wiersze: r.boty.map(b => [b.bot, b.goscie, b.zadania, {html: html`${dokladnie(b.ostatni)}`, csv: dokladnie(b.ostatni)}]),
          pusto: 'W tych dniach nie zajrzał żaden robot.',
          pasek: 2
        })}
      </div>`
  }
})

const stos = (tekst: string): Html =>
  html`<details>
    <summary>Skąd się wziął</summary>
    <pre>${tekst}</pre>
  </details>`

function pomiar(v: (typeof VITALS)[string], x: {p75: number; n: number} | undefined): Html {
  if (!x) return html`<td class="liczba">–</td>`
  const [jak, klasa] = x.p75 <= v.dobrze ? ['dobrze', 'lepiej'] : x.p75 > v.zle ? ['źle', 'gorzej'] : ['tak sobie', '']
  return html`<td class="liczba"><b>${v.tekst(x.p75)}</b> <span class="${klasa}">${jak}</span> <small>z ${liczba(x.n)}</small></td>`
}

const zgubione = (ile: number): Html | null =>
  ile ? html`<p class="zle">Baza nie nadążyła i przepadło wpisów: ${liczba(ile)}. Liczby z tych dni są zaniżone.</p>` : null
