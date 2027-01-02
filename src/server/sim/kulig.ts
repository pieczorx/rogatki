import {chunkAt} from '../../shared/geo.ts'
import {type Msg, msg} from '../../shared/i18n/tlumacz.ts'
import {KULIG_LUDZI, KULIG_MS, KULIG_ZA_POLE, zasypane} from '../../shared/skutki.ts'
import {type Game, refuse} from '../game.ts'
import type {Auto, Player} from '../types.ts'

/** Tyle pól trwa jeden kulig: dalej goście marzną, a gmina się nudzi */
const TRASA = 160
/** Od takiego szarpnięcia (droga razy skręt w sekundzie) ostatnie sanki strzelają jak z bicza */
const SZARPNIECIE = 3.4
const POSTOJ_MS = 40_000
const NAPIWEK = 10

interface Kulig {
  driver: Player
  people: number
  /** Skąd i pod jakim kątem ruszyła ostatnia sekunda */
  x: number
  y: number
  angle: number
  gone: number
  owed: number
  paidAt: number
  movedAt: number
  /** Po zgubie goście mają chwilę spokoju, żeby jeden zakręt nie wyrzucił wszystkich */
  safeUntil: number
}
const kuligi = new WeakMap<Game, Map<Auto, Kulig>>()

/** Ilu gości jedzie na sankach za tym autem */
export const peopleOn = (g: Game, a: Auto): number => kuligi.get(g)?.get(a)?.people ?? 0

function pay(g: Game, k: Kulig): void {
  const amount = Math.floor(k.owed)
  k.paidAt = g.time
  if (amount < 1) return
  k.owed -= amount
  const {driver: p} = k
  g.earn(p, amount, 'bilety')
  g.out.player(p.id, 'efekt', {t: 'zarobek', x: Math.floor(p.x), y: Math.floor(p.y), amount, people: k.people, player: p.id})
}

function finish(g: Game, a: Auto, k: Kulig, why: Msg | null): void {
  pay(g, k)
  kuligi.get(g)!.delete(a)
  g.autosChanged.add(a)
  if (why) g.toast(k.driver, why)
}

/** Zaprasza gości na sanki albo odwozi ich do domu */
export function kulig(g: Game, p: Player): void {
  const a = g.world.autos.get(p.auto ?? -1)
  if (!a || a.driver?.kind !== 'gracz' || a.driver.id !== p.id) return refuse('Nie prowadzisz auta')
  if (Math.abs(a.v) > 1.2) refuse('Najpierw stań')
  const known = kuligi.get(g)?.get(a)
  if (known) return finish(g, a, known, 'Goście poszli do domu piechotą. Mówią, że tak jest bezpieczniej.')
  const [x, y] = [Math.floor(a.x), Math.floor(a.y)]
  if (!zasypane(g.world.biome(x, y), g.time)) refuse('Bez śniegu to nie kulig, tylko szorowanie')
  if (!g.world.townAt(x, y)) refuse('Goście czekają w miejscowości')
  if (!g.ready(p, 'kulig', KULIG_MS)) refuse('Goście jeszcze wytrzepują śnieg z butów')
  let all = kuligi.get(g)
  if (!all) kuligi.set(g, (all = new Map()))
  const now = g.time
  all.set(a, {
    driver: p,
    people: KULIG_LUDZI,
    x: a.x,
    y: a.y,
    angle: a.angle,
    gone: 0,
    owed: 0,
    paidAt: now,
    movedAt: now,
    safeUntil: 0
  })
  g.autosChanged.add(a)
}

/** Raz na sekundę; przegląda tylko trwające kuligi */
export function stepKuligi(g: Game): void {
  for (const [a, k] of kuligi.get(g) ?? []) {
    const {driver: p} = k
    if (g.world.autos.get(a.id) !== a || p.auto !== a.id || !g.isOnline(p.id)) {
      finish(g, a, k, null)
      continue
    }
    const step = Math.hypot(a.x - k.x, a.y - k.y)
    const bend = Math.abs(Math.atan2(Math.sin(a.angle - k.angle), Math.cos(a.angle - k.angle)))
    Object.assign(k, {x: a.x, y: a.y, angle: a.angle})
    if (step > 0.2) k.movedAt = g.time
    k.gone += step
    k.owed += step * k.people * KULIG_ZA_POLE
    if (step * bend > SZARPNIECIE && g.time > k.safeUntil) {
      k.safeUntil = g.time + 3000
      const index = --k.people
      g.autosChanged.add(a)
      g.out.chunk(chunkAt(a.x, a.y), 'efekt', {t: 'zaspa', auto: a.id, x: a.x, y: a.y, index})
      if (!k.people) {
        finish(g, a, k, 'Wszyscy goście w zaspach. Najlepszy kulig od lat.')
        continue
      }
    }
    if (g.time - k.paidAt > 8000) pay(g, k)
    if (k.gone >= TRASA) {
      const tip = k.people * NAPIWEK
      g.earn(p, tip, 'bilety')
      g.experience(p, k.people * 2, 'pasazerowie')
      finish(g, a, k, msg('Koniec kuligu. Goście chcą herbaty i dają napiwek: {ile:zl}', {ile: tip}))
    } else if (g.time - k.movedAt > POSTOJ_MS) finish(g, a, k, 'Kulig stoi, więc goście poszli grzać się do domu.')
    else if (!zasypane(g.world.biome(Math.floor(a.x), Math.floor(a.y)), g.time)) finish(g, a, k, 'Śnieg się skończył, sanki nie.')
  }
}
