/** Gotowy strój od stóp do głów: przymierza się go i kupuje jednym ruchem */
export interface Zestaw {
  id: string
  sklep: string
  name: string
  joke: string
  /** Id ubrań bez przedrostka; po jednym na miejsce */
  items: readonly string[]
}

export const ZESTAWY: readonly Zestaw[] = [
  {
    id: 'cywilizacja',
    sklep: 'ciucholand',
    name: 'Pierwszy dzień cywilizacji',
    joke: 'Jaskinia do wynajęcia od zaraz.',
    items: ['podk-bialy', 'dres-szary', 'skar-dziurawe']
  },
  {
    id: 'dzialka',
    sklep: 'ciucholand',
    name: 'Prezes ogródka',
    joke: 'Pomidory wstają, gdy wchodzi.',
    items: ['dasz-wujek', 'podk-keczup', 'szorty-tata', 'kska-janusz']
  },
  {
    id: 'parter',
    sklep: 'ciucholand',
    name: 'Sąsiadka z parteru',
    joke: 'Monitoring bez prądu, za to z firanką.',
    items: ['walk-wyjsciowe', 'suk-zapinka', 'kapc-babcia']
  },
  {
    id: 'drwal',
    sklep: 'na-wage',
    name: 'Drwal z trzeciego piętra',
    joke: 'Najgrubsze drzewo: fikus.',
    items: ['czap-pompon', 'kosz-krata', 'jeans-laty', 'trap-wojsko']
  },
  {
    id: 'poeta',
    sklep: 'na-wage',
    name: 'Poeta na etacie u cioci',
    joke: 'Wiersz za obiad, obiad za wiersz.',
    items: ['okul-poeta', 'golf-czarny', 'plaszcz-dziadek', 'ele-sztruks', 'polb-komis']
  },
  {
    id: 'urlop',
    sklep: 'bazar',
    name: 'Urlop w Egipcie albo w Łebie',
    joke: 'Parawan wbity o piątej rano.',
    items: ['kube-plaza', 'okul-stragan', 'kosz-hawaje', 'szorty-plaza', 'kska-janusz', 'nerk-janusz']
  },
  {
    id: 'krolowa',
    sklep: 'bazar',
    name: 'Królowa bazaru',
    joke: 'Panterka na panterce daje niewidzialność. Podobno.',
    items: ['okul-kocie', 'top-panterka', 'legi-panter', 'szpi-panter', 'nerk-bazar']
  },
  {
    id: 'blok',
    sklep: 'sieciowka',
    name: 'Prosto z bloku, lekko w bok',
    joke: 'Pion trzyma tylko latarnia.',
    items: ['czap-klops', 'kapt-krzywo', 'jeans-czarne', 'snea-krzywo']
  },
  {
    id: 'randka',
    sklep: 'sieciowka',
    name: 'Randka o dziewiętnastej',
    joke: 'O dwudziestej pierwszej: zaraz będę.',
    items: ['suk-zaraz', 'kurtka-lewys', 'tram-konserwy-b', 'tore-kipisz']
  },
  {
    id: 'deptak',
    sklep: 'klapkownia',
    name: 'Mistrz deptaka',
    joke: 'Gofry kłaniają się pierwsze.',
    items: ['ts-marynarz', 'szorty-tata', 'kska-kupota']
  },
  {
    id: 'parking',
    sklep: 'sport-kanapa',
    name: 'Kapitan parkingu',
    joke: 'Przysiad trzyma dłużej niż ławka.',
    items: ['dasz-abibas', 'ts-abibas2', 'dres-abibas', 'snea-abibas']
  },
  {
    id: 'komunia',
    sklep: 'sport-kanapa',
    name: 'Dres na komunię',
    joke: 'Rower dostał ktoś inny, ale zdjęcia są.',
    items: ['polo-biale', 'dres-komunia', 'snea-rybok', 'zega-komunia']
  },
  {
    id: 'trawnik',
    sklep: 'militaria',
    name: 'Niewidzialny na trawniku',
    joke: 'Kosiarka też go nie widzi. Ostrożnie.',
    items: ['dasz-moro', 'komi-moro', 'kurtka-moro', 'bojo-moro', 'trap-wojsko']
  },
  {
    id: 'torowiec',
    sklep: 'militaria',
    name: 'Torowiec na przerwie',
    joke: 'Szyna leży, obsada też.',
    items: ['kask-budowa', 'ts-sluzba', 'kami-kolejarz', 'bojo-monter', 'trap-bhp']
  },
  {
    id: 'wesele',
    sklep: 'garnitury',
    name: 'Wesele kuzyna',
    joke: 'Marynarka zostaje na krześle, reszta na parkiecie.',
    items: ['kosz-biala', 'kraw-biuro', 'mary-weselna', 'ele-byczom', 'polb-lasocki']
  },
  {
    id: 'premiera',
    sklep: 'garnitury',
    name: 'Dżordżo na premierze',
    joke: 'Film był. Podobno też dobry.',
    items: ['okul-baran', 'kosz-poplin', 'mary-armatni', 'ele-armatni', 'polb-rosol']
  },
  {
    id: 'kopciuszek',
    sklep: 'suknie',
    name: 'Kopciuszek po północy',
    joke: 'Dynia ma zakaz postoju.',
    items: ['koro-kwiaty', 'sukn-studniowka', 'szpi-bazar']
  },
  {
    id: 'slub',
    sklep: 'suknie',
    name: 'Tak, tak i jeszcze raz tak',
    joke: 'Orkiestra bierze zadatek i wdech.',
    items: ['kora-perly', 'sukn-beza', 'szpi-kto']
  },
  {
    id: 'przychodnia',
    sklep: 'berety',
    name: 'Kolejka do lekarza',
    joke: 'Ja tylko po receptę.',
    items: ['bere-moher', 'swet-babcia', 'plaszcz-szary', 'spod-olowkowa', 'polb-echo']
  },
  {
    id: 'wernisaz',
    sklep: 'atelier',
    name: 'Wernisaż w piwnicy',
    joke: 'Nikt nie rozumie, każdy kiwa głową.',
    items: ['bere-malarz', 'okul-potwor', 'szal-studio', 'ogr-malarz', 'snea-jezyk']
  },
  {
    id: 'powitanie',
    sklep: 'luj-wita',
    name: 'Luj Witą od stóp do głów',
    joke: 'Portfel żegna.',
    items: ['okul-guczi', 'ts-luj', 'szorty-luj', 'klap-luj', 'tore-luj']
  },
  {
    id: 'ambasador',
    sklep: 'luj-wita',
    name: 'Bal u ambasadora',
    joke: 'Czekoladki w piramidce liczy ochrona.',
    items: ['koro-swarz', 'sukn-luj', 'szpi-tynki', 'bran-bulka']
  },
  {
    id: 'zdalne',
    sklep: 'bielizna',
    name: 'Praca zdalna, dzień trzeci',
    joke: 'Kamera zakryta plasterkiem i słusznie.',
    items: ['czap-spanie', 'piz-kaczki', 'kapc-dzik']
  },
  {
    id: 'konduktor',
    sklep: 'przebieralnia',
    name: 'Konduktor z powołania',
    joke: 'Bileciki do kontroli, również w kolejce po bułki.',
    items: ['dasz-kolej', 'kosz-konduktor', 'apas-stewardesa', 'kami-konduktor', 'ele-konduktor', 'polb-wujas']
  },
  {
    id: 'dzikosc',
    sklep: 'przebieralnia',
    name: 'Dzik w pełnej gali',
    joke: 'Żołędzie w kieszeni, muszka pod ryjem.',
    items: ['kost-dzik', 'musz-kelner', 'kapc-dzik']
  },
  {
    id: 'skarpeta',
    sklep: 'skarpeciarnia',
    name: 'Skarpeta to też strój',
    joke: 'Reszta garderoby jest w drodze.',
    items: ['skar-paski', 'gacie-kaczki', 'podk-paski']
  }
]
