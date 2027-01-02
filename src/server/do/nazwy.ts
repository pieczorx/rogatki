import {cleanName} from '../../shared/characters.ts'
import {msg} from '../../shared/i18n/tlumacz.ts'
import {howLong} from '../../shared/miasta.ts'
import {NAME_LIMIT, type Named, nameQuote} from '../../shared/nazwy.ts'
import {vulgar} from '../../shared/slownictwo.ts'
import {type Game, refuse} from '../game.ts'
import type {Player, Town} from '../types.ts'

/** Nazwa z sieci gotowa na tablicę: przycięta, niepusta i bez wulgaryzmów */
export function properName(raw: unknown, limit: number): string {
  const name = cleanName(raw, '', limit)
  if (!/[\p{L}\p{N}]/u.test(name)) refuse('Pusta tablica nikomu nie pomoże')
  if (vulgar(name)) refuse('Tego na tablicy nie napiszemy. Dzieci czytają.')
  return name
}

/** Rzecz, która ma nazwę własną. `renamed` dopisuje się samo. */
interface Thing {
  name: string
  renamed?: number
}

/**
 * Wspólna droga każdej płatnej zmiany nazwy: sprawdza napis, odstęp i cenę, pobiera opłatę i wpisuje nazwę.
 * `price` to kwota z ekranu gracza, więcej nie weźmiemy. Zwraca starą nazwę.
 */
export function rename(
  g: Game,
  p: Player,
  thing: Thing,
  what: Named,
  {name: raw, price}: {name: unknown; price: unknown},
  {
    built,
    took,
    taken,
    wolna
  }: {
    built?: number | undefined
    took?: number | undefined
    taken?: (name: string) => boolean
    /** Podobna nazwa, której jeszcze nikt nie ma: okno z nazwą pokaże ją jako przycisk */
    wolna?: (name: string) => string
  } = {}
): string {
  const old = thing.name
  const name = properName(raw, NAME_LIMIT[what.co])
  if (name === old) refuse('Tak już się nazywa')
  if (taken?.(name)) refuse(msg('Ta nazwa jest już zajęta', wolna && {wolna: wolna(name)}))
  const {cost, wait, office} = nameQuote(what, {built, renamed: thing.renamed, took}, g.time)
  if (office) refuse(msg('Nowy burmistrz najpierw uczy się starej nazwy. Zmienisz ją za {czas}.', {czas: howLong(office)}))
  if (wait) refuse(msg('Farba na tablicach jeszcze schnie. Spróbuj za {n} {n|minutę|minuty|minut}.', {n: Math.ceil(wait / 60_000)}))
  if (!(cost <= Number(price))) refuse(msg('Cena wzrosła do {cena:zl}', {cena: cost}))
  g.charge(p, cost)
  thing.name = name
  thing.renamed = g.time
  return old
}

/** Nazwa miejscowości wpisana na stałe w zleceniach i w bieżącym wydarzeniu */
export function spreadTownName(g: Game, t: Town, old: string): void {
  for (const p of g.world.players.values()) {
    let changed = false
    for (const o of p.orders) {
      if (o.place?.name !== old) continue
      o.place.name = t.name
      if (typeof o.title === 'object' && o.title.p?.miasto === old) o.title = {...o.title, p: {...o.title.p, miasto: t.name}}
      changed = true
    }
    if (!changed) continue
    g.tell(p, {orders: p.orders})
    g.world.touch('gracz', p)
  }
  if (g.event && g.event.town === t.id && g.event.place.startsWith(old)) {
    g.event.place = t.name + g.event.place.slice(old.length)
    g.out.all('wydarzenie', g.event)
  }
}
