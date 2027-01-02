import {koniecTygodnia, naTydzien, numerTygodnia, progTygodnia} from '../../shared/cele/czasowe.ts'
import {okraglaOd} from '../../shared/cele/lista.ts'
import type {CelTygodnia} from '../../shared/cele/typy.ts'
import type {Stat} from '../../shared/goals.ts'
import {msg} from '../../shared/i18n/tlumacz.ts'
import {zdarzenie} from '../analityka.ts'
import type {Game} from '../game.ts'
import type {Player} from '../types.ts'
import type {World} from '../world.ts'
import {zaplac} from './stan.ts'

/** Cel całego serwera na tydzień: każdy licznik, który i tak rośnie, dokłada się do wspólnego paska */

const NOTATKA = 'cel-tygodnia'

interface Zapis {
  nr: number
  stat: Stat
  cel: number
  suma: number
  /** Gracz -> ile dołożył */
  kto: Record<string, number>
  /** Kto dostał już nagrodę w tym tygodniu */
  nagrodzeni: number[]
  /** Kto ją zarobił w poprzednich tygodniach, ale nie było go w grze */
  zalegli: number[]
  /** Ile wyszło ostatnim razem: od tego zależy następna poprzeczka */
  bylo: Partial<Record<Stat, number>>
}

interface Pamiec {
  z: Zapis
  brudne: boolean
}
const pamiec = new WeakMap<World, Pamiec>()

const naKoniec = ({suma, cel, kto, nagrodzeni}: Zapis): number[] =>
  suma < cel
    ? []
    : Object.entries(kto)
        .filter(([id, n]) => n >= progTygodnia(cel) && !nagrodzeni.includes(Number(id)))
        .map(([id]) => Number(id))

/** Poprzeczka idzie za tym, ile serwer naprawdę potrafi, ale nigdy nie spada do zera */
const poprzeczka = (stat: Stat, baza: number, bylo: number | undefined): number =>
  okraglaOd(bylo === undefined ? baza : Math.max(baza / 5, bylo * 1.2))

function nowyTydzien(nr: number, old: Zapis | null): Zapis {
  const {stat, baza} = naTydzien(nr)
  const bylo = {...old?.bylo, ...(old && {[old.stat]: old.suma})}
  return {
    nr,
    stat,
    cel: poprzeczka(stat, baza, bylo[stat]),
    suma: 0,
    kto: {},
    nagrodzeni: [],
    zalegli: old ? [...new Set([...old.zalegli, ...naKoniec(old)])] : [],
    bylo
  }
}

function wezPamiec(w: World, time: number): Pamiec {
  let m = pamiec.get(w)
  if (!m) {
    const z = w.noted<Zapis | null>(NOTATKA, null)
    pamiec.set(w, (m = {z: z ?? nowyTydzien(numerTygodnia(time), null), brudne: !z}))
  }
  const nr = numerTygodnia(time)
  // Zegar cofnięty przy starcie serwera nie może skasować tygodnia, który trwa
  if (nr > m.z.nr) {
    m.z = nowyTydzien(nr, m.z)
    m.brudne = true
  }
  return m
}

export function tydzienDla(g: Game, p: Player): CelTygodnia {
  const {z} = wezPamiec(g.world, g.time)
  return {
    nr: z.nr,
    stat: z.stat,
    cel: z.cel,
    suma: Math.floor(z.suma),
    moje: Math.floor(z.kto[p.id] ?? 0),
    prog: progTygodnia(z.cel),
    do: koniecTygodnia(z.nr)
  }
}

const pokaz = (g: Game, p: Player): void => g.tell(p, {tydzien: tydzienDla(g, p)})

function wyplac(g: Game, p: Player, m: Pamiec): void {
  const {z} = m
  if (z.suma < z.cel || (z.kto[p.id] ?? 0) < progTygodnia(z.cel) || z.nagrodzeni.includes(p.id) || !g.isOnline(p.id)) return
  z.nagrodzeni.push(p.id)
  m.brudne = true
  nagrodz(g, p)
  pokaz(g, p)
}

function nagrodz(g: Game, p: Player): void {
  zdarzenie('cel', {gracz: p.id, co: 'tydzien', ile: p.grane ?? 0})
  zaplac(g, p, 'tydzien', '{co} +{xp} pkt i {kasa:zl}.', 'Cel tygodnia zrobiony, a w nim kawałek twojej roboty.', 'Cel tygodnia zrobiony!')
  g.bump(p, 'tygodnie')
}

/** Wołane po każdej zmianie licznika, więc najpierw najtańsze pytanie */
export function dolozDoTygodnia(g: Game, p: Player, stat: Stat, ile: number): void {
  const m = wezPamiec(g.world, g.time)
  const {z} = m
  if (stat !== z.stat || !(ile > 0)) return
  const przed = z.suma
  z.kto[p.id] = (z.kto[p.id] ?? 0) + ile
  z.suma += ile
  m.brudne = true
  if (z.suma < z.cel) return
  if (przed >= z.cel) {
    wyplac(g, p, m)
    return
  }
  g.out.all('megafon', msg('Cel tygodnia zrobiony! Nagrody są już u wszystkich, którzy pomogli.'))
  for (const s of g.sessions.values()) wyplac(g, s.player, m)
}

/** Kto wrócił, dostaje to, na co zarobił, zanim wyszedł */
export function oddajZalegle(g: Game, p: Player): void {
  const m = wezPamiec(g.world, g.time)
  if (m.z.zalegli.includes(p.id)) {
    m.z.zalegli = m.z.zalegli.filter(id => id !== p.id)
    m.brudne = true
    nagrodz(g, p)
  }
  wyplac(g, p, m)
}

/** Co kilka sekund: zapis i świeży pasek u wszystkich, ale tylko gdy coś się ruszyło */
export function stepTydzien(g: Game): void {
  const m = wezPamiec(g.world, g.time)
  if (!m.brudne) return
  m.brudne = false
  g.world.note(NOTATKA, m.z)
  for (const s of g.sessions.values()) pokaz(g, s.player)
}

/** Po połączeniu postaci to, co dołożyła jedna, należy do drugiej; bez drugiego numeru ślad po prostu znika */
export function przepiszTydzien(w: World, from: number, to: number | null, time: number): void {
  const m = wezPamiec(w, time)
  const {z} = m
  const ile = z.kto[from] ?? 0
  delete z.kto[from]
  if (to !== null && ile) z.kto[to] = (z.kto[to] ?? 0) + ile
  // Nagroda wypłacona jednej z postaci nie należy się drugi raz
  for (const lista of ['nagrodzeni', 'zalegli'] as const) {
    if (!z[lista].includes(from)) continue
    z[lista] = z[lista].filter(id => id !== from && id !== to)
    if (to !== null) z[lista].push(to)
  }
  m.brudne = true
  w.note(NOTATKA, z)
}
