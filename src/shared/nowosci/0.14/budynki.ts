import type {Nowosc} from '../typy.ts'

/** Budynki, towary, tragarze i przystanki */
export default [
  {
    id: '0.14-plot',
    rodzaj: 'nowe',
    bilet: 'wolne',
    tytul: 'Płot jednym ruchem',
    opis: 'Przeciągnij go wzdłuż toru, drogi albo dookoła działki. Stanie cały, z furtką, a nad przejazdem z bramą.',
    gdzie: [{panel: 'ozdoby', karta: 'ogrod'}],
    obraz: 'plot',
    wielka: true
  },
  {
    id: '0.14-co-daje',
    rodzaj: 'lepsze',
    tytul: 'Każdy budynek mówi, co daje',
    opis: 'Zanim zapłacisz, widać, kto za niego płaci, do których domów sięga i ile pól dalej należałby do miejscowości.',
    gdzie: [{panel: 'budynki'}, {panel: 'budynek'}],
    obraz: 'budynek:park'
  },
  {
    id: '0.14-skad-to',
    rodzaj: 'nowe',
    bilet: 'wolne',
    tytul: 'Skąd wziąć ten towar',
    opis: 'Zakładka „Skąd to jest” w Surowcach pokazuje krainę, złoże i zakład, a przycisk „Skąd to?” stoi przy tym, czego brakuje.',
    gdzie: [{panel: 'surowce', karta: 'skad'}],
    obraz: 'towary'
  },
  {
    id: '0.14-rampy',
    rodzaj: 'nowe',
    bilet: 'wolne',
    tytul: 'Giełda pod Arbuzem i Sortownia „Awizo”',
    opis: 'Dwie rampy uliczne dla tych, którym mała już nie starcza, a największa jest za droga. Mniejszą da się przebudować.',
    gdzie: [{rzecz: 'przystanek:bus-arbuz'}, {rzecz: 'przystanek:bus-karton'}],
    obraz: 'przystanek:bus-arbuz'
  },
  {
    id: '0.14-tragarze',
    rodzaj: 'lepsze',
    tytul: 'Tragarze słuchają od razu',
    opis: '„Podłącz, co trzeba” ma „Cofnij” i nie zasypuje listą, a „Zwolnij wszystkich” odsyła cały zakład jednym kliknięciem.',
    gdzie: [{panel: 'budynek'}, {panel: 'stacja'}],
    obraz: 'tragarz'
  },
  {
    id: '0.14-ladownosc',
    rodzaj: 'lepsze',
    tytul: 'Rampa mówi, ile się zmieści',
    opis: 'Ładowność towaru stoi w panelu przystanku i w porównaniu przy przebudowie. Rampa na torach mówi też, gdzie wjadą ciężarówki.',
    gdzie: [{panel: 'stacja'}],
    obraz: 'przystanek:bus-rampa'
  },
  {
    id: '0.14-podworka',
    rodzaj: 'lepsze',
    tytul: 'Podwórka pasują do krainy',
    opis: 'Na pustyni dom stoi na piasku, a na lodowcu na śniegu. Zimą w namiocie jest sucho, a żywopłoty zostają zielone.',
    gdzie: [],
    obraz: 'budynek:namiot'
  },
  {
    id: '0.14-goralski',
    rodzaj: 'naprawione',
    tytul: 'Domek góralski bez szukania drewna',
    opis: 'Kosztuje tylko złotówki, więc na trzecim poziomie nie trzeba już mieć tartaku.',
    gdzie: [{rzecz: 'budynek:goralski'}],
    obraz: 'budynek:goralski'
  }
] as const satisfies readonly Nowosc[]
