import type {Dict} from '../../tlumacz.ts'

/** Perony, kamera i znajomi */
export default {
  // --- Kolejki na przystankach ---
  '{ile:zl}': '{ile:zl}',
  'Sam towar: ludzie tu nie wsiadają ani nie wysiadają.': 'Goods only: nobody gets on or off here.',
  'Chętnych jest {n}, a zmieści się {z}. Większy przystanek wpuści resztę.':
    '{n} people want to go, but only {z} fit. A bigger stop will let the rest in.',
  'Tylu ludzi już tu nie mieszka: zostanie najwyżej {n} {n|osoba|osoby|osób}, a reszta powoli idzie do domu.':
    'There are not that many people here any more: at most {n} will stay, and the rest are slowly walking home.',
  'Naraz czeka tu najwyżej {n} {n|osoba|osoby|osób}, bo tylu jest chętnych w okolicy. Więcej da nowy dom, a nie większy peron.':
    'At most {n} {n|person waits|people wait} here at once, because that is how many want to go. A new home brings more, a bigger platform does not.',
  'Kolejka na miarę miejscowości': 'Queues that fit the town',
  'Przy małej wsi nie stoi już kilkaset osób. Panel przystanku mówi, czy kolejkę ogranicza peron, czy liczba mieszkańców.':
    'Hundreds of people no longer wait beside a tiny village. The stop panel says whether the platform or the number of residents limits the queue.',

  // --- Gracz na peronie i w pojeździe ---
  'Stań na peronie': 'Stand on the platform',
  'Zaraz wsiądziesz': 'Boarding in a moment',
  Zostaję: 'I’ll stay',
  'Tablica w pojeździe': 'Information board',
  'Gdzie wysiadasz?': 'Where do you get off?',
  'Wysiadasz na:': 'You get off at:',
  'Jadę dalej': 'I’ll ride on',
  'Wysiadam na przystanku {nazwa}': 'Get off at {nazwa}',
  'Wysiądź tutaj': 'Get off here',
  'Nigdzie teraz nie jedziesz': 'You’re not travelling anywhere right now',
  'Poczekaj na peronie, a wsiądziesz': 'Wait on the platform to board',
  'Stań na peronie i nie ruszaj się, gdy podjedzie pociąg, tramwaj, autobus albo prom. W środku wybierz, gdzie wysiadasz.':
    'Stand still on the platform when a train, tram, bus or ferry pulls in. Once inside, choose where to get off.',

  // --- Widok z oczu ---
  'Świat na wysokości oczu': 'The world at eye level',
  'Widok z oczu jest wyżej, nad rzeką nie zagląda pod ziemię, a gałęzie tuż przed twarzą robią się przezroczyste.':
    'First-person view sits higher, no longer looks under the ground by a river, and branches right in your face turn see-through.',

  // --- Prezenty z telefonu ---
  'Zdjęcia i prezenty z telefonu': 'Photos and presents by phone',
  'W rozmowie ze znajomym plus otwiera zdjęcia, pieniądze i rzeczy z plecaka. Prezent poczeka, aż ta osoba wróci do gry.':
    'In a chat with a friend, the plus opens photos, money and things from your backpack. The present waits until they are back.',
  Zdjęcie: 'Photo',
  Pieniądze: 'Money',
  Rzecz: 'Thing',
  'Paczka: {co}': 'Parcel: {co}',
  'Prezent: {co}': 'Present: {co}',
  '{nazwa}, {n} szt.': '{nazwa} × {n}',
  'Wyślij zdjęcie, pieniądze albo rzecz': 'Send a photo, money or a thing',
  'Wyślij do: {kto}': 'Send to {kto}',
  'To, co teraz widzisz': 'What you see right now',
  'Zrób jeszcze raz': 'Take another',
  'Zdjęcia z albumu': 'Photos from your album',
  'Wyślij zdjęcie do: {kto}': 'Send the photo to {kto}',
  'To zdjęcie się nie udało. Zrób jeszcze jedno.': 'That photo didn’t come out. Take another one.',
  'Ile wysłać?': 'How much to send?',
  'Dziennie daje się najwyżej {ile:zl}, razem z wartością towarów i znalezisk.':
    'You can give up to {ile:zl} a day, and goods and finds count towards it.',
  'Wybierz kwotę': 'Choose an amount',
  'Wyślij {ile:zl} do: {kto}': 'Send {ile:zl} to {kto}',
  'W kieszeni i w plecaku nie ma nic, co zmieściłoby się w paczce.': 'Nothing in your pockets or backpack would fit in a parcel.',
  'Ile sztuk?': 'How many?',
  Mniej: 'Fewer',
  Więcej: 'More',
  'Wyślij: {co}': 'Send: {co}',
  'Wybierz, co wysłać': 'Choose what to send',
  'Powiększ zdjęcie': 'Enlarge the photo',
  'Zmniejsz zdjęcie': 'Shrink the photo',
  'Zdjęcie do: {kto}': 'Photo for {kto}',
  'Zdjęcie od: {kto}': 'Photo from {kto}',
  'Zdjęcie wyblakło': 'The photo has faded',
  'Zdjęcie się wywołuje': 'The photo is developing',
  Rozpakuj: 'Unwrap',
  Rozpakowane: 'Unwrapped',
  'Już u ciebie': 'You have it',
  'Czeka na rozpakowanie': 'Waiting to be unwrapped',
  'Prezent od {imie} czeka w telefonie: {co}': 'A present from {imie} is waiting on your phone: {co}',
  '{imie} rozpakowuje prezent: {co}': '{imie} unwraps the present: {co}',
  'To nie zmieści się w paczce. Wysyła się jedzenie i drobiazgi.': 'That won’t fit in a parcel. Food and small things can be sent.',
  'Do paczki wchodzi {n} {n|sztuka|sztuki|sztuk}': 'A parcel holds {n} {n|item|items}',
  'Pusta paczka': 'The parcel is empty',
  'Ta osoba nie ma telefonu, więc nie odbierze prezentu': 'This person has no phone, so they can’t receive a present',
  'To nie wygląda na zdjęcie': 'That doesn’t look like a photo',
  'Na dziś koniec kliszy': 'That’s all the film for today',
  'Klisza się przewija': 'The film is winding on',
  'Na dziś koniec hojności. Dziennie daje się najwyżej {ile:zl}.': 'That’s enough generosity for today. The daily limit is {ile:zl}.',
  'Ta paczka jest już pusta': 'This parcel is already empty',
  'Plecak pełny. Paczka poczeka, aż zrobisz miejsce.': 'Your backpack is full. The parcel will wait until you make room.',
  'Nie ma takiego zdjęcia': 'There’s no such photo'
} satisfies Dict
