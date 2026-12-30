import type {Dict} from '../../tlumacz.ts'

/** Kursy, pętle, mijanki i stacje końcowe */
export default {
  // Znak kierunku
  'Znak kierunku': 'One-way sign',
  'Kierunek##półka': 'One way',
  'Wskaż tor między zwrotnicami. Pociągi z maszynistą pojadą nim tylko w stronę strzałki.':
    'Point at track between two switches. Trains with a driver will only follow the arrow.',
  'Tym torem tylko w jedną stronę': 'This track goes one way only',
  'Strzałka działa na całym odcinku od zwrotnicy do zwrotnicy. Postaw ją na pętli albo na jednym z dwóch torów, a w ręku obróć.':
    'The arrow covers the whole stretch from switch to switch. Put it on a loop or on one of two tracks. Rotate it before placing.',
  'Znak kierunku stoi przy torze': 'A one-way sign goes next to track',
  'Znak stoi przy torze, który biegnie dalej w obie strony': 'The sign needs track that carries on both ways',
  'Znak kierunku stoi przy torze, który biegnie dalej w obie strony': 'A one-way sign needs track that carries on both ways',
  'Ten tor kończy się ślepo, więc nikt by z niego nie wrócił': 'This is a dead end, so nobody would ever get back out',
  'Ten tor kończy się ślepo: kto wjechałby tu zgodnie ze znakiem, już by nie wrócił':
    'This is a dead end: anyone following the sign in would never get back out',
  'Ten odcinek ma już swój znak. Żeby go odwrócić, najpierw go zburz.': 'This stretch already has a sign. To flip it, remove it first.',
  'Ten odcinek jest już jednokierunkowy': 'This stretch is already one way',
  'Na tym odcinku stoi już znak w drugą stronę. Najpierw go zburz.':
    'This stretch already has a sign the other way. Remove that one first.',
  'Na wiadukcie i pod nim znak się nie zmieści': 'No room for a sign on a viaduct or under it',
  'Na zwrotnicy nie stanie. Postaw go na torze za nią.': 'Not on a switch. Put it on the track past it.',
  'Na zwrotnicy znak nie stanie: postaw go na torze za nią': 'A sign cannot go on a switch: put it on the track past it',
  'Tu stoi już semafor. Postaw znak pole dalej.': 'There is a signal here already. Put the sign one tile further.',
  'Znak kierunku stawia się przy własnym torze': 'A one-way sign goes next to your own track',
  'To nie twój znak': 'That is not your sign',
  'Jeden kierunek na {n} {n|polu|polach|polach} · {cena:zl}': 'One way for {n} {n|tile|tiles} · {cena:zl}',
  'Jedziesz pod prąd: znak kierunku puszcza tędy tylko z przeciwka.':
    'You are going the wrong way: the sign only lets trains through from the other side.',
  'Ten znak odcina kurs: {pociag} nie dojedzie już do przystanku {stacja}.':
    'This sign cuts off a line: {pociag} can no longer reach {stacja}.',
  'Do przystanku {stacja} nie puszcza ten znak kierunku. Obróć go, zburz albo dołóż drugi tor.':
    'This one-way sign blocks the way to {stacja}. Flip it, remove it or add a second track.',

  // Mijanki
  'Czeka, bo mijanka jest za krótka: ma {a} {a|pole|pola|pól}, a najdłuższy skład tej linii potrzebuje {n}. Wydłuż ją.':
    'Waiting because the passing loop is too short: it has {a} {a|tile|tiles}, and the longest train on this line needs {n}. Make it longer.',
  'Mijanka na {n} {n|pole|pola|pól} · {cena:zl}': '{n}-tile passing loop · {cena:zl}',
  'Za krótka: ma {a} {a|pole|pola|pól}, a najdłuższy skład tej linii potrzebuje {n}. Wskaż dłuższą prostą.':
    'Too short: it has {a} {a|tile|tiles}, and the longest train on this line needs {n}. Pick a longer straight.',
  'Zmieści się na niej najdłuższy skład tej linii.': 'The longest train on this line will fit.',

  // Rozebrany tor
  'W tym miejscu brakuje toru na trasie do przystanku {stacja}. Połóż go albo ułóż kurs od nowa.':
    'Track is missing here on the way to {stacja}. Lay it again or set up a new line.',

  // Przestawiony przystanek
  'Przystanek {stacja} wypada z kursu: {pociag}.': '{stacja} is no longer on this line: {pociag}.',
  'Przystanek {stacja} wypada z kursu: {pociag} i jeszcze {n}.': '{stacja} is no longer on these lines: {pociag} and {n} more.',
  'Postaw nowy tuż obok w ciągu pięciu minut, a przejmie nazwę i miejsce w kursach.':
    'Build a new one right next to it within five minutes and it takes over the name and the place on the lines.',
  '{stacja}: nowy przystanek przejął nazwę i miejsce w {n} {n|kursie|kursach|kursach}.':
    '{stacja}: the new stop took over the name and its place on {n} {n|line|lines}.',
  '{stacja}: nowy przystanek przejął nazwę po zburzonym.': '{stacja}: the new stop took over the old name.',

  // Nowości
  'Tor tylko w jedną stronę': 'One-way track',
  'Postaw przy torze Kierunek i obróć go klawiszem R. Pociągi z maszynistą pojadą tym odcinkiem tylko w stronę strzałki.':
    'Put a One way sign next to track and turn it with R. Trains with a driver will only follow the arrow on that stretch.',
  'Pociąg objeżdża pętlę': 'Trains go round the loop',
  'Zepnij koniec linii w pętlę, a pociąg wróci przodem. W miejscu zawraca już tylko na ślepym końcu.':
    'Close the end of the line into a loop and the train comes back facing forward. It only reverses at a dead end.',
  'Mijanka na długość pociągu': 'Passing loops that fit your train',
  'Od razu mieści najdłuższy skład linii. Gdy jest za krótka, widać, ilu pól brakuje i w którym miejscu.':
    'It fits the longest train on the line from the start. If it is too short, you see how many tiles are missing and where.',
  'Pociągi mijają się bez semaforów': 'Trains pass without signals',
  'Maszyniści umawiają się, kto wjeżdża na jeden tor, a reszta czeka na mijance. Na dwóch torach każdy trzyma się swojego.':
    'Drivers agree who takes the single track, the rest wait in the loop. On double track everyone keeps to their own side.',
  'Koniec z objazdem przez całą mapę': 'No more detours across the map',
  'Gdy ktoś rozbierze tor, pociąg staje i pokazuje, którego pola brakuje. Krótkim objazdem pojedzie sam.':
    'If somebody takes up the track, the train stops and shows which tile is missing. It still takes a short detour by itself.',
  'Przystanek da się przestawić': 'You can move a stop',
  'Zburz go i w ciągu pięciu minut postaw nowy tuż obok. Przejmie nazwę, kolejkę i miejsce w kursach.':
    'Demolish it and build a new one right next to it within five minutes. It keeps the name, the queue and its place on the lines.',
  'Ludzie przechodzą przez peron': 'People cross the platform',
  'Pociąg podjechał z drugiej strony wyspy? Kto jedzie tam, dokąd on, przejdzie i wsiądzie, zamiast patrzeć, jak odjeżdża pusty.':
    'Train on the other side of the island? Anyone going its way walks over and boards instead of watching it leave empty.',
  'Tramwaje nie zderzają się na pętlach': 'Trams no longer crash on loops',
  'Na łukach, zwrotnicach i krzyżowaniach szyn wcześniej hamują i czekają, aż pociąg albo drugi tramwaj zjedzie z toru.':
    'On bends, switches and rail crossings they brake earlier and wait until the train or the other tram clears the track.'
} satisfies Dict
