import {existsSync, mkdirSync, readdirSync, renameSync, rmSync} from 'node:fs'
import {basename, dirname, join} from 'node:path'
import {DatabaseSync} from 'node:sqlite'

/**
 * Statystyki leżą w osobnym pliku obok świata. Świat bez nich działa dalej, a kto chce je skasować, usuwa jeden plik.
 * Kolumna `dzien` to numer doby w Warszawie (dni.ts). Opis tabel jest w docs/ANALITYKA.md.
 */

/** Czym był jeden odczytany adres */
export const RODZAJ = {strona: 0, gra: 1, api: 2, plik: 3, brak: 4, przekierowanie: 5, panel: 6, wgrze: 7} as const
/** Kto odwiedził: dopóki nie odezwie się skrypt strony albo gra, nie wiadomo, czy to człowiek */
export const KTO = {niepewny: 0, czlowiek: 1, bot: 2, pominiety: 3} as const
/** Do czego doszło w trakcie wizyty */
export const WYNIK = {grala: 1, postac: 2, konto: 4, zakup: 8} as const
/** Skąd wiadomo, że to człowiek */
export const DOWOD = {skrypt: 1, gra: 2} as const

const SCHEMAT = `
  CREATE TABLE IF NOT EXISTS goscie (
    id INTEGER PRIMARY KEY,
    klucz BLOB NOT NULL UNIQUE,
    ip TEXT NOT NULL,
    agent TEXT NOT NULL,
    naglowki INTEGER,
    kraj TEXT NOT NULL,
    pewny INTEGER NOT NULL,
    jezyk TEXT NOT NULL,
    urzadzenie TEXT NOT NULL,
    przegladarka TEXT NOT NULL,
    system TEXT NOT NULL,
    bot TEXT NOT NULL,
    dowod INTEGER NOT NULL DEFAULT 0,
    pominiety INTEGER NOT NULL DEFAULT 0,
    gracz INTEGER,
    pierwszy INTEGER NOT NULL,
    ostatni INTEGER NOT NULL
  );
  CREATE INDEX IF NOT EXISTS goscie_ip ON goscie (ip);
  CREATE INDEX IF NOT EXISTS goscie_gracz ON goscie (gracz) WHERE gracz IS NOT NULL;
  CREATE INDEX IF NOT EXISTS goscie_ostatni ON goscie (ostatni);
  CREATE TABLE IF NOT EXISTS naglowki (id INTEGER PRIMARY KEY, tekst TEXT NOT NULL UNIQUE);
  CREATE TABLE IF NOT EXISTS sciezki (id INTEGER PRIMARY KEY, tekst TEXT NOT NULL UNIQUE);

  CREATE TABLE IF NOT EXISTS wizyty (
    id INTEGER PRIMARY KEY,
    gosc INTEGER NOT NULL,
    osoba INTEGER,
    kto INTEGER NOT NULL,
    dzien INTEGER NOT NULL,
    start INTEGER NOT NULL,
    koniec INTEGER NOT NULL,
    ip TEXT NOT NULL,
    wejscie INTEGER NOT NULL,
    wyjscie INTEGER NOT NULL,
    strony INTEGER NOT NULL DEFAULT 0,
    kanal TEXT NOT NULL,
    zrodlo TEXT NOT NULL,
    odsylacz TEXT,
    utm_source TEXT,
    utm_medium TEXT,
    utm_campaign TEXT,
    utm_content TEXT,
    utm_term TEXT,
    klik TEXT,
    gracz INTEGER,
    wynik INTEGER NOT NULL DEFAULT 0
  );
  CREATE INDEX IF NOT EXISTS wizyty_dzien ON wizyty (dzien, kto);
  CREATE INDEX IF NOT EXISTS wizyty_gosc ON wizyty (gosc, start);
  CREATE INDEX IF NOT EXISTS wizyty_osoba ON wizyty (osoba) WHERE osoba IS NOT NULL;
  CREATE INDEX IF NOT EXISTS wizyty_gracz ON wizyty (gracz, start) WHERE gracz IS NOT NULL;

  CREATE TABLE IF NOT EXISTS zadania (
    id INTEGER PRIMARY KEY,
    czas INTEGER NOT NULL,
    dzien INTEGER NOT NULL,
    gosc INTEGER NOT NULL,
    wizyta INTEGER,
    rodzaj INTEGER NOT NULL,
    sciezka INTEGER NOT NULL,
    metoda TEXT,
    status INTEGER NOT NULL,
    ms INTEGER NOT NULL,
    zapytanie TEXT,
    odsylacz TEXT,
    naglowki INTEGER
  );
  CREATE INDEX IF NOT EXISTS zadania_dzien ON zadania (dzien, rodzaj, sciezka);
  CREATE INDEX IF NOT EXISTS zadania_gosc ON zadania (gosc, czas);

  CREATE TABLE IF NOT EXISTS sesje (
    id INTEGER PRIMARY KEY,
    gracz INTEGER NOT NULL,
    gosc INTEGER,
    wizyta INTEGER,
    dzien INTEGER NOT NULL,
    start INTEGER NOT NULL,
    koniec INTEGER NOT NULL,
    trwa INTEGER NOT NULL DEFAULT 1,
    powod TEXT,
    wersja TEXT NOT NULL,
    poziom_od INTEGER NOT NULL,
    poziom_do INTEGER NOT NULL
  );
  CREATE INDEX IF NOT EXISTS sesje_dzien ON sesje (dzien);
  CREATE INDEX IF NOT EXISTS sesje_gracz ON sesje (gracz, start);
  CREATE INDEX IF NOT EXISTS sesje_trwa ON sesje (trwa) WHERE trwa = 1;
  CREATE TABLE IF NOT EXISTS obecnosc (
    dzien INTEGER NOT NULL, gracz INTEGER NOT NULL, sekundy INTEGER NOT NULL, sesje INTEGER NOT NULL, poziom INTEGER NOT NULL,
    PRIMARY KEY (dzien, gracz)
  ) WITHOUT ROWID;
  CREATE INDEX IF NOT EXISTS obecnosc_gracz ON obecnosc (gracz, dzien);
  CREATE TABLE IF NOT EXISTS gracze (
    id INTEGER PRIMARY KEY,
    dzien INTEGER NOT NULL,
    nowy INTEGER NOT NULL,
    kanal TEXT NOT NULL,
    zrodlo TEXT NOT NULL,
    kampania TEXT,
    wejscie INTEGER
  );
  CREATE INDEX IF NOT EXISTS gracze_dzien ON gracze (dzien);
  CREATE TABLE IF NOT EXISTS zdarzenia (
    id INTEGER PRIMARY KEY,
    czas INTEGER NOT NULL,
    dzien INTEGER NOT NULL,
    nazwa TEXT NOT NULL,
    gracz INTEGER,
    co TEXT NOT NULL,
    ile INTEGER NOT NULL,
    grosze INTEGER,
    waluta TEXT
  );
  CREATE INDEX IF NOT EXISTS zdarzenia_dzien ON zdarzenia (dzien, nazwa, co);
  CREATE INDEX IF NOT EXISTS zdarzenia_gracz ON zdarzenia (gracz, czas) WHERE gracz IS NOT NULL;

  CREATE TABLE IF NOT EXISTS osoby (
    id INTEGER PRIMARY KEY,
    nr TEXT NOT NULL UNIQUE,
    zgoda_do INTEGER NOT NULL,
    wersja INTEGER NOT NULL,
    gracz INTEGER,
    pierwszy INTEGER NOT NULL,
    ostatni INTEGER NOT NULL,
    pierwsze_zrodlo TEXT,
    pierwsze_kiedy INTEGER,
    ostatnie_zrodlo TEXT,
    ostatnie_kiedy INTEGER
  );
  CREATE TABLE IF NOT EXISTS zachowania (
    id INTEGER PRIMARY KEY,
    czas INTEGER NOT NULL,
    dzien INTEGER NOT NULL,
    osoba INTEGER NOT NULL,
    wizyta INTEGER,
    rodzaj TEXT NOT NULL,
    wgrze INTEGER NOT NULL,
    sciezka INTEGER NOT NULL,
    co TEXT,
    cel TEXT,
    ile REAL,
    x INTEGER,
    y INTEGER
  );
  CREATE INDEX IF NOT EXISTS zachowania_dzien ON zachowania (dzien, rodzaj, sciezka);
  CREATE INDEX IF NOT EXISTS zachowania_osoba ON zachowania (osoba, czas);
  CREATE TABLE IF NOT EXISTS zgody (
    id INTEGER PRIMARY KEY,
    czas INTEGER NOT NULL,
    dzien INTEGER NOT NULL,
    slad TEXT,
    statystyki INTEGER NOT NULL,
    reklamy INTEGER,
    jak TEXT NOT NULL,
    gdzie TEXT NOT NULL,
    jezyk TEXT NOT NULL,
    wersja INTEGER NOT NULL,
    gpc INTEGER NOT NULL,
    urzadzenie TEXT NOT NULL,
    kraj TEXT NOT NULL
  );
  CREATE INDEX IF NOT EXISTS zgody_dzien ON zgody (dzien);

  CREATE TABLE IF NOT EXISTS bledy (
    id INTEGER PRIMARY KEY,
    klucz BLOB NOT NULL UNIQUE,
    gdzie TEXT NOT NULL,
    tekst TEXT NOT NULL,
    stos TEXT NOT NULL,
    sciezka TEXT NOT NULL,
    przegladarka TEXT NOT NULL,
    wersja TEXT NOT NULL,
    pierwszy INTEGER NOT NULL,
    ostatni INTEGER NOT NULL
  );
  CREATE TABLE IF NOT EXISTS bledy_dni (
    dzien INTEGER NOT NULL, blad INTEGER NOT NULL, ile INTEGER NOT NULL, PRIMARY KEY (dzien, blad)
  ) WITHOUT ROWID;
  CREATE TABLE IF NOT EXISTS zdrowie (
    kubelek INTEGER PRIMARY KEY,
    dzien INTEGER NOT NULL,
    pomiary INTEGER NOT NULL,
    online INTEGER NOT NULL,
    pociagi INTEGER NOT NULL,
    takt REAL NOT NULL,
    p99 REAL NOT NULL,
    najgorszy REAL NOT NULL,
    zapis REAL NOT NULL,
    opoznienie REAL NOT NULL,
    cpu REAL NOT NULL,
    pamiec REAL NOT NULL,
    sterta REAL NOT NULL,
    zgubione INTEGER NOT NULL
  );
  CREATE INDEX IF NOT EXISTS zdrowie_dzien ON zdrowie (dzien);
  CREATE TABLE IF NOT EXISTS dni (
    dzien INTEGER NOT NULL, nazwa TEXT NOT NULL, co TEXT NOT NULL, ile INTEGER NOT NULL, PRIMARY KEY (dzien, nazwa, co)
  ) WITHOUT ROWID;
  CREATE TABLE IF NOT EXISTS wykluczenia (
    rodzaj TEXT NOT NULL, wartosc TEXT NOT NULL, czas INTEGER NOT NULL, PRIMARY KEY (rodzaj, wartosc)
  ) WITHOUT ROWID;
  CREATE TABLE IF NOT EXISTS ustawienia (nazwa TEXT PRIMARY KEY, ile INTEGER NOT NULL) WITHOUT ROWID;
`

/** Zmiana tabel: podnieś numer i dopisz krok, który ze starego pliku robi nowy */
const WERSJA = 1

function przygotuj(plik: string): DatabaseSync {
  const db = new DatabaseSync(plik)
  try {
    db.exec('PRAGMA busy_timeout = 3000; PRAGMA auto_vacuum = INCREMENTAL; PRAGMA journal_mode = WAL; PRAGMA synchronous = NORMAL')
    db.exec('PRAGMA journal_size_limit = 16777216; PRAGMA cache_size = -16000; PRAGMA temp_store = MEMORY')
    const {user_version: jest} = db.prepare('PRAGMA user_version').get() as {user_version: number}
    if (jest > WERSJA) throw new Error(`Plik statystyk jest z nowszej wersji gry (${jest})`)
    db.exec(SCHEMAT)
    db.exec(`PRAGMA user_version = ${WERSJA}`)
    return db
  } catch (error) {
    db.close()
    throw error
  }
}

/** Otwiera plik statystyk do pisania. Uszkodzony odkłada na bok i zaczyna nowy: gra ma się o tym tylko dowiedzieć z dziennika. */
export function otworz(plik: string, teraz = Date.now()): DatabaseSync {
  if (plik !== ':memory:') mkdirSync(dirname(plik), {recursive: true})
  try {
    return przygotuj(plik)
  } catch (error) {
    const kod = (error as {errcode?: number}).errcode
    // 11 i 26 w SQLite: plik uszkodzony albo to wcale nie jest baza
    if (plik === ':memory:' || (kod !== 11 && kod !== 26)) throw error
    console.error('[statystyki] plik jest uszkodzony, zaczynam nowy:', error instanceof Error ? error.message : error)
    for (const koncowka of ['', '-wal', '-shm'])
      if (existsSync(plik + koncowka)) renameSync(plik + koncowka, `${plik}.zepsuta-${teraz}${koncowka}`)
    return przygotuj(plik)
  }
}

/** Odłożony plik służy tylko do szukania przyczyny, a leżą w nim cudze adresy IP, więc po miesiącu znika */
export function usunZepsute(plik: string, teraz: number): void {
  const poczatek = `${basename(plik)}.zepsuta-`
  for (const nazwa of readdirSync(dirname(plik)))
    if (nazwa.startsWith(poczatek) && Number.parseInt(nazwa.slice(poczatek.length), 10) < teraz - 30 * 86_400_000)
      rmSync(join(dirname(plik), nazwa), {force: true})
}

/** Do oglądania: z tego połączenia nie da się nic zmienić */
export function doCzytania(plik: string): DatabaseSync {
  const db = new DatabaseSync(plik, {readOnly: true})
  db.exec('PRAGMA busy_timeout = 3000; PRAGMA cache_size = -32000; PRAGMA temp_store = MEMORY; PRAGMA query_only = 1')
  const {user_version: gotowa} = db.prepare('PRAGMA user_version').get() as {user_version: number}
  if (gotowa) return db
  db.close()
  throw new Error('Tabele statystyk jeszcze nie powstały')
}
