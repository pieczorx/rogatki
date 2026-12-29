import type {Nowosc} from '../typy.ts'

export default [
  {
    id: 'szczyty',
    rodzaj: 'nowe',
    tytul: 'Na górę da się wejść',
    opis: 'Trójkąty na mapie to szczyty, a prowadzi do nich biało-czerwony szlak. Za pierwsze wejście jest nagroda i widok na pół gminy.',
    gdzie: [{panel: 'mapa'}],
    obraz: 'szczyt',
    wielka: true
  },
  {
    id: 'dlugie-mosty',
    rodzaj: 'nowe',
    tytul: 'Mosty przez całe jezioro',
    opis: 'Siedem nowych, najdłuższe na 40 pól. Im wyższy, tym większy statek przejdzie pod spodem.',
    gdzie: [{panel: 'mosty'}, {przycisk: 'most'}],
    obraz: 'most-dlugi',
    wielka: true
  },
  {
    id: 'tunel-drogowy',
    rodzaj: 'nowe',
    tytul: 'Droga przebije się przez górę',
    opis: 'Poprowadź ją prosto w skałę, a tunel zrobi się sam. Potrzebny 4. poziom i trochę oszczędności.',
    gdzie: [{przycisk: 'droga'}],
    obraz: 'tunel'
  },
  {
    id: 'album-gory',
    rodzaj: 'nowe',
    tytul: 'Nowa strona albumu: Góry',
    opis: 'Siedem pieczątek za wejścia na szczyty, w tym jedna nocą i jedna w śniegu.',
    gdzie: [{panel: 'album', karta: 'gory'}],
    obraz: 'album'
  },
  {
    id: 'gorskie-znaleziska',
    rodzaj: 'nowe',
    tytul: 'Szarotka, kryształ i zgubiony kijek',
    opis: 'Leżą tylko wysoko, przy szlakach i na zboczach. Drugi kijek ma właściciel.',
    gdzie: [],
    obraz: 'plecak'
  },
  {
    id: 'kamera-w-tunelu',
    rodzaj: 'lepsze',
    tytul: 'W tunelu widać, dokąd idziesz',
    opis: 'Kamera zza pleców zostaje w środku, a w widoku z góry skała nad tobą się rozsuwa.',
    gdzie: [],
    obraz: 'oko'
  },
  {
    id: 'domy-z-drogi',
    rodzaj: 'naprawione',
    tytul: 'Domy nie stoją już na środku drogi',
    opis: 'Chaty gminy przeniosły się na pobocze razem z lokatorami. Kupionych domów nikt nie ruszał.',
    gdzie: [],
    obraz: 'dom'
  },
  {
    id: 'zloza-z-drogi',
    rodzaj: 'naprawione',
    tytul: 'Drewno nie leży już na jezdni',
    opis: 'Złoża zniknęły z dróg i torów. Te, przy których stoi czyjaś kopalnia, zostały.',
    gdzie: [],
    obraz: 'towary'
  }
] satisfies readonly Nowosc[]
