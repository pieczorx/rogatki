/**
 * Gdzie słychać dźwięk i kto ustępuje, gdy gra ich za dużo naraz. Same rachunki bez WebAudio, żeby dało się je sprawdzić testem.
 */

/** Dalej niż tyle pól od środka obrazu jest cisza */
export const HEARING = 45
/** Do tylu pól głośność jeszcze nie spada */
const NEAR = 3
/** Odległość kamery, przy której świat brzmi pełnym głosem, i ta z największego oddalenia (Stage.zoom) */
const ZOOM_NEAR = 22
const ZOOM_FAR = 74

export interface Listener {
  x: number
  y: number
  /** Obrót kamery w radianach, ten sam co `Stage.yaw`: 0 = patrzy na północ */
  heading: number
  /** Odległość kamery od ziemi, ta sama co `Stage.distance` */
  zoom: number
}

export interface Place {
  volume: number
  pan: number
}

export const clamp = (x: number, low: number, high: number): number => (Number.isFinite(x) ? Math.min(high, Math.max(low, x)) : low)

/** Suwak 0..1 słychać równo dopiero po podniesieniu do kwadratu */
export const toGain = (slider: number): number => clamp(slider, 0, 1) ** 2

export function place(ear: Listener, x: number, y: number): Place {
  const dx = x - ear.x
  const dy = y - ear.y
  const distance = Math.hypot(dx, dy)
  if (!(distance < HEARING)) return {volume: 0, pan: 0}
  const far = clamp((distance - NEAR) / (HEARING - NEAR), 0, 1)
  const out = clamp((ear.zoom - ZOOM_NEAR) / (ZOOM_FAR - ZOOM_NEAR), 0, 1)
  // Kwadrat brzmi naturalnie blisko, a i tak dochodzi równo do zera na granicy słyszenia
  const volume = (1 - far) ** 2 * (1 - 0.55 * out)
  const side = dx * Math.cos(ear.heading) - dy * Math.sin(ear.heading)
  // Z daleka te same pola zajmują mniej ekranu; nigdy całkiem w jedno ucho
  const pan = clamp(side / (14 + 16 * out), -1, 1) * 0.8
  return {volume, pan}
}

export interface Playing {
  name: string
  volume: number
  /** Chwila startu w sekundach */
  at: number
}

/**
 * Kto ma ustąpić nowemu dźwiękowi: numery głosów do zgaszenia albo null, gdy to nowy ma zostać niezagrany.
 * Najpierw limit jednej nazwy (ustępuje najstarszy), potem limit całości (ustępuje najcichszy).
 */
export function makeRoom(playing: readonly Playing[], next: Playing, perName: number, total: number): number[] | null {
  const same: number[] = []
  playing.forEach((p, i) => {
    if (p.name === next.name) same.push(i)
  })
  same.sort((a, b) => playing[a]!.at - playing[b]!.at)
  const out = same.slice(0, Math.max(0, same.length - perName + 1))
  const rest = playing.map((_, i) => i).filter(i => !out.includes(i))
  rest.sort((a, b) => playing[a]!.volume - playing[b]!.volume || playing[a]!.at - playing[b]!.at)
  while (rest.length >= total) {
    const quietest = rest.shift()!
    if (playing[quietest]!.volume > next.volume) return null
    out.push(quietest)
  }
  return out
}

export interface Candidate {
  name: string
  level: number
  /** Już gra: dostaje pierwszeństwo, żeby dwa podobnie głośne pociągi nie przełączały się co chwilę */
  live: boolean
}

/** Które pętle naprawdę grają: najgłośniejsze, najwyżej tyle naraz i najwyżej tyle jednego rodzaju */
export function pickLoops(loops: readonly Candidate[], perName: (name: string) => number, total: number): Set<number> {
  const order = loops.map((l, i) => ({i, name: l.name, rank: l.level * (l.live ? 1.35 : 1)})).filter(l => l.rank > 0.012)
  order.sort((a, b) => b.rank - a.rank)
  const count = new Map<string, number>()
  const picked = new Set<number>()
  for (const l of order) {
    if (picked.size >= total) break
    const n = count.get(l.name) ?? 0
    if (n >= perName(l.name)) continue
    count.set(l.name, n + 1)
    picked.add(l.i)
  }
  return picked
}
