import {reactive, watch} from 'vue'
import {pieces, wearable} from '../shared/catalog/rzeczy.ts'
import {ANIMAL_IDS, cleanLook, cleanName, DEFAULT_LOOK, FUR_COUNT, GLASSES, HATS, type Look, OUTFITS} from '../shared/characters.ts'
import type {LangId} from '../shared/i18n/jezyki.ts'
import {lang} from '../shared/i18n/tlumacz.ts'
import {cleanCountry, guessCountry} from '../shared/kraje.ts'

const PROFILE = 'rogatki-profil'
const KEY = 'rogatki-klucz'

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

/** Losuje z tego, co się ma w szafie. `all` to przechodnie ze sceny: oni za nic nie płacą. */
export function randomLook(all = false, wardrobe: readonly string[] = []): Look {
  const look = (): Look => ({
    animal: pick(ANIMAL_IDS),
    fur: Math.floor(Math.random() * FUR_COUNT),
    hat: pick(Object.keys(HATS)) as Look['hat'],
    glasses: Math.random() < 0.45 ? 'brak' : (pick(Object.keys(GLASSES)) as Look['glasses']),
    outfit: pick(Object.keys(OUTFITS)) as Look['outfit']
  })
  let made = look()
  while (!all && !pieces(made).every(p => wearable(p, wardrobe))) made = look()
  return made
}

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
  look: Look
  /** Kod kraju; pusty = „nie powiem” */
  country: string
  /** Na ekranie startowym coś zmieniono, a serwer jeszcze o tym nie wie */
  edited: boolean
  sound: number
  music: number
  /** Cienie i woda w wyższej jakości; null = gra dobiera sama */
  quality: 'niska' | 'wysoka' | null
  /** Bez krwi po potrąceniu zostają konfetti i pierze */
  blood: boolean
}

function read(): Profile {
  let saved: Partial<Record<keyof Profile, unknown>> = {}
  try {
    saved = (JSON.parse(readStore(PROFILE) ?? '{}') ?? {}) as typeof saved
  } catch {
    // Uszkodzony zapis: zaczynamy od nowa
  }
  const volume = (v: unknown, fallback: number): number => (typeof v === 'number' && v >= 0 && v <= 1 ? v : fallback)
  return {
    name: cleanName(saved.name, pick(NAMES[lang()])),
    look: saved.look ? cleanLook(saved.look) : {...DEFAULT_LOOK, ...randomLook()},
    country: typeof saved.country === 'string' ? cleanCountry(saved.country) : guessCountry(navigator.languages),
    edited: saved.edited === true,
    sound: volume(saved.sound, 0.7),
    music: volume(saved.music, 0.35),
    quality: saved.quality === 'niska' || saved.quality === 'wysoka' ? saved.quality : null,
    blood: saved.blood !== false
  }
}

export const profile = reactive(read())
watch(profile, value => writeStore(PROFILE, JSON.stringify(value)), {deep: true, immediate: true})

let key = readStore(KEY)

/** Jedyny dowód, że to ta sama osoba. Kto go ma, ten ma postać, więc nie pokazujemy go poza ustawieniami. */
export function secretKey(): string {
  if (!key || key.length < 16) useKey([...crypto.getRandomValues(new Uint8Array(20))].map(b => b.toString(16).padStart(2, '0')).join(''))
  return key!
}

/** To urządzenie przestaje być kimkolwiek. Głośność i jakość obrazu zostają, bo są jego, a nie postaci. */
export function forgetMe(): void {
  const {sound, music, quality, blood} = profile
  useKey('')
  writeStore(PROFILE, JSON.stringify({sound, music, quality, blood}))
}

/** Klucz z innego urządzenia: po odświeżeniu wraca tamta postać */
export function useKey(value: string): void {
  key = value.trim()
  writeStore(KEY, key)
}
