/**
 * Udawany kurs i trasy do panelu pociągu i mapy: ?panel=pociag-kurs albo ?panel=mapa
 *   &zly=1     do drugiego przystanku nie ma drogi
 *   &petla=1   kurs w kółko, więc na mapie są groty
 *   &linie=8   tyle linii na dużej mapie, część po tym samym torze
 */
import {msg} from '../src/shared/i18n/tlumacz.ts'
import {obieg} from '../src/shared/kursy.ts'
import type {Action, ActionResult, ReachStop, StationInfo, Szkic, TrainSummary} from '../src/shared/protocol.ts'

type P = {x: number; y: number}

/** Jak tor z gry: prosto, po skosie i znowu prosto */
function droga(a: P, b: P, bok = 0): number[] {
  const [dx, dy] = [b.x - a.x, b.y - a.y]
  const skos = Math.min(Math.abs(dx), Math.abs(dy))
  const [sx, sy] = [Math.sign(dx), Math.sign(dy)]
  const wzdluz = Math.abs(dx) > Math.abs(dy)
  const przed = Math.floor((Math.max(Math.abs(dx), Math.abs(dy)) - skos) / 2) + bok
  const c = wzdluz ? {x: a.x + sx * przed, y: a.y} : {x: a.x, y: a.y + sy * przed}
  const d = {x: c.x + sx * skos, y: c.y + sy * skos}
  return [a, c, d, b].flatMap(p => [p.x, p.y])
}

export function udawanyKurs(q: URLSearchParams, stacje: readonly StationInfo[], ja: number, cel: P) {
  const po = new Map(stacje.map(s => [s.id, s]))
  const opis = (s: StationInfo, far: number): ReachStop => ({
    id: s.id,
    name: s.name,
    x: s.x,
    y: s.y,
    owner: s.owner,
    ownerName: s.owner === ja ? 'Zwrotniczy' : 'Pani Halina z Kasy',
    far,
    waiting: 7,
    pay: 120
  })
  const trasy = (stops: readonly number[], petla: boolean, zly?: number): Szkic[] => {
    const kolej = obieg(stops.length, petla ? 'petla' : 'wahadlo').map(i => po.get(stops[i]!)!)
    const out: Szkic[] = []
    for (const [i, a] of kolej.entries()) {
      const b = kolej[(i + 1) % kolej.length]!
      if (!petla && i >= stops.length - 1) break
      const brak = a.id === zly || b.id === zly
      out.push(brak ? {xy: [a.x, a.y, b.x, b.y], brak: true} : {xy: droga(a, b), ...(!petla && {wraca: true as const})})
    }
    return out
  }
  const ile = Number(q.get('linie') ?? 0)
  const linie = Array.from({length: ile}, (_, i): {t: TrainSummary; trasy: Szkic[]} => {
    const layer = (['rail', 'bus', 'tram', 'woda'] as const)[i % 4]!
    const a = {x: cel.x - 40 + ((i * 29) % 60), y: cel.y - 30 + ((i * 17) % 50)}
    const b = {x: cel.x + 70 - ((i * 23) % 50), y: cel.y + 44 - ((i * 31) % 70)}
    const wspolna = i % 3 === 0
    const [z, na] = wspolna ? [{x: cel.x - 60, y: cel.y + 5}, {x: cel.x + 64, y: cel.y + 30 + i}] : [a, b]
    return {
      t: {
        id: 7000 + i,
        name: `Pojazd ${i}`,
        type: 'en57',
        layer,
        cars: 1,
        status: 'jazda',
        driver: 'Halina',
        earned: 0,
        x: z.x,
        y: z.y,
        people: 0,
        seats: 30,
        stops: [8000 + i * 2, 8001 + i * 2],
        next: 0,
        linia: ['R1', '51', '4', 'F1', 'R2', '52', '12', 'F2', 'R3', '53'][i % 10]!,
        siec: 1,
        najem: 100
      },
      trasy:
        i === 5
          ? [{xy: [z.x, z.y, na.x, na.y], brak: true}]
          : i % 4 === 1
            ? [{xy: droga(z, na)}, {xy: droga(na, z, -6)}]
            : [{xy: droga(z, na), wraca: true}]
    }
  })
  return {
    linie: linie.map(l => l.t),
    act(a: Action): ActionResult | null {
      if (a.t === 'trasy') return {ok: true, trasy: linie.flatMap(l => (a.trains.includes(l.t.id) ? [{id: l.t.id, trasy: l.trasy}] : []))}
      if (a.t === 'kupno')
        return {
          ok: true,
          kupno: {
            ma: 14,
            limit: 23,
            najem: 200,
            odstep: 24_000,
            linie: q.has('bezlinii')
              ? []
              : [
                  {train: 302, linia: 'R1', skad: stacje[0]!.name, dokad: stacje[2]!.name, przystankow: 3, pojazdow: 3},
                  {train: 304, linia: 'SKM', skad: stacje[1]!.name, dokad: stacje[4]!.name, przystankow: 2, pojazdow: 1},
                  {train: 305, linia: 'N7', skad: 'Rynek', dokad: 'Dworzec', przystankow: 2, pojazdow: 2}
                ],
            ...(a.linia === 304 && {
              zle: {
                text: msg('Do przystanku {stacja} brakuje drutu na {n} {n|polu|polach|polach}', {stacja: stacje[1]!.name, n: 14}),
                x: 0,
                y: 0
              }
            })
          }
        }
      if (a.t !== 'zasieg') return null
      const zly = q.has('zly') ? a.stops[1] : undefined
      const s = zly === undefined ? undefined : po.get(zly)
      const why = s && {
        text: msg('Do przystanku {stacja} brakuje drutu na {n} {n|polu|polach|polach}', {stacja: s.name, n: 14}),
        x: s.x - 20,
        y: s.y,
        rada: 'drut' as const
      }
      return {
        ok: true,
        reach: {
          stops: stacje.filter(o => o.layer === 'rail' && !a.stops.includes(o.id)).map((o, i) => opis(o, 90 + i * 130)),
          why: why ?? null,
          kurs: a.stops.flatMap(id => (po.has(id) ? [opis(po.get(id)!, 0)] : [])),
          ...(why && {zle: [{id: zly!, why}]}),
          trasy: trasy(a.stops, a.tryb === 'petla', zly)
        }
      }
    }
  }
}
