/** Układanie kursów, powody postoju, zamówienia i laweta: panele pojazdu i odpowiedzi serwera */
export default {
  // --- Kurs ---
  'Tam i z powrotem': 'There and back',
  'Z ostatniego przystanku wraca po tych samych.': 'Turns round at the last stop and calls at all of them again.',
  'W kółko': 'Round and round',
  'Z ostatniego przystanku wraca prosto na pierwszy.': 'Goes straight from the last stop to the first.',
  'To już najlepsza linia, jaką stąd widać.': 'Already the best line you can see from here.',
  'Stukaj w przystanki na mapie albo niech gra ułoży kurs sama.': 'Tap stops on the map, or let the game plan the route.',
  'Gdy przedłużysz linię, nowe przystanki dopiszą się same.': 'Extend the line and new stops join the route by themselves.',
  'Zatrudnij i w drogę': 'Hire and go',
  'Ułóż sam': 'Plan it for me',
  'Jak jeździ': 'How it runs',
  'Połóż tutaj': 'Drop it here',
  'Przestaw: {nazwa}': 'Move: {nazwa}',
  'Sprawdzamy drogę…': 'Checking the way…',
  'Więcej przystanków się nie zmieści. Nikt by tylu nie spamiętał.': 'No room for more stops. Nobody could remember them all.',
  'Kurs ma już wszystko, dokąd stąd dojedzie.': 'The route already has every stop it can reach from here.',
  'Mapa kursu i przystanków, do których dojedzie ten pojazd': 'Map of the route and the stops this vehicle can reach',
  'Szukamy najlepszej linii…': 'Looking for the best line…',
  'Pokaż cały kurs': 'Show the whole route',
  'Mniejsza mapa': 'Smaller map',
  'Większa mapa': 'Bigger map',
  'W kółko przez {n} {n|przystanek|przystanki|przystanków}, {pol} {pol|pole|pola|pól} na okrążenie. To najlepsza z {linii} możliwych linii.':
    'Round and round through {n} {n|stop|stops}, {pol} {pol|tile|tiles} a lap. The best of {linii} possible lines.',
  'W kółko przez {n} {n|przystanek|przystanki|przystanków}, {pol} {pol|pole|pola|pól} na okrążenie.':
    'Round and round through {n} {n|stop|stops}, {pol} {pol|tile|tiles} a lap.',
  'Tam i z powrotem całą linią: {skad} – {dokad}, {pol} {pol|pole|pola|pól}.':
    'There and back along the whole line: {skad} – {dokad}, {pol} {pol|tile|tiles}.',
  '{skad} – {dokad}, tam i z powrotem. Drugą gałąź obsługuje już {pociag}.':
    '{skad} – {dokad}, there and back. {pociag} already looks after the other branch.',
  '{skad} – {dokad}, tam i z powrotem. To najlepsza z {linii} możliwych linii.':
    '{skad} – {dokad}, there and back. The best of {linii} possible lines.',
  '{pociag} sam dopisuje do kursu {n} {n|przystanek|przystanki|przystanków}.': '{pociag} adds {n} {n|stop|stops} to its own route.',
  '{pociag} sam dopisuje do kursu przystanek {stacja}.': '{pociag} adds {stacja} to its own route.',
  'W zasięgu tego pojazdu nie ma dwóch przystanków.': 'There are not two stops this vehicle can reach.',
  'Kurs potrzebuje od {a} do {b} przystanków': 'A route needs between {a} and {b} stops',

  // --- Ten sam kurs dla wielu ---
  'Kurs od: {pociag}. Zostało zatwierdzić.': 'Route from {pociag}. Just confirm it.',
  '{n} {n|pojazd dostał|pojazdy dostały|pojazdów dostało} ten kurs i już {n|jedzie|jadą|jedzie}.':
    '{n} {n|vehicle has|vehicles have} this route and {n|is|are} already moving.',
  'Weź kurs od innego': 'Copy a route from another',
  'Daj ten kurs innym': 'Give this route to others',
  'Wybierz pojazdy': 'Pick vehicles',
  'Wszystkie z tej sieci': 'All on this network',
  'bez maszynisty': 'no driver',
  'Daj kurs za {cena}': 'Give the route for {cena}',
  'Daj kurs': 'Give the route',
  'Do tych bez maszynisty przyjdzie nowy, po {cena} za osobę.': 'Those without a driver get a new one, {cena} each.',
  'Ten pojazd nie ma jeszcze kursu': 'This vehicle has no route yet',

  // --- Lista pojazdów ---
  'Bez maszynisty': 'No driver',
  '{kto}: w kółko przez {n} {n|przystanek|przystanki|przystanków}': '{kto}: round and round through {n} {n|stop|stops}',
  '{n} {n|rzecz czeka|rzeczy czekają|rzeczy czeka} na najbliższy przystanek.': '{n} {n|item is|items are} waiting for the next stop.',

  // --- Dlaczego stoi ---
  'Postaw mijankę': 'Build a passing loop',
  'Powieś drut': 'Hang some wire',
  'Dołóż tory': 'Lay some track',
  'Pokaż miejsce': 'Show me where',
  'Drut od poziomu {n}': 'Wire from level {n}',
  'Odeślij go': 'Send it away',
  'Ustępuje: czeka na mijance, aż przejedzie {drugi}.': 'Giving way: waiting in the loop for {drugi} to pass.',
  'Ustępuje: cofa się, żeby przepuścić {drugi}.': 'Giving way: backing up to let {drugi} through.',
  'Czeka, aż dźwig pozbiera z torów {drugi}.': 'Waiting for the crane to pick {drugi} up off the track.',
  'Stoi nos w nos z pojazdem {drugi} i nie ma go gdzie ominąć. Pomoże mijanka.':
    'Nose to nose with {drugi} and nowhere to pass. A passing loop would help.',
  'Tor zajmuje pojazd {drugi}, który tu zaparkował. Należy do: {kto}.': '{drugi} is parked on the track. It belongs to {kto}.',
  'Tor zajmuje {drugi}, bo stoi tu bez maszynisty.': '{drugi} is blocking the track, because it has no driver.',
  'Czeka, aż {drugi} z przodu odjedzie kawałek dalej.': 'Waiting for {drugi} in front to move along.',
  'Czeka, aż {drugi} zjedzie z jednego toru.': 'Waiting for {drugi} to clear the single track.',
  'W kursie zostało za mało przystanków. Ułóż go jeszcze raz.': 'Too few stops are left on the route. Plan it again.',
  'Właściciela dawno nie było, więc maszynista czeka na niego na bocznicy.':
    'The owner has been away for a while, so the driver is waiting in the siding.',
  'Czeka na zielone światło.': 'Waiting for a green light.',
  'Ktoś stoi na torach: auto albo pieszy.': 'Something is on the track: a car or a person.',
  'Dalej nie ma toru. Zmień kierunek i jedź z powrotem.': 'The track ends here. Change direction and head back.',
  'Nad dalszym torem nie ma drutu, a ten pojazd jeździ na prąd.':
    'There is no wire over the track ahead, and this one runs on electricity.',
  'Tor do przystanku {stacja} jest przerwany.': 'The track to {stacja} is broken.',

  // --- Zamówienia ---
  '{nazwa}: czeka na doczepienie': '{nazwa}: waiting to be coupled',
  'Zapłacone, w drodze': 'Paid for, on its way',
  'Dołączy na najbliższym przystanku, na którym skład się zmieści.': 'Joins at the next stop long enough for the whole train.',
  'Odwołaj, wróci {cena}': 'Cancel, get {cena} back',
  'Zatrzymaj się, a przebudujesz skład.': 'Stop first, then you can change the train.',
  'Zwiń wagony': 'Hide carriages',
  'Kup teraz, a wagon dołączy sam na najbliższym przystanku.': 'Buy it now and it joins by itself at the next stop.',
  'Skład stoi przy przystanku, więc wagon dołączy od razu.': 'The train is at a stop, so the carriage joins right away.',
  'najpierw stań': 'stop first',
  'Zatrzymaj się, a mechanik wejdzie pod spód.': 'Stop first, and the mechanic will crawl underneath.',
  'Mechanik czeka na najbliższym przystanku. Zapłacone zamontuje sam.':
    'The mechanic waits at the next stop and fits whatever you have paid for.',
  '{pociag}: gotowe, {n} {n|zamówienie|zamówienia|zamówień} na przystanku {stacja}.': '{pociag}: {n} {n|order|orders} fitted at {stacja}.',
  'To już jest zamówione': 'That is already on order',
  'To zamówienie już zrealizowane': 'That order has already been delivered',

  // --- Laweta i goście na torze ---
  'Odeślij: {nazwa}': 'Send away: {nazwa}',
  Odeślij: 'Send away',
  'Stoi na twoim torze': 'Standing on your track',
  'Należy do: {kto}. Laweta odwiezie go na przystanek właściciela, a ten się o tym dowie.':
    'It belongs to {kto}. A tow truck will take it to their own stop, and they will hear about it.',
  'Stoi tu pojazd {pociag}. Należy do: {kto}. Możesz odesłać go na lawecie.':
    '{pociag} is standing here. It belongs to {kto}. You can have it towed.',
  'To prywatny tor: {kto} wpuszcza tylko swoje pociągi': 'Private track: {kto} only lets their own trains in',
  '{kto} nie ma wolnego przystanku, a obok też nie ma miejsca': '{kto} has no free stop, and there is no room nearby either',
  '{kto} przestawia pojazd {pociag} kawałek dalej, bo zagradzał tor.':
    '{kto} moves {pociag} along a bit, because it was blocking the track.',
  '{kto} odsyła pojazd {pociag} na przystanek {stacja}, bo zagradzał tor.':
    '{kto} sends {pociag} back to {stacja}, because it was blocking the track.',
  'Pojazd {pociag} długo stał na cudzym torze, więc laweta odwozi go na przystanek {stacja}.':
    '{pociag} sat on someone else’s track for too long, so a tow truck takes it to {stacja}.',
  'Odesłać można tylko pojazd, który stoi na twoim torze': 'You can only send away vehicles standing on your own track',
  'Ten pojazd dopiero stanął. Daj mu pół minuty.': 'It has only just stopped. Give it half a minute.',
  'Ten pojazd właśnie jedzie. Odesłać można tylko taki, który stoi.':
    'This one is moving. You can only send away a vehicle that is standing still.',
  'To twój pojazd: przestaw go lawetą z jego panelu': 'This one is yours: tow it from its panel',

  // --- Nowości w 0.4 ---
  'Kurs układa się sam': 'Routes plan themselves',
  'W zakładce Kurs stuknij „Ułóż sam”, a gra wybierze najlepszą linię z twoich torów. Gdy ją przedłużysz, nowe przystanki dopiszą się same.':
    'Tap “Plan it for me” on the Route tab and the game picks the best line your tracks have to offer. Extend it later and new stops join by themselves.',
  'Pociąg mówi, dlaczego stoi': 'Trains tell you why they stopped',
  'Powód masz w dymku nad pociągiem, na liście i w jego panelu. Obok jest guzik, który pokazuje miejsce, a czasem od razu podaje narzędzie.':
    'You will find the reason in a bubble above the train, on the list and in its panel. The button beside it shows the spot, and sometimes hands you the right tool.',
  'Tam i z powrotem albo w kółko': 'There and back, or round and round',
  'Każdy przystanek wpisujesz raz, a pociąg staje na nim w obie strony. Na jednym kursie mieści się ich teraz 40, a nie 12.':
    'Add each stop once and the train calls at it both ways. A route now holds 40 stops instead of 12.',
  'Jeden kurs dla wielu pociągów': 'One route for many trains',
  'Na dole zakładki Kurs weź kurs od innego pociągu albo rozdaj swój wszystkim naraz. Maszyniści zatrudnią się przy okazji.':
    'At the bottom of the Route tab, copy a route from another train or hand yours out to all of them. Drivers are hired along the way.',
  'Mapa kursu z przybliżaniem': 'A route map you can zoom',
  'Przesuwaj ją, przybliżaj i stukaj w przystanki, żeby je dodać albo zdjąć. Kolejność zmienisz, przeciągając je na liście.':
    'Drag it, zoom it, and tap stops to add or remove them. Drag them on the list to change the order.',
  'Pociągami rządzisz z daleka': 'Run your trains from afar',
  'Kurs, maszynistę, wagony i sprzedaż załatwisz z listy pociągów, choćby skład był na drugim końcu mapy.':
    'Routes, drivers, carriages and sales all work from the train list, even if the train is at the far end of the map.',
  'Wagony doczepiają się po drodze': 'Carriages join along the way',
  'Kup wagon albo ulepszenie w dowolnej chwili. Zamontuje się na najbliższym przystanku, a do tego czasu możesz się rozmyślić.':
    'Buy a carriage or an upgrade whenever you like. It is fitted at the next stop, and until then you can change your mind.',
  'Odeślij cudzy pociąg z torów': 'Send away trains on your track',
  'Stoi na twoim torze i ani drgnie? Podejdź i odeślij go do właściciela. Kto stoi za długo, tego laweta zabiera sama.':
    'Is it on your track and not moving an inch? Walk up and send it back to its owner. Stay too long and the tow truck comes anyway.',
  'Maszyniści rzadziej się blokują': 'Drivers get stuck less often',
  'Wcześniej widzą, że ktoś jedzie z naprzeciwka, czekają na mijance i nie stają na przejazdach.':
    'They spot oncoming trains sooner, wait in the passing loop and keep level crossings clear.',
  'Na czole widać, dokąd jedzie': 'Destinations on the front',
  'Pociąg i tramwaj z kursem mają na wyświetlaczu swój cel, a nie wiecznie Kutno.':
    'Trains and trams with a route show where they are going, not Kutno for ever.'
}
