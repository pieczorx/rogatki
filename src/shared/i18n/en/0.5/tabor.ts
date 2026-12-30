import type {Dict} from '../../tlumacz.ts'

/** Pociągi gracza: garaż, tabliczki i autobusy */
export default {
  // --- Garaż ---
  'W garażu': 'In the garage',
  'Schowaj do garażu': 'Put it in the garage',
  'Do garażu odstawisz go, gdy stanie': 'It has to stop before it can go to the garage',
  'Ten pojazd jedzie. Do garażu odstawisz go, gdy stanie.': 'It is moving. It has to stop before it can go to the garage.',
  'Z garażu niczego nie blokuje i zachowuje kurs. Powrót lawetą kosztuje {cena}.':
    'In the garage it blocks nothing and keeps its route. Towing it back costs {cena}.',
  'Z garażu niczego nie blokuje i zachowuje kurs. Powrót lawetą jest za darmo.':
    'In the garage it blocks nothing and keeps its route. Towing it back is free.',
  'Kurs, maszynista, wagony i zamówienia czekają razem z nim, a po dowozie sam wraca do pracy.':
    'Its route, driver, carriages and orders wait with it, and once delivered it goes straight back to work.',
  'Dołączy, gdy laweta dowiezie go na przystanek.': 'It will be fitted once the tow truck brings it to a stop.',
  'Dowieź na stację…': 'Bring it to a station…',
  'Zmień przystanek…': 'Pick another stop…',
  'Zwiń przystanki': 'Hide the stops',
  'Dowóz za {cena}': 'Delivery for {cena}',
  'Dowóz za darmo': 'Free delivery',
  'Laweta wiezie go na przystanek {stacja}. Jeszcze {n} s.': 'The tow truck is taking it to {stacja}. {n} s to go.',
  'Laweta stoi przy przystanku {stacja} i czeka, aż zwolni się miejsce.': 'The tow truck is at {stacja}, waiting for a free spot.',
  'Laweta potrzebuje przystanku, a żadnego pasującego nie znasz.': 'The tow truck needs a stop, and you know of none that fits.',
  '{pociag}: tego pojazdu już nie masz.': '{pociag}: you no longer own it.',
  '{kto} odsyła go ze swojego toru.': '{kto} sent it off their track.',
  '{kto} odsyła pojazd {pociag}, bo zagradzał tor. Czeka w garażu, a dowóz jest za darmo.':
    '{kto} sent {pociag} away for blocking the line. It is in the garage and delivery is free.',
  'Laweta nie znalazła przystanku. {pociag} dalej czeka w garażu.':
    'The tow truck could not find the stop. {pociag} is still in the garage.',
  '{pociag} jest już na przystanku {stacja}.': '{pociag} has arrived at {stacja}.',
  'Laweta z pojazdem {pociag} czeka przy przystanku {stacja}, aż zwolni się tor.':
    'The tow truck with {pociag} is waiting at {stacja} for a free track.',
  'Pojazd {pociag} zagradzał tor, a przy twoich przystankach nie ma miejsca. Czeka w garażu, dowóz jest za darmo.':
    '{pociag} was blocking the line and none of your stops has room. It is in the garage and delivery is free.',
  'Pojazd {pociag} zagradza tor, więc laweta przestawia go na przystanek {stacja}.':
    '{pociag} is blocking the line, so a tow truck moves it to {stacja}.',
  'Długo stał na cudzym torze. Gospodarz: {kto}.': 'It stood too long on a track owned by {kto}.',
  'Pojazd {pociag} długo stał na cudzym torze i jedzie do garażu. Dowóz stamtąd jest za darmo.':
    '{pociag} stood too long on someone else’s track and is off to the garage. Delivery from there is free.',
  '{pociag} jest po kraksie w garażu, bo na torze nie było miejsca. Dowóz jest za darmo.':
    '{pociag} went to the garage after the crash, as the track was full. Delivery is free.',

  'Ten pojazd stoi w garażu. Najpierw dowieź go na przystanek.': 'It is in the garage. Have it brought to a stop first.',
  'Ten pojazd już stoi w garażu': 'It is already in the garage',
  'Stoi tu na twoje życzenie.': 'It is here because you asked.',
  'Ulica zniknęła mu spod kół, a obok nie było innej.': 'The street vanished from under its wheels, and there was no other one nearby.',
  'Przystanek zniknął, zanim dojechała laweta.': 'The stop was gone before the tow truck got there.',
  'Stał w tym samym miejscu co inny pojazd, a obok nie było wolnego toru.':
    'It stood in the same spot as another vehicle, with no free track nearby.',
  'Zagradzał tor, a przy twoich przystankach nie było wolnego miejsca.': 'It was blocking the line, and none of your stops had room.',
  'Po kraksie nie było go gdzie postawić.': 'After the crash there was nowhere to put it.',

  // --- Czyj to pojazd ---
  'Napisz do: {kto}': 'Message {kto}',
  'Laweta zawiezie go na wolny przystanek właściciela albo do garażu i da znać.':
    'A tow truck takes it to a free stop of its owner or to the garage, and lets them know.',

  // --- Zakup ---
  'Kup mimo to': 'Buy it anyway',
  'Powieś drut albo wybierz pojazd na ropę.': 'Hang a wire, or pick something that runs on diesel.',
  'Powieś druty albo wybierz autobus.': 'Hang the wires, or pick a bus.',
  'Tor przy tym przystanku jest krótszy niż ten pojazd. Najpierw go przedłuż.':
    'The track at this stop is shorter than this train. Make it longer first.',
  'Nad tą ulicą nie ma drutów, a ten trolejbus bez nich nie ruszy.':
    'There are no wires above this street, and this trolleybus will not move without them.',
  'Nad tym torem nie ma drutu, a ten pojazd jeździ tylko na prąd.':
    'There is no wire above this track, and this one only runs on electricity.',

  // --- Numer linii ---
  'Linia {numer}': 'Line {numer}',
  'Numer linii': 'Line number',
  'Zmień numer': 'Change it',
  'Numer z kursu': 'Back to automatic',
  'Także w {n} {n|innym pojeździe|innych pojazdach|innych pojazdach} z tym kursem':
    'Also on {n} other {n|vehicle|vehicles} with this route',
  'Ten numer zostanie na wyświetlaczu także po zmianie kursu.': 'This number stays on the display even if the route changes.',
  'Stoi na wyświetlaczu przed celem. Pojazdy z tym samym kursem mają ten sam.':
    'It is shown before the destination. Vehicles on the same route share it.',
  'Numer linii to najwyżej {n} {n|znak|znaki|znaków}: litery, cyfry i kreska w środku':
    'A line number is up to {n} {n|character|characters}: letters, digits and a dash in the middle',

  // --- PKS i inne dalekie drogi ---
  'San spod Połoniny': 'Mountain Hen Express',
  'San H01B': 'San H01B',
  'Na wybojach podskakuje razem z kurami i nikt nie dopłaca.': 'It hops over the potholes along with the hens, at no extra charge.',
  'Kto na Hel?': 'Highway to Hel',
  'Jelcz PR110D': 'Jelcz PR110D',
  'Kierowca pyta raz, a pół autobusu udaje, że śpi.': 'The driver asks once who is going to Hel. Half the bus pretends to be asleep.',
  'Bałkański Temperament': 'Balkan Temperament',
  'Sanos S415': 'Sanos S415',
  'Pod górę śpiewa, z górki trąbi, a na płaskim się nudzi.': 'Sings uphill, honks downhill and gets bored on the flat.',
  'Busik spod Samiuśkich Tater': 'Minibus from the Foot of the Tatras',
  'Mercedes-Benz Sprinter': 'Mercedes-Benz Sprinter',
  Zakopane: 'Zakopane',
  'Odjeżdża zaraz, jak się zapełni. Zaraz trwa od rana.': 'Leaves in a minute, as soon as it fills up. It has been a minute since morning.',
  'Zasłonki i Popielniczka': 'Curtains and an Ashtray',
  'Ikarus 256': 'Ikarus 256',
  'Film na wideo kończy się zawsze dwa przystanki za późno.': 'The film on the video always ends two stops too late.',

  // --- Łódź ---
  'Ogórek z Piotrkowskiej': 'High Street Gherkin',
  'Jelcz 272 MEX': 'Jelcz 272 MEX',
  'Riksze go wyprzedzają, ale żadna nie ma tylu miejsc stojących.': 'The rickshaws overtake it, but none has this much standing room.',
  'Harmonia z Retkini': 'Tower Block Accordion',
  'Ikarus 280.70': 'Ikarus 280.70',
  'Gra na osiedlu od piątej rano i nikt nie dzwoni na straż miejską.':
    'Plays between the tower blocks from five in the morning and nobody complains.',
  'Kaloryfer z Teofilowa': 'Council Estate Radiator',
  'Jelcz M121MB': 'Jelcz M121MB',
  'Grzeje wtedy, kiedy chce, zupełnie jak w bloku.': 'The heating comes on when it feels like it, just like at home.',
  'Wiking z Widzewa': 'Derby Day Viking',
  'Volvo 7000A': 'Volvo 7000A',
  'Szwed z paszportu, a w dniu derbów jeździ naokoło.': 'Swedish by passport, and on derby day it takes the long way round.',
  'Gwiazda z Janowa': 'Local Star',
  'Mercedes-Benz Conecto G': 'Mercedes-Benz Conecto G',
  'Gwiazdę nosi na masce, a gwiazdorzy dopiero na rondzie.': 'Wears its star on the bonnet and saves the diva act for the roundabout.',
  'Włókniarka na Prąd': 'Electric Weaver',
  'Volvo 7900 Electric': 'Volvo 7900 Electric',
  'Szumi ciszej niż krosno, a ładuje się na przerwie między zmianami.':
    'Quieter than a loom, and it recharges on the break between shifts.',

  // --- Warszawa, Kraków, Śląsk i Gdańsk ---
  'Francuz z Nosem': 'Frenchman with a Nose',
  'Chausson AH 48': 'Chausson AH 48',
  'Przyjechał na odbudowę stolicy i do dziś pyta o bagietki.': 'Came to help rebuild the capital and still asks for baguettes.',
  'Paryżanin z Ursynowa': 'Parisian of the Suburbs',
  'Berliet PR100': 'Berliet PR100',
  'Licencja przyszła od razu, a części zamienne idą do dziś.': 'The licence came at once. The spare parts are still on their way.',
  'Tukan z Bemowa': 'City Toucan',
  'Jelcz M181MB': 'Jelcz M181MB',
  'Dziób ma już na rondzie, a ogon dopiero zamyka drzwi.': 'The beak is on the roundabout while the tail is still closing its doors.',
  'Zimna Krew': 'Cold Blood',
  'Solbus SM18 LNG': 'Solbus SM18 LNG',
  'Gaz w zbiorniku ma minus sto sześćdziesiąt, więc w korku się nie gotuje.':
    'The gas in its tank is at minus 160, so it never boils over in traffic.',
  'Smok z Niską Podłogą': 'Low-Floor Dragon',
  'Scania CN113CLL': 'Scania CN113CLL',
  'Zieje dopiero w maju, za to wózek wjeżdża bez noszenia.': 'Breathes no fire before May, but a pram rolls straight in.',
  'Obwarzanek na Kółkach': 'Bagel on Wheels',
  'Jelcz M081MB Vero': 'Jelcz M081MB Vero',
  'Krąży wokół Rynku i nikt nie wie, gdzie ma początek.': 'Goes round and round the market square. Nobody knows where it starts.',
  'Centuś Hybrydowy': 'Penny-Pinching Hybrid',
  'Volvo 7900A Hybrid': 'Volvo 7900A Hybrid',
  'Prąd z hamowania odkłada na gorsze czasy.': 'Saves up the electricity from braking for a rainy day.',
  'Bana bez Szyn': 'Tram That Lost Its Rails',
  'Jelcz M11': 'Jelcz M11',
  Katowice: 'Katowice',
  'Wiezie na szychtę i z szychty, a na nocnej sam przysypia.': 'Takes the miners to their shift and back, and nods off on the night one.',
  'Lew na Gazie': 'Lion on Gas',
  'MAN Lion’s City CNG': 'MAN Lion’s City CNG',
  'Ryczy tylko na pusty zbiornik, a pod górkę mruczy.': 'Roars only when the tank is empty, and purrs uphill.',
  'Neptun na Klimie': 'Air-Conditioned Neptune',
  'Mercedes-Benz O530 Citaro': 'Mercedes-Benz O530 Citaro',
  'Trójząb wozi w bagażniku, a korek na Grunwaldzkiej bierze falą.': 'Keeps the trident in the boot and rides the traffic jam like a wave.',

  // --- Co nowego ---
  'Garaż zamiast zagubionych pociągów': 'A garage instead of lost trains',
  'Pojazd, dla którego nie ma toru, czeka w garażu z kursem i wagonami. Wybierz mu przystanek w panelu, a laweta go dowiezie.':
    'A train with no free track waits in the garage, route and carriages included. Pick a stop in its panel and it gets delivered.',
  'Autobusy z twojego miasta': 'Buses from your home town',
  'Dwadzieścia jeden polskich autobusów: z Łodzi, Warszawy, Krakowa, Śląska, Gdańska i z dworca PKS.':
    'Twenty-one Polish buses: from Łódź, Warsaw, Kraków, Silesia, Gdańsk and the country coach station.',
  'Numer linii i cel na każdym pojeździe': 'A line number on every vehicle',
  'Tablica zmienia się razem z kursem, a ten sam kurs to ten sam numer. Własny wpiszesz w panelu pojazdu, w zakładce Kurs.':
    'The sign follows the route, and one route means one number. Type your own in the vehicle’s panel, on the Route tab.',
  'Widać, czyj to pociąg': 'You can see whose train it is',
  'Nick stoi pod nazwą cudzego pojazdu i na dużej mapie. Kliknij pociąg, a zobaczysz, do kogo należy.':
    'The owner’s name is under the train’s name and on the big map. Click a train to see who it belongs to.',
  'Sklep ostrzega przed zakupem': 'The shop warns you before you buy',
  'Brak drutu, za krótki tor albo zajęty przystanek widać przed kupnem, razem z radą. Kupić i tak wolno.':
    'No wire, a short track or a busy stop shows up before you pay, with advice. You can still buy it.',
  '„Zmień kierunek” słucha klawisza E': '“Change direction” listens to E',
  'E i T działają też przy otwartym panelu, a szybkie dwa naciśnięcia nie obracają pociągu z powrotem.':
    'E and T work with a panel open too, and two quick presses no longer turn the train back again.',
  'Sprzedany pociąg znika z listy': 'Sold trains leave the list',
  'Lista pojazdów i otwarty panel odświeżają się od razu, także wtedy, gdy sprzedajesz w drugiej karcie.':
    'The list and any open panel refresh at once, even when you sell in another tab.'
} satisfies Dict
