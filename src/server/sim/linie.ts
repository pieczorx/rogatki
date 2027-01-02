import {LINIA_MAX, oznaczenie, przystankiKursu, tenSamKurs, wolnyNumer} from '../../shared/linia.ts'
import {msg} from '../../shared/i18n/tlumacz.ts'
import {vulgar} from '../../shared/slownictwo.ts'
import {type Game, refuse} from '../game.ts'
import type {Train} from '../types.ts'
import {showStatek} from './statki.ts'

/**
 * Numery linii. Automatyczny idzie za kursem: ten sam kurs to ten sam numer, a nowy kurs dostaje pierwszy wolny.
 * Wpisany przez gracza (`wlasna`) zostaje, dopóki gracz go nie skasuje.
 */

/** Wszystko, co wozi ludzi u tego gracza, razem z garażem i promami */
const tabor = (g: Game, owner: number): Train[] => [...g.world.pojazdy(), ...g.world.garaz.values()].filter(t => t.owner === owner)

/** Po każdej zmianie kursu, którą zrobił gracz. Przystanek dopisany do kursu przez samą grę numeru nie zmienia. */
export function nadajLinie(g: Game, t: Train): void {
  if (t.wlasna) return
  if (t.stops.length < 2) {
    delete t.linia
    return
  }
  const inne = tabor(g, t.owner).filter(o => o !== t && o.linia !== undefined)
  const brat = inne.find(o => tenSamKurs(o, t))
  const zajete = new Set(inne.map(o => o.linia!))
  t.linia = brat?.linia ?? (t.linia !== undefined && !zajete.has(t.linia) ? t.linia : wolnyNumer(t.layer, zajete))
}

/** Kursy sprzed numerów linii dostają je przy starcie serwera */
export function ponumeruj(g: Game): void {
  for (const t of [...g.world.pojazdy(), ...g.world.garaz.values()]) {
    if (t.linia !== undefined || t.stops.length < 2) continue
    nadajLinie(g, t)
    zapisz(g, t)
  }
}

/** Po połączeniu postaci dwie różne linie mogą mieć ten sam numer, a jedna wspólna dwa. Numery wpisane przez gracza zostają. */
export function uporzadkujLinie(g: Game, owner: number): void {
  const wszystkie = tabor(g, owner).filter(t => t.stops.length > 1)
  const linie = Map.groupBy(
    wszystkie.filter(t => !t.wlasna),
    przystankiKursu
  )
  const uzyte = new Set(wszystkie.flatMap(t => t.linia ?? []))
  const rozdane = new Set<string>()
  for (const pojazdy of linie.values()) {
    const numer = pojazdy.find(t => t.linia !== undefined && !rozdane.has(t.linia))?.linia ?? wolnyNumer(pojazdy[0]!.layer, uzyte)
    uzyte.add(numer)
    rozdane.add(numer)
    for (const t of pojazdy) {
      if (t.linia === numer) continue
      t.linia = numer
      zapisz(g, t)
    }
  }
}

function zapisz(g: Game, t: Train): void {
  g.world.touch('pociag', t)
  const statek = g.world.promy.get(t.id)
  if (statek) showStatek(g, statek)
  else if (!t.garaz) g.trainsChanged.add(t)
}

/** Kurs wzięty od innego pojazdu przychodzi razem z jego numerem, także wpisanym ręcznie i także do kogoś, kto miał własny */
export function numerJak(g: Game, t: Train, from: Train): void {
  delete t.wlasna
  if (from.linia === undefined) nadajLinie(g, t)
  else Object.assign(t, {linia: from.linia, ...(from.wlasna && {wlasna: true})})
  zapisz(g, t)
}

/** Ten sam kurs, ale osobny numer: zostaje dawny, a kto żadnego nie miał, dostaje pierwszy wolny */
export function numerOsobny(g: Game, t: Train, dawny: string | undefined): void {
  const zajete = new Set(tabor(g, t.owner).flatMap(o => (o === t ? [] : (o.linia ?? []))))
  Object.assign(t, {linia: dawny ?? wolnyNumer(t.layer, zajete), wlasna: true})
  zapisz(g, t)
}

/** Gracz wpisuje oznaczenie, a pusty napis wraca do numeru z kursu. `wszystkie` zmienia całą linię, a nie tylko ten pojazd. */
export function wpiszLinie(g: Game, t: Train, raw: unknown, wszystkie: boolean): void {
  const pusto = typeof raw === 'string' && !raw.trim()
  const linia = pusto ? null : oznaczenie(raw)
  if (!pusto && linia === null)
    refuse(msg('Numer linii to najwyżej {n} {n|znak|znaki|znaków}: litery, cyfry i kreska w środku', {n: LINIA_MAX}))
  if (linia !== null && vulgar(linia)) refuse('Tego na tablicy nie napiszemy. Dzieci czytają.')
  const zmieniane = [t, ...(wszystkie ? tabor(g, t.owner).filter(o => tenSamKurs(o, t)) : [])]
  for (const o of zmieniane) {
    delete o.wlasna
    delete o.linia
  }
  for (const o of zmieniane) {
    if (linia === null) nadajLinie(g, o)
    else Object.assign(o, {linia, wlasna: true})
    zapisz(g, o)
  }
}
