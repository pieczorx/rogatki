import {beforeEach, describe, expect, it} from 'vitest'
import type {Player} from '../src/server/types.ts'
import {autoType} from '../src/shared/catalog/auta.ts'
import {ROADS} from '../src/shared/drogi.ts'
import {type Rig, roll, paceAt} from '../src/shared/jazda.ts'
import {naLinii, rzut} from '../src/shared/pasy.ts'
import {cenaWezla, type PlytaWezla, SZEROKO, POBOCZE, szkicNaMapie, typWezla, WEZLY} from '../src/shared/wezly.ts'
import {Terrain} from '../src/shared/worldgen.ts'
import {TestGame} from './pomoc.ts'

let g: TestGame
let p: Player
const [X, Y] = [100, 60]
const FPS = 60
const DUZE = WEZLY.filter(t => t.grupa === 'wezel')
type Pas = PlytaWezla['pasy'][number]

beforeEach(() => {
  g = new TestGame()
  const w = g.world
  w.kind = () => Terrain.GRASS
  w.blocked = () => false
  w.gen.height = () => 0
  w.townAt = () => null
  for (let x = X - 10; x < X + 40; x++) for (let y = Y - 10; y < Y + 40; y++) if (w.road(x, y)) w.setTile('road', x, y, 0)
  p = g.join('kierowca')
  Object.assign(p, {level: 30, money: 1e9})
})

function postaw(type: string): PlytaWezla {
  const t = typWezla(type)!
  const kind = ROADS.findLast(r => t.roads.includes(r.key))!.id
  g.put(p, X + (t.w >> 1), Y + (t.h >> 1))
  const {id} = g.do(p, {t: 'wezel', type, x: X, y: Y, turn: 0, kind})
  return g.world.spis.plyta(g.world.spis.all.get(id!)!)
}
const start = (o: Pas, s = 0.3): Rig => {
  const q = naLinii(o.linia, s, {x: 0, y: 0, z: 0, angle: 0})
  return {x: q.x, y: q.y, angle: q.angle, v: 2, side: 0, wheel: 0, z: q.z}
}
const maluch = autoType('maluch')
const skret = (from: number, to: number): number => Math.atan2(Math.sin(to - from), Math.cos(to - from))

/** Najkrótsza trasa po pasach od każdego wjazdu do każdego wyjazdu */
function trasy({pasy}: PlytaWezla): Pas[][] {
  const out: Pas[][] = []
  const dochodzi = new Set(pasy.map(o => o.do))
  const wychodzi = new Set(pasy.map(o => o.od))
  for (const wjazd of pasy.filter(o => !dochodzi.has(o.od))) {
    const skad = new Map<Pas, Pas | null>([[wjazd, null]])
    for (const o of skad.keys()) {
      for (const next of pasy) if (next.od === o.do && !skad.has(next)) skad.set(next, o)
      if (wychodzi.has(o.do)) continue
      const trasa: Pas[] = []
      for (let q: Pas | null = o; q; q = skad.get(q) ?? null) trasa.unshift(q)
      out.push(trasa)
    }
  }
  return out
}

describe.each(DUZE.map(t => [t.id, t] as const))('%s', (id, typ) => {
  it('da się przejechać autem z każdego wjazdu do każdego wyjazdu', () => {
    const lista = trasy(postaw(id))
    expect(lista.length).toBeGreaterThanOrEqual(typ.w > 10 ? 4 : 3)
    const klopoty: string[] = []
    for (const [nr, trasa] of lista.entries()) {
      const r = start(trasa[0]!)
      let [i, dalej] = [0, true]
      for (let n = 0; n < FPS * 90 && dalej; n++) {
        const o = trasa[i]!
        const hit = rzut(o.linia, r.x, r.y, r.z ?? 0, 0.4)
        if (!hit || Math.abs(hit.bok) > 0.2) {
          klopoty.push(`${nr}: zgubiony na pasie ${i}, ${(r.x - X).toFixed(1)},${(r.y - Y).toFixed(1)}`)
          break
        }
        // Patrzy kawałek przed siebie, także na następny pas
        let [at, k] = [hit.s + 0.35 + Math.abs(r.v) * 0.08, i]
        while (at > trasa[k]!.linia.long && k < trasa.length - 1) at -= trasa[k++]!.linia.long
        const cel = naLinii(trasa[k]!.linia, Math.min(at, trasa[k]!.linia.long), {x: 0, y: 0, z: 0, angle: 0})
        const off = skret(r.angle, Math.atan2(cel.y - r.y, cel.x - r.x))
        // Przed ciasnym zakrętem zdejmuje nogę z gazu, jak każdy, kto raz nie zdjął
        let [daleko, j] = [hit.s + 0.8, i]
        while (daleko > trasa[j]!.linia.long && j < trasa.length - 1) daleko -= trasa[j++]!.linia.long
        const zakret = Math.abs(
          skret(r.angle, naLinii(trasa[j]!.linia, Math.min(daleko, trasa[j]!.linia.long), {x: 0, y: 0, z: 0, angle: 0}).angle)
        )
        const v = zakret > 0.5 ? 1.1 : 2.4
        const out = roll(
          r,
          {gas: r.v < v ? 1 : 0, brake: r.v > v + 0.3 ? 1 : 0, wheel: Math.max(-1, Math.min(1, off * 3)), hand: false},
          maluch,
          g.world,
          1 / FPS
        )
        if (out.hit) klopoty.push(`${nr}: stuknął ${(r.x - X).toFixed(1)},${(r.y - Y).toFixed(1)}`)
        while (hit.s > trasa[i]!.linia.long - 0.12 && i < trasa.length - 1) {
          i++
          hit.s = 0
        }
        if (i === trasa.length - 1 && hit.s > trasa[i]!.linia.long - 0.5) dalej = false
      }
      if (dalej && !klopoty.length) klopoty.push(`${nr}: nie dojechał, ${(r.x - X).toFixed(1)},${(r.y - Y).toFixed(1)}`)
    }
    expect(klopoty.slice(0, 5)).toEqual([])
  }, 60_000)

  it('barierka trzyma: kto w nią skręci, ten szoruje bokiem i jedzie dalej', () => {
    const {pasy, wezel} = postaw(id)
    const klopoty: string[] = []
    // Na wyspie w środku ronda barierek nie ma
    const naWyspie = (x: number, y: number): boolean =>
      szkicNaMapie(wezel).kola.some(k => k.z < 0.05 && Math.hypot(x - wezel.x - k.x, y - wezel.y - k.y) < k.r)
    let otarl = 0
    for (const [nr, o] of pasy.entries()) {
      if (o.trasa || o.krzyz || o.linia.long < 2) continue
      for (const [kier, skos] of [
        [-1, 0.2],
        [1, 0.2],
        [-1, 1.2],
        [1, 1.2]
      ] as const) {
        const r = start(o, o.linia.long * 0.45)
        r.angle += kier * skos
        r.v = 3
        let [stal, uderzyl] = [0, false]
        for (let n = 0; n < FPS * 3; n++) {
          const {x, y} = r
          const out = roll(r, {gas: 1, brake: 0, wheel: kier, hand: false}, maluch, g.world, 1 / FPS)
          uderzyl ||= out.skid
          const [tx, ty] = [Math.floor(r.x), Math.floor(r.y)]
          if (!g.world.spis.na(tx, ty).length) break
          stal = Math.hypot(r.x - x, r.y - y) < 0.002 ? stal + 1 : 0
          // Chwilę obraca się w miejscu, kto wbił się w róg między dwiema barierkami
          if (stal > FPS) {
            klopoty.push(`${nr} ${kier} ${skos}: utknął ${(r.x - X).toFixed(2)},${(r.y - Y).toFixed(2)}`)
            break
          }
          // Żadna część auta nie wystaje za barierkę żadnego pasa na tej wysokości
          let luz = -Infinity
          let otwarte = naWyspie(r.x, r.y)
          for (const k of pasy) {
            const hit = rzut(k.linia, r.x, r.y, r.z ?? 0, 0.3)
            if (!hit) continue
            const by = SZEROKO + (k.trasa ? POBOCZE : 0) - Math.abs(hit.bok)
            luz = Math.max(luz, by)
            if (k.krzyz && by > -0.4) otwarte = true
          }
          if (otwarte) break
          if (luz < 0.06) {
            klopoty.push(`${nr} ${kier} ${skos}: za barierką ${luz.toFixed(2)} w ${(r.x - X).toFixed(2)},${(r.y - Y).toFixed(2)}`)
            break
          }
        }
        if (uderzyl) otarl++
      }
    }
    expect(klopoty.slice(0, 6)).toEqual([])
    expect(otarl, wezel.type).toBeGreaterThan(3)
    // Z trawy na łącznicę też się nie wjeżdża, i to z żadnej strony
    const naTrawie = (x: number, y: number): boolean =>
      g.world.spis.na(Math.floor(x), Math.floor(y)).length > 0 &&
      !naWyspie(x, y) &&
      pasy.every(k => Math.abs(rzut(k.linia, x, y, 0, 0.3)?.bok ?? 9) > (k.krzyz || k.krag ? 1.2 : 0.45))
    for (const [nr, o] of pasy.entries())
      for (const strona of [-1, 1]) {
        const q = naLinii(o.linia, o.linia.long / 2, {x: 0, y: 0, z: 0, angle: 0})
        const [x, y] = [q.x - Math.sin(q.angle) * strona * 0.55, q.y + Math.cos(q.angle) * strona * 0.55]
        if (o.trasa || q.z > 0.02 || !naTrawie(x, y)) continue
        const r: Rig = {x, y, angle: q.angle - (strona * Math.PI) / 2, v: 2, side: 0, wheel: 0, z: 0}
        for (let n = 0; n < FPS / 2; n++) roll(r, {gas: 1, brake: 0, wheel: 0, hand: false}, maluch, g.world, 1 / FPS)
        const bok = Math.min(...pasy.map(k => Math.abs(rzut(k.linia, r.x, r.y, 0, 0.3)?.bok ?? 9)))
        if (bok < SZEROKO + 0.08) klopoty.push(`${nr} ${strona}: przebił się z trawy, ${bok.toFixed(2)}`)
      }
    expect(klopoty.slice(0, 6)).toEqual([])
  }, 60_000)

  it('Z cofa cały węzeł: pola, pieniądze i drogę, która stała tu wcześniej', () => {
    const w = g.world
    // Ulica, która kończy się na polu przyszłego węzła, więc węzeł musi ją zjeść
    const [cx, y] = [X + (typ.w >> 1), Y + (typ.h >> 1)]
    g.put(p, cx, y)
    g.do(p, {t: 'droga', path: Array.from({length: 4}, (_, i): [number, number] => [cx - 1 + i, y]), kind: 4, przekroj: 0})
    const stan = (): string => {
      const out: number[] = []
      for (let i = X - 4; i < X + typ.w + 4; i++)
        for (let j = Y - 4; j < Y + typ.h + 4; j++) out.push(w.road(i, j), w.pasy(i, j), w.surface(i, j))
      return out.join()
    }
    const przed = stan()
    const kind = ROADS.findLast(r => typ.roads.includes(r.key))!.id
    g.do(p, {t: 'wezel', type: id, x: X, y: Y, turn: 0, kind})
    const kasa = p.money
    expect(stan()).not.toBe(przed)
    g.do(p, {t: 'cofnij-droge'})
    // Ziemia pod węzłem zostaje kupiona, więc wraca cena samego węzła
    expect(p.money - kasa).toBe(cenaWezla({type: id, turn: 0, n: 0, przekroj: 0, kind}))
    expect(w.spis.all.size).toBe(0)
    expect(stan()).toBe(przed)
  })

  it('na wprost wolno najwyżej 110, a na łącznicy 60', () => {
    const {pasy} = postaw(id)
    const znak = (o: Pas): number => {
      const q = naLinii(o.linia, o.linia.long / 2, {x: 0, y: 0, z: 0, angle: 0})
      return Math.round((paceAt(g.world, q.x, q.y, q.z).limit * 110) / 7)
    }
    for (const o of pasy) if (o.trasa) expect(znak(o)).toBe(110)
    // Tam, gdzie łącznica dopiero odchodzi od jezdni, wygrywa bliższy pas, więc pyta się o jej środek
    const lacznice = pasy.filter(o => !o.trasa && o.linia.long > 2)
    expect(lacznice.length).toBeGreaterThan(0)
    expect(lacznice.filter(o => znak(o) === 60).length / lacznice.length).toBeGreaterThan(0.95)
  })
})

it('diament jest najtańszym węzłem na każdej drodze, na której się go stawia, i w ogóle', () => {
  const cena = (type: string, kind: number): number => cenaWezla({type, turn: 0, n: 0, przekroj: 0, kind})
  const wszystkie = DUZE.flatMap(t => ROADS.filter(r => t.roads.includes(r.key)).map(r => ({id: t.id, kind: r.id, cena: cena(t.id, r.id)})))
  for (const {id, kind} of wszystkie.filter(q => q.id === 'diament')) {
    const inne = wszystkie.filter(q => q.id !== id && q.kind === kind)
    expect(cena(id, kind)).toBeLessThan(Math.min(...inne.map(q => q.cena)))
  }
  expect(wszystkie.toSorted((a, b) => a.cena - b.cena)[0]!.id).toBe('diament')
})
