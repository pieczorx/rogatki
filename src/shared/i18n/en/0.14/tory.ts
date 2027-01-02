import type {Dict} from '../../tlumacz.ts'

/** Tory, przejazdy, perony i pociągi */
export default {
  'Przejedź pociągiem przez drogę. Ktoś utknie: trąb, aż wyłamie szlaban.':
    'Drive a train across a road. Somebody will get stuck: honk until they break the barrier.',
  'Tor do przystanku {stacja} jest przerwany: brakuje {n} {n|pola|pól|pól}.':
    'The track to {stacja} is broken: {n} {n|tile is|tiles are} missing.',
  'Tor do przystanku {stacja} leży tuż obok, ale nie jest połączony.':
    'The track to {stacja} runs right beside yours, but it is not joined up.',
  'Pod wiaduktem rozjazd się nie zmieści. Przesuń go o pole, a sam tor przejdzie prosto, łukiem albo na skos.':
    'Points do not fit under a viaduct. Move them one tile away. Plain track goes under it straight, curved or diagonal.',
  'Tu jest rozjazd, a na nim szlaban nie stanie. Przesuń drogę o kilka pól.':
    'There are points here, and no barrier fits on them. Move the road a few tiles.',
  'Tor się tu urywa. Dociągnij go pole dalej albo przesuń drogę.': 'The track ends here. Take it one tile further or move the road.',
  'Tor tu skręca, a przejazd musi być prosty. Przesuń drogę albo przejdź wiaduktem.':
    'The track bends here and a crossing has to be straight. Move the road or use a viaduct.',
  'Droga nie pójdzie po torze. Przetnij go w poprzek albo poprowadź ją obok.': 'A road cannot run along track. Cross it or go beside it.',
  'Droga nie może się skończyć na torach. Pociągnij ją pole dalej.': 'A road cannot end on the rails. Take it one tile further.',
  'Na torach droga nie skręca i się nie rozwidla. Przejdź przez nie prosto.':
    'A road cannot bend or split on the rails. Go straight across.',
  'Droga tu skręca albo się rozwidla, a przejazd musi być prosty. Przesuń tor o kilka pól.':
    'The road bends or splits here, and a crossing has to be straight. Move the track a few tiles.',
  'Tor nie może się skończyć na drodze. Pociągnij go pole dalej.': 'Track cannot end on a road. Take it one tile further.',
  'Szerokiej drogi nie podniesiesz potem nad tor. Lepiej od razu postaw wiadukt dla toru.':
    'You will not be able to raise a wide road over the track later. Build a viaduct for the track right away.',
  'Przy torach i drogach: wiadukt zamiast przejazdu': 'With track and roads: a viaduct instead of a crossing',
  'Po semaforze co kawałek, żeby jeden pociąg nie wjechał w drugi': 'A signal every so often, so that no train runs into another',
  'Na każdym torze staje znak kierunku, więc pociągi jeżdżą tylko prawym': 'Each track gets a direction sign, so trains keep to the right',
  'Ruch prawostronny': 'Keep right',
  'Peron jest tylko przy jednym torze, więc zniknął z niego znak kierunku. Pociągi wjadą tu z obu stron.':
    'There is a platform on one track only, so its direction sign is gone. Trains can now come in from both sides.',
  'To prywatny tor: {kto} wpuszcza tylko swoje pociągi i znajomych ze zgodą':
    'Private track: {kto} only lets in their own trains and friends with permission',
  'Dalej tor prywatny: {kto} wpuszcza tylko swoje pociągi i znajomych ze zgodą.':
    'Private track ahead: {kto} only lets in their own trains and friends with permission.',
  'Do przystanku {stacja} prowadzi prywatny tor: {kto} wpuszcza tylko swoje pociągi i znajomych ze zgodą':
    'The line to {stacja} is private: {kto} only lets in their own trains and friends with permission',
  'Buduje i burzy u ciebie, jeździ po twoich torach, ale niczego nie sprzeda.':
    'They can build and demolish on your land and use your tracks, but never sell anything.',
  'Ja i zaproszeni': 'Me and my guests',
  'Wjeżdżają też: {kto}': 'Also let in: {kto}',
  'Na razie jeździsz tu tylko ty': 'Only you run trains here for now',
  'Znajomych wpuszczasz w telefonie, przy rozmowie': 'Let friends in from your phone, in their chat',
  'Ostry łuk: szybkie pociągi zwolnią tu do {n} km/h. Zacznij skręcać wcześniej.':
    'Sharp curve: fast trains will slow to {n} km/h here. Start the turn earlier.',
  '{drugi} jedzie tędy z przeciwka, a mijanka jest za krótka: ma {a} {a|pole|pola|pól}, trzeba {n}. Wydłuż ją.':
    '{drugi} comes this way too, and the passing loop is too short: {a} {a|tile|tiles}, but {n} needed. Make it longer.',
  '{drugi} jedzie tędy z przeciwka i nie miną się na jednym torze. Zbuduj tu mijankę na {n} {n|pole|pola|pól}.':
    '{drugi} comes this way too, and they cannot pass on a single track. Build a passing loop of {n} {n|tile|tiles} here.',
  'Z przystanku {skad} nie ma jak wrócić: brakuje rozjazdu na drugi tor. Połącz oba tory przed stacją.':
    'There is no way back from {skad}: a switch onto the other track is missing. Join both tracks before the station.',
  'Północny##tor': 'North',
  'Północno-wschodni##tor': 'North-east',
  'Wschodni##tor': 'East',
  'Południowo-wschodni##tor': 'South-east',
  'Południowy##tor': 'South',
  'Południowo-zachodni##tor': 'South-west',
  'Zachodni##tor': 'West',
  'Północno-zachodni##tor': 'North-west',
  'Dowolny wolny##tor': 'Any free one',
  'Tor na przystanku {nazwa}': 'Track at {nazwa}',
  'Na którym torze staje': 'Which track it uses',
  'Na którym torze staje?': 'Which track does it use?',
  'Przy tym przystanku jest tylko jeden tor': 'This stop has only one track',
  'Na ten tor przystanku {stacja} nie ma jak wjechać albo z niego wrócić. Brakuje rozjazdu.':
    'There is no way onto this track at {stacja}, or no way back from it. A switch is missing.',
  'Ryzyko {n} na 100': 'Risk {n} in 100',
  'Lepsze##przejazdy': 'Better',
  'Prostsze##przejazdy': 'Simpler',
  'Ulepsz##przejazd': 'Upgrade',
  'Zmień##przejazd': 'Change',
  'Które przejazdy': 'Which crossings',
  'Tylko ten##przejazd': 'Just this one',
  'Moje na linii: {n}': 'Mine on the line: {n}',
  'Przejazd {x}, {y}: {rodzaj}': 'Crossing {x}, {y}: {rodzaj}',
  'Osobno': 'Separately',
  'Zmień i odbierz {ile:zl}': 'Change and get {ile:zl} back',
  'Zmień za darmo': 'Change for free',
  'Przebuduj {n} {n|przejazd|przejazdy|przejazdów}': 'Rebuild {n} {n|crossing|crossings}',
  'Przebuduj': 'Rebuild',
  'Ten przejazd należy do: {kto}': 'This crossing belongs to {kto}',
  'Za ten przejazd płaci też {kto}. Bez zgody tej osoby go nie obniżysz.':
    '{kto} has paid for this crossing too. You need their permission to downgrade it.',
  'Nie ma takiego przejazdu': 'There is no such crossing',
  'Taki przejazd już tu stoi': 'This crossing is already here',
  'Nie ma tu już czego przebudować': 'There is nothing left to rebuild here',
  'Na linii coś się zmieniło. Sprawdź cenę jeszcze raz.': 'Something on the line has changed. Check the price again.',
  'Każdy przejazd da się zmienić': 'Any crossing can be changed',
  'Przycisk w panelu pokazuje wszystkie rodzaje z ceną. Wrócisz też do prostszego albo przebudujesz całą linię naraz.':
    'The button in the panel shows every type with its price. You can also go back to a simpler one or rebuild the whole line at once.',
  'Dwa tory od razu ze znakami': 'Double track comes with signs',
  'Nowa para torów prowadzi pociągi prawą stroną, więc nie spotykają się nos w nos. Wyłączysz to przy układaniu.':
    'A new pair of tracks keeps trains on the right, so they never meet nose to nose. You can turn it off while building.',
  'Wybierz tor na stacji': 'Pick a track at the station',
  'Na końcu linii pociąg sam wjeżdża na wolny tor. W kursie możesz mu wybrać jeden na stałe.':
    'At the end of the line a train takes the free track by itself. In its route you can pick one for good.',
  'Kurs ostrzega przed zatorem': 'Routes warn you about jams',
  'Zanim pociąg ruszy, powie, kto jedzie z przeciwka i gdzie postawić mijankę. Pokaże też przerwę w torze.':
    'Before a train sets off, it tells you who is coming the other way and where to put a passing loop. It also shows gaps in the track.',
  'Wiadukt pod ręką': 'A flyover close at hand',
  'Gdy tor trafi na przeszkodę, przycisk wiaduktu już nie ucieka, a klawisz G otwiera go od razu.':
    'When your track hits an obstacle, the flyover button no longer slips away, and the G key opens it right away.',
  'Łuki mają znaczenie': 'Curves matter',
  'Szybki pociąg zwalnia na ostrym zakręcie. Podgląd toru powie ci, kiedy zacząć skręcać wcześniej.':
    'A fast train slows down on a sharp bend. The track preview tells you when to start turning earlier.',
  'Poprawki na torach': 'Track fixes',
  'Szlaban czeka na ostatni wagon, pod wiadukt wjedzie też tor łukiem, a zamknięte tory mówią, kto po nich jeździ.':
    'Barriers wait for the last car, curved track fits under a flyover, and closed tracks say who runs on them.'
} satisfies Dict
