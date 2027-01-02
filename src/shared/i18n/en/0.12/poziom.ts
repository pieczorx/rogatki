import type {Dict} from '../../tlumacz.ts'

/** Ekran poziomu i poradnik o punktach */
export default {
  // Ekran poziomu
  'Skąd brać punkty': 'Where to get XP',
  '{n} pkt od początku gry': '{n} XP since you started',
  'Do poziomu {n} brakuje': 'To level {n} you need',
  pkt: 'XP',
  '{jest} z {trzeba} pkt': '{jest} of {trzeba} XP',
  '/ h##na godzinę': '/ h',
  'na godzinę gry': 'per hour of play',
  'do awansu': 'to level up',
  'Tempo zmierzymy po {n} {n|minucie|minutach|minutach} gry': 'Your pace shows up after {n} {n|minute|minutes} of play',
  'Na razie nic nie przybywa': 'Nothing is coming in yet',
  'Zawiadowca liczy punkty…': 'The stationmaster is counting your XP…',
  'kilka minut': 'a few minutes',
  'ok. {m} min': 'about {m} min',
  'ok. {h} h': 'about {h} h',
  'ok. {h} h {m} min': 'about {h} h {m} min',
  'ponad 200 h': 'over 200 h',
  'Liczbie kręci się w głowie': 'The number feels dizzy',

  // Skąd są punkty
  'Co ile daje': 'Where it comes from',
  'Ostatnia godzina': 'Last hour',
  'Ostatnie {n} min': 'Last {n} min',
  'Od początku': 'All time',
  'Budowa i zakupy': 'Building and buying',
  Przygody: 'Adventures',
  '{co}: {n} pkt, {ile}': '{co}: {n} XP, {ile}',
  'Tu jeszcze nic nie wpadło. Wystarczy jeden pasażer i wykres rusza.': 'Nothing here yet. One passenger and this chart gets moving.',
  'Gra zapisuje źródła dopiero od wersji 0.12, więc to nie wszystkie twoje punkty.':
    'The game only started noting sources in version 0.12, so this is not all of your XP.',

  // Co je mnoży
  'Co je teraz mnoży': 'Multipliers right now',
  'razem {k}': '{k} in total',
  Jedzenie: 'Food',
  'Szkoły, sam czynsz': 'Schools, rent only',
  zawsze: 'always',
  'Nic. Pomaga dobre jedzenie, książka w plecaku i szkoła przy twoich domach.':
    'None. Good food, a book in your backpack and a school near your houses all help.',

  // Rady
  'Jak przyspieszyć': 'How to speed up',
  'Od czego zacząć': 'Where to start',
  'Nie ma czego poprawić. Zawiadowca chowa ołówek.': 'Nothing to improve. The stationmaster puts the pencil away.',
  'Zyski są szacowane z tego, jak grasz teraz.': 'The gains are estimates, based on how you play now.',
  '+{n} / h': '+{n} / h',
  'do +{n} / h': 'up to +{n} / h',
  '+{n} od razu': '+{n} at once',
  '+{n} za sztukę': '+{n} each',
  'Prowadź##do sklepu': 'Take me there',
  'Postaw sklep': 'Build a shop',
  'Kupisz w: {sklep}.': 'Sold at: {sklep}.',
  'Szukaj szyldu: {sklepy}. Możesz też postawić własny.': 'Look for the sign: {sklepy}. Or build your own.',
  'Kup raz na zawsze: {co}': 'Buy once, keep for ever: {co}',
  'Każdy punkt większy o {n}%, także wtedy, gdy cię nie ma.': '{n}% more XP from everything, even while you are away.',
  'Zjedz: {co}': 'Eat this: {co}',
  'Przez {n} min wszystkie punkty {k}. Najlepiej tuż przed końcem dużej budowy.':
    'All XP {k} for {n} min. Best just before a big building is finished.',
  'Miejsce na szkołę': 'Spot for a school',
  'Postaw przy domach: {co}': 'Build near your houses: {co}',
  'Czynsz bez zmian, a punktów z niego o {p}% więcej. {n|Skorzysta|Skorzystają|Skorzysta} {n} {n|dom|domy|domów}.':
    'Same rent, but {p}% more XP from it. It reaches {n} {n|house|houses}.',
  '{n} {n|pojazd stoi|pojazdy stoją|pojazdów stoi} bez zajęcia': '{n} {n|vehicle has|vehicles have} nothing to do',
  '{n} w garażu': '{n} in the garage',
  '{n} bez maszynisty': '{n} without a driver',
  '{n} od godziny nic nie {n|dowozi|dowożą|dowozi}': '{n} {n|has|have} delivered nothing for an hour',
  'Kup jeszcze jeden pojazd': 'Buy one more vehicle',
  'Masz miejsce na {n} {n|pojazd|pojazdy|pojazdów}, a każdy, który pracuje, daje średnio właśnie tyle.':
    'You have room for {n} more {n|vehicle|vehicles}, and a working one brings in about this much.',
  'Zbuduj coś za {ile}': 'Build something for {ile}',
  'Pieniądze leżą, a domy mogłyby zarabiać. Za samo budowanie wpadnie od razu {n} pkt, potem punkty z czynszu.':
    'The money is just lying there, and houses could be earning. Building alone brings {n} XP at once, then XP from rent.',
  'To twój cel. Zostało {n}.': 'This is your goal. {n} to go.',
  'To twój cel.': 'This is your goal.',
  'Połącz dwa przystanki': 'Connect two stops',
  'Każdy pasażer, którego dowiezie twój pojazd, to jeden punkt.': 'Every passenger your vehicle delivers is one XP.',
  'Pojazd wozi wtedy ludzi sam i zbiera punkty jeszcze {n} godzin po twoim wyjściu z gry.':
    'Then the vehicle carries people by itself, and keeps collecting XP for {n} hours after you leave.',
  'Postaw dom': 'Build a house',
  'Punkty są za gotowy budynek, a potem co chwilę za czynsz.': 'You get XP when it is finished, and then from the rent every few seconds.',

  // Co dalej
  'Następne poziomy': 'Next levels',
  'za {n} pkt': 'in {n} XP',
  'Po wyjściu z gry pojazdy z maszynistą zbierają punkty jeszcze przez {ile}.':
    'After you leave, vehicles with a driver keep collecting XP for {ile}.',
  'Poradnik: jak zbierać punkty': 'Guide: how to earn XP',

  // Nowości
  'Kliknij w swój poziom': 'Click your level',
  'Zobaczysz, ile brakuje do awansu, skąd masz punkty i za ile godzin wskoczy następny poziom.':
    'See how much you still need, where your XP comes from and how many hours the next level will take.',
  'Gra doradza, jak szybciej awansować': 'Tips for levelling up faster',
  'Liczy je z twoich domów, pojazdów i pieniędzy. Najlepsza rada stoi na górze, a przycisk prowadzi na miejsce.':
    'Worked out from your houses, vehicles and money. The best one is on top, and a button takes you there.'
} satisfies Dict
