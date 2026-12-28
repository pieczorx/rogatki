import {reactive} from 'vue'
import {ochrona} from '../../shared/skutki.ts'
import {type Garment, garment} from '../../shared/catalog/ubrania.ts'
import {tr} from '../../shared/i18n/tlumacz.ts'
import {putOn, type Slot, SLOTS, type Wear} from '../../shared/ludzie.ts'
import type {ShopDetails} from '../../shared/protocol.ts'
import type {Trick} from '../render/chars/moves.ts'
import {ui} from '../state.ts'

/** Na te same działy dzieli się sklep, szafa i zakupy w telefonie */
export const DZIALY: readonly {id: string; nazwa: string; slots: readonly Slot[]}[] = [
  {id: 'glowa', nazwa: tr('Głowa'), slots: ['glowa', 'oczy']},
  {id: 'gora', nazwa: tr('Góra'), slots: ['tors', 'wierzch']},
  {id: 'dol', nazwa: tr('Dół'), slots: ['nogi']},
  {id: 'calosc', nazwa: tr('Całość'), slots: ['calosc']},
  {id: 'buty', nazwa: tr('Buty'), slots: ['stopy']},
  {id: 'dodatki', nazwa: tr('Dodatki'), slots: ['szyja', 'rece', 'plecy']}
]

export const WSZYSTKO = 'wszystko'
/** Tylko te działy, w których z podanych rzeczy coś wisi */
export function dzialyZ(ids: readonly string[]): {id: string; nazwa: string}[] {
  const slots = new Set(ids.flatMap(id => garment(id)?.slot ?? []))
  return [{id: WSZYSTKO, nazwa: tr('Wszystko')}, ...DZIALY.filter(d => d.slots.some(s => slots.has(s)))]
}
/** Czy rzecz należy do działu; „Wszystko” bierze każdą */
export function wDziale(id: string, dzial: string): boolean {
  const slots = DZIALY.find(d => d.id === dzial)?.slots
  const slot = garment(id)?.slot
  return !slots || (slot !== undefined && slots.includes(slot))
}

const RUCHY: Partial<Record<Slot, Trick>> = {
  glowa: 'czapka',
  oczy: 'okulary',
  tors: 'obrot',
  wierzch: 'obrot',
  calosc: 'obrot',
  plecy: 'obrot'
}
/** Jak postać reaguje na nową rzecz */
export const ruch = (g: Garment | undefined): Trick => RUCHY[g?.slot ?? 'nogi'] ?? 'podskok'

/** Co z tej rzeczy jest poza wyglądem. Bluza i koszulka też coś dają, ale ikonka przy wszystkim nic by nie mówiła. */
export function znaczki(g: Garment): {znak: string; opis: string}[] {
  const {warm, wet} = ochrona([g])
  return [
    ...(warm >= 0.12 ? [{znak: 'slonce', opis: tr('Ciepłe')}] : []),
    ...(wet >= 0.15 ? [{znak: 'deszcz', opis: tr('Na deszcz')}] : [])
  ]
}

/** Czyj jest sklep i ile sobie dolicza */
export function prowadzi(s: ShopDetails): string {
  if (s.owner === null) return tr('Sklep miejski, bez prowizji')
  if (s.owner === ui.me?.id) return tr('Twój sklep, kupujesz bez prowizji')
  return s.margin
    ? tr('Prowadzi: {kto}, prowizja {n}%', {kto: s.ownerName, n: Math.round(s.margin * 100)})
    : tr('Prowadzi: {kto}', {kto: s.ownerName})
}

/** Ubiór złożony z tych rzeczy, w tej kolejności, na tym, co już się ma */
export function ubior(wear: Wear, ids: readonly string[]): Wear {
  return ids.reduce((w, id) => {
    const g = garment(id)
    return g ? putOn(w, g) : w
  }, wear)
}

// --- Zapisane stroje ---

const STROJE = 'rogatki-stroje'
const ILE_STROJOW = 12

function wczytaj(): Wear[] {
  try {
    const raw: unknown = JSON.parse(localStorage.getItem(STROJE) ?? '[]')
    return Array.isArray(raw) ? raw.filter((w): w is Wear => typeof w === 'object' && w !== null).slice(0, ILE_STROJOW) : []
  } catch {
    return []
  }
}
export const stroje = reactive(wczytaj())
export const pelnoStrojow = (): boolean => stroje.length >= ILE_STROJOW

export const taSama = (a: Wear, b: Wear): boolean => SLOTS.every(s => a[s] === b[s])

function zapisz(): void {
  try {
    localStorage.setItem(STROJE, JSON.stringify(stroje))
  } catch {
    // Tryb prywatny: stroje wiszą do zamknięcia karty
  }
}
export function odlozStroj(wear: Wear): void {
  if (pelnoStrojow() || stroje.some(w => taSama(w, wear))) return
  stroje.unshift({...wear})
  zapisz()
}
export function wyrzucStroj(i: number): void {
  stroje.splice(i, 1)
  zapisz()
}
/** Strój nazywa się od tego, co w nim najbardziej widać */
export function nazwaStroju(wear: Wear): string {
  const g = garment(wear.calosc ?? wear.wierzch ?? wear.tors ?? wear.glowa ?? Object.values(wear)[0])
  return g ? tr(g.name) : tr('Nic na sobie')
}
