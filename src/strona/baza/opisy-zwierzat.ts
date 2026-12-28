import type {AnimalId} from '../../shared/characters.ts'
import type {WildKind} from './zwierzeta.ts'
import type {Texts} from '../typy.ts'

/** Zwierzęta w grze nie mają opisów, więc strona pisze o nich sama */
export const CITIZENS: Record<AnimalId, Texts> = {
  szop: {en: 'Washes its hands before every shift. And after. And during.', pl: 'Myje łapy przed służbą. I po. I w trakcie.'},
  kret: {en: 'Considers tunnels the proper way to travel.', pl: 'Uważa, że prawdziwa kolej to metro.'},
  bobr: {en: 'Looks at a wooden bridge the way others look at lunch.', pl: 'Na drewniany most patrzy jak inni na obiad.'},
  chomik: {en: 'Hand luggage goes in the cheeks.', pl: 'Bagaż podręczny wozi w policzkach.'},
  lis: {en: 'Has a ticket. Prefers not to say whose.', pl: 'Bilet ma. Woli nie mówić, czyj.'},
  dzik: {en: 'Nobody has ever asked a boar to move down the carriage.', pl: 'Nikt nigdy nie poprosił dzika, żeby przeszedł w głąb wagonu.'},
  bocian: {en: 'Flies to Africa by train. The view is better.', pl: 'Do Afryki lata pociągiem. Ładniejsze widoki.'},
  zubr: {en: 'Takes one seat. The one across the aisle too.', pl: 'Zajmuje jedno miejsce. To obok również.'},
  borsuk: {en: 'Night shift only, thank you.', pl: 'Tylko nocne zmiany, dziękuję.'},
  jez: {en: 'There is always a free seat next to a hedgehog.', pl: 'Obok jeża zawsze jest wolne miejsce.'},
  zaba: {en: 'Does not get off the train. Leaps off.', pl: 'Z pociągu nie wysiada. Wyskakuje.'},
  rys: {en: 'Spots a delay from three stations away.', pl: 'Opóźnienie widzi z odległości trzech stacji.'}
}

interface Animal {
  name: Texts
  about: Texts
}
const a = (en: string, pl: string, aboutEn: string, aboutPl: string): Animal => ({name: {en, pl}, about: {en: aboutEn, pl: aboutPl}})

export const WILD: Record<WildKind, Animal> = {
  sarna: a('Roe deer', 'Sarna', 'Always crosses the track. Never stops on it.', 'Przez tory przebiega zawsze. Nie staje na nich nigdy.'),
  zajac: a('Hare', 'Zając', 'You saw it. You are not sure you saw it.', 'Mignął. Albo się wydawało.'),
  lis: a('Fox', 'Lis', 'Walks as if it owned the plot.', 'Chodzi, jakby działka była na niego.'),
  dzik: a('Wild boar', 'Dzik', 'Comes with a queue of stripy children.', 'Za nim sznurek pasiastych dzieci.'),
  jez: a('Hedgehog', 'Jeż', 'Comes out at night, when the traffic dies down.', 'Wychodzi nocą, gdy ruch na drogach maleje.'),
  bocian: a('White stork', 'Bocian', 'Commutes between the nest and the meadow.', 'Kursuje między gniazdem a łąką, bez opóźnień.'),
  kaczka: a('Duck', 'Kaczka', 'Travels with the family, in single file.', 'Podróżuje z rodziną, gęsiego.'),
  lawica: a(
    'Shoal of fish',
    'Ławica',
    'Everyone turns at once. Nobody knows who started it.',
    'Skręcają wszyscy naraz. Nikt nie wie, kto zaczął.'
  ),
  motyl: a('Butterfly', 'Motyl', 'The only traveller who needs no track.', 'Jedyny podróżny, któremu nie trzeba torów.'),
  jelen: a('Red deer', 'Jeleń', 'Wears an overhead line on its head.', 'Własną trakcję nosi na głowie.'),
  niedzwiedz: a('Brown bear', 'Niedźwiedź', 'Not scared of you. Think about that.', 'Nie boi się ciebie. Warto to przemyśleć.'),
  los: a('Elk', 'Łoś', 'Stands in a bog and considers it a spa.', 'Stoi w bagnie i uważa to za spa.'),
  bobr: a('Beaver', 'Bóbr', 'Builds without a permit.', 'Buduje bez pozwolenia.'),
  zuraw: a('Crane', 'Żuraw', 'Not the kind that lifts derailed trains.', 'Nie ten, który podnosi wykolejone pociągi.'),
  zaba: a('Frog', 'Żaba', 'Gives concerts in the evening. Nobody booked them.', 'Wieczorami koncertuje. Nikt nie zamawiał.'),
  czapla: a('Egret', 'Czapla', 'Can stand still longer than a train in a field.', 'Umie stać dłużej niż pociąg w szczerym polu.'),
  wilk: a('Wolf', 'Wilk', 'Travels in a pack, like school trips.', 'Chodzi stadem, jak wycieczka szkolna.'),
  renifer: a('Reindeer', 'Renifer', 'Works one night a year. Rests thoroughly.', 'Pracuje jedną noc w roku. Odpoczywa porządnie.'),
  lisPolarny: a('Arctic fox', 'Lis polarny', 'White, so officially it is not there.', 'Biały, więc oficjalnie go tu nie ma.'),
  irbis: a('Snow leopard', 'Irbis', 'If you can see it, it wants you to.', 'Jeśli go widać, to dlatego, że tak postanowił.'),
  niedzwiedzPolarny: a('Polar bear', 'Niedźwiedź polarny', 'Local. You are the tourist.', 'Miejscowy. Turystą jesteś ty.'),
  pingwin: a('Penguin', 'Pingwin', 'Dressed for the opera, stuck at the bus stop.', 'Ubrany do opery, a stoi jak na przystanku.'),
  foka: a('Seal', 'Foka', 'Has a deck chair but no deck.', 'Leży jak na plaży. Plaża jest z lodu.'),
  kon: a('Horse', 'Koń', 'One horsepower. Exactly one.', 'Jeden koń mechaniczny. Dokładnie jeden.'),
  bizon: a('Bison', 'Bizon', 'Moves when it feels like it. It does not.', 'Zejdzie z drogi, kiedy zechce. Nie chce.'),
  zyrafa: a('Giraffe', 'Żyrafa', 'Reads the departures board from the next town.', 'Rozkład jazdy czyta z sąsiedniej wsi.'),
  slon: a('Elephant', 'Słoń', 'Remembers every delay.', 'Pamięta każde opóźnienie.'),
  zebra: a('Zebra', 'Zebra', 'The safest place to cross the savannah.', 'Jedyne bezpieczne przejście na sawannie.'),
  antylopa: a('Antelope', 'Antylopa', 'Leaves before you arrive.', 'Odjeżdża przed twoim przyjściem.'),
  lew: a('Lion', 'Lew', 'Asleep. Leave it that way.', 'Śpi. Niech tak zostanie.'),
  strus: a('Ostrich', 'Struś', 'Runs like an express, flies like a sofa.', 'Biega jak ekspres, lata jak kanapa.'),
  wielblad: a('Camel', 'Wielbłąd', 'Range: enormous. Boot: two humps.', 'Zasięg ogromny. Bagażnik: dwa garby.'),
  fenek: a('Fennec fox', 'Fenek', 'Hears a train before it leaves the depot.', 'Słyszy pociąg, zanim ten ruszy.'),
  jaszczurka: a('Lizard', 'Jaszczurka', 'Solar powered.', 'Napęd słoneczny.'),
  puma: a('Puma', 'Puma', 'Comes with a free feeling of being watched.', 'W zestawie z uczuciem, że ktoś patrzy.'),
  panda: a('Giant panda', 'Panda', 'Permanently on a lunch break.', 'Wiecznie na przerwie obiadowej.'),
  pandaRuda: a('Red panda', 'Panda ruda', 'Half fox, half cushion.', 'Pół lis, pół poduszka.'),
  sika: a('Sika deer', 'Jeleń sika', 'Bows politely. Then takes your sandwich.', 'Kłania się grzecznie. Potem bierze kanapkę.'),
  paw: a('Peacock', 'Paw', 'Its tail needs a carriage of its own.', 'Na ogon powinien kupować drugi bilet.'),
  malpa: a('Monkey', 'Małpa', 'Knows how your rucksack zip works.', 'Wie, jak działa suwak w plecaku.'),
  tygrys: a('Tiger', 'Tygrys', 'Stripes are slimming. Teeth are not.', 'Paski wyszczuplają. Zęby już nie.'),
  tapir: a('Tapir', 'Tapir', 'An elephant that ran out of budget.', 'Słoń, na którego zabrakło budżetu.'),
  flaming: a('Flamingo', 'Flaming', 'Saves on shoes by using one at a time.', 'Oszczędza buty: używa jednego naraz.'),
  krab: a('Crab', 'Krab', 'Goes sideways and gets there first.', 'Chodzi bokiem i jest pierwszy.'),
  zolw: a('Sea turtle', 'Żółw', 'Official mascot of the slow train.', 'Honorowy patron pociągu osobowego.'),
  sep: a('Vulture', 'Sęp', 'Follows drivers who skipped the pump.', 'Lubi tych, którzy nie zatankowali.'),
  papuga: a(
    'Parrot',
    'Papuga',
    'Repeats the station announcements. Clearer than the speakers.',
    'Powtarza komunikaty z dworca. Wyraźniej niż megafon.'
  ),
  ara: a('Macaw', 'Ara', 'Loud in every colour.', 'Głośna w każdym kolorze.'),
  mewa: a('Seagull', 'Mewa', 'It is not circling. It is choosing a chip.', 'Nie krąży. Wybiera frytkę.')
}
