/** Człowiek, którym się gra. Zwierzęta zostają mieszkańcami, maszynistami i policją. */

export const BODIES = {
  zwykla: 'Zwykła',
  drobna: 'Drobna',
  wysoka: 'Wysoka',
  krepa: 'Krępa',
  okragla: 'Okrągła'
} as const
export type BodyId = keyof typeof BODIES

/** Miejsca na ubranie. `calosc` zajmuje naraz tors i nogi: sukienka, kombinezon, skóra jaskiniowca. */
export const SLOTS = ['glowa', 'oczy', 'szyja', 'tors', 'wierzch', 'nogi', 'calosc', 'stopy', 'rece', 'plecy'] as const
export type Slot = (typeof SLOTS)[number]

/** Co się ma na sobie: miejsce -> id z catalog/ubrania.ts */
export type Wear = Partial<Record<Slot, string>>

export interface HumanLook {
  /** Po tym polu poznaje się człowieka */
  body: BodyId
  /** Numery z palet w render/chars */
  skin: number
  face: number
  hair: string
  hairColor: number
  beard: string
  wear: Wear
}

/** Tak zaczyna każdy: skóra przez ramię i ani grosza więcej */
export const CAVE_WEAR: Wear = {calosc: 'u:skora-mamuta'}
