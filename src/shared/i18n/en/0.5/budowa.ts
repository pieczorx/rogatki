import type {Dict} from '../../tlumacz.ts'

/** Budowy i dostawy materiałów */
export default {
  // Wycena pod wskaźnikiem i w katalogu
  'Materiały z dostawą: {ile:zl}. Kliknij jeszcze raz, żeby budować.': 'Materials with delivery: {ile:zl}. Click again to build.',
  'Materiały z dostawą kosztują teraz {ile:zl}. Kliknij jeszcze raz, jeśli pasuje.':
    'Materials with delivery now cost {ile:zl}. Click again if that works for you.',
  'Liczę, skąd przyjadą materiały…': 'Working out where the materials will come from…',
  'i jeszcze z {n} {n|miejsca|miejsc|miejsc}': 'and from {n} more {n|place|places}',
  'Gotowe w {czas}': 'Done in {czas}',
  'Materiały z dostawą {cena}, gotowe w {czas}': 'Materials with delivery {cena}, done in {czas}',
  '{m} min {s} s': '{m} min {s} s',
  '{co} z podręcznego składu, od ręki': '{co} from your own depot, right away',
  '{co} z hurtowni, {cena}, {czas}': '{co} from the wholesaler, {cena}, {czas}',
  '{co} {skad}, {cena}, {czas}': '{co} {skad}, {cena}, {czas}',
  'Hurtownia liczy sobie ponad dwa razy tyle. Od poziomu {n} postawisz własny magazyn: {co}.':
    'The wholesaler charges more than double. From level {n} you can build your own store: {co}.',
  'Hurtownia liczy sobie ponad dwa razy tyle. Taniej wyjdzie z własnego magazynu: {co}.':
    'The wholesaler charges more than double. Your own store works out cheaper: {co}.',
  'z placu za płotem': 'from the yard behind the fence',
  'z hałdy': 'from the heap',
  'z silosu': 'from the silo',
  'z chłodni': 'from the cold store',
  'z sejfu': 'from the vault',
  'z hali': 'from the hall',
  'ze spichlerza': 'from the granary',
  'z centrum paczek': 'from the parcel centre',
  'z magazynu': 'from the store',

  // Ile czego
  '{n} {n|kłoda|kłody|kłód}': '{n} {n|log|logs}',
  '{n} {n|worek|worki|worków} węgla': '{n} {n|sack|sacks} of coal',
  '{n} {n|wózek|wózki|wózków} rudy': '{n} {n|cart|carts} of ore',
  '{n} {n|worek|worki|worków} zboża': '{n} {n|sack|sacks} of grain',
  '{n} {n|bursztyn|bursztyny|bursztynów}': '{n} {n|piece|pieces} of amber',
  '{n} {n|mebel|meble|mebli}': '{n} {n|piece|pieces} of furniture',
  '{n} {n|belka|belki|belek} stali': '{n} steel {n|beam|beams}',
  '{n} {n|garnek|garnki|garnków} pierogów': '{n} {n|pot|pots} of pierogi',
  '{n} {n|klejnot|klejnoty|klejnotów}': '{n} {n|jewel|jewels}',
  '{n} {n|deska|deski|desek}': '{n} {n|plank|planks}',
  '{n} {n|cegła|cegły|cegieł}': '{n} {n|brick|bricks}',
  '{n} {n|maszyna|maszyny|maszyn}': '{n} {n|machine|machines}',
  '{n} {n|słoik|słoiki|słoików} miodu': '{n} {n|jar|jars} of honey',
  '{n} {n|borowik|borowiki|borowików}': '{n} {n|porcini|porcini}',
  '{n} {n|koszyk|koszyki|koszyków} jagód': '{n} {n|basket|baskets} of bilberries',
  '{n} {n|koszyk|koszyki|koszyków} żurawiny': '{n} {n|basket|baskets} of cranberries',
  '{n} {n|bukiet|bukiety|bukietów} wrzosu': '{n} {n|bunch|bunches} of heather',
  '{n} {n|bukiet|bukiety|bukietów} lawendy': '{n} {n|bunch|bunches} of lavender',
  '{n} {n|słonecznik|słoneczniki|słoneczników}': '{n} {n|sunflower|sunflowers}',
  '{n} {n|worek|worki|worków} kawy': '{n} {n|sack|sacks} of coffee',
  '{n} {n|szyba|szyby|szyb}': '{n} glass {n|pane|panes}',
  '{n} {n|blok|bloki|bloków} marmuru': '{n} {n|block|blocks} of marble',
  '{n} {n|kożuch|kożuchy|kożuchów}': '{n} sheepskin {n|coat|coats}',
  '{n} {n|bal|bale|bali}': '{n} spruce {n|beam|beams}',
  '{n} {n|bryła|bryły|brył} lodu': '{n} {n|chunk|chunks} of ice',
  '{n} {n|worek|worki|worków} kakao': '{n} {n|sack|sacks} of cocoa',
  '{n} {n|tyczka|tyczki|tyczek} bambusa': '{n} bamboo {n|pole|poles}',
  '{n} {n|skrzynka|skrzynki|skrzynek} herbaty': '{n} {n|chest|chests} of tea',
  '{n} {n|obsydian|obsydiany|obsydianów}': '{n} {n|piece|pieces} of obsidian',
  '{n} {n|worek|worki|worków} soli': '{n} {n|sack|sacks} of salt',
  '{n} {n|kokos|kokosy|kokosów}': '{n} {n|coconut|coconuts}',
  '{n} {n|dynia|dynie|dyń}': '{n} {n|pumpkin|pumpkins}',

  // Panel placu budowy
  'Budowa trwa': 'Under construction',
  'Przebudowa: {co}': 'Rebuilding: {co}',
  'Gotowe za {czas}': 'Ready in {czas}',
  '{co}: na miejscu': '{co}: on site',
  '{co}: jedzie, jeszcze {czas}': '{co}: on the way, {czas} to go',
  'Do tego czasu nikt się nie wyprowadza, a czynsz płynie jak dotąd.': 'Until then nobody moves out and the rent keeps coming in.',
  'Przerwij budowę': 'Call off the building work',
  'Przerwij przebudowę': 'Call off the rebuild',
  'Przerwij budowę, zwrot {cena}': 'Call off the work, get back {cena}',
  'Przerwij przebudowę, zwrot {cena}': 'Call off the rebuild, get back {cena}',

  // Serwer
  'Tu już trwa budowa. Poczekaj, aż skończą.': 'They are already building here. Wait until they finish.',
  'Tu jeszcze trwa budowa': 'This is still a building site',
  'Gotowe: {co}': 'Ready: {co}',

  // Okrzyki ekipy na otwarcie
  'Fajrant!': 'Knocking-off time!',
  'Gotowe!': 'All done!',
  'Stoi i się nie buja!': 'It stands and it does not wobble!',
  'Odebrane!': 'Signed off!',
  'Równo jak od linijki!': 'Straight as a ruler!',

  // Nowości
  'Budynki stawia się na oczach': 'Buildings go up before your eyes',
  'Chata staje w kilkanaście sekund, wieżowiec w minutę, a cud w trzy. Rosną mury i rusztowanie, stuka ekipa, a przy dużych pracuje żuraw.':
    'A hut takes a dozen seconds, a tower a minute and a wonder three. Walls and scaffolding rise, the crew hammers away and big sites get a crane.',
  'Materiały przyjeżdżają same': 'Materials deliver themselves',
  'Przed kliknięciem widać, z którego magazynu przyjadą cegły, za ile i kiedy. Czego nie masz, dowiezie hurtownia, tylko dwa razy drożej.':
    'Before you click you can see which store the bricks will come from, for how much and when. Whatever you lack, the wholesaler brings at double the price.',
  'Przebudowa bez wyprowadzki': 'Rebuilding with nobody moving out',
  'Póki trwa przebudowa, lokatorzy mieszkają po staremu i płacą czynsz. Przerwaną budowę oddają w całości, razem z materiałem.':
    'While the rebuild lasts, tenants live as before and pay rent. Call the work off and you get everything back, materials included.'
} satisfies Dict
