import type {Dict} from '../tlumacz.ts'

/** Teksty wersji 0.7.1: przystanek mówi, co może na niego dojechać */
export default {
  'Kto tu dojedzie': 'What can get here',
  'Panel przystanku pokazuje wszystkie pojazdy, które mają do niego drogę.': 'The stop panel lists every vehicle with a way to reach it.',
  'Przystanek wie, co tu dojedzie': 'Every stop knows what can reach it',
  'Kliknij przystanek i otwórz zakładkę „Mogą dojechać”. Są tam twoje i cudze pojazdy z prawdziwym połączeniem, od najbliższego.':
    'Click a stop and open the “Can get here” tab. It lists your vehicles and other people’s that have a real way there, nearest first.',
  'Pusta lista mówi, czego brakuje': 'An empty list says what is missing',
  'Gdy żaden twój pojazd nie dojedzie na przystanek, panel pokazuje przerwany tor, brakujący drut albo znak, który nie puszcza.':
    'When none of your vehicles can reach a stop, the panel points at the broken track, the missing wire or the sign in the way.',

  Pojazdy: 'Vehicles',
  'Stoją tutaj': 'Here now',
  'Mogą dojechać': 'Can get here',
  'Mogą dopłynąć': 'Can sail here',
  'Teraz nic tu nie stoi.': 'Nothing is standing here right now.',
  'Teraz nic tu nie cumuje.': 'Nothing is moored here right now.',
  'Szukamy pojazdów w całej sieci…': 'Looking for vehicles all over the network…',
  'Lista nie przyszła. Sprawdź połączenie.': 'The list did not arrive. Check your connection.',
  'Spróbuj jeszcze raz': 'Try again',
  'Szukaj po nazwie': 'Search by name',
  'Tylko moje': 'Only mine',
  'Innych graczy': 'Other players’',
  'Stoi tutaj': 'Is here',
  'Jedzie tutaj': 'On its way here',
  'Płynie tutaj': 'Sailing here',
  'Staje tu w kursie': 'Calls here on its route',
  'Nic tu nie pasuje do tej nazwy.': 'Nothing here matches that name.',
  'To pierwsze {n}. Resztę znajdziesz po nazwie.': 'These are the first {n}. Search by name to find the rest.',
  'Cudze pojazdy widać tylko w odkrytych okolicach.': 'You only see other people’s vehicles in areas you have explored.',
  'Żaden twój pojazd tu nie dojedzie. Najbliżej jest {pojazd}:': 'None of your vehicles can get here. The nearest is {pojazd}:',
  'Żaden twój statek tu nie dopłynie. Najbliżej jest {pojazd}:': 'None of your ships can get here. The nearest is {pojazd}:',

  'Nie masz na torach żadnego pociągu.': 'You have no trains on the tracks.',
  'Nie masz na torach żadnego tramwaju.': 'You have no trams on the tracks.',
  'Nie masz na ulicach żadnego autobusu.': 'You have no buses on the streets.',
  'Nie masz na wodzie żadnego statku.': 'You have no ships on the water.',
  'Nie masz na ulicach żadnej ciężarówki, a na tę rampę wjeżdżają tylko one.':
    'You have no lorries on the streets, and nothing else uses this loading bay.',
  'Pojazd {pociag} stoi w garażu. Wyprowadź go, a pojawi się na tej liście.':
    '{pociag} is in the garage. Take it out and it will show up on this list.',
  'Do przystani {stacja} nie ma stąd drogi wodą.': 'There is no way by water from here to the {stacja} pier.'
} satisfies Dict
