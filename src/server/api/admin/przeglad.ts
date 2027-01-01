import {jestWaluta, kwotaTekstem} from '../../../shared/ceny.ts'
import type {Doba, Kwoty} from '../../analityka/raporty.ts'
import {type Html, html} from './html.ts'
import {czasTekstem, dniZakresu, kwotyTekstem, naOsi, pulpit} from './pulpit.ts'
import {kanalTekstem} from './slowa.ts'
import {kafel, lejek, liczba, udzial, wykres} from './wykresy.ts'

/** Pierwsza zakładka: czy idzie lepiej niż ostatnio i gdzie ludzie odpadają po drodze do gry */
export const przeglad = pulpit({
  id: 'przeglad',
  nazwa: 'Przegląd',
  async widok(k) {
    const {teraz, przedtem, pierwszy, dni, lejek: l, kanaly} = await k.pytaj('przeglad', k.z)
    const punkty = dni.map(d => naOsi(d.dzien))
    const naDzien = (co: keyof Doba & ('goscie' | 'wizyty' | 'odslony' | 'gracze' | 'nowe' | 'konta' | 'sekundy')): number[] =>
      dni.map(d => d[co])
    const ile = (nazwa: string, co: 'goscie' | 'wizyty' | 'odslony' | 'gracze' | 'nowe' | 'konta'): Html =>
      kafel(nazwa, liczba(teraz[co]), {teraz: teraz[co], przedtem: przedtem ? przedtem[co] : null})
    const ten = dniZakresu(k.z)
    return html`${
        pierwszy === null
          ? html`<section class="karta">
              <h2>Jeszcze nikt tu nie zajrzał</h2>
              <p>Liczby pojawią się same, sekundę po pierwszej otwartej stronie. Niczego nie trzeba włączać.</p>
            </section>`
          : null
      }
      <section>
        <h2>${ten === 1 ? naOsi(k.z.do).pelny : `${naOsi(k.z.od).pelny} – ${naOsi(k.z.do).pelny}`}</h2>
        <div class="kafle">
          ${ile('Odwiedzający', 'goscie')} ${ile('Wizyty', 'wizyty')} ${ile('Odsłony', 'odslony')} ${ile('Gracze', 'gracze')}
          ${ile('Nowe postacie', 'nowe')} ${ile('Nowe konta', 'konta')}
          ${kafel('Czas gry', czasTekstem(teraz.sekundy), {
            teraz: teraz.sekundy / 60,
            przedtem: przedtem ? przedtem.sekundy / 60 : null,
            bylo: czasTekstem(przedtem?.sekundy ?? 0)
          })}
          ${kafel(`Wpłaty (${liczba(teraz.zakupy)})`, kwotyTekstem(teraz.wplaty), {
            teraz: teraz.zakupy,
            przedtem: przedtem ? przedtem.zakupy : null,
            bylo: kwotyTekstem(przedtem?.wplaty ?? {})
          })}
        </div>
        <p class="male">
          „Poprzednio” to tyle samo dni tuż przed tym zakresem. Procent pokazuje się dopiero od 20 osób, bo przy kilku nic nie znaczy.
          ${Object.keys(teraz.zwroty).length ? `Zwroty w tym czasie: ${kwotyTekstem(teraz.zwroty)}.` : ''}
        </p>
        <p class="male">
          Odwiedzający to przeglądarki. Telefon z nowym adresem IP liczy się drugi raz, chyba że ktoś zgodził się na statystyki.
        </p>
      </section>
      ${wykres({
        tytul: 'Odwiedzający i gracze',
        punkty,
        serie: [
          {nazwa: 'Odwiedzający', wartosci: naDzien('goscie')},
          {nazwa: 'Gracze', wartosci: naDzien('gracze')}
        ],
        pusto: 'Tu będzie widać, ile osób dziennie otwiera strony i ile z nich gra.'
      })}
      <div class="siatka-2">
        ${lejek(
          'Droga od strony do wpłaty',
          [
            {nazwa: 'Otworzyli stronę albo grę', ile: l.goscie, dopisek: `wizyt: ${liczba(l.wizyty)}`},
            {nazwa: 'Weszli do gry', ile: l.grala},
            {nazwa: 'Założyli konto', ile: l.konto},
            {nazwa: 'Zapłacili', ile: l.zakup}
          ],
          'Tu będzie widać, ile osób z tych, które otworzyły stronę, zagrało, założyło konto i zapłaciło.'
        )}
        ${k.tabela({
          id: 'kanaly',
          tytul: 'Skąd przychodzą',
          kolumny: ['Kanał', '#Osoby', '#Grało', '#Zapłaciło'],
          wiersze: kanaly.map(w => [kanalTekstem(w.co), w.goscie, w.grala, w.zakup]),
          pusto: 'Tu będzie podział na wyszukiwarki, media społecznościowe, inne strony i wejścia wprost.',
          pasek: 1
        })}
        ${wykres({
          tytul: 'Nowe postacie i konta',
          punkty,
          serie: [
            {nazwa: 'Postacie', wartosci: naDzien('nowe')},
            {nazwa: 'Konta', wartosci: naDzien('konta')}
          ],
          pusto: 'W tym czasie nikt nie założył nowej postaci.'
        })}
        ${wykres({
          tytul: 'Czas gry wszystkich razem',
          punkty,
          serie: [{nazwa: 'Czas gry', wartosci: naDzien('sekundy').map(s => s / 3600)}],
          jednostka: h => `${liczba(h, h < 10 ? 1 : 0)} h`,
          pusto: 'W tym czasie nikt nie grał.'
        })}
        ${walutyZ(dni.map(d => d.wplaty)).map(w =>
          wykres({
            tytul: `Wpłaty, ${w.toUpperCase()}`,
            punkty,
            serie: [{nazwa: 'Wpłaty', wartosci: dni.map(d => d.wplaty[w] ?? 0)}],
            rodzaj: 'slupki',
            jednostka: grosze => (jestWaluta(w) ? kwotaTekstem(grosze, w, 'pl-PL') : liczba(grosze / 100, 2)),
            pusto: ''
          })
        )}
        ${kafle(teraz.ludzie, teraz.niepewni, teraz.boty)}
      </div>
      ${k.tabela({
        id: 'dni',
        tytul: 'Dzień po dniu',
        kolumny: ['=Dzień', '#Odwiedzający', '#Wizyty', '#Odsłony', '#Gracze', '#Nowe postacie', '#Konta', '#Czas gry', '#Wpłaty'],
        wiersze: dni
          .map(d => [
            {html: html`${naOsi(d.dzien).pelny}`, csv: new Date(d.dzien * 86_400_000).toISOString().slice(0, 10)},
            d.goscie,
            d.wizyty,
            d.odslony,
            d.gracze,
            d.nowe,
            d.konta,
            {html: html`${czasTekstem(d.sekundy)}`, csv: d.sekundy},
            kwotyTekstem(d.wplaty)
          ])
          .toReversed(),
        pusto: 'Nie ma tu żadnego dnia.'
      })}`
  }
})

const walutyZ = (dni: readonly Kwoty[]): string[] => [...new Set(dni.flatMap(d => Object.keys(d)))].toSorted()

const kafle = (ludzie: number, niepewni: number, boty: number): Html => {
  const razem = ludzie + niepewni + boty
  const ile = (n: number): string => `${liczba(n)}${udzial(n, razem).endsWith('%') ? ` (${udzial(n, razem)})` : ''}`
  return html`<section class="tabela">
    <h3>Ludzie i roboty</h3>
    <dl class="fakty">
      <dt>Ludzie</dt>
      <dd>${ile(ludzie)}: odezwał się skrypt strony albo sama gra</dd>
      <dt>Niepewni</dt>
      <dd>${ile(niepewni)}: wyglądają jak przeglądarka, ale nic poza odczytaniem strony nie zrobili</dd>
      <dt>Roboty</dt>
      <dd>${ile(boty)}: same się przedstawiają albo szukają dziur</dd>
    </dl>
  </section>`
}
