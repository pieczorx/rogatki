import type {Dict} from '../../tlumacz.ts'

/** Tragarze i taśmy: nowości wersji 0.11.9, zasady z shared/tasmy.ts i to, co mówi serwer */
export default {
  // --- Nowości ---
  'Towar w dobrych rękach': 'Goods in good hands',
  'Towar między zakładami, magazynami i rampami noszą teraz tragarze albo wozi taśma. Widać każdą sztukę.':
    'Goods now move between works, warehouses and loading bays with porters or on conveyors, and you can see every piece.',
  'Towar noszą tragarze': 'Porters carry your goods',
  'Zatrudnij ich w panelu kopalni, fabryki, magazynu, targu albo rampy, do 20 na trasę. Płacisz tylko za to, co przeniosą.':
    'Hire them in the panel of a mine, factory, warehouse, market or loading bay, up to 20 a route. You pay only for what they carry.',
  'Taśma wozi towar za darmo': 'Conveyors move goods for free',
  'Przeciągnij ją od ściany do ściany, najdalej na 60 pól. Bramki postawią się same, a pod ulicą przejdzie przepustem.':
    'Drag one from wall to wall, up to 60 tiles. The gates build themselves, and a culvert takes it under any street.',
  'Jeden przycisk podłącza wszystko': 'One button connects everything',
  '„Transport” mówi, co tu wchodzi i wychodzi. „Podłącz, co trzeba” sam zatrudni tragarzy na brakujących trasach.':
    '“Transport” shows what comes in and goes out. “Connect what’s needed” hires porters wherever a route is missing.',
  'Stare połączenia mają już tragarzy': 'Your old links already have porters',
  'Gdzie towar dotąd sam przechodził z miejsca na miejsce, ktoś go teraz nosi. Ruchliwą trasę możesz zamienić na taśmę.':
    'Where goods used to move by themselves, somebody now carries them. You can swap a busy route for a conveyor.',

  // --- Gdzie wolno położyć taśmę ---
  'Tędy biegnie taśma. Najpierw ją zdejmij.': 'A conveyor runs here. Take it away first.',
  'Po moście taśma nie przejdzie': 'A conveyor can’t cross a bridge',
  'Taśma nie pływa. Poprowadź ją lądem.': 'Conveyors don’t float. Keep it on dry land.',
  'Dla taśmy jest tu za stromo': 'Too steep here for a conveyor',
  'Pod wiaduktem i na rampie taśma się nie zmieści': 'A conveyor won’t fit under a viaduct or on its ramp',
  'To cudza taśma': 'That conveyor belongs to someone else',
  'To cudzy tor': 'That track belongs to someone else',
  'Wskaż, skąd i dokąd ma jechać taśma': 'Show where the conveyor should start and end',
  'Taśma sięga najdalej na {n} {n|pole|pola|pól}. Dalej wożą pociągi.':
    'A conveyor reaches {n} {n|tile|tiles} at most. Beyond that, use a train.',
  'Taśma musi prowadzić do innego budynku': 'A conveyor has to lead to a different building',
  'Taśma skręca tylko pod kątem prostym': 'A conveyor only makes right-angle turns',
  'Oba końce muszą dotykać budynku, rampy albo taśmy, która już leży':
    'Both ends have to touch a building, a loading bay or a conveyor that is already there',
  'Koniec taśmy musi dotykać ściany': 'The end of a conveyor has to touch a wall',
  'Przepust ma najwyżej {n} {n|pole|pola|pól}. Wyjdź z taśmą na wierzch między ulicami.':
    'A culvert is {n} {n|tile|tiles} long at most. Bring the conveyor up between the streets.',
  'Pod ulicą i torem taśma biegnie tylko prosto': 'Under streets and tracks a conveyor only runs straight',
  'Ta taśma już tu leży': 'That conveyor is already there',

  // --- Zatrudnianie i bramki ---
  'Tego budynku już nie ma albo jeszcze nie działa': 'That building is gone or isn’t working yet',
  'Zły wybór towarów': 'Bad choice of goods',
  'Wybierz choć jeden towar': 'Choose at least one kind of goods',
  'Tych towarów nie da się tu nosić': 'Those goods can’t be carried here',
  'Tych tragarzy już tu nie ma': 'Those porters are gone',
  'To cudzy tragarze': 'Those porters work for someone else',
  'Wybierz dwa różne miejsca': 'Choose two different places',
  'Tragarze chodzą najdalej {n} {n|pole|pola|pól}. Dalej wozi taśma albo pociąg.':
    'Porters walk {n} {n|tile|tiles} at most. Beyond that, use a conveyor or a train.',
  'To cudze miejsce. Poproś właściciela o zgodę.': 'This place belongs to somebody else. Ask the owner for permission.',
  'W tę stronę nie ma czego nosić': 'There is nothing to carry in that direction',
  'Ktoś nosi już ten towar w drugą stronę': 'Somebody already carries those goods the other way',
  'Taka trasa już tu jest. Zmień na niej liczbę tragarzy.': 'That route is already here. Change the number of porters on it instead.',
  'Masz już {n} {n|trasę|trasy|tras} tragarzy. Na więcej trzeba {poziom}. poziomu.':
    'You already have {n} porter {n|route|routes}. More from level {poziom}.',
  'Masz już {n} {n|pole|pola|pól} taśm. Na więcej trzeba {poziom}. poziomu.':
    'You already have {n} {n|tile|tiles} of conveyor. More from level {poziom}.',
  'Masz już {n} {n|bramkę|bramki|bramek} na taśmach. Na więcej trzeba {poziom}. poziomu.':
    'You already have {n} conveyor {n|gate|gates}. More from level {poziom}.',
  'Jedna taśma ma najwyżej {n} {n|bramkę|bramki|bramek}. Połóż obok drugą.':
    'One conveyor can have {n} {n|gate|gates} at most. Lay another one next to it.',
  'Nie tak szybko. Spróbuj za chwilę.': 'Not so fast. Try again in a moment.',
  'Tragarze szukają jeszcze drogi.': 'The porters are still looking for a way.',
  'W pobliżu nie ma już czego podłączyć': 'There is nothing left to connect nearby',
  'Tu nie ma taśmy': 'There is no conveyor here',
  'Tu nie ma bramki': 'There is no gate here',
  'Bramka musi być w ścianie budynku albo rampy': 'A gate has to be in the wall of a building or a loading bay',
  'Bramka musi coś wydawać albo przyjmować': 'A gate has to let something out or in',
  'Zła bramka': 'Bad gate',

  // --- Czemu nic nie idzie ---
  'Tragarze poszli do domu, bo ich szefa dawno tu nie było.': 'The porters went home, because their boss hasn’t been here for a long time.',
  'Nie ma za co zapłacić tragarzom, więc czekają.': 'There is no money to pay the porters, so they are waiting.',
  'Nie ma tędy przejścia. Zostaw między budynkami chodnik albo kawałek trawy.':
    'There is no way through. Leave some pavement or a bit of grass between the buildings.',
  'Wybranych towarów nie da się tu nosić. Zmień wybór.': 'The goods you chose can’t be carried here. Change your choice.',
  'Przystanek {stacja} nie przyjmuje tego towaru.': 'The {stacja} stop doesn’t accept these goods.',
  'Czeka na towar.': 'Waiting for goods.',
  'Reszta ma zostać w środku, więc nic nie wychodzi.': 'The rest is meant to stay inside, so nothing leaves.',
  'Odbiorca ma na razie dość.': 'The receiver has enough for now.',
  'Na drugim końcu taśmy nie ma bramki, która wyda albo przyjmie towar.':
    'The other end of the conveyor has no gate to let goods out or in.',
  'Czeka, aż zrobi się miejsce na rampie.': 'Waiting for room at the loading bay.',
  'Czeka, aż przyniosą resztę ładunku.': 'Waiting for the rest of the load to be brought over.',

  // --- Czemu zakład albo magazyn stoi ---
  '{towar}: {powod}': '{towar}: {powod}',
  'Plac jest pełny. {powod}': 'The yard is full. {powod}',
  'Brakuje: {towar}. {powod}': 'Missing: {towar}. {powod}',
  'Brakuje: {towar}. Daje to {zaklad}, ale nigdzie jeszcze nie stoi. Możesz też zamówić dostawę do magazynu, z którego tu noszą.':
    'Missing: {towar}. It comes from: {zaklad}, but nobody has built one yet. Or order some to a warehouse that supplies this place.',
  'Brakuje: {towar}. Zamów dostawę do magazynu, z którego tu noszą.':
    'Missing: {towar}. Order a delivery to a warehouse that supplies this place.',
  'Brakuje: {towar}. Przynoszą to stąd: {kto}, ale na razie za mało.':
    'Missing: {towar}. It is brought from: {kto}, but not enough of it yet.',
  'Brakuje: {towar}. Nikt tego tu nie przynosi: zatrudnij tragarzy albo podłącz taśmę.':
    'Missing: {towar}. Nobody brings it here: hire porters or connect a conveyor.',
  'Brakuje: {towar}. Do {n} pól stąd nie ma ani przystanku z rampą, ani magazynu, więc nie ma skąd tego przynieść.':
    'Missing: {towar}. There is no loading bay or warehouse within {n} tiles, so there is nowhere to bring it from.',
  'Plac jest pełny, bo tragarze nie nadążają. Zatrudnij ich więcej albo podłącz taśmę.':
    'The yard is full because the porters can’t keep up. Hire more of them or connect a conveyor.',
  'Plac jest pełny, a nikt stąd niczego nie zabiera. Zatrudnij tragarzy albo podłącz taśmę.':
    'The yard is full and nobody takes anything away. Hire porters or connect a conveyor.',
  'Plac jest pełny, a do {n} pól stąd nie ma ani przystanku z rampą, ani magazynu.':
    'The yard is full, and there is no loading bay or warehouse within {n} tiles.',
  'Nikt tu niczego nie przynosi ani stąd nie zabiera. Zatrudnij tragarzy albo podłącz taśmę.':
    'Nobody brings anything here or takes anything away. Hire porters or connect a conveyor.',
  'Do {n} pól stąd nie ma przystanku z rampą ani zakładu, więc nie ma z kim wymieniać towaru.':
    'There is no loading bay or works within {n} tiles, so there is nobody to exchange goods with.',
  'Hurtownia wozi tylko to, co zużyje zakład połączony z tym magazynem. Buduje się ze swoich towarów.':
    'The wholesaler only brings what a works connected to this warehouse will use up. You build with your own goods.',

  // --- Stare światy ---
  'Towar nie przechodzi już sam. Noszą go twoi tragarze: {n} {n|trasa|trasy|tras}. Zmienisz je w panelu budynku, w części Transport.':
    'Goods no longer move by themselves. Your porters carry them: {n} {n|route|routes}. Change them in a building’s panel, under Transport.'
} satisfies Dict
