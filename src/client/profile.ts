import {reactive, watch} from 'vue'
import {ANIMAL_IDS, type AnimalLook, cleanLook, cleanName, FUR_COUNT, GLASSES, HATS, isHuman, OUTFITS} from '../shared/characters.ts'
import type {LangId} from '../shared/i18n/jezyki.ts'
import {lang} from '../shared/i18n/tlumacz.ts'
import {cleanCountry, guessCountry} from '../shared/kraje.ts'
import {BEARDS, BODIES, type BodyLook, bodyPrice, CAVE_WEAR, FACES, HAIR_COLORS, HAIRS, type HumanLook, SKINS} from '../shared/ludzie.ts'
import type {Profile as SaidProfile} from '../shared/protocol.ts'
import {GOTOWI} from './ui/gotowi.ts'

/** Wpis w `wiem`: na tym urządzeniu ktoś już biegał, więc nie trzeba tłumaczyć jak */
export const BIEG = 'bieg'

const PROFILE = 'wykolejka-profil'
const KEY = 'wykolejka-klucz'

const pick = <T>(list: readonly T[]): T => list[Math.floor(Math.random() * list.length)]!

/** Imiona na dobry początek. W każdym języku są inne, bo śmieszy co innego. */
const NAMES: Record<LangId, readonly string[]> = {
  en: [
    'Leaf on the Line',
    'Replacement Bus',
    'Fare Dodger',
    'Lost Luggage',
    'Cold Pasty',
    'Mild Delay',
    'Quiet Coach',
    'Platform 4a',
    'Buffer Stop',
    'Signal Failure'
  ],
  pl: ['Gapowicz', 'Zwrotniczy', 'Kasa nr 3', 'Semafor', 'Podkład', 'Dróżnik', 'Bagaż', 'Pan z Kanapką', 'Rozkład', 'Peron 4a']
}

const keys = <T extends string>(o: Record<T, unknown>): T[] => Object.keys(o) as T[]
const roll = (count: number): number => Math.floor(Math.random() * count)

/** Przechodzień ze sceny: zwierzę w czymkolwiek */
export const randomAnimal = (): AnimalLook => ({
  animal: pick(ANIMAL_IDS),
  fur: roll(FUR_COUNT),
  hat: pick(keys(HATS)),
  glasses: Math.random() < 0.45 ? 'brak' : pick(keys(GLASSES)),
  outfit: pick(keys(OUTFITS))
})

/** Losowe ciało; zielona skóra i różowe włosy trafiają się rzadko, żeby śmieszyły */
export const randomBody = (): BodyLook => ({
  body: pick(keys(BODIES)),
  skin: roll(Math.random() < 0.85 ? 12 : SKINS.length),
  face: roll(FACES.length),
  hair: pick(keys(HAIRS)),
  hairColor: roll(Math.random() < 0.85 ? 12 : HAIR_COLORS.length),
  beard: Math.random() < 0.5 ? 'brak' : pick(keys(BEARDS))
})

function readStore(name: string): string | null {
  try {
    return localStorage.getItem(name)
  } catch {
    return null
  }
}

function writeStore(name: string, value: string): void {
  try {
    localStorage.setItem(name, value)
  } catch {
    // Tryb prywatny: postać działa do zamknięcia karty
  }
}

interface Profile {
  name: string
  look: HumanLook
  /** Kod kraju; pusty = „nie powiem” */
  country: string
  /** Na ekranie startowym coś zmieniono, a serwer jeszcze o tym nie wie */
  edited: boolean
  /** Końcówka klucza postaci, do której należą to imię i wygląd; null, dopóki nikt stąd nie wszedł do gry */
  czyj: string | null
  /** Za nowe ciało już się płaci, więc zmienia je tylko lustro w grze */
  paid: boolean
  sound: number
  music: number
  /** Głośność całej gry: mnoży oba suwaki powyżej */
  glos: number
  /** Wyciszone jednym przyciskiem; suwaki zostają tam, gdzie były */
  cisza: boolean
  /** Cienie i woda w wyższej jakości; null = gra dobiera sama */
  quality: 'niska' | 'wysoka' | null
  /** Bez krwi po potrąceniu zostają konfetti i pierze */
  blood: boolean
  /** Auto samo trzyma się pasa i łuku, dopóki ktoś nie kręci po swojemu */
  prowadzi: boolean
  /** Objaśnienia z „Jak to działa?”, które już się tu pokazały */
  wiem: string[]
  /** Znajomi widzą mój znacznik na swojej mapie */
  znacznik: boolean
  /** Nawigacja prowadzi tylko własnymi pojazdami, bo za cudze się płaci */
  bezOplat: boolean
  /** Jak szybko wskaźnik przy brzegu ekranu przesuwa widok z narzędziem w ręku; 0 = wcale */
  brzeg: 0 | 1 | 2 | 3
  /** Rozwinięta lista spraw pobocznych; null = zwinięta tylko do pierwszej linii */
  poboczne: boolean | null
}

let key = readStore(KEY)
const koncowka = (): string | null => key?.slice(-8) || null

function read(): Profile {
  let saved: Partial<Record<keyof Profile, unknown>> = {}
  try {
    saved = (JSON.parse(readStore(PROFILE) ?? '{}') ?? {}) as typeof saved
  } catch {
    // Uszkodzony zapis: zaczynamy od nowa
  }
  // Kto grał zwierzęciem, dostaje nowe ciało, a serwer oddaje mu jego czapki i stroje w szafie
  const look = saved.look ? cleanLook(saved.look) : null
  const human = look && isHuman(look) ? look : null
  const volume = (v: unknown, fallback: number): number => (typeof v === 'number' && v >= 0 && v <= 1 ? v : fallback)
  return {
    name: cleanName(saved.name, pick(NAMES[lang()])),
    look: human ?? {...pick(GOTOWI).cialo, wear: CAVE_WEAR},
    country: typeof saved.country === 'string' ? cleanCountry(saved.country) : guessCountry(navigator.languages),
    edited: saved.edited === true || !human,
    // Starszy zapis tego nie mówi, ale skoro nic nie czekało na wysłanie, to imię i wygląd przyszły z serwera
    czyj: typeof saved.czyj === 'string' ? saved.czyj : saved.czyj === undefined && saved.edited === false ? koncowka() : null,
    paid: saved.paid === true && human !== null,
    sound: volume(saved.sound, 0.7),
    music: volume(saved.music, 0.35),
    glos: volume(saved.glos, 1),
    cisza: saved.cisza === true,
    quality: saved.quality === 'niska' || saved.quality === 'wysoka' ? saved.quality : null,
    blood: saved.blood !== false,
    prowadzi: saved.prowadzi !== false,
    wiem: Array.isArray(saved.wiem) ? saved.wiem.filter(id => typeof id === 'string').slice(0, 100) : [],
    znacznik: saved.znacznik !== false,
    bezOplat: saved.bezOplat === true,
    brzeg: saved.brzeg === 0 || saved.brzeg === 1 || saved.brzeg === 3 ? saved.brzeg : 2,
    poboczne: typeof saved.poboczne === 'boolean' ? saved.poboczne : null
  }
}

export const profile = reactive(read())
watch(profile, value => writeStore(PROFILE, JSON.stringify(value)), {deep: true, immediate: true})

/** Ile naprawdę słychać: efekty i muzyka, od 0 do 1 */
export const glosnosc = (): [efekty: number, muzyka: number] =>
  profile.cisza ? [0, 0] : [profile.sound * profile.glos, profile.music * profile.glos]

/** Jedyny dowód, że to ta sama osoba. Kto go ma, ten ma postać, więc nie pokazujemy go poza ustawieniami. */
export function secretKey(): string {
  if (!key || key.length < 16) useKey([...crypto.getRandomValues(new Uint8Array(20))].map(b => b.toString(16).padStart(2, '0')).join(''))
  return key!
}

/** To urządzenie przestaje być kimkolwiek. Głośność, jakość obrazu i sterowanie zostają, bo są jego, a nie postaci. */
export function forgetMe(): void {
  const {sound, music, glos, cisza, quality, blood, prowadzi, brzeg} = profile
  useKey('')
  writeStore(PROFILE, JSON.stringify({sound, music, glos, cisza, quality, blood, prowadzi, brzeg}))
}

export function useKey(value: string): void {
  key = value.trim()
  writeStore(KEY, key)
}

/** Z tej przeglądarki ktoś już grał i dalej tu mieszka */
export const maPostac = (): boolean => profile.czyj !== null && profile.czyj === koncowka()

/** Czy znana postać ma się przebrać. Zmiany zrobione przy innym kluczu były dla kogo innego. */
export const przebrana = (): boolean => profile.edited && maPostac()

/** Serwer mówi, kim naprawdę jest postać z tego klucza */
export function poznaj({name, look, country}: SaidProfile, level: number): void {
  // Kto ostatnio grał zwierzęciem, dopiero wybierze sobie ciało
  Object.assign(profile, {
    name,
    look: isHuman(look) ? look : profile.look,
    country,
    edited: false,
    paid: bodyPrice(level) > 0,
    czyj: koncowka()
  })
}
