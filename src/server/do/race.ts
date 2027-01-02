import {REACH, WALK_SPEED} from '../../shared/balance.ts'
import {chunkAt, distance} from '../../shared/geo.ts'
import {type Race, RACE_FINISH_REACH, RACE_MAX, RACE_MIN, RACE_NOTICE_MS, RACE_START_REACH, type RacePoint} from '../../shared/races.ts'
import {skutek} from '../../shared/skutki.ts'
import {type Game, refuse} from '../game.ts'
import type {Player, Station} from '../types.ts'
import {mount} from './fun.ts'

const OUT = -1

const pointOf = (s: Station): RacePoint => ({id: s.id, name: s.name, x: s.x, y: s.y})
const far = (p: Player, at: RacePoint): number => distance(p.x, p.y, at.x + 0.5, at.y + 0.5)

export function raceOf(g: Game, p: Player): Race | null {
  for (const race of g.races.values()) if (race.runners.some(r => r.id === p.id)) return race
  return null
}

type Records = Record<string, NonNullable<Race['record']>>
const pairOf = (race: Race): string => [race.from.id, race.to.id].sort((a, b) => a - b).join('-')

/** Biegacze są już w innych kawałkach niż start, więc każdy dostaje wieści osobno */
function tellRace(g: Game, race: Race): void {
  g.out.chunk(chunkAt(race.from.x, race.from.y), 'wyscig', race)
  for (const r of race.runners) g.out.player(r.id, 'wyscig', race)
}

export function startRace(g: Game, p: Player, to: number): number {
  if (p.riding !== null) refuse('Pociągiem to żaden wyścig')
  if (raceOf(g, p)) refuse('Jeden wyścig naraz')
  const from =
    [...g.world.stationGrid.near(p.x, p.y, REACH + 2)]
      .map(id => g.world.stations.get(id)!)
      .find(s => distance(p.x, p.y, s.x + 0.5, s.y + 0.5) <= REACH + 2) ?? refuse('Start jest przy przystanku')
  const goal = g.world.stations.get(to) ?? refuse('Nie ma takiego przystanku')
  const long = distance(from.x, from.y, goal.x, goal.y)
  if (long < RACE_MIN) refuse('Za blisko. Zanim ruszysz, jesteś na mecie.')
  if (long > RACE_MAX) refuse('Za daleko. Nikt nie wróci.')
  if (!g.ready(p, 'wyscig', 20_000)) refuse('Zaraz, jeszcze dyszysz')
  const start = g.time + RACE_NOTICE_MS
  const race: Race = {
    id: g.world.newId(),
    from: pointOf(from),
    to: pointOf(goal),
    start,
    until: start + (long / WALK_SPEED) * 3500 + 30_000,
    runners: [],
    record: null
  }
  race.record = g.world.noted<Records>('wyscigi', {})[pairOf(race)] ?? null
  g.races.set(race.id, race)
  enlist(g, p, race)
  return race.id
}

function enlist(g: Game, p: Player, race: Race): void {
  race.runners.push({id: p.id, name: p.name, country: p.country ?? '', time: null})
  if (p.gear !== null && p.gear !== 'hulajnoga') mount(g, p, null)
  g.bump(p, 'wyscigi')
  tellRace(g, race)
}

export function joinRace(g: Game, p: Player, id: number): void {
  const race = g.races.get(id) ?? refuse('Ten wyścig już się skończył')
  if (raceOf(g, p)) refuse('Jeden wyścig naraz')
  if (race.start <= g.time) refuse('Już wystartowali')
  if (p.riding !== null || far(p, race.from) > RACE_START_REACH + 8) refuse('Podejdź na start')
  if (race.runners.length >= 12) refuse('Pełna linia startu')
  enlist(g, p, race)
}

export function quitRace(g: Game, p: Player): void {
  const race = raceOf(g, p)
  if (race) drop(g, race, p.id)
}

function drop(g: Game, race: Race, id: number): void {
  const r = race.runners.find(one => one.id === id)
  if (!r || r.time !== null) return
  r.time = OUT
  tellRace(g, race)
}

/** Po każdym kroku biegacza, żeby czas na mecie był dokładny */
export function checkFinish(g: Game, p: Player): void {
  if (!g.races.size) return
  const race = raceOf(g, p)
  const r = race?.runners.find(one => one.id === p.id)
  if (!race || !r || r.time !== null || g.time < race.start || far(p, race.to) > RACE_FINISH_REACH) return
  r.time = g.time - race.start
  const place = race.runners.filter(one => one.time !== null && one.time >= 0).length
  const rivals = race.runners.length - 1
  const long = distance(race.from.x, race.from.y, race.to.x, race.to.y)
  g.experience(p, 5 + Math.round(long / 10), 'przygody')
  const records = g.world.noted<Records>('wyscigi', {})
  const pair = pairOf(race)
  const old = records[pair]
  const best = !old || r.time < old.time
  if (best) {
    records[pair] = {name: p.name, time: r.time, country: p.country ?? '', by: p.id}
    g.world.note('wyscigi', records)
  }
  // Po gołoledzi mało kto dobiega, więc nagroda jest większa
  const sky = skutek('wyscig', g.world.biome(race.to.x, race.to.y), g.time)
  if (place === 1 && rivals > 0) {
    g.earn(p, Math.round((80 + long * 2 + rivals * 40) * sky), 'misje')
    g.bump(p, 'wygrane')
    g.out.chunk(chunkAt(p.x, p.y), 'efekt', {t: 'brawo', player: p.id, text: 'Pierwsze miejsce!'})
  } else if (best) {
    g.earn(p, Math.round((40 + long) * sky), 'misje')
    g.out.chunk(chunkAt(p.x, p.y), 'efekt', {t: 'brawo', player: p.id, text: old ? 'Rekord trasy!' : 'Trasa przetarta!'})
  }
  tellRace(g, race)
}

/** Co sekundę: falstarty, pasażerowie na gapę i koniec czasu */
export function stepRaces(g: Game): void {
  for (const race of g.races.values()) {
    const started = g.time >= race.start
    for (const r of race.runners) {
      if (r.time !== null) continue
      const p = g.sessions.get(r.id)?.player
      if (!p) drop(g, race, r.id)
      else if (p.riding !== null || p.auto !== null || p.statek !== null) {
        drop(g, race, r.id)
        g.toast(p, 'Pociągiem to żaden wyścig', 'zle')
      } else if (!started && race.start - g.time <= 1000 && far(p, race.from) > RACE_START_REACH) {
        drop(g, race, r.id)
        g.toast(p, 'Falstart! Wyścig rusza bez ciebie.', 'zle')
      }
    }
    if (race.until > g.time && race.runners.some(r => r.time === null)) continue
    g.races.delete(race.id)
    g.out.chunk(chunkAt(race.from.x, race.from.y), 'koniec-wyscigu', race.id)
    for (const r of race.runners) g.out.player(r.id, 'koniec-wyscigu', race.id)
  }
}
