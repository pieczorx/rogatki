import {GOALS} from '../../../shared/goals.ts'
import {type Kohorta, POWROTY} from '../../analityka/raporty.ts'
import {type Html, html} from './html.ts'
import {czasTekstem, dniZakresu, doby, naOsi, naOsiGodzin, pulpit} from './pulpit.ts'
import {odmowaTekstem, opisZdarzenia, panelTekstem, powodTekstem, rzeczTekstem} from './slowa.ts'
import {kafel, lejek, liczba, PROG, udzial, wykres} from './wykresy.ts'

const DLUGOSCI = ['poniżej minuty', '1–5 min', '5–15 min', '15–30 min', '30–60 min', '1–2 h', 'ponad 2 h']
const POZIOMY: readonly [nazwa: string, od: number, doTylu: number][] = [
  ['1', 1, 1],
  ['2', 2, 2],
  ['3', 3, 3],
  ['4–5', 4, 5],
  ['6–8', 6, 8],
  ['9–12', 9, 12],
  ['13–20', 13, 20],
  ['powyżej 20', 21, Infinity]
]

/** Co ludzie robią w grze, gdzie utykają i czy wracają */
export const gra = pulpit({
  id: 'gra',
  nazwa: 'Gra',
  bezKto: true,
  async widok(k) {
    const r = await k.pytaj('gra', {od: k.z.od, do: k.z.do, dzis: k.dzis})
    const doszlo = new Map(r.cele.map(c => [c.co, c]))
    const ostatni = GOALS.findLastIndex(c => doszlo.has(c.id))
    const punkty = doby(k.z).map(naOsi)
    const wczoraj = r.aktywni.at(-1)
    const poziomy = POZIOMY.map(([nazwa, od, doTylu]) => ({
      nazwa,
      ile: [...k.g.world.players.values()].filter(p => p.level >= od && p.level <= doTylu).length
    }))
    const rzeczy = (nazwa: string): (string | number)[][] =>
      r.rzeczy
        .filter(x => x.nazwa === nazwa)
        .slice(0, 40)
        .map(x => [nazwa === 'misja' ? opisZdarzenia(nazwa, x.co) : rzeczTekstem(x.co), x.n, x.gracze])
    return html`<div class="kafle">
        ${kafel('Nowi gracze w tych dniach', liczba(r.nowych))} ${kafel('Ostatniego dnia grało', liczba(wczoraj?.dau ?? 0))}
        ${kafel('W 7 dni', liczba(wczoraj?.wau ?? 0))} ${kafel('W 30 dni', liczba(wczoraj?.mau ?? 0))}
        ${kafel('Typowa sesja', r.sesja.mediana === null ? '–' : czasTekstem(r.sesja.mediana))} ${kafel('Sesje', liczba(r.sesja.n))}
      </div>
      <div class="siatka-2">
        ${lejek(
          'Cele nowych graczy, od pierwszego wejścia',
          [
            {nazwa: 'Nowa postać', ile: r.nowych},
            // Jeden krok dalej, niż ktokolwiek doszedł: tam wszyscy utknęli
            ...GOALS.slice(0, ostatni + 2).map(c => {
              const d = doszlo.get(c.id)
              return {nazwa: c.text, ile: d?.gracze ?? 0, ...(d && {dopisek: `zwykle po ${czasTekstem(d.sekundy)} gry`})}
            })
          ],
          'W tych dniach nikt nie zaczął gry od nowa. Tu będzie widać, na którym celu ludzie odpadają.'
        )}
        <div class="siatka-2">
          ${k.tabela({
            id: 'pierwsze',
            tytul: 'Pierwszy raz',
            opis: 'Ilu nowych graczy w ogóle do tego doszło i po jakim czasie od założenia postaci.',
            kolumny: ['Co', '#Gracze', '#Zwykle po'],
            wiersze: r.pierwsze.map(x => [
              rzeczTekstem(x.co),
              x.gracze,
              {html: html`${czasTekstem(x.minuty * 60)}`, csv: Math.round(x.minuty)}
            ]),
            pusto: 'Tu będzie pierwszy tor, pierwszy przystanek i pierwszy pasażer.',
            pasek: 1
          })}
          ${k.tabela({
            id: 'odmowy',
            tytul: 'Czego gra najczęściej odmawia',
            opis: 'Zdania, które widzieli gracze, gdy coś się nie udało. Im więcej osób, tym bardziej coś jest niejasne.',
            kolumny: ['~Co zobaczyli', 'Przy czym', '#Gracze', '#Razy'],
            wiersze: r.odmowy.map(x => {
              const {czynnosc, powod} = odmowaTekstem(x.co)
              return [powod, czynnosc, x.gracze, x.n]
            }),
            pusto: 'W tych dniach gra nikomu niczego nie odmówiła.',
            pasek: 2
          })}
        </div>
      </div>
      ${kohorty(r.kohorty)}
      ${wykres({
        tytul: 'Ilu różnych ludzi gra',
        punkty,
        serie: [
          {nazwa: 'W danym dniu', wartosci: r.aktywni.map(a => a.dau)},
          {nazwa: 'W ostatnich 7 dniach', wartosci: r.aktywni.map(a => a.wau)},
          {nazwa: 'W ostatnich 30 dniach', wartosci: r.aktywni.map(a => a.mau)}
        ],
        rodzaj: 'linie',
        pusto: 'W tych dniach nikt nie grał.'
      })}
      ${wykres({
        tytul: r.online.godziny ? 'Najwięcej grających naraz, godzina po godzinie' : 'Najwięcej grających naraz, dzień po dniu',
        punkty: r.online.punkty.map(x => (r.online.godziny ? naOsiGodzin(x.kiedy, dniZakresu(k.z)) : naOsi(x.kiedy))),
        serie: [{nazwa: 'Najwięcej naraz', wartosci: r.online.punkty.map(x => x.n)}],
        rodzaj: 'linie',
        pusto: 'Serwer zapisuje to co minutę. W tych dniach nikogo nie było.'
      })}
      <div class="siatka-2">
        ${wykres({
          tytul: 'Jak długo trwa sesja',
          punkty: DLUGOSCI.map(d => ({os: d.replace('poniżej minuty', '<1 min').replace('ponad ', '>'), pelny: d})),
          serie: [{nazwa: 'Sesje', wartosci: DLUGOSCI.map((_, i) => r.sesje.find(s => s.przedzial === i)?.n ?? 0)}],
          rodzaj: 'slupki',
          pusto: 'W tych dniach nie było żadnej sesji.'
        })}
        ${wykres({
          tytul: 'Poziomy wszystkich postaci, stan na teraz',
          punkty: poziomy.map(x => ({os: x.nazwa.replace('powyżej ', '>'), pelny: `Poziom ${x.nazwa}`})),
          serie: [{nazwa: 'Postacie', wartosci: poziomy.map(x => x.ile)}],
          rodzaj: 'slupki',
          pusto: 'Jeszcze nikt tu nie grał.'
        })}
        ${k.tabela({
          id: 'zbudowano',
          tytul: 'Najczęściej budowane',
          kolumny: ['Co', '#Sztuk albo pól', '#Gracze'],
          wiersze: rzeczy('zbudowano'),
          pusto: 'W tych dniach nikt nic nie zbudował.',
          pasek: 1
        })}
        ${k.tabela({
          id: 'kupiono',
          tytul: 'Najczęściej kupowane za pieniądze z gry',
          kolumny: ['Co', '#Sztuk', '#Gracze'],
          wiersze: rzeczy('kupiono'),
          pusto: 'W tych dniach nikt nic nie kupił.',
          pasek: 1
        })}
        ${k.tabela({
          id: 'misje',
          tytul: 'Misje',
          kolumny: ['Jak poszło i jaka', '#Razy', '#Gracze'],
          wiersze: rzeczy('misja'),
          pusto: 'W tych dniach nikt nie wziął misji.',
          pasek: 1
        })}
        ${k.tabela({
          id: 'panele',
          tytul: 'Najczęściej otwierane panele',
          opis: 'Tylko od graczy, którzy zgodzili się na statystyki.',
          kolumny: ['Panel', '#Razy', '#Osoby', '#Zwykle na'],
          wiersze: r.panele.map(x => [panelTekstem(x.co), x.n, x.osoby, {html: html`${czasTekstem(x.sekundy)}`, csv: x.sekundy}]),
          pusto: 'Panele pojawią się, gdy ktoś z grających zgodzi się na statystyki.',
          pasek: 1
        })}
        ${k.tabela({
          id: 'objasnienia',
          tytul: 'Objaśnienia i ich pomijanie',
          opis: 'Pominięte to zamknięte przed upływem trzech sekund. Też tylko za zgodą.',
          kolumny: ['Objaśnienie', '#Pokazane', '#Pominięte', '#Zwykle na'],
          wiersze: r.objasnienia.map(x => [x.co, x.n, x.od_razu, {html: html`${czasTekstem(x.sekundy)}`, csv: x.sekundy}]),
          pusto: 'Karty z objaśnieniami pojawią się, gdy ktoś z grających zgodzi się na statystyki.',
          pasek: 1
        })}
        ${k.tabela({
          id: 'inne',
          tytul: 'Ulepszenia, kraksy i rozmowy',
          opis: 'Z rozmów zapisuje się sama liczba wiadomości.',
          kolumny: ['Co', '#Razy', '#Gracze'],
          wiersze: [
            ...rzeczy('ulepszono').map(([co = '', ...reszta]) => [`ulepszenie: ${co}`, ...reszta]),
            ...rzeczy('kraksa'),
            ...r.liczby.map(x => [x.nazwa === 'sms' ? 'SMS-y' : 'wiadomości na czacie', x.n, x.gracze])
          ],
          pusto: 'W tych dniach nic takiego się nie działo.'
        })}
        ${k.tabela({
          id: 'wyjscia',
          tytul: 'Jak kończą się sesje',
          kolumny: ['Powód', '#Sesje'],
          wiersze: r.wyjscia.map(x => [powodTekstem(x.powod), x.n]),
          pusto: 'W tych dniach nie skończyła się żadna sesja.',
          pasek: 1
        })}
      </div>`
  }
})

/** Im więcej wróciło, tym ciemniejsze pole, zawsze tej samej barwy. Przy kilku osobach stoi „1 z 2”, a nie procent. */
function kohorty(lista: readonly Kohorta[]): Html {
  const razem = POWROTY.map((_, i) => {
    const znane = lista.filter(x => x.wrocilo[i] != null)
    return {z: znane.reduce((all, x) => all + x.nowych, 0), ile: znane.reduce((all, x) => all + x.wrocilo[i]!, 0)}
  })
  const pole = (ile: number | null, z: number): Html =>
    ile === null
      ? html`<td class="wrocilo"><small>za wcześnie</small></td>`
      : html`<td class="wrocilo" style="background:rgb(47 95 174 / ${z ? Math.round((ile / z) * 55) / 100 : 0})">
          ${z >= PROG ? html`${udzial(ile, z)} <small>${ile}</small>` : udzial(ile, z) || '–'}
        </td>`
  return html`<section class="tabela">
    <h3>Ilu nowych graczy wraca</h3>
    <p class="pusto">Wiersz to ludzie, którzy zaczęli tego samego dnia, a kolumna mówi, ilu z nich grało dokładnie tyle dni później.</p>
    ${
      lista.length
        ? html`<div class="przewin">
            <table>
              <tr>
                <th>Pierwszy dzień</th>
                <th class="liczba">Nowi</th>
                ${POWROTY.map(d => html`<th class="wrocilo">${d === 1 ? 'dzień później' : `${d} dni później`}</th>`)}
              </tr>
              <tr>
                <td><b>Razem</b></td>
                <td class="liczba"><b>${liczba(lista.reduce((all, x) => all + x.nowych, 0))}</b></td>
                ${razem.map(x => (x.z ? pole(x.ile, x.z) : pole(null, 0)))}
              </tr>
              ${lista
                .map(
                  x =>
                    html`<tr>
                      <td class="krotka">${naOsi(x.dzien).pelny}</td>
                      <td class="liczba">${x.nowych}</td>
                      ${x.wrocilo.map(ile => pole(ile, x.nowych))}
                    </tr>`
                )
                .toReversed()}
            </table>
          </div>`
        : html`<p class="pusto">W tych dniach nikt nie zaczął gry od nowa.</p>`
    }
  </section>`
}
