import type {SposobZgody} from '../../../shared/analityka.ts'
import {html} from './html.ts'
import {doby, komorkaKiedy, krajTekstem, naOsi, pulpit} from './pulpit.ts'
import {kafel, liczba, udzial, wykres} from './wykresy.ts'

const SPOSOBY: Record<SposobZgody, string> = {
  wszystko: '„Zgadzam się”',
  nic: '„Odrzuć”',
  wybor: 'własny wybór',
  cofniecie: 'cofnięta zgoda'
}
const sposob = (jak: string): string => SPOSOBY[jak as SposobZgody] ?? jak

/** Ile osób się zgadza i dziennik, którym w razie pytania da się to pokazać */
export const zgody = pulpit({
  id: 'zgody',
  nazwa: 'Zgody',
  bezKto: true,
  async widok(k) {
    const r = await k.pytaj('zgody', {od: k.z.od, do: k.z.do, teraz: k.teraz})
    const dni = new Map(r.dni.map(d => [d.dzien, d]))
    const suma = (co: (s: (typeof r.sposoby)[number]) => number): number => r.sposoby.reduce((all, s) => all + co(s), 0)
    const [razem, tak] = [suma(s => s.n), suma(s => s.tak)]
    const cofniete = suma(s => (s.jak === 'cofniecie' ? s.n : 0))
    const ile = (n: number): string => `${liczba(n)}${udzial(n, razem).endsWith('%') ? ` (${udzial(n, razem)})` : ''}`
    return html`<div class="kafle">
        ${kafel('Decyzje', liczba(razem))} ${kafel('Zgody na statystyki', ile(tak))} ${kafel('Odmowy', ile(razem - tak))}
        ${kafel('Zgody na reklamy', ile(suma(s => s.reklamy)))} ${kafel('Cofnięte', liczba(cofniete))}
        ${kafel('Ważne zgody teraz', liczba(r.wazne))}
      </div>
      ${wykres({
        tytul: 'Decyzje o statystykach',
        punkty: doby(k.z).map(naOsi),
        serie: [
          {nazwa: 'Zgoda', wartosci: doby(k.z).map(d => dni.get(d)?.tak ?? 0)},
          {nazwa: 'Odmowa', wartosci: doby(k.z).map(d => dni.get(d)?.nie ?? 0)}
        ],
        razem: true,
        pusto: 'Nikt jeszcze nie odpowiedział na pytanie o zgodę. Kto nie odpowie wcale, tego też tu nie będzie.'
      })}
      ${k.tabela({
        id: 'sposoby',
        tytul: 'Jak odpowiadają',
        kolumny: ['Odpowiedź', 'Gdzie', '#Razy', '#Statystyki tak', '#Reklamy tak'],
        wiersze: r.sposoby.map(s => [sposob(s.jak), s.gdzie === 'gra' ? 'gra' : 'strony', s.n, s.tak, s.reklamy]),
        pusto: 'Tu będzie podział na „Zgadzam się”, „Odrzuć” i własny wybór.',
        pasek: 2
      })}
      ${k.tabela({
        id: 'dziennik',
        tytul: 'Dziennik decyzji',
        opis: 'Nic się tu nie zmienia i nie ma tu adresów IP. Ten sam ślad to ta sama przeglądarka; po cofnięciu zgody ślad znika, a wpis zostaje na trzy lata.',
        kolumny: ['=Kiedy', 'Statystyki', 'Reklamy', 'Odpowiedź', 'Gdzie', 'Język', '#Wersja pytania', 'GPC', 'Sprzęt', 'Kraj', 'Ślad'],
        wiersze: r.dziennik.map(d => [
          komorkaKiedy(d.czas),
          d.statystyki ? 'tak' : 'nie',
          d.reklamy === null ? 'bez pytania' : d.reklamy ? 'tak' : 'nie',
          sposob(d.jak),
          d.gdzie === 'gra' ? 'gra' : 'strony',
          d.jezyk,
          d.wersja,
          d.gpc ? 'tak' : '',
          d.urzadzenie,
          krajTekstem(d.kraj),
          d.slad ?? ''
        ]),
        pusto: 'Dziennik zacznie się od pierwszej odpowiedzi.'
      })}`
  }
})
