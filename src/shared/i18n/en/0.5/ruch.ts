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
  'Na tym odcinku stoi już znak w drugą stronę. Najpierw go zburz.': 'This stretch already has a sign the other way. Remove that one first.',
  'Na wiadukcie i pod nim znak się nie zmieści': 'No room for a sign on a viaduct or under it',
  'Na zwrotnicy nie stanie. Postaw go na torze za nią.': 'Not on a switch. Put it on the track past it.',
  'Na zwrotnicy znak nie stanie: postaw go na torze za nią': 'A sign cannot go on a switch: put it on the track past it',
  'Tu stoi już semafor. Postaw znak pole dalej.': 'There is a signal here already. Put the sign one tile further.',
  'Znak kierunku stawia się przy własnym torze': 'A one-way sign goes next to your own track',
  'To nie twój znak': 'That is not your sign',
  'Jeden kierunek na {n} {n|polu|polach|polach} · {cena:zl}': 'One way for {n} {n|tile|tiles} · {cena:zl}',
  'Jedziesz pod prąd: znak kierunku puszcza tędy tylko z przeciwka.':
    'You are going the wrong way: the sign only lets trains through from the other side.',
  'Ten znak odcina kurs: {pociag} nie dojedzie już do przystanku {stacja}.': 'This sign cuts off a line: {pociag} can no longer reach {stacja}.',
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
  '{stacja}: nowy przystanek przejął nazwę po zburzonym.': '{stacja}: the new stop took over the old name.'
} satisfies Dict
