import type {Dict} from '../tlumacz.ts'

/** Pogoda: zjawiska, zapowiedzi, megafon i pulpit auta */
export default {
  // Zjawiska
  'Piękny dzień': 'Lovely day',
  'Wszyscy wyszli z domu i wydają pieniądze.': 'Everyone is out of the house and spending money.',
  'Kurorty i lody zarobią więcej': 'Resorts and ice cream will earn more',
  Upał: 'Heatwave',
  'Domy nad wodą płacą więcej, a lody znikają z lady.': 'Waterside homes pay more, and the ice cream is vanishing.',
  'Lodziarnie i domy nad wodą zarobią więcej': 'Ice cream parlours and waterside homes will earn more',
  Mokro: 'Wet',
  'Ślisko: auta hamują dłużej.': 'Slippery: cars take longer to stop.',
  Ulewa: 'Downpour',
  'Kałuże po kostki i mało co widać. Kto nie musi, siedzi w domu.':
    'Ankle-deep puddles and not much of a view. Anyone sensible is indoors.',
  'Po deszczu rosną grzyby i biorą ryby': 'After rain the mushrooms come up and the fish bite',
  Błoto: 'Mud',
  'Poza asfaltem grzęzną auta, rowery i dobre chęci.': 'Off the tarmac, cars, bikes and good intentions all get stuck.',
  'Po deszczu': 'After the rain',
  'Biorą ryby i wyłażą grzyby.': 'The fish are biting and the mushrooms are out.',
  'Wędka i koszyk': 'Bring a rod and a basket',
  Przymrozek: 'Ground frost',
  'Rano ślisko, a szyby same się nie zeskrobią.': 'Slippery in the morning, and the windscreen won’t scrape itself.',
  Gołoledź: 'Black ice',
  'Szklanka: hamuj, zanim o tym pomyślisz.': 'Like glass: brake before you think of braking.',
  'Wyścigi płacą o połowę więcej': 'Races pay half as much again',
  'Śnieg na drogach': 'Snow on the roads',
  'Boczne drogi zasypane. Ciężarówka albo pikap z pługiem je odkopie.':
    'Side roads are buried. A lorry or pickup with a plough will dig them out.',
  'Gmina płaci za odśnieżanie': 'The council pays for ploughing',
  Biało: 'All white',
  'Śnieg leży: sauny, narty i sanki w cenie, plaże na wyprzedaży.':
    'Snow has settled: saunas, skis and sledges are in, beaches are on sale.',
  'Sauny i hotele w górach zarobią więcej': 'Saunas and mountain hotels will earn more',
  Mróz: 'Hard frost',
  'Auta na prąd chudną w oczach, a w namiocie nikt nie chce płacić.':
    'Electric cars drain before your eyes, and nobody will pay for a tent.',
  'Kawa i czapki idą jak świeże bułki': 'Coffee and hats are selling like hot cakes',
  Śnieżyca: 'Blizzard',
  'Nic nie widać. Policja też nic nie widzi.': 'You can’t see a thing. Neither can the police.',
  Mgła: 'Fog',
  'Widać tyle co nic. Fotoradary też mrużą oko.': 'Next to no visibility. Even the speed cameras are squinting.',
  'Burza piaskowa': 'Sandstorm',
  'Piasek w silniku, w zębach i w kanapce.': 'Sand in the engine, in your teeth and in your sandwich.',
  Burza: 'Thunderstorm',
  'Statki do portu, a po niej na plażę: morze wyrzuca bursztyn.': 'Ships into port, then everyone to the beach: the sea throws up amber.',
  'Bursztyn na plaży': 'Amber on the beach',
  Wichura: 'Gale',
  'Wiatraki zarabiają, a rower jedzie tam, gdzie wieje.': 'Windmills are earning, and your bike goes wherever the wind does.',
  'Wiatraki i turbiny zarobią więcej': 'Windmills and turbines will earn more',
  Flauta: 'Dead calm',
  'Ani podmuchu. Wiatraki udają pomniki.': 'Not a breath. The windmills are posing as monuments.',

  // Megafon
  'Upał. Lodziarnie proszą o wyrozumiałość, a najlepiej o drugą zamrażarkę.':
    'Heatwave. Ice cream parlours ask for your patience, or better still a second freezer.',
  'Upał. Kto ma dom nad wodą, ten ma dziś gości.': 'Heatwave. If you have a house by the water, you have guests today.',
  'Gołoledź. Stowarzyszenie Blacharzy pozdrawia kierowców.': 'Black ice. The Guild of Panel Beaters sends drivers its warmest regards.',
  'Gołoledź. Prosimy hamować z wczorajszą datą.': 'Black ice. Kindly begin braking yesterday.',
  'Przymrozek. Skrobaczki do szyb znowu zginęły.': 'Ground frost. The ice scrapers have gone missing again.',
  'Śnieżyca. Gmina ma jeden pług i dwie opinie, gdzie on jest.': 'Blizzard. The council has one plough and two theories as to where it is.',
  'Śnieżyca. Wyprzedaje się wszystko oprócz namiotów.': 'Blizzard. Everything is selling out except the tents.',
  'Burza. Prosimy nie stać pod drzewem, pod słupem ani pod wrażeniem.':
    'Thunderstorm. Please do not stand under a tree, under a pole or under any illusions.',
  'Burza idzie. Po niej morze odda trochę bursztynu.': 'Storm coming. Afterwards the sea will hand back a little amber.',
  'Wichura. Wiatraki pracują, parasole składają wypowiedzenia.':
    'Gale. The windmills are working, the umbrellas are handing in their notice.',
  'Burza piaskowa. Mycie auta odwołane do odwołania.': 'Sandstorm. Car washing is cancelled until further notice.',
  'Mgła. Kto widzi ten komunikat, stoi za blisko.': 'Fog. If you can read this announcement, you are standing too close.',
  'Piękny dzień. Nikt nie wie, na co teraz narzekać.': 'Lovely day. Nobody knows what to complain about.',

  // Komunikaty
  '{miasto}: burza wyłączyła prąd. Korki szukają świeczki, świeczka szuka zapałek.':
    '{miasto}: the storm has knocked out the power. Everyone is looking for a candle, and the candle is looking for matches.',
  '{miasto}: prąd wrócił. Lodówki udają, że nic się nie stało.':
    '{miasto}: the power is back. The fridges are acting as if nothing happened.',
  'Zęby dzwonią, nogi zwalniają. Coś cieplejszego kupisz w sklepie z ubraniami.':
    'Teeth chattering, legs slowing down. The clothes shop sells something warmer.',

  'Mgła. Pociąg zapewne jedzie.': 'Fog. The train is presumably moving.',
  'Mgła na torach. Następna stacja: chyba ta sama.': 'Fog on the line. Next station: possibly the same one.',

  // Kalendarz i zegar
  Pogoda: 'Weather',
  'Co robi pogoda': 'What the weather is up to',
  'Pogoda nikomu nie przeszkadza. Rzadki widok.': 'The weather is bothering nobody. A rare sight.',
  'za {n} min {co}': '{co} in {n} min',
  'Mgła na torach': 'Fog on the line',

  // Pulpit auta
  'Pług: gmina płaci {ile} za pole': 'Plough: the council pays {ile} a tile',
  'Ślisko: hamujesz {n}% dłużej': 'Slippery: braking takes {n}% longer',
  'Wolniej o {n}%': '{n}% slower',
  'Bateria schodzi {n}% szybciej': 'Battery drains {n}% faster',
  'Bak schodzi {n}% szybciej': 'Tank empties {n}% faster'
} satisfies Dict
