import type {Nowosc} from '../typy.ts'

/** Magazyny, rampy i rozwożenie towaru */
export default [
  {
    id: '0.5-wezel',
    rodzaj: 'nowe',
    tytul: 'Towar sam przechodzi z ręki do ręki',
    opis: 'Kopalnia, magazyn, huta i przystanki stojące do 7 pól od siebie wymieniają się towarem same. Wystarczy postawić je obok.',
    // Od 0.13 towar noszą tragarze, więc ta rada zostaje już tylko w historii i nie staje w panelach
    gdzie: [],
    obraz: 'budynek:magazyn',
    wielka: true
  },
  {
    id: '0.5-sam-wie',
    rodzaj: 'lepsze',
    tytul: 'Pociąg wie, co i dokąd wieźć',
    opis: 'Ładuje to, na co ktoś czeka na trasie, choćby z przesiadką na statek. Przy hucie dostajesz zapłatę za całą drogę towaru.',
    gdzie: [{panel: 'pociag', karta: 'sklad'}],
    obraz: 'pociagi'
  },
  {
    id: '0.5-czemu-stoi',
    rodzaj: 'lepsze',
    tytul: 'Huta mówi, czemu stoi',
    opis: 'Zakład, magazyn i pociąg piszą jednym zdaniem, czego im brakuje, i podają, kto ma to najbliżej.',
    gdzie: [{panel: 'budynek'}],
    obraz: 'towary'
  },
  {
    id: '0.5-z-placu',
    rodzaj: 'nowe',
    tytul: 'Towar prosto z placu',
    opis: 'Z własnej kopalni i magazynu weźmiesz towar do plecaka, wózka albo bagażnika. U znajomego też, jeśli dał ci zgodę.',
    gdzie: [{panel: 'budynek'}],
    obraz: 'plecak'
  },
  {
    id: '0.5-huta-pierwsza',
    rodzaj: 'naprawione',
    tytul: 'Ruda wreszcie dojeżdża do huty',
    opis: 'Zwożenie do składu potrafiło zabrać rudę, na którą czekała huta. Teraz zakład zawsze dostaje pierwszy.',
    gdzie: [],
    obraz: 'budynek:kopalnia'
  },
  {
    id: '0.5-podreczny',
    rodzaj: 'lepsze',
    tytul: 'Stary skład niczego nie gubi',
    opis: 'Pod ręką mieści się 200 sztuk każdego towaru. Co leży ponad to, przeniesie się samo do twojego pierwszego magazynu.',
    gdzie: [{panel: 'surowce'}],
    obraz: 'budynek:magazyn'
  },
  {
    id: '0.5-stocznia-z-magazynu',
    rodzaj: 'lepsze',
    tytul: 'Stocznia bierze stal z magazynu',
    opis: 'Materiały na statek nie muszą już leżeć pod ręką. Stocznia sama weźmie resztę z twoich magazynów.',
    gdzie: [{panel: 'stocznia'}],
    obraz: 'statek'
  }
] satisfies readonly Nowosc[]
