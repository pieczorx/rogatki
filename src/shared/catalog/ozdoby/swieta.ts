import type {OzdobaType} from '../ozdoby.ts'

const group = 'swieta'

/** Ozdoby na każdą porę roku. Stoją, ile się chce, bo nikt nie zdejmuje lampek przed marcem. */
export const SWIETA: readonly OzdobaType[] = [
  // --- Zima ---
  {
    id: 'choinka',
    name: 'Choinka z prezentami',
    group,
    price: 190,
    level: 3,
    light: {color: '#ffcf8a', r: 3, power: 1.4, effect: 'iskry'},
    solid: 0.3,
    joke: 'Igły znajdziesz jeszcze w lipcu. W skarpecie.'
  },
  {
    id: 'choinka-hju',
    name: 'Choinka Hju',
    group,
    price: 110,
    level: 2,
    light: {color: '#5ab4ff', r: 2.2, power: 1.25},
    tint: true,
    solid: 0.2,
    joke: 'W jednym kolorze, bo ktoś w domu ma gust.'
  },
  {
    id: 'choinka-rynek',
    name: 'Choinka z rynku',
    group,
    price: 420,
    level: 6,
    light: {color: '#8fd0ff', r: 4, power: 1.6, effect: 'iskry'},
    tint: true,
    solid: 0.36,
    joke: 'Sam drut i światło. Kosztowała tyle, co chodnik, którego nie będzie.'
  },
  {
    id: 'renifer',
    name: 'Renifer z lampek',
    group,
    price: 95,
    level: 2,
    light: {color: '#ffd9a0', r: 2, power: 1.2},
    tint: true,
    solid: 0.09,
    joke: 'Nos dostał od gorzałki, wersja dla dzieci mówi inaczej.'
  },
  {
    id: 'balwan',
    name: 'Bałwan z garnkiem',
    group,
    price: 25,
    tint: true,
    color: '#d8453a',
    solid: 0.11,
    joke: 'W lipcu też stoi. Naukowcy proszą o kontakt.'
  },
  {
    id: 'mikolaj',
    name: 'Dmuchany Mikołaj',
    group,
    price: 130,
    level: 3,
    light: {color: '#ffb09a', r: 2, power: 1.15},
    solid: 0.15,
    joke: 'W dzień leży twarzą w śniegu, w nocy wraca do pracy.'
  },
  {
    id: 'laska',
    name: 'Cukrowa laska',
    group,
    price: 40,
    light: {color: '#ff5a5a', r: 1.4, power: 1.05},
    tint: true,
    solid: 0.05,
    joke: 'Nie liż na mrozie. Ktoś już próbował i nadal tam stoi.'
  },
  {
    id: 'prezent',
    name: 'Wielki prezent',
    group,
    price: 30,
    tint: true,
    color: '#2f9a5a',
    solid: 0.12,
    joke: 'W środku skarpety. Zawsze skarpety.'
  },
  {
    id: 'bombka',
    name: 'Bombka gigant',
    group,
    price: 85,
    level: 2,
    light: {color: '#ff4a5a', r: 1.9, power: 1.2},
    tint: true,
    solid: 0.17,
    joke: 'Kot patrzy na nią od godziny i coś planuje.'
  },
  {
    id: 'wieniec',
    name: 'Wieniec na ścianę',
    group,
    price: 35,
    light: {color: '#ffcf7a', r: 1.2, power: 1},
    tint: true,
    mount: 'sciana',
    joke: 'Ma witać gości. Odstrasza akwizytorów, bo jest krzywo.'
  },
  {
    id: 'sople',
    name: 'Świetlne sople',
    group,
    price: 50,
    light: {color: '#a8d8ff', r: 1.7, power: 1.1, effect: 'iskry'},
    tint: true,
    mount: 'sciana',
    up: 0.76,
    joke: 'Jedyne sople, pod którymi można bezpiecznie stać.'
  },
  {
    id: 'kometa',
    name: 'Gwiazda z ogonem',
    group,
    price: 90,
    level: 2,
    light: {color: '#ffe58a', r: 2.1, power: 1.2},
    tint: true,
    solid: 0.05,
    joke: 'Prowadzi do stajenki. Nawigacja uparcie przelicza trasę.'
  },
  {
    id: 'szopka',
    name: 'Szopka podwórkowa',
    group,
    price: 160,
    level: 3,
    light: {color: '#ffc87a', r: 2, power: 1.15},
    solid: 0.13,
    wide: 0.18,
    joke: 'Osioł gra samego siebie już trzeci sezon.'
  },
  {
    id: 'plotek-lampki',
    name: 'Płotek w lampkach',
    group,
    price: 55,
    light: {color: '#ffc49a', r: 1.4, power: 1.05},
    solid: 0.03,
    wide: 0.45,
    ciag: true,
    joke: 'Świąteczny duch zasilany przedłużaczem od sąsiada.'
  },
  {
    id: 'fajerwerki',
    name: 'Wieczny fajerwerk',
    group,
    price: 280,
    level: 5,
    light: {color: '#ff5ac8', r: 3.2, power: 1.5, effect: 'iskry'},
    tint: true,
    solid: 0.1,
    joke: 'Bez huku. Psy przyznały mu medal.'
  },
  {
    id: 'balony',
    name: 'Pęk balonów',
    group,
    price: 24,
    tint: true,
    color: '#d8453a',
    solid: 0.05,
    joke: 'Hel wdychano podczas testów. Raport nagrano, jest bardzo wysoki.'
  },
  // --- Wiosna ---
  {
    id: 'serce-walentynki',
    name: 'Serce na lutego',
    group,
    price: 90,
    level: 2,
    light: {color: '#ff3a66', r: 1.8, power: 1.15, effect: 'puls'},
    tint: true,
    solid: 0.09,
    joke: 'Piętnastego lutego przeceniają je o siedemdziesiąt procent.'
  },
  {
    id: 'marzanna',
    name: 'Marzanna',
    group,
    price: 28,
    tint: true,
    color: '#c8443c',
    solid: 0.06,
    joke: 'Płonie, tonie i co roku wraca. Najtwardsza osoba we wsi.'
  },
  {
    id: 'pisanka',
    name: 'Pisanka XXL',
    group,
    price: 38,
    tint: true,
    color: '#e0509a',
    solid: 0.12,
    joke: 'Kura odmówiła komentarza i usiadła ostrożnie.'
  },
  {
    id: 'zajac',
    name: 'Zając z koszykiem',
    group,
    price: 45,
    tint: true,
    color: '#b08a62',
    solid: 0.1,
    joke: 'Czekolady było więcej. Dowodów brak.'
  },
  {
    id: 'palma-wielkanocna',
    name: 'Palma na konkurs',
    group,
    price: 60,
    level: 2,
    tint: true,
    color: '#d8453a',
    solid: 0.05,
    joke: 'Druga nagroda. Pierwsza nie zmieściła się w kadrze.'
  },
  // --- Lato ---
  {
    id: 'jednorozec',
    name: 'Dmuchany jednorożec',
    group,
    price: 70,
    level: 2,
    light: {color: '#ffc4ea', r: 1.4, power: 0.95},
    tint: true,
    solid: 0.18,
    joke: 'Pompowany ustami przez całe wakacje.'
  },
  {
    id: 'zamek-z-piasku',
    name: 'Zamek z piasku',
    group,
    price: 26,
    tint: true,
    color: '#e2543c',
    solid: 0.16,
    joke: 'Jedyna nieruchomość bez kredytu. Do przypływu.'
  },
  {
    id: 'latawiec',
    name: 'Latawiec na kamieniu',
    group,
    price: 22,
    tint: true,
    color: '#e2543c',
    solid: 0.04,
    joke: 'Lata od rana. Właściciel w tym czasie stoi po gofra.'
  },
  {
    id: 'brama-odpust',
    name: 'Brama na festyn',
    group,
    price: 260,
    level: 4,
    light: {color: '#ffcf6a', r: 3, power: 1.4, effect: 'iskry'},
    tint: true,
    text: 26,
    gap: true,
    solid: 0.05,
    joke: 'Za nią wata cukrowa, orkiestra i kuzyn z mikrofonem.'
  },
  // --- Jesień ---
  {id: 'bela', name: 'Bela słomy', group, price: 16, solid: 0.13, joke: 'Toczy się tylko wtedy, gdy nikt nie patrzy.'},
  {
    id: 'dozynki',
    name: 'Wieniec dożynkowy',
    group,
    price: 65,
    level: 2,
    solid: 0.13,
    joke: 'Pół roku plecenia, pięć minut przemówienia wójta. Godzinnych minut.'
  },
  {id: 'kupa-lisci', name: 'Kupa liści', group, price: 12, solid: 0.14, joke: 'Zajęta. Lokator prosi o niegrabienie.'},
  {id: 'dynie', name: 'Trzy dynie', group, price: 22, solid: 0.14, joke: 'Zupa, ciasto i jedna, która wie, co się stało z poprzednimi.'},
  {
    id: 'dynia',
    name: 'Dynia z miną',
    group,
    price: 32,
    light: {color: '#ffb02e', r: 1.4, power: 1.1, effect: 'swieca'},
    tint: true,
    solid: 0.13,
    joke: 'Wycinał ją ktoś, kto bał się bardziej niż ona.'
  },
  {
    id: 'duch',
    name: 'Duch prześcieradłowy',
    group,
    price: 58,
    level: 2,
    light: {color: '#cfe8ff', r: 1.7, power: 1.1, effect: 'puls'},
    tint: true,
    solid: 0.09,
    joke: 'Straszy bawełną, sześćdziesiąt stopni, bez wirowania.'
  },
  {
    id: 'nagrobek',
    name: 'Nagrobek na niby',
    group,
    price: 42,
    level: 2,
    text: 40,
    solid: 0.05,
    wide: 0.1,
    joke: 'Pochowaj budżet, dietę albo grupowy czat.'
  },
  {
    id: 'zielony-plomien',
    name: 'Zielony płomień',
    group,
    price: 48,
    level: 3,
    light: {color: '#4dffa8', r: 1.6, power: 1.2, effect: 'swieca'},
    solid: 0.08,
    joke: 'Instrukcja zabrania pytać, co się w nim pali.'
  }
]
