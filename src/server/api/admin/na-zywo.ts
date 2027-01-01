import {type Html, html} from './html.ts'
import {czasTekstem, dawno, krajTekstem, pulpit} from './pulpit.ts'
import {graczHtml, graczTekstem, kanalTekstem, opisZdarzenia, zdarzenieTekstem} from './slowa.ts'
import {kafel, liczba, wykres} from './wykresy.ts'

/** Kto właśnie czyta strony i gra. Strona sama wczytuje się od nowa co kilkanaście sekund. */
export const naZywo = pulpit({
  id: 'na-zywo',
  nazwa: 'Na żywo',
  bezZakresu: true,
  odswiez: 15,
  async widok(k) {
    const {strony, graja, zdarzenia, minuty, boty} = await k.pytaj('naZywo', {teraz: k.teraz, kto: k.z.kto})
    const wMinucie = new Map(minuty.map(m => [m.minuta, m.n]))
    const odslony = minuty.reduce((all, m) => all + m.n, 0)
    /** Od najdawniejszej: 59 minut temu, 58 i tak do teraz */
    const temu = Array.from({length: 60}, (_, i) => 59 - i)
    const gosc = (id: number | null, ip: string | undefined): Html =>
      id === null ? html`–` : html`<a href="/admin/odwiedziny?gosc=${id}">${ip || 'bez adresu'}</a>`
    return html`<div class="kafle">
        ${kafel('Teraz w grze', liczba(k.g.sessions.size))} ${kafel('Na stronach, ostatnie 5 minut', liczba(strony.length))}
        ${kafel('Roboty, ostatnie 5 minut', liczba(boty))} ${kafel('Odsłony w ostatniej godzinie', liczba(odslony))}
      </div>
      ${wykres({
        tytul: 'Odsłony w ostatniej godzinie, minuta po minucie',
        punkty: temu.map(min => ({os: min ? `−${min} min` : 'teraz', pelny: min ? `${min} min temu` : 'Ta minuta'})),
        serie: [{nazwa: 'Odsłony', wartosci: temu.map(min => wMinucie.get(min) ?? 0)}],
        rodzaj: 'slupki',
        pusto: 'Przez ostatnią godzinę nikt nie otworzył żadnej strony.'
      })}
      <div class="siatka-2">
        ${k.tabela({
          id: 'graja',
          tytul: 'W grze',
          kolumny: ['Gracz', '=Gra od', '#Poziom', 'Kraj', 'Sprzęt', '=Adres IP'],
          wiersze: graja.map(s => [
            {html: graczHtml(k.g, s.gracz), csv: graczTekstem(k.g, s.gracz)},
            czasTekstem((k.teraz - s.start) / 1000),
            s.poziom_do,
            krajTekstem(s.kraj ?? null, s.pewny ?? 0),
            [s.urzadzenie, s.przegladarka].filter(Boolean).join(', '),
            {html: gosc(s.gosc, s.ip), csv: s.ip ?? ''}
          ]),
          pusto: 'Teraz nikt nie gra.'
        })}
        ${k.tabela({
          id: 'strony',
          tytul: 'Na stronach',
          kolumny: ['~Strona', '=Ostatni ruch', '#Stron', 'Skąd', 'Kraj', '=Adres IP'],
          wiersze: strony.map(s => [
            s.strona,
            dawno(s.koniec, k.teraz),
            s.strony,
            s.zrodlo || kanalTekstem(s.kanal),
            krajTekstem(s.kraj, s.pewny),
            {html: gosc(s.gosc, s.ip), csv: s.ip}
          ]),
          pusto: 'Przez ostatnie pięć minut nikt nie otworzył żadnej strony.'
        })}
      </div>
      ${k.tabela({
        id: 'zdarzenia',
        tytul: 'Ostatnie zdarzenia',
        kolumny: ['=Kiedy', 'Gracz', 'Co', '~Czego dotyczy', '#Ile'],
        wiersze: zdarzenia.map(z => [
          dawno(z.czas, k.teraz),
          {html: graczHtml(k.g, z.gracz), csv: graczTekstem(k.g, z.gracz)},
          zdarzenieTekstem(z.nazwa),
          opisZdarzenia(z.nazwa, z.co),
          z.nazwa === 'cel' ? null : z.ile
        ]),
        pusto: 'Tu pojawi się wszystko, co gracze robią: nowe postacie, budowy, misje i wpłaty.'
      })}`
  }
})
