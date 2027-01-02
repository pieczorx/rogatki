import type {Wersja} from './typy.ts'

export default {
  id: '0.11.7',
  nazwa: 'Roboty drogowe pod kołami',
  dzien: '2027-01-02',
  opis: 'Stojący autobus nie gubi drogi, gdy ktoś przebuduje pod nim ulicę.',
  nowosci: [
    {
      id: '0.11.7-przebudowa',
      rodzaj: 'naprawione',
      tytul: 'Przebudowa ulicy nie więzi autobusu',
      opis: 'Autobus, pod którym ulica zmieniła pasy, sam staje na nowym. Jeśli twój nie widział żadnego przystanku, ułóż mu kurs jeszcze raz.',
      gdzie: [{panel: 'pociag', karta: 'kurs'}],
      obraz: 'autobus'
    }
  ]
} satisfies Wersja
