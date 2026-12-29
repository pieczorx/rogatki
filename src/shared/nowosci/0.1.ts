import type {Wersja} from './typy.ts'

export default {
  id: '0.1',
  nazwa: 'Pierwsza gra',
  dzien: '2026-12-27',
  opis: 'Tory, drezyna, rogatki i wspólny świat, w którym wszyscy budują naraz.',
  nowosci: [
    {
      id: '0.1-tory',
      rodzaj: 'nowe',
      tytul: 'Tory od wsi do wsi',
      opis: 'Kładziesz szyny, stawiasz dwa przystanki i wozisz ludzi. Drezyna przyjeżdża gratis.',
      gdzie: [{przycisk: 'tory'}],
      obraz: 'tory',
      wielka: true
    },
    {
      id: '0.1-rogatki',
      rodzaj: 'nowe',
      tytul: 'Przejazdy z rogatkami',
      opis: 'Tam, gdzie tor przecina drogę, staje szlaban. Kto na nim utknie, tego trzeba ratować.',
      gdzie: [],
      obraz: 'przejazd',
      wielka: true
    },
    {
      id: '0.1-maszynista',
      rodzaj: 'nowe',
      tytul: 'Maszyniści',
      opis: 'Zatrudnij maszynistę, a pociąg pojedzie sam i zarobi, gdy ciebie nie ma.',
      gdzie: [{przycisk: 'pociagi'}],
      obraz: 'pociagi'
    },
    {
      id: '0.1-pogoda',
      rodzaj: 'nowe',
      tytul: 'Pory roku i pogoda',
      opis: 'Śnieg, deszcz, mgła i noc z latarniami. Wszyscy mają tę samą.',
      gdzie: [{panel: 'kalendarz'}],
      obraz: 'kalendarz'
    },
    {
      id: '0.1-zabawy',
      rodzaj: 'nowe',
      tytul: 'Ryby, śnieżki i wyścigi',
      opis: 'Do tego album ze zdjęciami i zlecenia. Kolej nie musi być na serio.',
      gdzie: [{panel: 'album'}],
      obraz: 'album'
    }
  ]
} satisfies Wersja
