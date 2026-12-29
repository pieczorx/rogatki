import type {Nowosc} from '../typy.ts'

export default [
  {
    id: 'kurs-sam',
    rodzaj: 'nowe',
    tytul: 'Kurs układa się sam',
    opis: 'W zakładce Kurs stuknij „Ułóż sam”, a gra wybierze najlepszą linię z twoich torów. Gdy ją przedłużysz, nowe przystanki dopiszą się same.',
    gdzie: [{panel: 'pociagi'}, {panel: 'pociag', karta: 'kurs'}],
    obraz: 'maszynista',
    wielka: true
  },
  {
    id: 'dlaczego-stoi',
    rodzaj: 'nowe',
    tytul: 'Pociąg mówi, dlaczego stoi',
    opis: 'Powód masz w dymku nad pociągiem, na liście i w jego panelu. Obok jest guzik, który pokazuje miejsce, a czasem od razu podaje narzędzie.',
    gdzie: [{panel: 'pociagi'}, {panel: 'pociag'}],
    obraz: 'semafor',
    wielka: true
  },
  {
    id: 'kurs-tam-i-z-powrotem',
    rodzaj: 'nowe',
    tytul: 'Tam i z powrotem albo w kółko',
    opis: 'Każdy przystanek wpisujesz raz, a pociąg staje na nim w obie strony. Na jednym kursie mieści się ich teraz 40, a nie 12.',
    gdzie: [{panel: 'pociag', karta: 'kurs'}],
    obraz: 'stacja'
  },
  {
    id: 'kurs-dla-wielu',
    rodzaj: 'nowe',
    tytul: 'Jeden kurs dla wielu pociągów',
    opis: 'Na dole zakładki Kurs weź kurs od innego pociągu albo rozdaj swój wszystkim naraz. Maszyniści zatrudnią się przy okazji.',
    gdzie: [{panel: 'pociag', karta: 'kurs'}],
    obraz: 'pociagi'
  },
  {
    id: 'mapa-kursu',
    rodzaj: 'lepsze',
    tytul: 'Mapa kursu z przybliżaniem',
    opis: 'Przesuwaj ją, przybliżaj i stukaj w przystanki, żeby je dodać albo zdjąć. Kolejność zmienisz, przeciągając je na liście.',
    gdzie: [{panel: 'pociag', karta: 'kurs'}],
    obraz: 'mapa'
  },
  {
    id: 'pociag-z-daleka',
    rodzaj: 'lepsze',
    tytul: 'Pociągami rządzisz z daleka',
    opis: 'Kurs, maszynistę, wagony i sprzedaż załatwisz z listy pociągów, choćby skład był na drugim końcu mapy.',
    gdzie: [{panel: 'pociagi'}, {panel: 'pociag'}],
    obraz: 'telefon'
  },
  {
    id: 'wagony-w-drodze',
    rodzaj: 'nowe',
    tytul: 'Wagony doczepiają się po drodze',
    opis: 'Kup wagon albo ulepszenie w dowolnej chwili. Zamontuje się na najbliższym przystanku, a do tego czasu możesz się rozmyślić.',
    gdzie: [
      {panel: 'pociag', karta: 'sklad'},
      {panel: 'pociag', karta: 'warsztat'}
    ],
    obraz: 'towary'
  },
  {
    id: 'odeslij-zawalidroge',
    rodzaj: 'nowe',
    tytul: 'Odeślij cudzy pociąg z torów',
    opis: 'Stoi na twoim torze i ani drgnie? Podejdź i odeślij go do właściciela. Kto stoi za długo, tego laweta zabiera sama.',
    gdzie: [{panel: 'pociag'}],
    obraz: 'burz'
  },
  {
    id: 'madrzejsi-maszynisci',
    rodzaj: 'lepsze',
    tytul: 'Maszyniści rzadziej się blokują',
    opis: 'Wcześniej widzą, że ktoś jedzie z naprzeciwka, czekają na mijance i nie stają na przejazdach.',
    gdzie: [{przycisk: 'mijanka'}],
    obraz: 'mijanka'
  },
  {
    id: 'cel-na-wyswietlaczu',
    rodzaj: 'lepsze',
    tytul: 'Na czole widać, dokąd jedzie',
    opis: 'Pociąg i tramwaj z kursem mają na wyświetlaczu swój cel, a nie wiecznie Kutno.',
    gdzie: [],
    obraz: 'tramwaj'
  }
] satisfies readonly Nowosc[]
