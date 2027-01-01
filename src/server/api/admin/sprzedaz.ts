import type {KrokSprzedazy, Kwoty} from '../../analityka/raporty.ts'
import {kasaProbna} from '../../sprzedaz.ts'
import {html} from './html.ts'
import {doby, type Komorka, kwotyTekstem, naOsi, pulpit} from './pulpit.ts'
import {biletTekstem, rzeczTekstem} from './slowa.ts'
import {kafel, lejek, liczba, wykres} from './wykresy.ts'

/** Od chęci do pieniędzy: ilu ludzi otwiera kasę, gdzie rezygnują i co się potem dzieje z biletami */
export const sprzedaz = pulpit({
  id: 'sprzedaz',
  nazwa: 'Sprzedaż',
  bezKto: true,
  async widok(k) {
    const proba = kasaProbna()
    const r = await k.pytaj('sprzedaz', {od: k.z.od, do: k.z.do, proba})
    const krok = (nazwa: KrokSprzedazy, co?: string): {razy: number; gracze: number} =>
      r.kroki
        .filter(w => w.nazwa === nazwa && (co === undefined || w.co === co))
        .reduce((all, w) => ({razy: all.razy + w.razy, gracze: all.gracze + w.gracze}), {razy: 0, gracze: 0})
    const kwoty = (nazwa: KrokSprzedazy, co?: string): Kwoty => {
      const out: Kwoty = {}
      for (const w of r.kwoty) if (w.nazwa === nazwa && (co === undefined || w.co === co)) out[w.waluta] = (out[w.waluta] ?? 0) + w.suma
      return out
    }
    const suma = (nazwa: KrokSprzedazy, co: string): Komorka => (krok(nazwa, co).razy ? kwotyTekstem(kwoty(nazwa, co)) : null)
    const produkty = [...new Set(r.kroki.filter(w => w.nazwa !== 'bilet').map(w => w.co))]
      .map(co => ({co, zakupy: krok('zakup', co).razy, kasa: krok('kasa', co).razy}))
      .toSorted((a, b) => b.zakupy - a.zakupy || b.kasa - a.kasa)
    const dni = new Map(r.dni.map(d => [d.dzien, d]))
    const droga = (co: string): ReturnType<typeof lejek> =>
      lejek(
        `Droga do zakupu: ${rzeczTekstem(co)}`,
        [
          {nazwa: 'Klika „Kup bilet”', ile: r.chetni.find(w => w.co === co)?.gracze ?? 0},
          {nazwa: 'Ma konto i otwiera kasę', ile: krok('kasa', co).gracze},
          {nazwa: 'Idzie zapłacić', ile: krok('zamowienie', co).gracze},
          {nazwa: 'Płaci', ile: krok('zakup', co).gracze}
        ],
        'W tych dniach nikt nie kliknął „Kup bilet”.'
      )
    return html`${
        proba
          ? html`<section class="karta">
              <p>Kasa ma klucze próbne, więc ta strona pokazuje same próby. Nikt naprawdę nie płaci.</p>
            </section>`
          : null
      }
      <div class="kafle">
        ${kafel(`Wpłaty (${liczba(krok('zakup').razy)})`, kwotyTekstem(kwoty('zakup')))}
        ${kafel('Odnowienia biletu', liczba(krok('zakup', 'bilet-dalej').razy))}
        ${kafel(`Zwroty (${liczba(krok('zwrot').razy)})`, kwotyTekstem(kwoty('zwrot')))} ${kafel('Spory', liczba(krok('spor').razy))}
        ${kafel('Porzucone płatności', liczba(krok('porzucone').razy))}
      </div>
      ${wykres({
        tytul: 'Wpłaty dzień po dniu',
        punkty: doby(k.z).map(naOsi),
        serie: [
          {nazwa: 'Zakupy', wartosci: doby(k.z).map(d => (dni.get(d)?.n ?? 0) - (dni.get(d)?.odnowienia ?? 0))},
          {nazwa: 'Odnowienia biletu', wartosci: doby(k.z).map(d => dni.get(d)?.odnowienia ?? 0)}
        ],
        razem: true,
        pusto: 'W tych dniach nikt nic nie kupił.'
      })}
      <div class="siatka-2">${droga('bilet')} ${droga('bilet-raz')}</div>
      ${k.tabela({
        id: 'produkty',
        tytul: 'Co się sprzedaje',
        opis: 'Kwoty przed opłatami Stripe. Odnowienie pobiera się samo, więc nie ma przy nim otwartej kasy.',
        kolumny: ['Rzecz', '#Otwarta kasa', '#Zamówienia', '#Porzucone', '#Wpłaty', '#Razem', '#Zwroty', '#Oddane'],
        wiersze: produkty.map(({co, kasa, zakupy}) => [
          rzeczTekstem(co),
          kasa,
          krok('zamowienie', co).razy,
          krok('porzucone', co).razy,
          zakupy,
          suma('zakup', co),
          krok('zwrot', co).razy,
          suma('zwrot', co)
        ]),
        pusto: 'Tu będzie każda rzecz, przy której ktoś otworzył kasę.',
        pasek: 4
      })}
      <div class="siatka-2">
        ${k.tabela({
          id: 'bilety',
          tytul: 'Co się dzieje z biletami',
          kolumny: ['Co', '#Razy', '#Gracze', '#Miesiące'],
          wiersze: r.kroki
            .filter(w => w.nazwa === 'bilet')
            .map(w => [biletTekstem(w.co), w.razy, w.gracze, w.co === 'kod' || w.co === 'dar' ? w.ile : null]),
          pusto: 'Tu będą użyte kody, prezenty, rezygnacje i bilety, które się skończyły.',
          pasek: 1
        })}
        ${k.tabela({
          id: 'kusi',
          tytul: 'Co kusi',
          opis: 'Przy której rzeczy ludzie klikają „Zobacz bilet”. Widać tylko tych, którzy zgodzili się na statystyki.',
          kolumny: ['Rzecz', '#Kliknięcia', '#Osoby'],
          wiersze: r.kusi.map(w => [rzeczTekstem(w.rzecz), w.n, w.osoby]),
          pusto: 'Nikt jeszcze nie kliknął.',
          pasek: 1
        })}
      </div>`
  }
})
