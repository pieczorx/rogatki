import type {Dict} from '../tlumacz.ts'

/** Teksty wersji 0.10: prawdziwe ładowanie elektryków, opłata za postój, kolejki i zielone tablice */
export default {
  'Prawdziwe ładowanie': 'Real charging',
  'Elektryki ładują się tyle co w prawdziwym świecie, więc podłącz auto, zajmij się czymś innym i wróć do niego później.':
    'Electric cars take as long to charge as real ones do, so plug in, go and do something else, and come back later.',
  'Elektryk ładuje się sam': 'Charging carries on without you',
  'Podłącz auto, wysiądź i wróć później. Od kwadransów po godziny, a prąd płynie nawet wtedy, gdy wyjdziesz z gry.':
    'Plug in, get out, come back later. It takes minutes or hours, and carries on even after you leave the game.',
  'Opłata za zajmowanie ładowarki': 'A fee for hogging the charger',
  'Po naładowaniu masz chwilę za darmo, a potem płacisz za każdą minutę. Cenę widać przed podłączeniem auta.':
    'Once charged, you get a while for free, then pay by the minute. You see the price before you plug in.',
  'Gminne ładowarki i kolejki': 'Council chargers and queues',
  'Stoją w wielu miejscowościach. Gdy ktoś akurat się ładuje, stań w kolejce, a nikt się przed ciebie nie wepchnie.':
    'You will find them in many towns. If one is taken, join the queue and nobody will cut in front of you.',
  'Zielone tablice': 'Green number plates',
  'Auta na prąd i na wodór mają zielone tablice, także te, które mijasz na drodze.':
    'Electric and hydrogen cars have green plates, including the ones you pass on the road.',

  // --- Czas ---
  '{h} h': '{h} h',
  '{h} h {m} min': '{h} h {m} min',

  // --- Przyciski ---
  'Stań w kolejce': 'Join the queue',
  'Wyjdź z kolejki': 'Leave the queue',

  // --- Kartka przy aucie i panele ---
  'do pełna {czas}': 'full in {czas}',
  'Do pełna {czas}': 'Full in {czas}',
  'Bateria {n}%': 'Battery {n}%',
  Naładowane: 'Charged',
  'Własna ładowarka: stoisz za darmo': 'Your own charger: no parking fee',
  'Potem {gratis} za darmo, dalej {stawka:zl} za minutę': 'Then {gratis} free, after that {stawka:zl} a minute',
  'Potem {gratis} za darmo, dalej {stawka:zl} za minutę, najwyżej {limit:zl}':
    'Then {gratis} free, after that {stawka:zl} a minute, {limit:zl} at most',
  'Stanęło, bo zabrakło pieniędzy': 'Stopped: you ran out of money',
  'Za darmo jeszcze {czas}, potem {stawka:zl} za minutę': 'Free for another {czas}, then {stawka:zl} a minute',
  'Postój: {stawka:zl} za minutę': 'Parking fee: {stawka:zl} a minute',
  'Na razie {ile:zl}, najwyżej {limit:zl}': '{ile:zl} so far, {limit:zl} at most',
  'Twoja kolej!': 'Your turn!',
  'Podjedź w ciągu {czas}': 'Drive up within {czas}',
  'Teraz podjeżdża ktoś z kolejki': 'Someone from the queue is driving up',
  'Będzie pełne za {czas}: {auto}': 'Will be full in {czas}: {auto}',
  'Stoi tu już naładowane auto: {kto}': 'A fully charged car is in the way: {kto}',
  'Zwolni się za {czas}': 'Free in {czas}',
  'Miejsce w kolejce: {n}': 'Place in the queue: {n}',
  'Ładowarka zajęta': 'Charger taken',
  'Ładuje się, do pełna {czas}': 'Charging, full in {czas}',
  'Postój {stawka:zl} za minutę, już {ile:zl}': 'Parking fee {stawka:zl} a minute, {ile:zl} so far',
  'Ładowanie stanęło, bo zabrakło pieniędzy': 'Charging stopped: you ran out of money',
  'Naładowane, za darmo jeszcze {czas}': 'Charged, free for another {czas}',

  // --- Odmowy ---
  'Kabel odłączy tylko właściciel auta': 'Only the owner can unplug this car',
  'Ładować może tylko właściciel auta': 'Only the owner can charge this car',
  'To auto na próbę. Prądem martwi się sprzedawca.': 'It is a test drive. Charging is the dealer’s problem.',
  'Kabel nie sięga, podjedź bliżej': 'The cable won’t reach, drive closer',
  'Bateria pełna. Więcej się nie zmieści.': 'The battery is full. No more will fit.',
  'Zajęte. Zwolni się najpóźniej za {czas}.': 'Taken. It will be free in {czas} at the latest.',
  Zajęte: 'Taken',
  'Teraz kolej na kogoś innego: {kto}': 'It is someone else’s turn: {kto}',
  'To auto już się ładuje': 'This car is already charging',
  'Auto stoi za daleko od ładowarki': 'The car is too far from the charger',
  'Wolne. Podjedź i podłącz.': 'It is free. Drive up and plug in.',

  // --- Wiadomości ---
  '{auto} się ładuje. Do pełna {czas}. Możesz wysiąść i wrócić później.':
    '{auto} is charging. Full in {czas}. You can get out and come back later.',
  'Odłączone przy {procent}%. Prąd {prad:zl}, postój {postoj:zl}.': 'Unplugged at {procent}%. Power {prad:zl}, parking fee {postoj:zl}.',
  'Odłączone przy {procent}%. Prąd {prad:zl}.': 'Unplugged at {procent}%. Power {prad:zl}.',
  'Ktoś zburzył ładowarkę. {auto} ma {procent}% baterii.': 'Someone knocked the charger down. {auto} is at {procent}%.',
  'Ładowarka zniknęła, a kolejka razem z nią': 'The charger is gone, and so is the queue',
  'Karta odrzucona, więc ładowanie stanęło na {procent}%: {auto}': 'Card declined, so charging stopped at {procent}%: {auto}',
  'Naładowane do pełna: {auto}': 'Fully charged: {auto}',
  'Naładowane do pełna: {auto}. Potem postój kosztuje {stawka:zl} za minutę, najwyżej {limit:zl}.':
    'Fully charged: {auto}. Later on, staying costs {stawka:zl} a minute, {limit:zl} at most.',
  '{auto} stoi pod ładowarką. Za {czas} zacznie się opłata: {stawka:zl} za minutę.':
    '{auto} is still at the charger. The fee starts in {czas}: {stawka:zl} a minute.',
  '{auto} zajmuje ładowarkę. Od teraz płacisz {stawka:zl} za minutę, najwyżej {limit:zl}.':
    '{auto} is hogging the charger. You now pay {stawka:zl} a minute, {limit:zl} at most.',
  'Laweta zdjęła auto z ładowarki i stoi ono obok, przy ulicy: {auto}. Za postój: {postoj:zl}.':
    'A tow truck moved your car off the charger, and it is parked nearby: {auto}. Parking fee: {postoj:zl}.',
  'Auto odjechało od ładowarki, więc wypadasz z kolejki': 'The car has left the charger, so you lose your place in the queue',
  'Twoja kolej minęła. Ładowarka nie mogła dłużej czekać.': 'You missed your turn. The charger couldn’t wait any longer.',
  'Twoja kolej przy ładowarce. Podjedź w ciągu {czas}.': 'It is your turn to charge. Drive up within {czas}.',
  'Kabel się wypiął, bo auto stoi za daleko: {auto}, {procent}%': 'The cable came out because the car is too far away: {auto}, {procent}%',
  'Ładowarka jest po przebudowie, więc podłącz auto od nowa: {auto}, {procent}%':
    'The charger has been rebuilt, so plug the car in again: {auto}, {procent}%'
} satisfies Dict
