import type {Dict} from '../../tlumacz.ts'

/** Panel „Transport”, narzędzie Taśma i to, co panele mówią teraz zamiast „towar przejdzie sam” */
export default {
  // --- Lista i rady ---
  Transport: 'Transport',
  Tragarze: 'Porters',
  Taśma: 'Conveyor',
  'Taśma##półka': 'Conveyor',
  Wchodzi: 'Coming in',
  Wychodzi: 'Going out',
  'tragarze: {cena} na minutę': 'porters: {cena} a minute',
  'Towar sam nie przejdzie. Gra wie, kogo tu brakuje:': 'Goods don’t walk. Here is who you are missing:',
  'do: {kto}': 'to: {kto}',
  'z: {kto}': 'from: {kto}',
  '{n} {n|tragarz|tragarzy|tragarzy}': '{n} {n|porter|porters}',
  'Podłącz, co trzeba': 'Connect what’s needed',
  'Płacisz tylko za to, co przeniosą.': 'You pay only for what they carry.',
  'Nikt tu jeszcze nic nie nosi.': 'Nobody carries anything here yet.',
  'Do {n} pól stąd nie ma z kim wymieniać towaru. Postaw bliżej magazyn albo rampę, albo pociągnij taśmę.':
    'There is nobody to trade goods with within {n} tiles. Build a warehouse or a loading bay closer, or lay a conveyor.',
  'Zatrudnij tragarzy': 'Hire porters',
  'Pociągnij taśmę stąd': 'Lay a conveyor from here',
  'Nowi tragarze': 'New porters',
  'nosi, co trzeba': 'whatever is needed',
  'zostaje {n}': '{n} stay here',
  'szt./min': 'a minute',
  '{cena}/min': '{cena}/min',
  'Zmień ustawienia': 'Change settings',
  'Ustawia to {kto}': 'Set up by {kto}',

  // --- Tragarze ---
  'Dokąd albo skąd mają nosić?': 'Where should they carry to or from?',
  'ściana w ścianę': 'wall to wall',
  'Tragarze chodzą najdalej {n} pól. Dalej sięga taśma.': 'Porters walk {n} tiles at most. A conveyor reaches further.',
  'W którą stronę': 'Which way',
  'Stąd tam': 'From here',
  'Stamtąd tu': 'To here',
  'zabierają stąd': 'they take goods away',
  'przynoszą tutaj': 'they bring goods in',
  'nie ma czego': 'nothing to carry',
  'Zabierają stąd tam': 'They carry from here to there',
  'Przynoszą stamtąd tutaj': 'They carry from there to here',
  'Co mają nosić?': 'What should they carry?',
  'Sami wiedzą, co nosić': 'They know what to carry',
  'Ma tu zostać': 'Keep here',
  'Ma tam zostać': 'Keep there',
  'Zabierają dopiero to, czego jest więcej.': 'They only take what is above that.',
  'Puste: wolno zabrać wszystko.': 'Empty: they may take everything.',
  'Ilu tragarzy': 'How many porters',
  'do {n} szt./min': 'up to {n} a minute',
  '{cena} za 100 sztuk': '{cena} per 100 pieces',
  'Płacisz tylko za to, co przeniosą. Kto stoi, nic nie kosztuje.': 'You pay only for what they carry. Standing around is free.',
  'Zatrudnij {n} {n|tragarza|tragarzy|tragarzy}': 'Hire {n} {n|porter|porters}',
  Zwolnij: 'Let them go',

  // --- Bramka ---
  'Bramka taśmy': 'Conveyor gate',
  'Taśma bez drugiego końca': 'Conveyor with no other end',
  'Wydaje towar na taśmę': 'Sends goods out',
  'Jedzie do: {kto}': 'Goes to: {kto}',
  'Ta taśma nigdzie stąd nie dojeżdża': 'This conveyor leads nowhere from here',
  'Sama wie, co wydać': 'It knows what to send',
  'Przyjmuje towar z taśmy': 'Takes goods in',
  'Przyjeżdża z: {kto}': 'Comes from: {kto}',
  'Tą taśmą nic tu nie przyjeżdża': 'Nothing arrives on this conveyor',
  'Bierze, co się przyda': 'It takes what is useful',
  'Coś musi tędy iść. Żeby nie szło nic, zdejmij bramkę.': 'Something has to pass here. To stop everything, remove the gate.',
  'Zdejmij bramkę': 'Remove the gate',
  'Bez bramki taśma zostaje, ale tu już się nie zatrzyma.': 'Without the gate the conveyor stays, but it no longer stops here.',

  // --- Narzędzie Taśma ---
  'Wskaż budynek, z którego ma wyjeżdżać towar': 'Point at the building the goods should leave',
  'Wskaż budynek, do którego ma dojechać': 'Point at the building they should reach',
  'Zacznij od kopalni, fabryki, magazynu, rampy albo taśmy': 'Start at a mine, factory, warehouse, loading bay or conveyor',
  'Przy tej ścianie nie ma miejsca na taśmę': 'There is no room for a conveyor by this wall',
  'Taśma tędy nie przejdzie. Pociągnij ją z innej strony albo zrób miejsce.':
    'A conveyor won’t fit through here. Try from another side or clear the way.',
  'Doprowadź taśmę do budynku, rampy albo innej taśmy': 'Bring it to a building, a loading bay or another conveyor',
  'Jeździ sama i za darmo. Co ma wozić, ustawisz potem, klikając strzałkę przy ścianie.':
    'It runs by itself, for free. Click the arrow by the wall later to choose what it carries.',
  'Przeciągnij po jednej taśmie': 'Drag along one conveyor',

  // --- Stawianie budynku i przystanku ---
  'Do {n} pól stąd nie ma z kim wymieniać towaru. Postaw potem bliżej przystanek z rampą albo magazyn.':
    'There is nobody to trade goods with within {n} tiles. Build a stop with a loading bay or a warehouse closer later on.',
  'Blisko: {kto}. Zatrudnij potem tragarzy albo pociągnij taśmę, bo towar sam nie przejdzie.':
    'Close by: {kto}. Hire porters or lay a conveyor afterwards, because goods don’t walk.',

  // --- Panel surowców, rampa i samouczek ---
  'Towar noszą tragarze albo wozi taśma.': 'Porters or conveyors move your goods.',
  'Własne surowce w pięciu krokach': 'Your own goods in five steps',
  'W panelu kopalni naciśnij „Podłącz, co trzeba”': 'In the mine’s panel press “Connect what’s needed”',
  'Podłączone przystanki: {kto}.': 'Connected stops: {kto}.',
  'Trafi stąd do: {kto}': 'Goes from here to: {kto}',
  'Zamów do magazynu obok. Do zakładu doniosą tragarze albo dowiezie taśma.':
    'Order some to the warehouse next door. Porters or a conveyor will bring it to the works.',
  Podłącz: 'Connect',
  'Postaw najdalej {n} pól stąd przystanek z rampą albo magazyn i podłącz go.':
    'Build a stop with a loading bay or a warehouse within {n} tiles and connect it.',
  '{co}: postaw przystanek najdalej {n} pól od ściany. Towar zaniosą na niego tragarze.':
    '{co}: build a stop within {n} tiles of its wall. Porters will carry the goods there.',
  'Naciśnij „Podłącz, co trzeba”, a tragarze zaczną nosić towar na przystanek.':
    'Press “Connect what’s needed” and porters will start carrying goods to the stop.',
  '{co}: kliknij ten budynek, żeby podłączyć go do przystanku.': '{co}: click this building to connect it to the stop.'
} satisfies Dict
