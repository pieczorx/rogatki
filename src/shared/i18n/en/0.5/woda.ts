import type {Dict} from '../../tlumacz.ts'

/** Promy i rzeki */
export default {
  // Głębokość
  'Tylko morze': 'Open sea only',
  'Każda rzeka, jezioro i morze': 'Any river, lakes and the sea',
  'Rzeki od {n} {n|pola|pól|pól} szerokości, jeziora i morze': 'Rivers at least {n} {n|tile|tiles} wide, lakes and the sea',
  'Zanurzenie {n}': 'Draught {n}',
  'Gdzie popłynie': 'Where it can sail',
  'Potrzebuje {a} głębokości i {b} miejsca pod mostem.': 'Needs {a} of water and {b} of headroom under bridges.',
  'Teraz woda ma pod nim {a}.': 'Right now it has {a} of water.',
  'W czerwone kreski: za płytko dla {co}': 'Red stripes: too shallow for {co}',
  'Tu za płytko: woda ma {a}, a ten statek potrzebuje {b}.': 'Too shallow here: the water is {a} deep and this ship needs {b}.',
  'Dalej za płytko: woda ma {a}, a {co} potrzebuje {b}': 'Too shallow ahead: {a} of water, and {co} needs {b}',
  'Za {n} {n|pole|pola|pól} płycizna: woda ma {a}, a {co} potrzebuje {b}':
    'Shallows in {n} {n|tile|tiles}: {a} of water, and {co} needs {b}',
  'Za {n} {n|pole|pola|pól} za niski most: {a} m, a {co} ma {b} m': 'Low bridge in {n} {n|tile|tiles}: {a} m, and {co} is {b} m tall',
  'Za płytko: woda ma tu {a} m, a ten statek potrzebuje {b} m.': 'Too shallow: the water here is {a} m deep and this ship needs {b} m.',
  'Przy przystani jest za płytko: woda ma {a} m, a ten statek potrzebuje {b} m.':
    'The landing is too shallow: {a} m of water, and this ship needs {b} m.',
  'Nie ma go gdzie zwodować: za płytko albo za ciasno. Gdzie popłynie: {woda}.':
    'Nowhere to launch it: too shallow or too tight. Where it can sail: {woda}.',

  // Przystanie na rzekach
  'Woda ma tu {a}. Największy statek, który podpłynie: {statek}.': 'The water is {a} deep here. Biggest ship that fits: {statek}.',
  'Woda ma tu {a}. Nie podpłynie żaden statek z towarem.': 'The water is {a} deep here. No cargo ship can reach it.',
  'Woda ma tu {a}. Nie podpłynie żaden prom.': 'The water is {a} deep here. No ferry can reach it.',
  'Rzeka jest tu za wąska: ten prom sięgałby od pomostu do pomostu.':
    'The river is too narrow here: this ferry would reach from pier to pier.',
  'Między przystaniami jest za ciasno dla tego statku.': 'There is not enough room between the landings for this ship.',

  // Mijanie
  'Czeka na wolne miejsce: przy przystani stoi {drugi}.': 'Waiting for a free berth: {drugi} is at the landing.',
  'Tu nie ma gdzie się minąć, więc zszedł na bok i przepuszcza {drugi}.':
    'No room to pass here, so it moved aside and is letting {drugi} through.',

  // Zajęcia na pokładzie
  'Łów z burty': 'Fish over the side',
  'Nakarm mewy': 'Feed the gulls',
  'Rzuć bułkę!': 'Throw some bread!',
  'Rzuć, gdy mewa jest nad zielonym': 'Throw when the gull is over the green',
  'Do wody. Ryby dziękują.': 'In the water. The fish say thanks.',
  'Złapała w locie!': 'Caught it in mid-air!',
  'Z rzędu: {n}': 'In a row: {n}',
  'Twoje: {n}': 'Yours: {n}',
  'Eskorta mew: {n} z {m}': 'Gull escort: {n} of {m}',
  'Eskorta mew: komplet!': 'Gull escort: full house!',
  'Eskorta mew!': 'Gull escort!',
  'Mewa już odleciała': 'That gull has already gone',
  'Jedna bułka na jedną mewę': 'One roll per gull',
  'Dobijamy do brzegu. Mewy czekają na następny rejs.': 'Coming alongside. The gulls will wait for the next trip.',
  'Dobijamy do brzegu. Wędka zwinięta.': 'Coming alongside. Your line is in.',
  'To zajęcie na rejs, a nie na brzeg': 'That one is for the crossing, not for the shore',
  'Sternik ma zajęte ręce': 'The helmsman has their hands full',
  'Statek stoi przy brzegu. Poczekaj, aż odbije.': 'The ship is still at the shore. Wait until it casts off.',
  'Bar na pokładzie': 'Bar on deck',
  'Herbata z sokiem': 'Tea with raspberry syrup',
  'Kołysze się sama, więc nie trzeba mieszać.': 'The waves do the stirring.',
  'Gofr z bitą śmietaną': 'Waffle with whipped cream',
  'Okruchy lecą za burtę, a ryby za okruchami.': 'The crumbs go overboard and the fish go after the crumbs.',
  '{co} przez {m} min': '{co} for {m} min',
  'Kolejka dla wszystkich: {n} {n|osoba|osoby|osób}': 'A round for everyone: {n} {n|person|people}',
  '{imie} stawia: {co}': '{imie} is buying: {co}',
  'Tego w barze nie ma': 'The bar has run out of that',
  'Barman jeszcze nalewa': 'The barman is still pouring',

  // Nowości
  'W rejsie jest co robić': 'Things to do on the crossing',
  'Gdy prom płynie, karm z burty mewy, łów ryby albo postaw wszystkim herbatę w barze. Przy brzegu wszystko kończy się samo.':
    'While the ferry sails, feed the gulls, fish over the side or buy everyone tea at the bar. It all ends by itself at the shore.',
  'Im szersza rzeka, tym głębsza': 'The wider the river, the deeper',
  'Mały prom popłynie prawie wszędzie, duży potrzebuje szerokiej rzeki. Na mapie kursu za płytka woda jest w czerwone kreski.':
    'A small ferry goes almost anywhere, a big one needs a wide river. The route map marks shallow water with red stripes.',
  'Przeprawa w poprzek rzeki': 'Straight across the river',
  'Postaw dwie przystanie naprzeciw siebie, nawet na wąskiej rzece. Podgląd powie, jaki największy statek tam podpłynie.':
    'Build two landings facing each other, even on a narrow river. The preview names the biggest ship that will fit.',
  'Prom na korbę, pychówka i tratwa': 'Hand-cranked ferry, punt and raft',
  'Trzy małe promy bez silnika wchodzą na rzeki, na których większe siadają na mieliźnie. Dwa auta zabierze ten na korbę.':
    'Three small ferries with no engine sail rivers where bigger ones run aground. The hand-cranked one takes two cars.',
  'Promy ustępują sobie drogi': 'Ferries give way to each other',
  'Mijają się prawą burtą, a na wolne miejsce przy pomoście czekają z boku. Gdy prom stoi, jego panel mówi, na kogo czeka.':
    'They keep to the right and wait for a free berth off to the side. When a ferry stops, its panel says who it is waiting for.'
} satisfies Dict
