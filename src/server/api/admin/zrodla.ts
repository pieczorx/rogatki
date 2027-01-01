import type {ZrodloWiersz} from '../../analityka/raporty.ts'
import {html} from './html.ts'
import {krajTekstem, pulpit, type Tabela} from './pulpit.ts'
import {kanalTekstem} from './slowa.ts'
import {PROG, udzial} from './wykresy.ts'

type Opis = Pick<Tabela, 'id' | 'tytul' | 'pusto'> & {co: string; nazwa?: (co: string) => string}

const tabela = ({co, nazwa = c => c, ...reszta}: Opis, wiersze: readonly ZrodloWiersz[]): Tabela => ({
  ...reszta,
  kolumny: [co, '#Osoby', '#Wizyty', '#Grało', '#Nowa postać', '#Konto', '#Zapłaciło'],
  wiersze: wiersze.map(w => [
    nazwa(w.co),
    w.goscie,
    w.wizyty,
    {html: html`${w.grala}${w.grala && w.goscie >= PROG ? html` <small>${udzial(w.grala, w.goscie)}</small>` : ''}`, csv: w.grala},
    w.postac,
    w.konto,
    w.zakup
  ]),
  pasek: 1
})

const KANALY: Opis = {
  id: 'kanaly',
  tytul: 'Kanały',
  co: 'Kanał',
  nazwa: kanalTekstem,
  pusto: 'Tu będzie podział na wyszukiwarki, media społecznościowe, kampanie i wejścia wprost.'
}
const STRONY: Opis = {
  id: 'strony',
  tytul: 'Strony i aplikacje, które nas polecają',
  co: '~Źródło',
  pusto: 'Nikt jeszcze nie przyszedł z innej strony. Pojawią się tu na przykład google albo reddit.'
}
const KAMPANIE: Opis = {
  id: 'kampanie',
  tytul: 'Kampanie: źródło / rodzaj / nazwa',
  co: '~Kampania',
  pusto: 'Dodaj do odnośnika na przykład „?utm_source=tiktok&utm_medium=social&utm_campaign=zima”, a policzy się tutaj.'
}
const ODSYLACZE: Opis = {
  id: 'odsylacze',
  tytul: 'Dokładne adresy, z których ktoś przyszedł',
  co: '~Adres',
  pusto: 'Większość stron podaje tylko swoją nazwę, więc ta lista bywa krótka.'
}
const WEJSCIA: Opis = {
  id: 'wejscia',
  tytul: 'Pierwsza strona wizyty',
  co: '~Strona',
  pusto: 'Tu będzie widać, przez które strony ludzie wchodzą.'
}
const KRAJE: Opis = {
  id: 'kraje',
  tytul: 'Kraje',
  co: '~Kraj',
  nazwa: kraj => krajTekstem(kraj),
  pusto: 'Kraj zgaduje się z języka albo bierze z pliku kraje.csv, jeśli leży obok bazy.'
}
const KLIKI: Opis = {
  id: 'kliki',
  tytul: 'Kliknięcia w płatne reklamy',
  co: '~Znacznik',
  pusto: 'Znaczniki gclid, fbclid, ttclid i podobne dopisują same sieci reklamowe.'
}

/** Skąd ludzie się dowiadują i które miejsca przyprowadzają takich, którzy grają i płacą */
export const zrodla = pulpit({
  id: 'zrodla',
  nazwa: 'Źródła',
  async widok(k) {
    const r = await k.pytaj('zrodla', k.z)
    return html`<p class="male">
        „Grało”, „Konto” i „Zapłaciło” to osoby, którym się to udało w czasie wizyty z tego źródła. Kto dziś czyta stronę, a jutro wraca
        wprost i płaci, jest przy wejściach wprost. Całą drogę nowych graczy, od pierwszego źródła, pokazuje ostatnia tabela.
      </p>
      ${k.tabela(tabela(KANALY, r.kanaly))}
      <div class="siatka-2">
        ${k.tabela(tabela(STRONY, r.strony))} ${k.tabela(tabela(KAMPANIE, r.kampanie))} ${k.tabela(tabela(ODSYLACZE, r.odsylacze))}
        ${k.tabela(tabela(WEJSCIA, r.wejscia))} ${k.tabela(tabela(KRAJE, r.kraje))} ${k.tabela(tabela(KLIKI, r.kliki))}
      </div>
      ${k.tabela({
        id: 'gracze',
        tytul: 'Skąd przyszli nowi gracze',
        opis: 'Pierwsze źródło postaci założonych w tych dniach. „Wrócili”: grali w więcej niż jednym dniu. „Zapłacili”: kiedykolwiek do dziś.',
        kolumny: ['Kanał', 'Źródło', '#Nowi gracze', '#Wrócili', '#Zapłacili'],
        wiersze: r.gracze.map(g => [kanalTekstem(g.kanal), g.zrodlo || '–', g.gracze, g.drugi, g.placi]),
        pusto: 'W tych dniach nikt nie założył nowej postaci.',
        pasek: 2
      })}`
  }
})
