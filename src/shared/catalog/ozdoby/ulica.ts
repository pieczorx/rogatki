import type {OzdobaType} from '../ozdoby.ts'

const group = 'ulica'

const flaga = (id: string, name: string, joke: string, price = 35): OzdobaType => ({
  id: `flaga-${id}`,
  name,
  group,
  price,
  solid: 0.035,
  joke
})

/** Meble uliczne, znaki i flagi */
export const ULICA: readonly OzdobaType[] = [
  {
    id: 'lawka-park',
    name: 'Ławka parkowa',
    group,
    price: 35,
    tint: true,
    color: '#a8753f',
    solid: 0.06,
    wide: 0.13,
    joke: 'Świeżo malowana. Od dziewięciu lat.'
  },
  {
    id: 'lawka-beton',
    name: 'Ławka z osiedla',
    group,
    price: 22,
    solid: 0.05,
    wide: 0.17,
    joke: 'Mieści cztery osoby i osiem opinii o sąsiadach.'
  },
  {
    id: 'lawka-zeliwna',
    name: 'Ławka żeliwna',
    group,
    price: 75,
    level: 2,
    tint: true,
    color: '#8a5a34',
    solid: 0.06,
    wide: 0.15,
    joke: 'Zimą sama zniechęca do siedzenia.'
  },
  {
    id: 'kosz',
    name: 'Kosz na śmieci',
    group,
    price: 12,
    tint: true,
    color: '#2f8a5c',
    solid: 0.05,
    joke: 'Wszystko obok, zgodnie z tradycją.'
  },
  {
    id: 'kosze',
    name: 'Cztery kosze na jedno',
    group,
    price: 40,
    solid: 0.06,
    wide: 0.2,
    joke: 'Segregujesz godzinę, śmieciarka miesza w minutę.'
  },
  {id: 'slupek', name: 'Słupek', group, price: 10, tint: true, color: '#c9963c', solid: 0.03, joke: 'Pamięta każdy zderzak z imienia.'},
  {
    id: 'lancuch',
    name: 'Słupki z łańcuchem',
    group,
    price: 28,
    tint: true,
    color: '#c9963c',
    solid: 0.03,
    wide: 0.44,
    ciag: true,
    joke: 'Pilnuje trawnika lepiej niż dozorca.'
  },
  {
    id: 'barierka',
    name: 'Barierka przy przejściu',
    group,
    price: 26,
    tint: true,
    color: '#cf3a2e',
    solid: 0.03,
    wide: 0.42,
    ciag: true,
    joke: 'Każdy przez nią przeskoczy, więc spełnia normę.'
  },
  {
    id: 'plotek-miejski',
    name: 'Płotek miejski',
    group,
    price: 32,
    tint: true,
    color: '#24503f',
    solid: 0.03,
    wide: 0.46,
    ciag: true,
    joke: 'Oddziela trawnik od ludzi, którzy i tak wolą skrót.'
  },
  {
    id: 'zapora',
    name: 'Zapora z budowy',
    group,
    price: 30,
    light: {color: '#ff9a2e', r: 1.2, power: 1, effect: 'blysk'},
    solid: 0.05,
    wide: 0.36,
    joke: 'Remontu nie ma, ale objazd już jest.'
  },
  {id: 'pacholek', name: 'Pachołek', group, price: 6, solid: 0.05, joke: 'Rezerwuje miejsce skuteczniej niż list polecony.'},
  {id: 'hydrant', name: 'Hydrant', group, price: 24, solid: 0.05, joke: 'Lokalny portal społecznościowy dla psów.'},
  {id: 'skrzynka', name: 'Skrzynka na listy', group, price: 20, solid: 0.06, joke: 'Przyjmuje rachunki całą dobę.'},
  {
    id: 'skrzynka-londyn',
    name: 'Skrzynka królowej',
    group,
    price: 65,
    level: 3,
    solid: 0.07,
    joke: 'List dojdzie jutro. Pytanie, do którego stulecia.'
  },
  {
    id: 'budka-londyn',
    name: 'Czerwona budka',
    group,
    price: 180,
    level: 4,
    light: {color: '#ffe0a0', r: 1.8, power: 1.15},
    solid: 0.12,
    joke: 'Telefonu nie ma od lat. Kolejka jest.'
  },
  {
    id: 'budka-polska',
    name: 'Automat na żetony',
    group,
    price: 55,
    level: 2,
    light: {color: '#e8f4ff', r: 1.3, power: 1, effect: 'iskry'},
    solid: 0.07,
    joke: 'Połknął żeton w 1994 roku i nadal przeżuwa.'
  },
  {
    id: 'slup-ogloszen',
    name: 'Słup z plakatami',
    group,
    price: 60,
    level: 2,
    text: 60,
    solid: 0.11,
    joke: 'Warstwa po warstwie: historia miasta i szkoły tańca.'
  },
  {
    id: 'wiata',
    name: 'Prywatna wiata',
    group,
    price: 160,
    level: 3,
    light: {color: '#eaf4ff', r: 1.9, power: 1.1},
    color: '#2f6fa8',
    text: 24,
    solid: 0.12,
    wide: 0.34,
    joke: 'Autobus tu nie staje, ale czekać można.'
  },
  {
    id: 'stojak-rowerowy',
    name: 'Stojak na rowery',
    group,
    price: 38,
    tint: true,
    color: '#e2543c',
    solid: 0.07,
    wide: 0.24,
    joke: 'Jeden rower stoi od wakacji. Nie pytaj, od których.'
  },
  {id: 'parkometr', name: 'Parkometr', group, price: 45, level: 2, solid: 0.04, joke: 'Reszty nie wydaje. Szacunku też nie.'},
  {
    id: 'lustro',
    name: 'Lustro na zakręt',
    group,
    price: 40,
    level: 2,
    solid: 0.03,
    joke: 'Pokazuje, co nadjeżdża, i kto dziś się nie uczesał.'
  },
  {
    id: 'fotoradar',
    name: 'Fotoradar bez zdjęć',
    group,
    price: 150,
    level: 4,
    light: {color: '#ffffff', r: 2.2, power: 1.4, effect: 'blysk'},
    text: 14,
    solid: 0.07,
    joke: 'Pusty w środku, jak obietnica, że to dla bezpieczeństwa.'
  },
  {
    id: 'donica-miejska',
    name: 'Donica miejska',
    group,
    price: 34,
    tint: true,
    color: '#d8453a',
    solid: 0.09,
    wide: 0.14,
    joke: 'Kwiaty, ziemia i dwieście niedopałków.'
  },
  {
    id: 'kwietnik',
    name: 'Wieża kwiatów',
    group,
    price: 80,
    level: 2,
    tint: true,
    color: '#e0509a',
    solid: 0.09,
    joke: 'Kwitnie od wyborów do wyborów.'
  },
  {
    id: 'zegar',
    name: 'Zegar uliczny',
    group,
    price: 170,
    level: 4,
    light: {color: '#fff0c4', r: 1.8, power: 1.1},
    solid: 0.06,
    joke: 'Dwie tarcze, dwie godziny. Wybierz tę, z którą nie jesteś w plecy.'
  },
  {id: 'poidelko', name: 'Poidełko', group, price: 48, level: 2, solid: 0.07, joke: 'Pije się na jeża i zawsze moczy się koszulę.'},
  {
    id: 'automat',
    name: 'Automat z przekąskami',
    group,
    price: 140,
    level: 3,
    light: {color: '#d8f0ff', r: 1.7, power: 1.15},
    color: '#2f78b0',
    solid: 0.12,
    joke: 'Batonik wisi na sprężynie i patrzy ci w oczy.'
  },
  {
    id: 'wychodek',
    name: 'Kabina z festiwalu',
    group,
    price: 70,
    level: 2,
    tint: true,
    color: '#2f86c9',
    solid: 0.12,
    joke: 'Podchodź pod wiatr. I tylko z konieczności.'
  },
  {
    id: 'kula-kamienna',
    name: 'Kula z betonu',
    group,
    price: 18,
    solid: 0.08,
    joke: 'Architekt nazwał ją dialogiem. Kierowcy nazywają inaczej.'
  },
  {
    id: 'lampa-kula-hotel',
    name: 'Słupek z podjazdu',
    group,
    price: 90,
    level: 3,
    light: {color: '#ffdca0', r: 1.7, power: 1.15},
    tint: true,
    solid: 0.08,
    joke: 'Podjazd do hotelu, którego jeszcze nie ma.'
  },
  {id: 'znak-krowa', name: 'Uwaga, krowa', group, price: 25, solid: 0.03, joke: 'Krowa też dostała znak: „uwaga, kierowcy”.'},
  {
    id: 'znak-ufo',
    name: 'Uwaga, spodki',
    group,
    price: 30,
    level: 2,
    solid: 0.03,
    joke: 'Postawiony na wszelki wypadek. Wypadek był w Emilcinie.'
  },
  {
    id: 'znak-pociag',
    name: 'Uwaga, pociąg',
    group,
    price: 25,
    solid: 0.03,
    joke: 'Dla tych, którym czerwone światło, szlaban i dzwonek nic nie mówią.'
  },
  {id: 'znak-babcia', name: 'Uwaga, babcia', group, price: 28, solid: 0.03, joke: 'Ma siatkę, laskę i pierwszeństwo.'},
  {
    id: 'znak-zakaz',
    name: 'Znak zakazu',
    group,
    price: 32,
    level: 2,
    text: 24,
    solid: 0.03,
    joke: 'Zakażesz, czego chcesz. Posłuchają, jak zwykle.'
  },
  {
    id: 'znak-info',
    name: 'Drogowa tablica',
    group,
    price: 45,
    level: 2,
    tint: true,
    color: '#1f7a4f',
    text: 34,
    solid: 0.03,
    wide: 0.17,
    joke: 'Kilometry podane w przybliżeniu do najbliższej karczmy.'
  },
  {...flaga('wlasna', 'Flaga bez kraju', 'Kraj dopisze się później. Hymn już gwiżdżesz.'), tint: true, color: '#7a4fd0'},
  flaga('pl', 'Flaga Polski', 'Biała u góry. Sprawdź jeszcze raz.'),
  flaga('cz', 'Flaga Czech', 'Klin wzięto za poważnie, piwo jeszcze poważniej.'),
  flaga('sk', 'Flaga Słowacji', 'Góry w herbie, haluszki w sercu.'),
  flaga('ua', 'Flaga Ukrainy', 'Niebo nad zbożem. Nic więcej nie trzeba.'),
  flaga('de', 'Flaga Niemiec', 'Wciągnięta na maszt co do sekundy.'),
  flaga('fr', 'Flaga Francji', 'Powiewa, chyba że akurat strajkuje.'),
  flaga('it', 'Flaga Włoch', 'Bazylia, mozzarella, pomidor.'),
  flaga('se', 'Flaga Szwecji', 'Do złożenia samemu. Zostanie jedna śrubka.'),
  flaga('no', 'Flaga Norwegii', 'Materiał tani, wiatr kosztuje jak w Oslo.'),
  flaga('jp', 'Flaga Japonii', 'Punkt i cały program artystyczny.'),
  flaga('gb', 'Flaga Wielkiej Brytanii', 'Schnie od 1801 roku.'),
  flaga('eu', 'Flaga Unii', 'Krzywizna masztu zgodna z rozporządzeniem.'),
  flaga('piracka', 'Flaga piracka', 'Skarbówka też ją widzi.', 55)
]
