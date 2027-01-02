import {type Msg, say} from '../shared/i18n/tlumacz.ts'
import {reactive} from 'vue'
import type {StampId} from '../shared/album.ts'
import type {GearId, GestureId} from '../shared/characters.ts'
import type {WorldEvent} from '../shared/events.ts'
import {BITE_MS, MAX_TAPS, type Pull, PULL_STEP, startPull, stepPull} from '../shared/fish.ts'
import type {Catch, Me} from '../shared/protocol.ts'
import type {Race} from '../shared/races.ts'
import {act, serverNow, toast, ui} from './state.ts'

/** Zabawy poza koleją: wędka, wydarzenia, wyścigi, gesty. Stan dla paneli i dla obrazu 3D. */

export interface Rod {
  /** Czeka na branie, bierze, trwa hol, już po wszystkim */
  state: 'czeka' | 'bierze' | 'hol' | 'wynik'
  /** Gdzie pływa spławik */
  x: number
  y: number
  ice: boolean
  /** Od kiedy trwa ten stan, zegar przeglądarki */
  since: number
  pull: {seed: number; fight: number; now: Pull} | null
  catch: Catch | null
  lost: 'zerwana' | 'uciekla' | null
}

export const party = reactive({
  event: null as WorldEvent | null,
  /** Ostatnia zapowiedź; znika sama */
  megafon: null as {id: number; text: string} | null,
  race: null as Race | null,
  rod: null as Rod | null,
  /** Do kiedy (zegar przeglądarki) idzie się wolniej po trafieniu */
  slowUntil: 0,
  /** Czym oberwało się przed chwilą; plama na ekranie */
  splat: null as {id: number; what: 'sniezka' | 'pomidor'} | null,
  /** Otwarte koło gestów */
  wheel: false,
  /** Świeże zdjęcie, które właśnie się wywołuje */
  photo: null as {id: number; stamp: StampId | null; podpis?: string; picture: string; page: boolean} | null,
  /** Równa kwota na koncie: licznik bije brawo */
  brawo: 0
})

/** To, co wymaga obrazu 3D albo miejsca postaci. Wypełnia je Fun, a wołają panele i klawisze. */
export const play = {
  gesture: (_id: GestureId): void => undefined,
  throwIt: (): void => undefined,
  photo: (_stamp?: StampId): void => undefined,
  /** To, co widać w tej chwili, bez napisów: do wysłania w rozmowie */
  widok: (_na?: {x: number; y: number; size: number}): string => '',
  sound: (_name: 'zarzut' | 'branie' | 'zlowiona' | 'zerwana'): void => undefined
}

let counter = 0
export const nextId = (): number => ++counter

/** Pola gracza, które w makietach i starych zapisach mogą być puste */
export const bag = (): Pick<Me, 'gears' | 'pocket' | 'album' | 'pages' | 'fish' | 'orders' | 'titles'> & {gear: GearId | null} => {
  const me: Partial<Me> | null = ui.me
  return {
    gear: me?.gear ?? null,
    gears: me?.gears ?? [],
    pocket: me?.pocket ?? {},
    album: me?.album ?? [],
    pages: me?.pages ?? [],
    fish: me?.fish ?? {},
    orders: me?.orders ?? [],
    titles: me?.titles ?? []
  }
}

export function announce(text: Msg): void {
  const id = nextId()
  party.megafon = {id, text: say(text)}
  setTimeout(() => {
    if (party.megafon?.id === id) party.megafon = null
  }, 9000)
}

// --- Wędka ---

/** Chwile stuknięć w ms holu; serwer odegra z nich to samo */
let taps: number[] = []
let waiting = 0
let spare = 0
let busy = false

const rodIs = (state: Rod['state']): boolean => party.rod?.state === state
const change = (patch: Partial<Rod>): void => {
  if (party.rod) Object.assign(party.rod, patch, {since: performance.now()})
}

export async function castRod(ice: boolean): Promise<void> {
  if (busy) return
  busy = true
  const result = await act({t: 'zarzuc'})
  busy = false
  if (!result?.float) return
  party.rod = {state: 'czeka', ...result.float, ice, since: performance.now(), pull: null, catch: null, lost: null}
  play.sound('zarzut')
}

export function reelIn(): void {
  const {rod} = party
  if (!rod) return
  party.rod = null
  if (rod.state !== 'wynik') void act({t: 'zwin'})
}

/** Serwer zwinął wędkę sam */
export function lostRod(why: Msg): void {
  if (!party.rod || rodIs('wynik')) return
  party.rod = null
  toast(why)
}

export function bite(): void {
  if (!rodIs('czeka')) return
  change({state: 'bierze'})
  play.sound('branie')
}

/** Jeden przycisk do wszystkiego: zacina, ciągnie i zarzuca jeszcze raz */
export function pressRod(): void {
  const {rod} = party
  if (!rod) return
  const age = performance.now() - rod.since
  if (rod.state === 'hol') waiting++
  else if (rod.state === 'wynik') {
    // Kto stukał do końca holu, nie chce od razu zamknąć wyniku
    if (age > 900) void castRod(rod.ice)
  } else if (age > (rod.state === 'czeka' ? 700 : 0)) void strike()
}

async function strike(): Promise<void> {
  if (busy) return
  busy = true
  const result = await act({t: 'zatnij'})
  busy = false
  if (!result?.pull) {
    change({state: 'czeka'})
    return
  }
  taps = []
  waiting = spare = 0
  change({state: 'hol', pull: {...result.pull, now: startPull()}})
}

/** Hol liczy się stałymi krokami, żeby serwer dostał z tych samych stuknięć ten sam wynik */
export function stepRod(dt: number): void {
  const {rod} = party
  if (!rod) return
  if (rod.state === 'bierze' && performance.now() - rod.since > BITE_MS + 250) change({state: 'czeka'})
  if (rod.state !== 'hol' || !rod.pull) return
  spare += dt * 1000
  const {seed, fight, now} = rod.pull
  while (spare >= PULL_STEP && !now.end) {
    spare -= PULL_STEP
    const n = Math.min(waiting, MAX_TAPS - taps.length)
    waiting = 0
    for (let i = 0; i < n; i++) taps.push(now.time)
    stepPull(now, seed, fight, n)
  }
  if (now.end) void land(now.end)
}

async function land(end: NonNullable<Pull['end']>): Promise<void> {
  change({state: 'wynik', pull: null, lost: end === 'zlowiona' ? null : end})
  const result = await act({t: 'holuj', taps})
  const {rod} = party
  if (rod?.state !== 'wynik') return
  rod.catch = result?.catch ?? null
  if (!rod.catch) rod.lost ??= 'uciekla'
  play.sound(rod.catch ? 'zlowiona' : 'zerwana')
}

// --- Wyścigi ---

export const myRace = (): Race | null => {
  const {race} = party
  return race?.runners.some(r => r.id === ui.me?.id && r.time === null) ? race : null
}

export const joinable = (): Race | null => {
  const {race} = party
  return race && race.start > serverNow() && !race.runners.some(r => r.id === ui.me?.id) ? race : null
}

export function setRace(race: Race): void {
  // Cudzy wyścig nie może zasłonić własnego
  if (party.race && party.race.id !== race.id && myRace()) return
  party.race = race
}

export function endRace(id: number): void {
  if (party.race?.id !== id) return
  // Wynik wisi jeszcze chwilę, żeby zdążyć się pokłócić
  setTimeout(() => {
    if (party.race?.id === id) party.race = null
  }, 6000)
}

// --- Album ---

const KEY = 'wykolejka-album'
const pictures = reactive<Partial<Record<StampId, string>>>({})
try {
  Object.assign(pictures, JSON.parse(localStorage.getItem(KEY) ?? '{}'))
} catch {
  // Zdjęcia to pamiątka: bez nich album pokazuje same stemple
}

export const pictureOf = (id: StampId): string | undefined => pictures[id]

export function keepPicture(id: StampId, data: string | null): void {
  if (data) pictures[id] = data
  else delete pictures[id]
  try {
    localStorage.setItem(KEY, JSON.stringify(pictures))
  } catch {
    // Pełna pamięć przeglądarki nie może zepsuć robienia zdjęć
  }
}
