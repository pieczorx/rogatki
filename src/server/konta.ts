import {createHash} from 'node:crypto'
import type {MojSposob, Sposob, Urzadzenie} from '../shared/konto.ts'
import type {Konto} from '../shared/uslugi.ts'
import type {Game} from './game.ts'
import type {Player} from './types.ts'
import type {World} from './world.ts'

/** Jeden potwierdzony dowód, że to ta osoba: adres e-mail albo jej numer u Google czy Facebooka */
export interface Way {
  kind: Sposob
  id: string
}

export interface Device {
  /** Skrót klucza z przeglądarki, ten sam, po którym gra zna gracza */
  key: string
  name: string
  since: number
  seen: number
}

/**
 * Konto w bazie. Logowanie na nowym urządzeniu dopisuje jego klucz do `devices`, więc reszta gry dalej zna gracza
 * tylko po kluczu i nic nie wie o hasłach ani sesjach. Konto bez postaci (świat zaczął się od nowa) dostaje tę, która
 * się na nie zaloguje.
 */
export interface Account {
  id: number
  player: number
  ways: Way[]
  devices: Device[]
  created: number
  /** Kiedy ostatnio wcielono w nie drugą postać */
  melded?: number
  /** Skrót hasła z `hasla.ts`; działa z każdym adresem e-mail tego konta. Konta sprzed haseł i te z samym kodem go nie mają. */
  haslo?: string
}

/** Gracz z kontem nie ma własnego klucza: prowadzą do niego klucze urządzeń */
const OWN = 'konto-'
const MOST_DEVICES = 20

const maskMail = (mail: string): string => {
  const at = mail.lastIndexOf('@')
  const name = mail.slice(0, at)
  return `${name.length > 2 ? name[0] : ''}•••${name.length > 4 ? name.at(-1) : ''}${mail.slice(at)}`
}

export const accountWith = (w: World, p: Player | null): Account | undefined =>
  p?.key.startsWith(OWN) ? w.konta.get(Number(p.key.slice(OWN.length))) : undefined

export function accountOf(g: Game, p: Player): Konto | null {
  const a = accountWith(g.world, p)
  if (!a) return null
  const mail = a.ways.find(w => w.kind === 'mail')
  return {
    mail: mail ? maskMail(mail.id) : null,
    ways: [...new Set(a.ways.map(w => w.kind))],
    bezReklam: p.bezReklam === true
  }
}

/** Konto z którymś z tych dowodów; pierwszy na liście jest najpewniejszy */
export function accountBy(w: World, ways: readonly Way[]): Account | undefined {
  for (const way of ways) for (const a of w.konta.values()) if (has(a, way)) return a
  return undefined
}

const has = (a: Account, way: Way): boolean => a.ways.some(w => w.kind === way.kind && w.id === way.id)

/** Na przykład „Chrome, Windows”: tyle wystarczy, żeby poznać na liście swój telefon */
export function deviceName(agent: string): string {
  const pick = (list: readonly (readonly [RegExp, string])[]): string => list.find(([what]) => what.test(agent))?.[1] ?? ''
  const app = pick([
    [/Edg/, 'Edge'],
    [/OPR|Opera/, 'Opera'],
    [/SamsungBrowser/, 'Samsung Internet'],
    [/Firefox|FxiOS/, 'Firefox'],
    [/Chrome|CriOS/, 'Chrome'],
    [/Safari/, 'Safari']
  ])
  const system = pick([
    [/iPhone/, 'iPhone'],
    [/iPad/, 'iPad'],
    [/Android/, 'Android'],
    [/Windows/, 'Windows'],
    [/Mac OS/, 'Mac'],
    [/Linux|CrOS/, 'Linux']
  ])
  return [app, system].filter(Boolean).join(', ') || '?'
}

export const devicesOf = (a: Account, key: string): Urzadzenie[] =>
  a.devices
    .map(d => ({id: d.key.slice(0, 12), name: d.name, seen: d.seen, tu: d.key === key}))
    .sort((x, y) => Number(y.tu) - Number(x.tu) || y.seen - x.seen)

function changed(g: Game, a: Account): void {
  g.world.touch('konto', a)
  const p = g.world.players.get(a.player)
  if (p) g.tell(p, {konto: accountOf(g, p)})
}

/** Zakłada konto postaci, którą gra się na tym urządzeniu */
export function createAccount(g: Game, p: Player, key: string, name: string, ways: readonly Way[]): Account {
  const w = g.world
  const a: Account = {id: w.newId(), player: p.id, ways: [], devices: [], created: g.time}
  w.konta.set(a.id, a)
  hold(g, a, p)
  addDevice(g, a, key, name)
  addWays(g, a, ways)
  return a
}

/** Od teraz do postaci prowadzi konto, a nie klucz jednej przeglądarki */
export function hold(g: Game, a: Account, p: Player): void {
  const w = g.world
  if (w.playersByKey.get(p.key) === p.id) w.playersByKey.delete(p.key)
  a.player = p.id
  p.key = `${OWN}${a.id}`
  for (const d of a.devices) w.playersByKey.set(d.key, p.id)
  w.touch('gracz', p)
  changed(g, a)
}

/** Dowód, który należy już do innego konta, zostaje przy nim */
export function addWays(g: Game, a: Account, ways: readonly Way[]): void {
  for (const way of ways) if (!accountBy(g.world, [way])) a.ways.push({kind: way.kind, id: way.id})
  changed(g, a)
}

/** Skrót zamiast samego adresu, bo jedzie do przeglądarki */
const wayId = ({kind, id}: Way): string => createHash('sha256').update(`${kind}:${id}`).digest('hex').slice(0, 12)

/** Wszystkie, a nie same rodzaje: po dopisanym cichaczem drugim adresie widać, że ktoś tu był */
export const waysOf = (a: Account): MojSposob[] =>
  a.ways.map(w => ({id: wayId(w), kind: w.kind, mail: w.kind === 'mail' ? maskMail(w.id) : null}))

/** Ostatniego nie da się odpiąć, bo na takie konto nikt by już nie wrócił */
export function dropWay(g: Game, a: Account, id: string): boolean {
  const rest = a.ways.filter(w => wayId(w) !== id)
  if (!rest.length) return false
  a.ways = rest
  // Hasło wpisuje się razem z adresem, więc bez adresu nie ma do czego pasować
  if (!mailsOf(a).length) delete a.haslo
  changed(g, a)
  return true
}

export const mailsOf = (a: Account): string[] => a.ways.filter(w => w.kind === 'mail').map(w => w.id)

/**
 * Pierwsze hasło niczego nie zamyka. Każde następne wyrzuca z konta wszystkie urządzenia poza tym jednym, bo zmienia się je
 * zwykle wtedy, gdy stare zna ktoś jeszcze. Oddaje, ile ich wypadło.
 */
export function setPassword(g: Game, a: Account, haslo: string, key: string): number {
  const inne = a.haslo ? a.devices.filter(d => d.key !== key) : []
  a.haslo = haslo
  for (const d of inne) dropDevice(g, a, d.key)
  changed(g, a)
  return inne.length
}

export function addDevice(g: Game, a: Account, key: string, name: string): void {
  const w = g.world
  for (const other of w.konta.values()) if (other !== a && other.devices.some(d => d.key === key)) dropDevice(g, other, key)
  const known = a.devices.find(d => d.key === key)
  if (known) Object.assign(known, {name, seen: g.time})
  else a.devices.push({key, name, since: g.time, seen: g.time})
  if (a.devices.length > MOST_DEVICES) dropDevice(g, a, a.devices.reduce((old, d) => (d.seen < old.seen ? d : old)).key)
  w.playersByKey.set(key, a.player)
  changed(g, a)
}

export function dropDevice(g: Game, a: Account, key: string): void {
  a.devices = a.devices.filter(d => d.key !== key)
  if (g.world.playersByKey.get(key) === a.player) g.world.playersByKey.delete(key)
  g.out.kick?.(a.player, key)
  changed(g, a)
}

/** Ten klucz właśnie wszedł do gry */
export function deviceSeen(g: Game, p: Player, key: string): void {
  const a = accountWith(g.world, p)
  const d = a?.devices.find(one => one.key === key)
  if (!a || !d) return
  d.seen = g.time
  g.world.touch('konto', a)
}

/** Postać zostaje w świecie, ale żadne urządzenie już do niej nie prowadzi */
export function shelve(g: Game, p: Player): void {
  const w = g.world
  if (w.playersByKey.get(p.key) === p.id) w.playersByKey.delete(p.key)
  p.key = `stara-${p.id}`
  w.touch('gracz', p)
}
