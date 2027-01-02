import type {Dict} from '../../tlumacz.ts'

/** Opłaty za tory i bramki na autostradzie */
export default {
  // --- Bramki ---
  Bramki: 'Toll gates',
  'Przerwa techniczna tylko w długie weekendy.': 'Closed for maintenance on bank holidays only.',
  'Wskaż prosty kawałek swojej autostrady albo ekspresówki': 'Point at a straight stretch of your own motorway or expressway',
  'Bramki stoją na autostradzie albo na ekspresówce': 'Toll gates go on a motorway or an expressway',
  'Tu droga skręca albo się krzyżuje. Bramki chcą {n} pól prostej.':
    'The road bends or crosses another here. Toll gates need {n} straight tiles.',
  'Bramki stawia ten, do kogo należy droga': 'Only the owner of the road can put toll gates on it',
  'Bramki stoją na lądzie, nie na moście ani w tunelu': 'Toll gates stand on dry land, not on a bridge or in a tunnel',
  'Tędy biegną tory, a pociąg za bramki nie zapłaci': 'There are tracks here, and trains do not pay road tolls',
  'Za blisko następnych bramek. Między jednymi a drugimi ma być {n} pól.':
    'Too close to the next toll gates. Leave {n} tiles between them.',
  'To nie twoje bramki': 'These toll gates are not yours',
  'Cenę ustawisz zaraz po budowie. Ty i znajomi jedziecie za darmo.':
    'You set the price right after building. You and your friends drive free.',
  '{co} · {cena:zl}': '{co} · {cena:zl}',
  'Tych bramek już tu nie ma': 'These toll gates are gone',
  'Cenę ustala właściciel bramek': 'The price is up to the owner of the gates',
  'Przejazd może kosztować od zera do {ile:zl}': 'A toll can be anything from zero to {ile:zl}',
  'Cenę można zmienić raz na kilka minut. Następny raz za {n} min.': 'The price can only change every few minutes. Next time in {n} min.',
  'Cena właśnie się zmieniła: {ile:zl}': 'The price has just changed: {ile:zl}',
  'Pierwsze auto na twoich bramkach: +{ile:zl}': 'The first car through your toll gates: +{ile:zl}',
  'Szlaban czeka na twoją zgodę: {ile:zl}. Możesz też zawrócić.': 'The barrier is waiting for your OK: {ile:zl}. You can also turn back.',

  // --- Przy szlabanie ---
  'Zapłać {cena:zl} i jedź': 'Pay {cena:zl} and go',
  'Zapłać albo zawróć': 'Pay or turn back',
  'Podrożało, było {ile}': 'Price up, it was {ile}',
  'Bramki za {n} m': 'Toll in {n} m',
  '{n} ZŁ': '{n} ZŁ',
  GRATIS: 'FREE',
  'Twoje bramki': 'Your toll gates',
  'Szlaban otworzy się sam': 'The barrier will open by itself',
  'Bilet jeszcze ważny': 'Ticket still valid',
  'Na dziś już zapłacone': 'Paid up for today',
  'Brak pieniędzy? Kasa machnie ręką': 'No money? They will wave you through',
  'Zapłaci się samo': 'Paid automatically',
  'Jedź, jedź. Szef nie patrzy.': 'Go on, go on. The boss is not looking.',
  'Bez drobnych? Zdarza się każdemu.': 'No change? Happens to everyone.',
  'Dziś na koszt firmy!': 'This one is on the house!',
  'Szerokiej drogi! Jakoś to zaksięguję.': 'Safe trip! I will fudge the books somehow.',
  'Znajomi szefa? Zapraszam!': 'Friends of the boss? Right this way!',
  'Na dziś już dość. Dalej gratis.': 'That is enough for today. The rest is free.',

  // --- Panel bramek ---
  'Tę tablicę widzą kierowcy': 'This is the sign drivers see',
  'Już ich tu nie ma': 'They are gone',
  'Przejazd za darmo': 'Free to pass',
  Taniej: 'Cheaper',
  Drożej: 'Dearer',
  'Cena przejazdu': 'Toll',
  'Znajomi jadą za darmo': 'Friends drive free',
  'Kto już tędy jeździ, najpierw zobaczy nową cenę i sam się na nią zgodzi.':
    'Regulars will see the new price first and decide if they accept it.',
  'Następna zmiana za {n} min': 'Next change in {n} min',
  'Powieś tę cenę': 'Put up this price',
  Dziś: 'Today',
  'Od otwarcia': 'Since opening',
  Aut: 'Cars',
  '+ {n} gratis': '+ {n} free',
  'Dla znajomych za darmo': 'Free for friends',
  'Twój bilet jest jeszcze ważny': 'Your ticket is still valid',
  'Na dziś już zapłacone, dalej gratis': 'Paid up for today, the rest is free',
  'Bez pieniędzy? Kasa machnie ręką i puści': 'No money? They will wave you through',
  'Zgoda na {ile} już jest, szlaban otworzy się sam': 'You agreed to {ile}, so the barrier opens by itself',
  'Mogę płacić {ile} za przejazd': 'I am happy to pay {ile} each time',
  'Powrót w ciągu 5 minut na tym samym bilecie': 'Come back within 5 minutes on the same ticket',
  'Najwyżej {ile} na dobę gry': 'At most {ile} per in-game day',
  'Gdy podrożeje, szlaban zapyta jeszcze raz': 'If the price goes up, the barrier asks again',

  // --- Nawigacja ---
  'Bramki po drodze': 'Toll on the way',
  'Bramki po drodze: {ile}': 'Tolls on the way: {ile}',
  'Bez nich dużo dalej albo wcale': 'Much longer without them, or no way at all',
  'Tylko własne pojazdy i drogi bez bramek': 'Only your own vehicles and roads without tolls',

  // --- Stawka za tory ---
  'zwykła cena': 'standard price',
  '{n} razy zwykła cena': '{n} times the standard price',
  '0 zł': '0 zł',
  'za {n} pól pociągiem jak EN57': 'for {n} tiles in a train like the EN57',
  'Ile biorę za jazdę po moich torach': 'What I charge for using my tracks',
  'Znajomi ze zgodą jadą za darmo': 'Friends with permission ride free',
  'Kto już tu jeździ, zapłaci więcej dopiero za 24 godziny i od razu się o tym dowie.':
    'Trains already running here pay more only after 24 hours, and their owners are told at once.',
  'Ustaw cenę': 'Set the price',
  'Opłata za tory może być najwyżej {n} razy wyższa od zwykłej': 'The track fee can be at most {n} times the standard one',
  'Właśnie zmieniła się cena za cudze tory na tej trasie. Spójrz na nową i zapisz kurs jeszcze raz.':
    'The fee for other people’s tracks on this route has just changed. Check the new one and save the route again.',
  'Drożeją tory, właściciel: {kto}. {pociag}: za kurs {bylo:zl}, a za dobę {bedzie:zl}. Dotyczy też {n} {n|innego|innych|innych}.':
    'Track fees are going up, owner: {kto}. {pociag}: {bylo:zl} a run now, {bedzie:zl} in 24 hours. {n} {n|other train is|other trains are} affected too.',
  'Drożeją tory, właściciel: {kto}. {pociag}: za kurs {bylo:zl}, a za dobę {bedzie:zl}.':
    'Track fees are going up, owner: {kto}. {pociag}: {bylo:zl} a run now, {bedzie:zl} in 24 hours.',
  'Drożeją tory, właściciel: {kto}. {pociag}: za {pol} pól {bylo:zl}, a za dobę {bedzie:zl}.':
    'Track fees are going up, owner: {kto}. {pociag}: {bylo:zl} for {pol} tiles now, {bedzie:zl} in 24 hours.',

  // --- Kurs i finanse ---
  'Opłaty za cudze tory': 'Fees for other people’s tracks',
  'Cudze tory po drodze': 'Other people’s tracks',
  'najwyżej {ile} na godzinę': 'at most {ile} an hour',
  'za kurs': 'per run',
  'z kompletu zostaje {ile}': '{ile} left from a full train',
  'tory zjedzą cały komplet': 'the tracks eat up a full train',
  'za {n} h': 'in {n} h',
  'za tory {cena}': 'tracks {cena}',
  'Opłaty między graczami': 'Fees between players',
  'od wersji 0.14': 'since version 0.14',
  'Twoje bramki na autostradzie': 'Your motorway toll gates',
  'Bramki na autostradzie': 'Motorway tolls',

  // --- Co nowego ---
  'Bramki na twojej autostradzie': 'Toll gates on your motorway',
  'Postaw je na prostej i ustal cenę do 30 zł. Kto jedzie pierwszy raz, zobaczy ją na tablicy i sam zdecyduje.':
    'Put them on a straight stretch and charge up to 30 zł. First-time drivers see the price on the sign and decide for themselves.',
  'Ustal cenę za swoje tory': 'Set a price for your tracks',
  'Od zera do trzech razy zwykłej ceny. Kto już u ciebie jeździ, o podwyżce dowie się dobę wcześniej.':
    'From nothing to three times the standard fee. Trains already running on your tracks get a day’s notice of a rise.',
  'Kurs mówi, ile wezmą cudze tory': 'Routes show other people’s track fees',
  'Zanim zatrudnisz maszynistę, widzisz komu i ile zapłacisz. Te opłaty są też osobno w zarobkach.':
    'Before you hire a driver, you see who gets paid and how much. Earnings list these fees separately too.'
} satisfies Dict
