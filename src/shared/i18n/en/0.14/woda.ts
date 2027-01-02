import type {Dict} from '../../tlumacz.ts'

/** Statki, promy, mosty zwodzone i autobusy */
export default {
  // --- Dlaczego statek nie przepłynie ---
  '{n} pola': '{n} tiles',
  'Za wąski most: {most} ma przejście na {a}, a ten statek potrzebuje {b}.':
    'The bridge is too narrow: {most} leaves a gap of {a}, and this ship needs {b}.',
  'Za niski most: {most} wisi {a} nad wodą, a ten statek ma {b}.':
    'The bridge is too low: {most} hangs {a} above the water, and this ship is {b} tall.',
  'Za ciasno przy moście: {most}.': 'Not enough room around the bridge: {most}.',
  'Za nisko. Ten statek nie przepłynie pod tym, co wisi tu nad wodą.': 'Too low. This ship will not fit under what hangs over the water here.',
  'Za wąski most: przejście ma {a}, a {co} {b}': 'Narrow bridge: the gap is {a}, and {co} needs {b}',
  'Przystań {stacja} jest za płytka: woda ma {a} m, a ten statek potrzebuje {b} m.':
    '{stacja} is too shallow: the water is {a} m deep, and this ship needs {b} m.',
  'Przystań {stacja} jest za ciasna: ten statek ma {n} {n|pole|pola|pól} długości.':
    '{stacja} is too tight: this ship is {n} {n|tile|tiles} long.',
  // --- Miary i znaczki na kartach statków i mostów ---
  'Ludzie: {n}': 'People: {n}',
  'Towar: {n} szt.': 'Cargo: {n} pcs',
  'Auta: {n}': 'Cars: {n}',
  'Bez kapitana: {n} {n|osoba|osoby|osób}': 'Without a captain: {n} {n|person|people}',
  wysokość: 'height',
  szerokość: 'width',
  zanurzenie: 'draught',
  'Wysokość nad wodą, czyli tyle miejsca musi być pod mostem': 'Height above the water: this much room is needed under a bridge',
  'Szerokość: tyle wody musi być między podporami mostu': 'Width: this much water is needed between bridge supports',
  'Zanurzenie: płycej nie popłynie': 'Draught: it will not sail in shallower water',
  'Wysokość {a}, szerokość {b}, zanurzenie {c}': 'Height {a}, width {b}, draught {c}',
  'Zmieści się pod twoim mostem': 'Fits under your bridge',
  'Zmieści się pod każdym z twoich {n} mostów': 'Fits under all {n} of your bridges',
  'Zmieści się pod {n} z {z} twoich mostów': 'Fits under {n} of your {z} bridges',
  'Nie zmieści się pod twoimi mostami': 'Will not fit under your bridges',
  '{most}: przejście na {a}, a trzeba {b}': '{most}: a gap of {a}, {b} needed',
  '{most}: wisi na {a}, a trzeba {b}': '{most}: {a} above the water, {b} needed',
  'Statki nie przepłyną': 'No way through for ships',
  'Miejsce dla statków przy długości {n}': 'Room for ships at length {n}',
  'podnosi się': 'opens',
  'Nie przepłynie: {co}': 'Will not fit: {co}',
  'Twoje statki przepłyną': 'Your ships will fit',
  // --- Poduszkowiec ---
  'Rzeki od {n} {n|pola|pól|pól} szerokości, jeziora, morze, lód i płaski brzeg':
    'Rivers at least {n} {n|tile|tiles} wide, lakes, the sea, ice and flat shores',
  // --- Odpływaj ---
  'Odpływaj!': 'Set sail!',
  'Kapitan rzuca cumy…': 'The captain is casting off…',
  'Kapitan słucha tylko tych, którzy są na pokładzie': 'The captain only listens to people on board',
  'Ten statek nie ma kapitana': 'This ship has no captain',
  'Już płyniemy!': 'We are already sailing!',
  'Kapitan nie ma teraz dokąd płynąć': 'The captain has nowhere to go right now',
  'Kapitan dopiero co kogoś posłuchał. Zaraz i tak odbija.': 'The captain has just listened to somebody. The ship leaves soon anyway.',
  // --- Most zwodzony ---
  'Zejdź z mostu!': 'Get off the bridge!',
  'Zjedź z mostu!': 'Drive off the bridge!',
  'Zaraz idzie w górę, bo płynie statek.': 'It goes up in a moment: a ship is coming.',
  'Trzymasz się mostu': 'Holding on to the bridge',
  'Opadnie, gdy przepłynie statek.': 'It comes down once the ship has passed.',
  'Widok za darmo. Bilet w dół też.': 'The view is free. So is the ticket down.',
  'Kapitan macha. Odmachasz później.': 'The captain is waving. Wave back later.',
  'Nogami można przebierać. To nic nie da.': 'You may kick your legs. It will not help.',
  'To nie tak miało być!': 'This was not the plan!',
  'Halo? Ja tylko przechodzę!': 'Hello? I was only crossing!',
  'To nie był budzik?!': 'That was not an alarm clock?!',
  'Winda w cenie mostu!': 'A free lift with every bridge!',
  'Mamo, patrz, bez nóg na ziemi!': 'Look, Mum, no feet!',
  'Nie patrzę w dół. Patrzę w dół!': 'Not looking down. Looking down!',
  'Ziemia! Nareszcie coś płaskiego.': 'Ground! Something flat at last.',
  'Jeszcze raz?': 'Again?',
  'Nogi, dobrze was widzieć.': 'Legs, good to see you.',
  'Obie ręce zajęte: trzymasz się mostu.': 'Both hands are busy: you are holding on to the bridge.',
  'Wędka została na dole': 'The rod stayed down there',
  'Most zwodzony przepuszcza statek. Ruszy, gdy przęsło opadnie.':
    'The drawbridge is letting a ship through. It moves on once the span is down.',
  'Most zwodzony szedł w górę, a na brzegu nie było wolnego miejsca.':
    'The drawbridge was going up and there was no free space on the bank.',
  'Wyciąg dla pieszych': 'Pedestrian lift',
  'Most zwodzony wstał razem z pieszym. Ręce bolą, ale widok jest za darmo.':
    'The drawbridge went up with a pedestrian on it. Sore hands, but the view is free.',
  'Gdy na moście dzwoni dzwonek, wszyscy grzecznie schodzą. Prawie wszyscy.':
    'When the bridge bell rings, everybody politely walks off. Almost everybody.'
} satisfies Dict
