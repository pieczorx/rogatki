import type {Dict} from '../../tlumacz.ts'

/** Skosy, połączenia i pobocza */
export default {
  // Aleje z dwoma torami
  'Aleja z jednym torem': 'Avenue with a single track',
  'Tramwaj wraca tym samym torem, więc drugi musi poczekać.': 'The tram comes back the way it went, so the next one waits.',
  'Szeroka aleja z jednym torem': 'Wide avenue with a single track',
  'Osiem pasów dla aut i jeden dla tych, którzy się spieszą.': 'Eight lanes for cars and one for people in a hurry.',
  'Zmieścił się nawet tramwaj, i to w obie strony. Zabrakło miejsca na miasto.': 'Trams fit, both ways. The town does not.',
  // Przejazdy na ukos
  'Tor może drogę tylko przeciąć, prosto albo na ukos. Nie skręcaj na przejeździe.':
    'Track may only cross a road, straight or at an angle. No bends on the crossing.',
  'Droga może tor tylko przeciąć, prosto albo na ukos. Nie skręcaj na torach.':
    'A road may only cross track, straight or at an angle. No bends on the rails.',
  'Dwa skosy minęłyby się tu rogami pól. Przesuń jeden o pole, a przetną się pośrodku.':
    'These two diagonals would only touch at tile corners. Move one by a tile and they will cross in the middle.',
  'Tor nie przejdzie przez skrzyżowanie ani zakręt szerokiej drogi. Przetnij ją tam, gdzie biegnie prosto.':
    "Track can't cross a wide road at a junction or a bend. Cross it where it runs straight.",
  'Nad szeroką drogę tor albo jezdnię przenosi wiadukt. Postaw go osobno.':
    'Over a wide road you need a separate viaduct, for the track or for the road.'
} satisfies Dict
