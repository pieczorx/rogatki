import type {Nowosc} from '../typy.ts'

export default [
  {
    id: '0.4-wiadukty',
    rodzaj: 'nowe',
    tytul: 'Wiadukty: tor nad torem',
    opis: 'Poprowadź tor przez przeszkodę, a gra policzy przejście w poziomie i górą. Wybierasz jednym kliknięciem.',
    gdzie: [{przycisk: 'tory'}, {przycisk: 'tramwaj'}],
    obraz: 'wiadukt',
    wielka: true
  },
  {
    id: '0.4-dwa-tory',
    rodzaj: 'nowe',
    tytul: 'Dwa tory kolejowe naraz',
    opis: 'Przełącznik na karcie torów. Przejazdy między torami powstają same, a z semaforami pociągi trzymają się prawej strony.',
    gdzie: [{przycisk: 'tory'}],
    obraz: 'mijanka'
  },
  {
    id: '0.4-drut-od-razu',
    rodzaj: 'lepsze',
    tytul: 'Tor od razu z drutem',
    opis: 'Włącz „Z drutem” na karcie torów, a trakcja zawiśnie razem z szynami. Cena na podglądzie już ją liczy.',
    gdzie: [{przycisk: 'tory'}, {przycisk: 'trakcja'}],
    obraz: 'trakcja'
  },
  {
    id: '0.4-tor-znajomego',
    rodzaj: 'naprawione',
    tytul: 'Tor łączy się z torem znajomego',
    opis: 'Pole, na którym leżą już szyny, nie wymaga kupna ziemi. Do cudzego toru wystarczy zgoda w telefonie.',
    gdzie: [{przycisk: 'tory'}],
    obraz: 'tory'
  }
] satisfies readonly Nowosc[]
