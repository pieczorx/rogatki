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
  // Nowe rampy przy ulicy
  'Giełda pod Arbuzem': 'The Watermelon Market',
  'Giełda warzywna': 'Wholesale vegetable market',
  'Druga połowa była, ale klienci chcieli spróbować.': 'There was another half, but the customers wanted a taste.',
  'Czterysta pięćdziesiąt sztuk na podeście, a ładuje się tu dwa i pół raza szybciej.':
    'Four hundred and fifty items on the platform, and loading is two and a half times faster.',
  'Sortownia „Awizo”': 'Sorry We Missed You Sorting Centre',
  'Sortownia paczek': 'Parcel sorting centre',
  'Na kartonie stoi „nie otwierać”. Kaczka nie umie czytać.': 'The box says “do not open”. The duck can’t read.',
  'Największa rampa przy ulicy: tysiąc sześćset sztuk, trzy doki i sześć razy szybsze ładowanie.':
    'The biggest ramp by a street: sixteen hundred items, three docks and loading six times faster.',
  // Kto dojedzie na samą rampę
  'To stacja na torach, a ty nie masz żadnego pociągu. Ciężarówki stają przy rampie na ulicy. Postaw ją obok, a tragarze przeniosą towar.':
    'This station is on the rails and you have no train. Lorries stop at a street ramp. Build one nearby and porters will carry the goods over.',
  'To przystań, a ty nie masz żadnego statku. Ciężarówki stają przy rampie na ulicy. Postaw ją obok, a tragarze przeniosą towar.':
    'This is a harbour and you have no ship. Lorries stop at a street ramp. Build one nearby and porters will carry the goods over.',
  // Skąd są materiały
  'Skąd to jest': 'Where it comes from',
  'Skąd to jest: {co}': 'Where it comes from: {co}',
  'Skąd to?': 'Where from?',
  Zwiń: 'Fold',
  'Ze złóż': 'From deposits',
  'Z zakładów': 'From plants',
  'Z dalekich krain': 'From distant lands',
  'Z czego to powstaje': 'What it is made of',
  'Postawisz od poziomu {n}.': 'You can build it from level {n}.',
  'Jest tylko w jednej krainie: {kraina}.': 'Found in one land only: {kraina}.',
  'Kupisz w kramie, a kram stoi w co drugiej tamtejszej wsi.': 'Buy it at a stall. Every other village there has one.',
  'Zamówić się nie da. Kto chce to mieć, musi tam dojechać.': 'It cannot be ordered. To have it, you have to get there.',
  'W kramach tego nie sprzedają.': 'Stalls do not sell it.',
  'Daje to {kto}. Taki budynek stawia się na złożu.': '{kto} gives you this. It goes right on the deposit.',
  'Robi to {kto}. Stoi na pełnym morzu i niczego nie potrzebuje.': '{kto} makes this. It stands out at sea and needs nothing.',
  'Robi to {kto} z tego, co dowieziesz.': '{kto} makes this from what you deliver.',
  'Zamówić się nie da: wożą to tylko własne kursy.': 'It cannot be ordered: only your own vehicles carry it.',
  'Da się zamówić do magazynu, o ile obok stoi zakład, który to zużywa.':
    'It can be ordered to a warehouse that has a plant using it next door.',
  'Zamówić się nie da: trzeba to zrobić u siebie.': 'It cannot be ordered: you have to make it yourself.',
  'Złoża leżą w lasach. Najwięcej lasu mają: {krainy}.': 'Deposits lie in forests. The most wooded lands: {krainy}.',
  'Złoża leżą na polach uprawnych, a te mają tylko: {krainy}.': 'Deposits lie on farm fields, found only in: {krainy}.',
  'Złoża leżą na wzgórzach, tam gdzie ziemia zaczyna iść pod górę. Na płaskim ich nie ma.':
    'Deposits lie in the hills, where the ground starts to climb. There are none on flat land.',
  'Złoża leżą na wzgórzach, często obok węgla. Na płaskim ich nie ma.':
    'Deposits lie in the hills, often near coal. There are none on flat land.',
  'Złoża leżą na plażach nad morzem. Nad jeziorem ich nie ma.': 'Deposits lie on sea beaches. There are none by lakes.',
  'Pola ropy leżą na pełnym morzu, daleko od brzegu. Poznasz je po tłustej plamie i boi.':
    'Oil fields lie out at sea, far from the shore. Look for a greasy patch and a buoy.',
  '{a}, {b}': '{a}, {b}',
  'Zielona trawa, pola i krowy przy płotach.': 'Green grass, fields and cows by the fences.',
  'Stary, ciemny las: dęby, paprocie i wielkie muchomory.': 'An old, dark forest: oaks, ferns and huge toadstools.',
  'Wysokie sosny na piasku, a między nimi mrowiska.': 'Tall pines on sand, with anthills in between.',
  'Płasko i mokro: oczka wody, wierzby i mgła.': 'Flat and wet: ponds, willows and mist.',
  'Fioletowo aż po horyzont, a z wrzosów sterczą menhiry.': 'Purple to the horizon, with standing stones in the heather.',
  'Fioletowe rzędy na polach, oliwki i smukłe cyprysy.': 'Purple rows in the fields, olive trees and slim cypresses.',
  'Płasko, żółta trawa po kolana i prawie żadnego drzewa.': 'Flat, yellow grass up to the knees and hardly a tree.',
  'Złota trawa, akacje jak parasole i grube baobaby.': 'Golden grass, acacias like umbrellas and fat baobabs.',
  'Piasek, wydmy i kaktusy.': 'Sand, dunes and cacti.',
  'Czerwona ziemia i skały w paski, ułożone jak schody.': 'Red ground and striped rocks stacked like stairs.',
  'Brunatna ziemia, porosty i drzewka po kolana.': 'Brown ground, lichens and knee-high trees.',
  'Ciemne świerki w śniegowych czapach, jeden za drugim.': 'Dark spruces in snow caps, one after another.',
  'Biało przez cały rok, a skały są z lodu.': 'White all year round, and the rocks are made of ice.',
  'Gęsto, zielono i ciągle leje. Liście większe od ciebie.': 'Thick, green and always pouring. Leaves bigger than you.',
  'Jasnozielone tyczki wyższe od domu i kamienne lampiony.': 'Bright green canes taller than a house, and stone lanterns.',
  'Różowe drzewa kwitną tu przez cały rok.': 'Pink trees bloom here all year round.',
  'Czarna ziemia, zwęglone pnie i dymiące dziury.': 'Black ground, charred trunks and smoking holes.',
  'Biała, płaska ziemia popękana w kratkę i wieże z soli.': 'White, flat ground cracked into tiles, and towers of salt.',
  'Palmy, jasny piasek i mnóstwo morza.': 'Palm trees, pale sand and plenty of sea.',
  'Pomarańczowe klony przez cały rok.': 'Orange maples all year round.',
  // Do której miejscowości trafi budynek
  'Poza miejscowością zarobi niecałą jedną trzecią.': 'Outside a town it earns less than a third.',
  '{n} {n|pole|pola|pól} dalej {dokad} dołączy do miejscowości {miasto}.': '{n} {n|tile|tiles} further {dokad} it would join {miasto}.',
  'Własną osadę założysz {n} {n|pole|pola|pól} dalej {dokad}.': 'You would found your own settlement {n} {n|tile|tiles} further {dokad}.'
} satisfies Dict
