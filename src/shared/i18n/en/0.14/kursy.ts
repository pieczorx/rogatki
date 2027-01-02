import type {Dict} from '../../tlumacz.ts'

/** Kursy, linie i kupowanie pojazdów */
export default {
  // --- Kurs i przystanki ---
  'Należy do: {kto}': 'Belongs to {kto}',
  'Wyrzuć z kursu': 'Remove from route',
  '{opis} Staje też u kogoś: {kto}.': "{opis} Also stops at somebody else's: {kto}.",
  'Czeka chwilę, żeby nie jechać zaraz za: {drugi}.': 'Waiting a moment so as not to run right behind {drugi}.',
  'Wolna jest: {nazwa}': 'This one is free: {nazwa}',

  // --- Towar na przystanku ---
  Towar: 'Goods',
  'bez: {co}': 'without: {co}',
  'Bez tych': 'Not these',
  'Bierze to, na co ktoś dalej czeka.': 'Takes what somebody further on is waiting for.',
  'Stuknij towary, które ma zabierać.': 'Tap the goods it should take.',
  'Stuknij towary, których ma nie ruszać.': 'Tap the goods it should leave alone.',
  'Tu niczego nie zabierze.': 'It takes nothing here.',
  'Wszystko oprócz tych towarów': 'Everything except these goods',

  // --- Kopiowanie kursu ---
  'Razem z numerem linii': 'Including the line number',
  'Razem z numerem {linia}': 'Including the number {linia}',
  'Kurs i numer {linia} od: {pociag}. Zostało zatwierdzić.': 'Route and number {linia} from {pociag}. Just confirm it.',

  // --- Kilka pojazdów naraz ---
  'Kup kilka naraz': 'Buy several at once',
  'Kup kilka albo od razu na linię': 'Buy several or put them on a line',
  'Na którą linię': 'Which line',
  'Bez linii': 'No line',
  'z {n} pojazdów': 'of {n} vehicles',
  '{n} {n|pojazd|pojazdy|pojazdów}': '{n} {n|vehicle|vehicles}',
  'Jeden stanie tutaj, reszta w garażu. Dowóz za darmo.': 'One stops here, the rest wait in the garage. Free delivery.',
  'W cenie {n} {n|maszynista|maszynistów|maszynistów}.': 'Price includes {n} {n|driver|drivers}.',
  'Wyjadą po kolei, co {n} s.': 'They set off one by one, every {n} s.',
  'Gdy ułożysz tu pierwszy kurs, następne kupisz od razu na linię.':
    'Once you set up the first route here, you can buy the next ones straight onto the line.',
  'Kup {n} na linię {linia}': 'Buy {n} for line {linia}',
  'Kup {n} na tę linię': 'Buy {n} for this line',
  'Kup {n} {n|sztukę|sztuki|sztuk}': 'Buy {n}',
  'Kupione: {n}. Pierwszy już jedzie, reszta za nim.': 'Bought: {n}. The first one is on its way and the rest will follow.',
  'Nowy pojazd już jedzie.': 'Your new vehicle is on its way.',
  'stąd tam nie dojedzie': "can't get there from here",
  'Naraz można kupić najwyżej {n}': 'You can buy at most {n} at once',
  'Na tym poziomie zmieści się jeszcze {n} {n|pojazd|pojazdy|pojazdów}': 'At this level you have room for {n} more {n|vehicle|vehicles}',
  'Nowy, zaraz wyjedzie na linię': 'New, about to join the line',
  'Nowy. Wyjedzie, gdy tylko zwolni się miejsce.': 'New. It sets off as soon as there is room.',
  'Nowy. Wyjedzie na linię za {n} s.': 'New. It joins the line in {n} s.',
  'Nowy. Wyjedzie, gdy przyjdzie jego kolej.': 'New. It sets off when its turn comes.',
  'Nowy. Dowieź go, gdzie chcesz.': 'New. Have it delivered wherever you like.',

  // --- Długi skład ---
  'Przewiń w lewo': 'Scroll left',
  'Przewiń w prawo': 'Scroll right',

  // --- Nowości ---
  'Kup kilka pojazdów od razu na linię': 'Buy several vehicles for a line',
  'W sklepie wybierz liczbę sztuk i swoją linię. Wyjadą po kolei, z kursem, numerem i maszynistą.':
    'In the shop, pick how many and which line. They set off one by one with a route, a number and a driver.',
  'Linie na mapie idą po torach i ulicach': 'Map lines follow tracks and streets',
  'Każda ma swój kolor i numer, a strzałki pokazują kierunek. Przerywana kreska znaczy, że drogi tam brakuje.':
    'Each has its own colour and number, and arrows show the direction. A dashed line means there is no way through.',
  'Autobusy nie jeżdżą już parami': 'Buses no longer travel in pairs',
  'Kto dogoni poprzednika ze swojej linii, czeka chwilę na przystanku. Tak samo robią tramwaje i pociągi.':
    'A bus that catches up with the one ahead waits a moment at the stop. Trams and trains do the same.',
  'Jeden zły przystanek nie kasuje kursu': 'One bad stop no longer wipes a route',
  'Lista zostaje, a kurs pokazuje, który przystanek przeszkadza i dlaczego. Możesz go zobaczyć albo wyrzucić.':
    'The list stays, and the route shows which stop is the problem and why. Look at it or remove it.',
  'Powiedz pociągowi, czego ma nie brać': 'Tell a train what not to take',
  'W kursie stuknij „Towar” przy przystanku i wybierz „Bez tych”. Resztę weźmie sam.':
    'In the route, tap “Goods” next to a stop and choose “Not these”. It takes the rest on its own.',
  'Kurs układa się z twoich przystanków': 'Routes are built from your own stops',
  'Cudzy dochodzi dopiero, gdy twoich brakuje, a pod jego nazwą widać, do kogo należy.':
    "Somebody else's stop is added only when you have too few, and its owner is shown under the name.",
  'Nowy kurs nie czeka na cudze': "New routes don't wait for others",
  'Jeden bardzo długi kurs zatrzymywał układanie wszystkich innych i pojazdy stały. Teraz każdy szybko dostaje swój.':
    'One very long route used to hold up all the others, so vehicles just stood there. Now each gets its own quickly.',
  'Autobus kupisz po obu stronach ulicy': 'Buy a bus on either side of the street',
  'Także na szerokiej drodze. Nowy stanie przy tym krawężniku, przy którym czekasz.':
    'On wide roads, too. The new one pulls up at the kerb where you are standing.',
  'Długi pociąg przewiniesz kółkiem myszy': 'Scroll a long train with the wheel',
  'Działa też przeciąganie i strzałki na brzegach, więc dojdziesz do każdego wagonu.':
    'Dragging and the arrows at the edges work too, so you can reach every car.'
} satisfies Dict
