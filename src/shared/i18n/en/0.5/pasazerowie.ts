import type {Dict} from '../../tlumacz.ts'

/** Perony, kamera i znajomi */
export default {
  // --- Kolejki na przystankach ---
  'Sam towar: ludzie tu nie wsiadają ani nie wysiadają.': 'Goods only: nobody gets on or off here.',
  'Chętnych jest {n}, a zmieści się {z}. Większy przystanek wpuści resztę.':
    '{n} people want to go, but only {z} fit. A bigger stop will let the rest in.',
  'Tylu ludzi już tu nie mieszka: zostanie najwyżej {n} {n|osoba|osoby|osób}, a reszta powoli idzie do domu.':
    'There are not that many people here any more: at most {n} will stay, and the rest are slowly walking home.',
  'Naraz czeka tu najwyżej {n} {n|osoba|osoby|osób}, bo tylu jest chętnych w okolicy. Więcej da nowy dom, a nie większy peron.':
    'At most {n} {n|person waits|people wait} here at once, because that is how many want to go. A new home brings more, a bigger platform does not.',
  'Kolejka na miarę miejscowości': 'Queues that fit the town',
  'Przy małej wsi nie stoi już kilkaset osób. Panel przystanku mówi, czy kolejkę ogranicza peron, czy liczba mieszkańców.':
    'Hundreds of people no longer wait beside a tiny village. The stop panel says whether the platform or the number of residents limits the queue.'
} satisfies Dict
