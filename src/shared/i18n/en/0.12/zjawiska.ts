import type {Dict} from '../../tlumacz.ts'

/** Groźne zjawiska i ochrona przed nimi */
export default {
  // Żywioły: nazwy
  Pożar: 'Fire',
  Tornado: 'Tornado',
  Pioruny: 'Lightning',
  Grad: 'Hail',
  Powódź: 'Flood',
  Lawina: 'Avalanche',
  Meteoryt: 'Meteorite',
  // Megafon: ostrzeżenie, początek, koniec
  'Uwaga, {miejsce}: ktoś wyszedł z domu i nie wyłączył żelazka. Pożar za {czas}.':
    'Attention, {miejsce}: somebody went out and left the iron on. Fire in {czas}.',
  '{miejsce}: pali się! Strażacy już szukają drugiego kalosza.': '{miejsce}: fire! The crew is already looking for the other welly.',
  '{miejsce}: po pożarze. Żelazko przeprasza.': '{miejsce}: the fire is out. The iron says sorry.',
  'Uwaga, {miejsce}: tornado za {czas}. Proszę trzymać kapelusze, pranie i krowy.':
    'Attention, {miejsce}: tornado in {czas}. Please hold on to your hats, washing and cows.',
  '{miejsce}: tornado! Przystanek odleciał zgodnie z rozkładem.': '{miejsce}: tornado! The bus stop has departed on time.',
  '{miejsce}: tornado poszło dalej. Krowa wylądowała na czterech kopytach.':
    '{miejsce}: the tornado has moved on. The cow landed on all four hooves.',
  'Uwaga, {miejsce}: za {czas} zaczną bić pioruny. Latawce proszę oddać do szatni.':
    'Attention, {miejsce}: lightning in {czas}. Kindly leave your kites in the cloakroom.',
  '{miejsce}: pioruny! Bateria w telefonie i tak się od tego nie naładuje.': '{miejsce}: lightning! And no, it will not charge your phone.',
  '{miejsce}: pioruny pojechały dalej. Zostawiły zapach grzanki.': '{miejsce}: the lightning has left. It smells of toast.',
  'Uwaga, {miejsce}: za {czas} grad wielki jak pingpongi. Paletki każdy ma swoje.':
    'Attention, {miejsce}: hail the size of ping-pong balls in {czas}. Bring your own bat.',
  '{miejsce}: sypie grad! Prosimy nie zbierać do napojów.': '{miejsce}: hail! Please do not collect it for drinks.',
  '{miejsce}: po gradzie. Auta mają teraz aerodynamikę piłki golfowej.':
    '{miejsce}: the hail is over. The cars now have golf-ball aerodynamics.',
  'Uwaga, {miejsce}: rzeka wychodzi na spacer za {czas}. Smyczy nie ma.':
    'Attention, {miejsce}: the river is going for a walk in {czas}. It is not on a lead.',
  '{miejsce}: powódź! Kaczki zajmują miejsca parkingowe.': '{miejsce}: flood! Ducks are taking the parking spaces.',
  '{miejsce}: woda wróciła do rzeki. Kaczki się odwołują.': '{miejsce}: the water is back in the river. The ducks have lodged an appeal.',
  'Uwaga, {miejsce}: śnieg na stoku ma dość stania. Lawina za {czas}.':
    'Attention, {miejsce}: the snow on the slope is tired of standing. Avalanche in {czas}.',
  '{miejsce}: lawina! Bałwan jedzie bez biletu.': '{miejsce}: avalanche! The snowman is travelling without a ticket.',
  '{miejsce}: śnieg już leży na dole i udaje, że tak miało być.': '{miejsce}: the snow is down and acting as if it meant to do that.',
  'Uwaga, {miejsce}: meteoryt za {czas}. Życzenia prosimy składać szybko.':
    'Attention, {miejsce}: meteorite in {czas}. Please make your wishes quickly.',
  '{miejsce}: leci! Kto pierwszy, ten ma kamień z kosmosu.': '{miejsce}: here it comes! First one there gets a rock from space.',
  '{miejsce}: meteoryt wylądował. Kosmos prosi o potwierdzenie odbioru.':
    '{miejsce}: the meteorite has landed. Space would like a signature.',
  // Co postawić
  'Straż pożarna, remiza albo hydrant w pobliżu ugasi ogień, zanim coś zniszczy.':
    'A fire station, a volunteer fire house or a hydrant nearby puts the fire out before it does any harm.',
  'Wielki wentylator odpycha tornado: w jego zasięgu nawet kapelusz zostaje na głowie.':
    'A giant fan pushes the tornado away: within its range even hats stay on.',
  'Piorunochron łapie każdy piorun w swoim zasięgu.': 'A lightning rod catches every bolt within its range.',
  'Armatka przeciwgradowa rozgania grad, a pod parkingiem piętrowym auta go nawet nie usłyszą.':
    'A hail cannon scatters the hail, and near a multi-storey car park your cars will not even hear it.',
  'Wał z worków zatrzymuje wodę: wystarczy jeden na kilka pól brzegu.':
    'A sandbag wall stops the water: one covers a few tiles of the bank.',
  'Płotki przeciwlawinowe trzymają śnieg na stoku, choć wyglądają na dziurawe.':
    'Snow fences keep the snow on the slope, even though they are mostly gaps.',
  'Obserwatorium policzy, gdzie spadnie kamień, i skieruje go w puste pole.':
    'An observatory works out where the rock will fall and sends it to an empty field.',
  // Co zostało po żywiole
  'Po pożarze: ściany czarne, dach w dziurach, a żelazko w areszcie.':
    'After the fire: black walls, a holey roof and an iron under arrest.',
  'Po tornadzie: dach jest, ale u sąsiada.': 'After the tornado: there is a roof, but it is next door.',
  'Po piorunie: korki wybite, a toster gra poloneza.': 'After the lightning: the fuses are gone and the toaster plays a polonaise.',
  'Po gradzie: szyby w kropki, blacha jak ser.': 'After the hail: spotty windows and bodywork like Swiss cheese.',
  'Po powodzi: w piwnicy karp, w szafie drugi.': 'After the flood: one carp in the cellar, another in the wardrobe.',
  'Po lawinie: pod zaspą są tory. Podobno.': 'After the avalanche: there is track under that drift. Allegedly.',
  'Po meteorycie: w dachu okno, którego nikt nie zamawiał.': 'After the meteorite: a skylight nobody ordered.',
  // Kiedy przychodzi
  'Gdy jest sucho i nie leży śnieg.': 'When it is dry and there is no snow.',
  'Gdy wieje i nie leży śnieg.': 'When it is windy and there is no snow.',
  'Tylko w burzę.': 'Only in a thunderstorm.',
  'Gdy leje, a na dworze jest ciepło.': 'When it pours on a warm day.',
  'Gdy leje albo wiosną, gdy topnieje śnieg.': 'In a downpour, or in spring when the snow melts.',
  'Gdy leży śnieg, a tor biegnie pod górą.': 'When there is snow and the track runs below a mountain.',
  'W pogodną noc.': 'On a clear night.',
  // Ochrona
  'Groźną pogodę do {r} pól stąd zapowiada {n} minut wcześniej, a nie {m}.':
    'Warns of dangerous weather within {r} tiles {n} minutes ahead instead of {m}.',
  '{co}? Nie tutaj. Chroni wszystko do {r} {r|pola|pól|pól} stąd, sąsiadów gratis.':
    '{co}? Not here. Protects everything within {r} {r|tile|tiles}, neighbours included.',
  'Zatrzyma śnieg nad każdym torem w kole.': 'Will hold the snow above every track in the circle.',
  'W kole stoi {n} {n|budynek|budynki|budynków}. Twoje i sąsiadów, bo pogoda nie pyta.':
    '{n} {n|building|buildings} in the circle. Yours and your neighbours’, because weather never asks.',
  'Na złą pogodę': 'Bad weather',
  'Wał z worków': 'Sandbag wall',
  'Piasek z plaży, worki z ziemniaków, bohaterstwo z sąsiedztwa.': 'Sand from the beach, sacks from the potatoes, courage from next door.',
  'Płotki przeciwlawinowe': 'Snow fences',
  'Śnieg czyta tabliczkę „zakaz zjazdu” i stoi.': 'The snow reads the “no sledging” sign and stays put.',
  Piorunochron: 'Lightning rod',
  'Cały dzień stoi na deszczu, żeby przyjąć jeden telefon z góry.': 'Stands in the rain all day waiting for one call from above.',
  'Armatka przeciwgradowa': 'Hail cannon',
  'Strzela w chmury. Chmury na razie nie oddają.': 'It shoots at clouds. So far the clouds have not shot back.',
  'Wielki wentylator': 'Giant fan',
  'Tornado dmucha, on oddmuchuje. W upał i tak nikt go nie pożyczy.':
    'The tornado blows, it blows back. No, you can’t borrow it in a heatwave.',
  'Kamień z kosmosu': 'Space rock',
  'Leciał cztery miliardy lat. Wylądował w kieszeni.': 'Travelled for four billion years. Ended up in a pocket.',
  // Ekran
  tutaj: 'right here',
  'do końca': 'to go',
  'do uderzenia': 'until it hits',
  'Już stoi na miejscu: {co}.': 'Already on guard there: {co}.',
  'Do naprawy: {n}': 'To repair: {n}',
  'Do naprawy': 'To repair',
  'Pogoda przeprasza i nie oddaje pieniędzy': 'The weather is sorry. No refunds',
  'Wszystko całe. Można oddychać.': 'Everything is in one piece. You may breathe.',
  'samo za {czas}': 'free in {czas}',
  'Na następny raz': 'For next time',
  'Półka na złą pogodę': 'The bad weather shelf',
  'Napraw wszystko: {n}': 'Repair everything: {n}',
  'Pociąg i bateria': 'A train and a battery',
  'Pali się. Potrwa to, ale auto wróci.': 'It is on fire. This will take a while, but the car will be back.',
  Okopcona: 'Smoked',
  'Spotkała pociąg. Paliła się dwa razy, bo za pierwszym nikt nie patrzył.':
    'It met a train. It burned twice, because nobody was watching the first time.',
  'Straż, hydrant albo wóz strażacki obok przejazdu gasi taki pożar kilka razy szybciej.':
    'A fire station, a hydrant or a fire engine by the crossing puts such a fire out several times faster.',
  'Nie zarabia, dopóki ktoś go nie naprawi.': 'It earns nothing until somebody repairs it.',
  'Jeździ, ale powoli.': 'It drives, but slowly.',
  Napraw: 'Repair',
  'Za {czas} gmina naprawi to sama i za darmo.': 'In {czas} the council will repair it for free.',
  'Weź kamień z kosmosu': 'Take the space rock',
  'Napraw: {co}, {ile}': 'Repair: {co}, {ile}',
  // Wiadomości z serwera
  'Naprawione: {n} {n|rzecz|rzeczy|rzeczy}. Ekipa prosi jeszcze o herbatę.':
    '{n} {n|thing|things} repaired. The crew would also like some tea.',
  '{auto} spotyka pociąg i zaczyna się palić. Potrwa to, ale auto wróci.':
    '{auto} meets a train and catches fire. This will take a while, but the car will be back.',
  '{auto} już się nie pali. Laweta odwozi ją pod twój dom: okopcona, ale jeździ. Naprawisz ją jednym przyciskiem.':
    '{auto} is no longer on fire. A tow truck is taking it home: sooty, but it drives. One button repairs it.',
  '{co} działa: {rzecz} bez szwanku.': '{co} did its job: {rzecz}, not a scratch.',
  'Tornado kładzie na bok {pociag}. Dźwig już jedzie i za nic nie płacisz.':
    'The tornado tips {pociag} over. The crane is on its way and you pay nothing.',
  '{zjawisko}: {rzecz} do naprawy za {koszt:zl}.': '{zjawisko}: {rzecz} needs a repair for {koszt:zl}.',
  '{zjawisko}: {rzecz} do naprawy za {koszt:zl}. {rada}': '{zjawisko}: {rzecz} needs a repair for {koszt:zl}. {rada}',
  'Po groźnej pogodzie czeka {n} {n|rzecz|rzeczy|rzeczy} do naprawy, razem za {koszt:zl}.':
    'The bad weather left {n} {n|thing|things} to repair, {koszt:zl} in total.',
  'Tu już nic nie trzeba naprawiać': 'Nothing needs repairing here any more',
  'Podejdź bliżej': 'Come closer',
  'Kamień z kosmosu!': 'A space rock!',
  Tor: 'Track',
  'Sieć nad torem': 'Overhead wire',
  Pole: 'A field',
  'Tego krateru już nie ma': 'That crater is gone',
  'Ktoś był szybszy. Zostało trochę kosmicznego kurzu.': 'Somebody was faster. There is a little space dust left.',
  'Najpierw musi przestać się palić': 'It has to stop burning first',
  'Najpierw je napraw. Nikt nie kupi auta w takim stanie.': 'Repair it first. Nobody will buy a car in this state.',
  // Przechodnie
  'Mówiłam, że kaloryfer to nie grill.': 'I told them a radiator is not a grill.',
  'Ktoś ma kiełbaski? Tak tylko pytam.': 'Anyone got sausages? Just asking.',
  'Strażacy! Trzeci dzwonek i jesteście!': 'Firefighters! Third ring and here you are!',
  'Ja tylko wyszedłem po bułki.': 'I only popped out for bread.',
  'To nie mój kapelusz! Mój leci wyżej.': 'That’s not my hat! Mine’s higher up.',
  'Krowa leci. Mleko będzie spienione.': 'A flying cow. The milk will be frothy.',
  'Przystanek odjechał przed autobusem.': 'The bus stop left before the bus.',
  'Babciu, puść to pranie!': 'Gran, let go of the washing!',
  'Zdjęłam antenę z głowy. Na wszelki wypadek.': 'Took my aerial hat off. Just in case.',
  'Liczę do trzech i jestem w domu.': 'I count to three and I’m indoors.',
  'Ktoś na górze szuka włącznika.': 'Somebody up there can’t find the light switch.',
  'Telefon naładowany, ale już go nie odbiorę.': 'My phone is charged, but I’m not answering it.',
  'Mój parasol to teraz durszlak.': 'My umbrella is a colander now.',
  'Kto zamawiał kostki lodu?': 'Who ordered ice cubes?',
  'Auał! I jeszcze raz auał!': 'Ow! And once more, ow!',
  'Babcia mówiła: noś garnek na głowie.': 'Gran did say to wear a saucepan.',
  'Kaloszy nie mam, ale mam wannę.': 'No wellies, but I do own a bathtub.',
  'Rzeka przyszła do nas. Gościnnie.': 'The river came to visit. How nice.',
  'Kaczka wyprzedziła mnie z prawej.': 'A duck just overtook me.',
  'W piwnicy mam teraz basen. Kryty.': 'I have a pool now. Indoor. In the cellar.',
  'Kto kichnął? No kto kichnął?': 'Who sneezed? Come on, who sneezed?',
  'Bałwan jedzie i nawet nie hamuje.': 'The snowman isn’t even braking.',
  'Zamówiłem trochę śniegu. Trochę!': 'I ordered a bit of snow. A bit!',
  'Narty mam, góra sama przyszła.': 'I’ve got skis, and the hill came to me.',
  'Szybko, życzenie! Niech nie trafi w mój dom.': 'Quick, a wish! Not my house, please.',
  'Spadająca gwiazda nie miała w planie spadać tutaj.': 'That shooting star missed its turning.',
  'Kosmici znowu źle zaparkowali.': 'The aliens have parked badly again.',
  'Ładne. A można trochę dalej?': 'Lovely. Could it be a bit further away?',
  'Mówili, że ma szybkie ładowanie. Ale żeby aż tak?': 'They said it charges fast. But this fast?',
  'Aktualizacja się nie udała.': 'The update failed.',
  'Już zgasła! A nie, jednak nie.': 'It’s out! Oh. No, it isn’t.',
  'Ma tryb kominka. W standardzie.': 'It has a fireplace mode. As standard.',
  // Nowości
  'Ogień, tornado i kamień z kosmosu': 'Fire, a tornado and a rock from space',
  'Raz na kilkanaście godzin przychodzi groźna pogoda. Megafon ostrzega dwie minuty wcześniej i mówi, co i gdzie.':
    'Every dozen hours or so, dangerous weather arrives. The loudspeaker warns you two minutes ahead: what and where.',
  'Wentylator na tornado, worki na powódź': 'A fan for tornadoes, sandbags for floods',
  'Na półce „Na złą pogodę” jest ochrona przed żywiołami. Zasięg widać przed kupnem, a sąsiedzi korzystają gratis.':
    'The “Bad weather” shelf guards against disasters. You see the range before you buy, and neighbours benefit for free.',
  'Naprawa jednym przyciskiem': 'Repairs at the press of a button',
  'Lista „Do naprawy” pokazuje, co ucierpiało i za ile. Nic nie znika na zawsze, a po czasie naprawia się samo.':
    'The “To repair” list shows what got hurt and for how much. Nothing is lost for good, and in time it mends itself.',
  'Teslunia na torach pali się długo': 'A Teslunia on the tracks burns for ages',
  'Po spotkaniu z pociągiem dymi przez dziesięć minut i zapala się jeszcze raz. Auto potem wraca do właściciela.':
    'After meeting a train it smokes for ten minutes and then catches fire again. The owner gets the car back afterwards.'
} satisfies Dict
