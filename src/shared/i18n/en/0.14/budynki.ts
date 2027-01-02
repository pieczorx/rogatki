import type {Dict} from '../../tlumacz.ts'

/** Budynki, towary, tragarze i przystanki */
export default {
  // Przystanek: ile towaru
  'towar do {n} szt.': 'cargo up to {n}',
  'towar {ile} szt.': 'cargo {ile}',
  'Na rampie zmieści się do {n} {n|sztuka|sztuki|sztuk} każdego towaru.': 'The loading bay holds up to {n} of each good.',
  'ładunek ×{n}': 'loading ×{n}',
  'Towar ładuje się tu {n} razy szybciej.': 'Cargo loads {n} times faster here.',
  'pusto, 0 z {z}': 'empty, 0 of {z}',
  // Tragarze
  'Potrzeba tu {n} {n|tragarza|tragarzy|tragarzy} do {m} {m|miejsca|miejsc|miejsc}.':
    'You need {n} {n|porter|porters} here for {m} {m|place|places}.',
  'Które to miejsca?': 'Which places?',
  'Pracuje już {n} {n|nowy tragarz|nowych tragarzy|nowych tragarzy}.': '{n} new {n|porter is|porters are} at work.',
  '{n} {n|trasa stoi, bo ją zwolniono|trasy stoją, bo je zwolniono|tras stoi, bo je zwolniono}.':
    'You let the porters go on {n} {n|route|routes}.',
  Przywróć: 'Rehire',
  'Zwolnij wszystkich': 'Let everyone go',
  'Zwolnij {n} {n|tragarza|tragarzy|tragarzy}, oszczędzisz {cena} na minutę': 'Let {n} {n|porter|porters} go, save {cena} a minute',
  'Zwolnij {n} {n|tragarza|tragarzy|tragarzy}': 'Let {n} {n|porter|porters} go',
  'Nie masz tu już żadnych tragarzy': 'You have no porters here any more'
} satisfies Dict
