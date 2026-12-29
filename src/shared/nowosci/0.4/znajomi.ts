import type {Nowosc} from '../typy.ts'

export default [
  {
    id: 'zgoda-na-budowanie',
    rodzaj: 'nowe',
    tytul: 'Budowanie ze znajomymi',
    opis: 'Otwórz w telefonie rozmowę ze znajomym i włącz „Pozwól ruszać moje rzeczy”. Od tej chwili buduje na twojej ziemi jak na swojej, a sprzedać nie sprzeda nic.',
    gdzie: [{panel: 'telefon'}],
    obraz: 'ludzie',
    wielka: true
  },
  {
    id: 'dodaj-znajomego',
    rodzaj: 'lepsze',
    tytul: 'Znajomi od pierwszego spotkania',
    opis: 'Podejdź do kogoś, a pojawi się guzik „Dodaj do znajomych”. Bez telefonu ten sam guzik zaprowadzi cię do sklepu.',
    gdzie: [{panel: 'telefon'}],
    obraz: 'telefon'
  },
  {
    id: 'kto-to-jest',
    rodzaj: 'nowe',
    tytul: 'Widać, z kim masz do czynienia',
    opis: 'Nad głową jest poziom i tytuł, a gdy podejdziesz bliżej, także to, z czego ktoś słynie. Kolorowa plakietka to ktoś z twojego telefonu.',
    gdzie: [],
    obraz: 'poziom'
  },
  {
    id: 'znacznik-dla-znajomych',
    rodzaj: 'nowe',
    tytul: 'Znacznik widzą też znajomi',
    opis: 'Postaw znacznik na mapie, a znajomi zobaczą chorągiewkę z twoim imieniem, u siebie na mapie i w świecie. Wyłącza to guzik z ludzikami na mapie.',
    gdzie: [{panel: 'mapa'}],
    obraz: 'mapa'
  },
  {
    id: 'tankowanie-widac',
    rodzaj: 'lepsze',
    tytul: 'Tankowanie widzą wszyscy',
    opis: 'Do auta przy dystrybutorze idzie wąż, a licznik pokazuje, ile jest w baku. Także u innych.',
    gdzie: [],
    obraz: 'auto'
  },
  {
    id: 'pokaz-gdzie',
    rodzaj: 'naprawione',
    tytul: '„Pokaż, gdzie jest” naprawdę pokazuje',
    opis: 'Kamera leci do pociągu, sprawy albo znajomego i widać tam cały teren, a nie białą pustkę. Wracasz guzikiem „Wróć do siebie” albo pierwszym krokiem.',
    gdzie: [{panel: 'pociagi'}, {panel: 'mapa'}],
    obraz: 'pociag'
  },
  {
    id: 'powrot-do-gry',
    rodzaj: 'lepsze',
    tytul: 'Po powrocie wiesz, co się działo',
    opis: 'Gra pokazuje, ile przyniosły czynsz i pociągi i kto coś od ciebie kupił. Pod twoją nieobecność zarabia się teraz wolniej.',
    gdzie: [],
    obraz: 'moneta'
  },
  {
    id: 'pelny-ekran',
    rodzaj: 'nowe',
    tytul: 'Pełny ekran jednym kliknięciem',
    opis: 'Przycisk z monitorem jest obok mapki, a na telefonie w menu. Działa też tam, gdzie F11 nic nie robi.',
    gdzie: [{przycisk: 'ekran'}, {panel: 'ustawienia'}],
    obraz: 'ekran'
  },
  {
    id: 'wolna-mysz',
    rodzaj: 'naprawione',
    tytul: 'Rozglądanie działa w każdej przeglądarce',
    opis: 'Gdy przeglądarka nie chce schować myszy, przeciągnij nią albo przysuń ją do brzegu ekranu. Po Esc wystarczy jedno kliknięcie.',
    gdzie: [{przycisk: 'widok'}],
    obraz: 'oko'
  },
  {
    id: 'przechodnie-i-auta',
    rodzaj: 'nowe',
    tytul: 'Przechodnie patrzą na auta',
    opis: 'Ludzie i zwierzęta uskakują przed autem, ale nie każdy zdąży, a policja liczy to jak każde potrącenie. Pasy są bezpieczne.',
    gdzie: [],
    obraz: 'auto'
  },
  {
    id: 'ci-sami-ludzie',
    rodzaj: 'naprawione',
    tytul: 'Wszyscy widzą tych samych ludzi',
    opis: 'Przechodnie chodzą teraz według wspólnego zegara. Gdy ktoś nie spojrzy na tory, zobaczą to obie osoby na peronie, a nie tylko jedna.',
    gdzie: [],
    obraz: 'ludzie'
  },
  {
    id: 'auta-i-sciany',
    rodzaj: 'naprawione',
    tytul: 'Auta nie wjeżdżają już w domy',
    opis: 'Zderzak zatrzymuje się na ścianie, także w autobusie i ciężarówce, a róg domu zsuwa auto na bok. Dotyczy to też radiowozów i aut innych osób.',
    gdzie: [],
    obraz: 'auto'
  }
] satisfies readonly Nowosc[]
