import type {Dict} from '../../tlumacz.ts'

/** Budynki, towary, tragarze i przystanki */
export default {
  // Przystanek: ile towaru
  'towar do {n} szt.': 'cargo up to {n}',
  'towar {ile} szt.': 'cargo {ile}',
  'Na rampie zmieści się do {n} {n|sztuka|sztuki|sztuk} każdego towaru.': 'The loading bay holds up to {n} of each good.',
  'ładunek ×{n}': 'loading ×{n}',
  'Towar ładuje się tu {n} razy szybciej.': 'Cargo loads {n} times faster here.',
  'pusto, 0 z {z}': 'empty, 0 of {z}',
  // Tragarze
  'Potrzeba tu {n} {n|tragarza|tragarzy|tragarzy} do {m} {m|miejsca|miejsc|miejsc}.':
    'You need {n} {n|porter|porters} here for {m} {m|place|places}.',
  'Które to miejsca?': 'Which places?',
  'Pracuje już {n} {n|nowy tragarz|nowych tragarzy|nowych tragarzy}.': '{n} new {n|porter is|porters are} at work.',
  '{n} {n|trasa stoi, bo ją zwolniono|trasy stoją, bo je zwolniono|tras stoi, bo je zwolniono}.':
    'You let the porters go on {n} {n|route|routes}.',
  Przywróć: 'Rehire',
  'Zwolnij wszystkich': 'Let everyone go',
  'Zwolnij {n} {n|tragarza|tragarzy|tragarzy}, oszczędzisz {cena} na minutę': 'Let {n} {n|porter|porters} go, save {cena} a minute',
  'Zwolnij {n} {n|tragarza|tragarzy|tragarzy}': 'Let {n} {n|porter|porters} go',
  'Nie masz tu już żadnych tragarzy': 'You have no porters here any more',
  // Co daje budynek
  zarabia: 'earns money',
  'robi towar': 'makes goods',
  'nie zarabia': 'earns nothing',
  'Domy do {r} pól stąd płacą do {n}% wyższy czynsz.': 'Homes within {r} tiles pay up to {n}% more rent.',
  'Sprzedaje to, z czego słynie ta kraina.': 'Sells what this land is famous for.',
  'Tu kupisz pojazdy bez dopłaty za dowóz.': 'You can buy vehicles here with no delivery fee.',
  '{usluga}: to zrobisz tu swojemu autu.': '{usluga}: that is what your car can get here.',
  'Tu kupisz i naprawisz statki.': 'You can buy and repair ships here.',
  'Zacumujesz tu i zatankujesz statek.': 'You can moor and refuel a ship here.',
  'Gracze robią tu zakupy, a ty ustalasz swoją prowizję.': 'Players shop here and you set your own cut.',
  'Można tu wejść na zakupy.': 'You can go shopping here.',
  'Przyciąga {n} {n|gościa|gości|gości} na minutę, więc przystanek obok ma kogo wozić.':
    'Draws {n} {n|guest|guests} a minute, so a stop nearby has people to carry.',
  'Gdy masz na składzie {co}, zarabia o {n}% więcej.': 'With {co} in stock it earns {n}% more.',
  'Czynsz płacą lokatorzy. Park, sklep i przystanek obok go podnoszą.': 'Tenants pay the rent. A park, a shop and a stop nearby raise it.',
  'Płacą klienci z miejscowości. Do kompletu trzeba {n} {n|osoby|osób|osób} i pełnej obsady.':
    'Customers from the town pay. Full income needs {n} {n|person|people} and a full staff.',
  'Płacą goście, których przywiozą pojazdy. Bez nich trafi tu co siódmy.':
    'Guests pay, and vehicles bring them in. Without those only one in seven finds the way.',
  'Płaci sieć za prąd: im mocniej wieje, tym więcej.': 'The grid pays for power: the stronger the wind, the more you get.',
  'Płacą kierowcy, także ci z miasteczka. Paliwo trzeba tu dowozić.': 'Drivers pay, locals too. Fuel has to be delivered here.',
  'Płacą inni gracze: z każdego tankowania masz prowizję.': 'Other players pay: you get a cut of every refill.',
  'Czynszu nie ma. Z dowiezionych towarów robi nowy: {co}. Płaci ten, kto go kupi.':
    'No rent here. It turns delivered goods into something new: {co}. Whoever buys it pays.',
  'Czynszu nie ma. Wydobywa: {co}. Płaci ten, kto to kupi.': 'No rent here. It digs up: {co}. Whoever buys it pays.',
  'Czynszu nie ma. Trzyma towar, z którego budujesz i handlujesz.': 'No rent here. It stores goods for building and trading.',
  'Stoi dla ozdoby. Nie zarabia, za to ładnie wygląda.': 'Just for show. It earns nothing, but it looks nice.',
  'Nikt za to nie płaci, ale korzysta okolica.': 'Nobody pays for it, but the neighbourhood benefits.',
  // Koło zasięgu przy stawianiu
  'W kole {n|jest|są|jest} {n} {n|dom|domy|domów}.': '{n} {n|home is|homes are} inside the circle.',
  'W kole {n|jest|są|jest} {n} {n|twój dom|twoje domy|twoich domów}.': '{n} of your {n|homes is|homes are} inside the circle.',
  'W kole {n|jest|są|jest} {n} {n|twój przystanek|twoje przystanki|twoich przystanków}.':
    '{n} of your {n|stops is|stops are} inside the circle.',
  'To, co stoi w kole, podniesie tu czynsz o {n}%.': 'What stands inside the circle raises the rent here by {n}%.',
  'W kole nie ma parku, sklepu ani przystanku, a one podnoszą czynsz.':
    'There is no park, shop or stop inside the circle, and those raise the rent.',
  '{co} {ile}': '{co} {ile}',
  // Do której miejscowości trafi budynek
  'Poza miejscowością zarobi niecałą jedną trzecią.': 'Outside a town it earns less than a third.',
  '{n} {n|pole|pola|pól} dalej {dokad} dołączy do miejscowości {miasto}.': '{n} {n|tile|tiles} further {dokad} it would join {miasto}.',
  'Własną osadę założysz {n} {n|pole|pola|pól} dalej {dokad}.': 'You would found your own settlement {n} {n|tile|tiles} further {dokad}.'
} satisfies Dict
