import type {Dict} from '../../tlumacz.ts'

/** Magazyny, rampy i rozwożenie towaru */
export default {
  // --- Ciężarówki i rampy ---
  'Ciężarówka potrzebuje rampy przy ulicy': 'A lorry needs a loading bay by the road',
  'Na tej rampie czeka sam towar, a autobus wozi ludzi': 'Only goods wait at this loading bay, and a bus carries people',
  'Do ciężarówki niczego się nie doczepia': 'Nothing can be coupled to a lorry',
  'Tą drogą nie dojedzie się do żadnej innej rampy. Postaw drugą i będzie dokąd wozić.':
    'This road leads to no other loading bay. Build a second one and there will be somewhere to deliver.',

  'W zasięgu tej ciężarówki nie ma dwóch ramp przy ulicy.': 'This lorry cannot reach two loading bays.',

  // --- Magazyny i place ---
  'Ten magazyn więcej tego nie przyjmie': 'This warehouse will not take any more of that',
  'Skład podręczny jest pełny. Postaw magazyn.': 'You cannot keep any more on hand. Build a warehouse.',
  'Tego magazynu już nie ma': 'That warehouse is gone',
  'To nie twój magazyn': 'That warehouse is not yours',
  'Ten magazyn takiego towaru nie przyjmuje': 'This warehouse does not take that kind of goods',
  'Tu towar kupuje się przy ladzie': 'Here you buy goods at the counter',
  'Tu nie ma czego brać': 'There is nothing to take here',
  'To cudzy towar. Poproś właściciela o zgodę.': 'These goods belong to somebody else. Ask the owner for permission.',
  'Tego tu nie ma': 'There is none of that here',
  'Ten towar czeka na budowy i zakłady. Do plecaka go nie wydadzą.':
    'These goods are waiting for building sites and works. You cannot take them in your rucksack.',
  'W tym {n} z hurtowni: na budowy i do zakładów, a nie na sprzedaż.':
    'Of these, {n} from the wholesaler: for building and for works, not for sale.',
  'Z hurtowni bierze się na budowy i do zakładów. Pociąg tego nie sprzeda.':
    'Buy from the wholesaler for building and for your works. A train will not sell it on.',
  'Udało się wziąć {n} {n|sztukę|sztuki|sztuk}': 'You managed to take {n} {n|piece|pieces}',

  // --- Kurs ---
  'Tego przystanku nie ma w kursie': 'That stop is not on this route',
  'Wagony są puste': 'The wagons are empty',
  'Stań najpierw na przystanku z rampą': 'Stop at a loading bay first',
  'Na tej rampie nie ma już miejsca': 'There is no room left at this loading bay',
  'Czeka na pełny skład, najdłużej jeszcze {n} {n|minutę|minuty|minut}.':
    'Waiting until it is fully loaded, for {n} more {n|minute|minutes} at most.',
  'Czeka, aż magazyn dosypie resztę ładunku.': 'Waiting for the warehouse to load the rest.',

  // --- Czemu coś stoi ---
  '{co} ({gdzie})': '{co} ({gdzie})',
  'Brakuje: {towar}. Daje to {zaklad}, ale nigdzie jeszcze nie stoi. Możesz też zamówić dostawę do magazynu obok.':
    'Missing: {towar}. It comes from: {zaklad}, but nobody has built one yet. You can also order a delivery to a warehouse nearby.',
  'Brakuje: {towar}. Zamów dostawę do magazynu obok.': 'Missing: {towar}. Order a delivery to a warehouse nearby.',
  'Brakuje: {towar}. Kurs już tu jest, więc towar jest w drodze albo {kto} nie nadąża.':
    'Missing: {towar}. A route already serves this place, so it is either on the way or {kto} cannot keep up.',
  'Brakuje: {towar}. Najbliżej ma to {kto}, {n} {n|pole|pola|pól} stąd. Połącz oba miejsca kursem.':
    'Missing: {towar}. The nearest source is {kto}, {n} {n|tile|tiles} from here. Link the two with a route.',
  'Plac jest pełny. Pojazdy tu zaglądają, ale za rzadko: dołóż wagon albo drugi kurs.':
    'The yard is full. Vehicles do call here, but not often enough: add a wagon or a second route.',
  'Plac jest pełny, a nikt tego nie chce. Postaw obok magazyn.': 'The yard is full and nobody wants this. Build a warehouse next to it.',
  'Plac jest pełny, bo nikt tego stąd nie wozi. Najbliżej weźmie to {kto}, {n} {n|pole|pola|pól} stąd.':
    'The yard is full because nobody hauls this away. The nearest taker is {kto}, {n} {n|tile|tiles} from here.',
  'Nikt tu nie pracuje. Dowieź ludzi albo postaw w pobliżu domy.': 'Nobody works here. Bring people in or build homes nearby.',
  'Plac jest pełny, a w zasięgu {n} pól nie ma ani przystanku z rampą, ani magazynu.':
    'The yard is full, and there is no loading bay or warehouse within {n} tiles.',
  'Brakuje: {towar}. W zasięgu {n} pól nie ma ani przystanku z rampą, ani magazynu, więc nie ma jak tu dojechać.':
    'Missing: {towar}. There is no loading bay or warehouse within {n} tiles, so nothing can get here.',
  '{towar}: zakłady na tej trasie mają pełne place. Gdy zrobią miejsce, wezmą.':
    '{towar}: the works on this route have full yards. They will take it once there is room.',
  '{towar}: na tej trasie wszyscy mają na razie dość. Za parę minut znowu kupią.':
    '{towar}: everyone on this route has had enough for now. They will buy again in a few minutes.',
  '{towar}: nikt tego nie chce. Postaw magazyn przy tej trasie.': '{towar}: nobody wants this. Build a warehouse on this route.',
  '{towar}: na tej trasie nikt tego nie chce. Najbliżej weźmie to {kto}, {n} {n|pole|pola|pól} stąd.':
    '{towar}: nobody on this route wants this. The nearest taker is {kto}, {n} {n|tile|tiles} from here.',
  '{towar}: magazyn więcej nie przyjmie. Podnieś limit, dostaw drugi albo puść stąd kurs.':
    '{towar}: the warehouse will not take any more. Raise the limit, build another one or run a route from here.',
  'W zasięgu {n} pól nie ma przystanku z rampą ani zakładu, więc towar dojedzie tu tylko zamówioną dostawą.':
    'There is no loading bay or works within {n} tiles, so goods only get here when you order a delivery.',

  // --- Dostawy ---
  'Na ten towar nie ma tu już miejsca': 'There is no room left here for those goods',
  'Zmieści się tu jeszcze tylko {n} {n|sztuka|sztuki|sztuk}': 'Only {n} more {n|piece|pieces} will fit here',
  'Naraz może jechać najwyżej {n} {n|dostawa|dostawy|dostaw}': 'At most {n} {n|delivery|deliveries} can be on the road at once',
  'Ten towar już tu jest': 'Those goods are already here',
  'Tyle tam nie leży': 'There is not that much there',
  'Ta dostawa kosztuje teraz {ile:zl}': 'This delivery now costs {ile:zl}',
  'Dostawa dojechała: {towar}, {n} szt.': 'Delivery arrived: {towar}, {n} pcs',
  'Dostawa nie zmieściła się w magazynie. {gdzie}': 'The delivery did not fit in the warehouse. {gdzie}',
  'Dostawa nie zastała magazynu. {gdzie}': 'The delivery found no warehouse. {gdzie}',

  // --- Towar, który stracił miejsce ---
  'Towar z rozbiórki': 'Goods from the demolished building',
  '{co}: na {n} szt. nie ma już miejsca, więc kupił je skup za {kwota:zl}.':
    '{co}: there was no room for {n} pcs, so the scrap dealer bought them for {kwota:zl}.',
  '{co}, {n} szt.: czeka w magazynie.': '{co}, {n} pcs: waiting in your warehouse.',
  '{co}, {n} szt.: czeka w składzie podręcznym.': '{co}, {n} pcs: kept on hand for you.',
  'To, co nie mieściło się w składzie podręcznym, leży teraz w twoim magazynie.':
    'Whatever did not fit on hand now lies in your warehouse.',

  // --- Nowości ---
  'Towar sam przechodzi z ręki do ręki': 'Goods pass from hand to hand',
  'Kopalnia, magazyn, huta i przystanki stojące do 7 pól od siebie wymieniają się towarem same. Wystarczy postawić je obok.':
    'A mine, a warehouse, a steelworks and stops within 7 tiles swap goods by themselves. Just build them close together.',
  'Pociąg wie, co i dokąd wieźć': 'Trains know what to haul and where',
  'Ładuje to, na co ktoś czeka na trasie, choćby z przesiadką na statek. Przy hucie dostajesz zapłatę za całą drogę towaru.':
    'They load what somebody on the route is waiting for, even with a change onto a ship. The last leg pays for the whole journey.',
  'Huta mówi, czemu stoi': 'The steelworks tells you what is wrong',
  'Zakład, magazyn i pociąg piszą jednym zdaniem, czego im brakuje, i podają, kto ma to najbliżej.':
    'Works, warehouses and trains say in one sentence what they lack and who has it nearest.',
  'Towar prosto z placu': 'Goods straight from the yard',
  'Z własnej kopalni i magazynu weźmiesz towar do plecaka, wózka albo bagażnika. U znajomego też, jeśli dał ci zgodę.':
    'Take goods from your mine or warehouse in a rucksack, a trolley or a car boot. From a friend too, if they gave you permission.',
  'Ruda wreszcie dojeżdża do huty': 'Ore finally reaches the steelworks',
  'Zwożenie do składu potrafiło zabrać rudę, na którą czekała huta. Teraz zakład zawsze dostaje pierwszy.':
    'Collecting goods in your depot could grab the ore a steelworks was waiting for. Now the works always come first.',
  'Stary skład niczego nie gubi': 'Your old depot loses nothing',
  'Pod ręką mieści się 200 sztuk każdego towaru. Co leży ponad to, przeniesie się samo do twojego pierwszego magazynu.':
    'You keep 200 pieces of each kind on hand. Anything above that moves to your first warehouse by itself.',
  'Ciężarówka nie mogła przejechać, więc szofer przepchnął twoje auto na bok.':
    'The lorry could not get through, so its driver pushed your car out of the way.',
  'Stłuczka z ciężarówką. Wina ustalona po gabarytach.': 'You bumped into a lorry. Blame was settled by size.',
  'Towar jedzie': 'Freight on the move',
  'Magazyny, ciężarówki i pociągi towarowe, budowy na oczach i tory, które robią to, co chcesz.':
    'Warehouses, lorries and freight trains, building sites you can watch, and track that does what you want.',
  'Stocznia bierze stal z magazynu': 'Shipyards draw on your warehouses',
  'Materiały na statek nie muszą już leżeć pod ręką. Stocznia sama weźmie resztę z twoich magazynów.':
    'Ship materials no longer have to be on hand. The shipyard takes the rest from your warehouses.'
} satisfies Dict
