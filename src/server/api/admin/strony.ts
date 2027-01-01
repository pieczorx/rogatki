import {html} from './html.ts'
import {czasTekstem, pulpit} from './pulpit.ts'
import {liczba} from './wykresy.ts'

/** Które strony ludzie czytają, gdzie kończą i czego nie znajdują */
export const strony = pulpit({
  id: 'strony',
  nazwa: 'Strony',
  async widok(k) {
    const r = await k.pytaj('strony', k.z)
    return html`<p class="male">
        Czas, przewijanie, kliknięcia i szukanie znamy tylko od tych, którzy zgodzili się na statystyki. W tych dniach: ${liczba(r.zgodni)}.
      </p>
      ${k.tabela({
        id: 'strony',
        tytul: 'Strony',
        kolumny: ['~Strona', '#Odsłony', '#Osoby', '#Wejścia', '#Wyjścia', '#Średni czas', '#Przewinięcie', '#Pomiary'],
        wiersze: r.strony.map(s => [
          s.sciezka,
          s.odslony,
          s.goscie,
          s.wejscia,
          s.wyjscia,
          s.czas === null ? null : {html: html`${czasTekstem(s.czas)}`, csv: Math.round(s.czas)},
          s.przewijanie === null ? null : {html: html`${liczba(s.przewijanie)}%`, csv: Math.round(s.przewijanie)},
          s.pomiary
        ]),
        pusto: 'Tu będzie każda otwierana strona: ile razy, przez ile osób i jak długo.',
        pasek: 1
      })}
      ${k.tabela({
        id: 'kliki',
        tytul: 'Najczęściej klikane',
        kolumny: ['Strona', '~Przycisk', 'Dokąd', '#Kliknięcia', '#Osoby'],
        wiersze: r.kliki.map(c => [c.sciezka, c.co || 'bez napisu', c.cel, c.n, c.osoby]),
        pusto: 'Kliknięcia pojawią się, gdy ktoś zgodzi się na statystyki. W grze liczą się tylko przyciski w menu, nigdy te z imionami.',
        pasek: 3
      })}
      <div class="siatka-2">
        ${k.tabela({
          id: 'szukania',
          tytul: 'Czego szukają w wiki',
          opis: 'Zero wyników to podpowiedź, o czym brakuje poradnika.',
          kolumny: ['~Fraza', '#Razy', '#Wyniki'],
          wiersze: r.szukania.map(s => [s.co, s.n, s.wyniki]),
          pusto: 'Nikt jeszcze niczego nie szukał.',
          pasek: 1
        })}
        ${k.tabela({
          id: 'braki',
          tytul: 'Strony, których nie ma',
          opis: 'Adresy z odsyłaczem ktoś gdzieś podał źle. Przy robotach to zwykle szukanie dziur.',
          kolumny: ['~Adres', '#Razy', '#Osoby', 'Skąd'],
          wiersze: r.braki.map(b => [b.sciezka, b.n, b.goscie, b.skad]),
          pusto: 'Nikt nie trafił na nieistniejącą stronę.',
          pasek: 1
        })}
        ${k.tabela({
          id: 'wgrze',
          tytul: 'Wiki czytana w środku gry',
          kolumny: ['~Strona', '#Razy'],
          wiersze: r.wgrze.map(w => [w.sciezka, w.n]),
          pusto: 'Nikt nie otworzył jeszcze wiki z gry.',
          pasek: 1
        })}
      </div>`
  }
})
