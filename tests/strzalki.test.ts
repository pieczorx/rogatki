import {describe, expect, it} from 'vitest'
import {odcinekOd} from '../src/server/sim/strzalki.ts'
import type {Player, Station, Train} from '../src/server/types.ts'
import {signalId, World} from '../src/server/world.ts'
import {Store} from '../src/server/store.ts'
import type {Dir, Point} from '../src/shared/geo.ts'
import {say} from '../src/shared/i18n/tlumacz.ts'
import {headTile} from '../src/shared/motion.ts'
import {ZNAK_COST} from '../src/shared/strzalki.ts'
import {Plac} from './plac.ts'

const DIESEL = 'sa133'
const [WSCHOD, ZACHOD] = [2, 6] as const

const powod = (g: Plac, t: Train): string => say(g.game.trainInfo(t).powod?.text ?? '')
const dymki = (g: Plac, p: Player): string[] =>
  g.sent.flatMap(s => (s.to === `gracz:${p.id}` && s.event[0] === 'dymek' ? [say(s.event[1].text)] : []))

const znak = (g: Plac, {x, y}: Point, dir: Dir): void => {
  g.put(g.p, x, y + 2)
  g.do(g.p, {t: 'semafor', x, y, dir, strzalka: true})
}
const nieStanie = (g: Plac, {x, y}: Point, dir: Dir): string => {
  g.put(g.p, x, y + 2)
  return g.refusal(g.p, {t: 'semafor', x, y, dir, strzalka: true})
}

/** Linia 0..120 z mijanką o dwa pola niżej, od pola 40 do 80; `gora` i `dol` to środki obu torów */
function zMijanka(): {g: Plac; a: Station; b: Station; tor: Point[]; gora: Point; dol: Point} {
  const g = new Plac()
  const tor = g.tor([
    [0, 0],
    [120, 0]
  ])
  const bok = g.tor([
    [40, 0],
    [42, 2],
    [78, 2],
    [80, 0]
  ])
  return {g, a: g.stop('A', 5), b: g.stop('B', 115), tor, gora: tor[60]!, dol: bok[20]!}
}

/** Którymi z tych pól przejechało czoło pociągu w czasie `s` sekund */
function tedy(g: Plac, t: Train, s: number, pola: readonly Point[]): Set<Point> {
  const out = new Set<Point>()
  g.run(s, () => {
    const h = headTile(t.motion)
    for (const q of pola) if (q.x === h.x && q.y === h.y) out.add(q)
  })
  return out
}

describe('znak kierunku', () => {
  it('puszcza odcinkiem między zwrotnicami tylko w jedną stronę, więc w drugą jedzie się mijanką', () => {
    const {g, a, b, gora, dol} = zMijanka()
    znak(g, gora, ZACHOD)
    const t = g.pociag(DIESEL, 12)
    g.zatrudnij(t, [b, a])
    expect(tedy(g, t, 90, [gora, dol])).toEqual(new Set([dol, gora]))
    const [w, layer] = [g.world, 'rail' as const]
    // Pod prąd nie wolno na całej długości, zgodnie ze znakiem wolno, a zwrotnica i drugi tor są wolne
    for (const dx of [-19, 0, 19]) {
      expect(w.podZnak(layer, gora.x + dx, gora.y, WSCHOD)).toBe(true)
      expect(w.podZnak(layer, gora.x + dx, gora.y, ZACHOD)).toBe(false)
    }
    expect(w.podZnak(layer, gora.x + 20, gora.y, WSCHOD)).toBe(false)
    expect(w.podZnak(layer, dol.x, dol.y, WSCHOD)).toBe(false)
  })

  it('mówi od razu, czyj kurs odciął, a pociąg pokazuje, który to znak', () => {
    const {g, a, b, tor, gora} = zMijanka()
    // Drugi tor na końcu linii, żeby jedyny tor w środku nie był ślepy
    g.tor([
      [84, 0],
      [86, 2],
      [100, 2],
      [102, 0]
    ])
    g.tor([
      [10, 0],
      [12, 2],
      [30, 2],
      [32, 0]
    ])
    const t = g.pociag(DIESEL, 12, 0, {name: 'Odcięty'})
    g.zatrudnij(t, [b, a])
    g.run(2)
    znak(g, tor[36]!, ZACHOD)
    expect(dymki(g, g.p)).toContain('Ten znak odcina kurs: Odcięty nie dojedzie już do przystanku B.')
    expect(g.run(200, () => t.status === 'brak-trasy')).toBe(true)
    expect(powod(g, t)).toBe('Do przystanku B nie puszcza ten znak kierunku. Obróć go, zburz albo dołóż drugi tor.')
    expect(g.game.trainInfo(t).powod).toMatchObject({x: tor[36]!.x, y: tor[36]!.y})
    // Zasięg kursu też kończy się na znaku
    const zasieg = g.do(g.p, {t: 'zasieg', train: t.id, stops: [a.id]})
    expect(JSON.stringify(zasieg)).not.toContain(`"id":${b.id},`)
    expect(gora.y).toBe(a.y)
    // Po zburzeniu znaku kurs sam rusza dalej
    g.do(g.p, {t: 'zburz-semafor', x: tor[36]!.x, y: tor[36]!.y, dir: ZACHOD})
    expect(g.run(60, () => t.status === 'jazda')).toBe(true)
    expect(g.world.jednaStrona.rail.size).toBe(0)
  })

  it('kto jest na jednokierunkowym peronie, nie zawraca na nim, tylko jedzie dalej w koło', () => {
    const g = new Plac()
    // Koło 40 na 20 pól z ogonkiem, żeby były na nim zwrotnice
    const kolo = g.tor([
      [2, 0],
      [40, 0],
      [42, 2],
      [42, 18],
      [40, 20],
      [2, 20],
      [0, 18],
      [0, 2],
      [2, 0]
    ])
    g.tor([
      [20, 0],
      [18, -2],
      [4, -2]
    ])
    const [a, b] = [g.stop('A', 12, 0), g.stop('B', 30, 0)]
    znak(g, kolo[60]!, 6)
    const t = g.pociag(DIESEL, 8)
    g.zatrudnij(t, [b, a], 'wahadlo')
    const byly = new Set<number>()
    g.run(240, () => {
      if (t.motion.v > 0.5) byly.add(t.motion.dirs[t.motion.seg] ?? -1)
    })
    expect(t.earned).toBeGreaterThanOrEqual(0)
    // Na zachód jedzie tylko dołem, a górą nigdy
    expect(byly.has(6)).toBe(true)
    expect(g.world.podZnak('rail', a.x, a.y, ZACHOD)).toBe(true)
    const h = headTile(t.motion)
    expect(g.world.podZnak('rail', h.x, h.y, t.motion.dirs.at(-1) ?? null)).toBe(false)
  })

  it('nie staje tam, gdzie zrobiłby pułapkę albo przeczył drugiemu', () => {
    const {g, tor, gora} = zMijanka()
    expect(nieStanie(g, tor[20]!, WSCHOD)).toMatch(/kończy się ślepo/)
    expect(nieStanie(g, tor[40]!, WSCHOD)).toMatch(/Na zwrotnicy/)
    expect(nieStanie(g, tor[0]!, WSCHOD)).toMatch(/w obie strony/)
    // Samo wejście w nowe miejsce też coś daje, więc liczy się od chwili, gdy już się tam stoi
    g.put(g.p, gora.x, gora.y + 2)
    const money = g.p.money
    znak(g, gora, WSCHOD)
    expect(money - g.p.money).toBe(ZNAK_COST)
    expect(nieStanie(g, {x: gora.x + 5, y: gora.y}, WSCHOD)).toBe('Ten odcinek jest już jednokierunkowy')
    expect(nieStanie(g, {x: gora.x + 5, y: gora.y}, ZACHOD)).toMatch(/w drugą stronę/)
  })

  it('odcinek zmienia się razem z torami: nowa zwrotnica go skraca, a zburzona mijanka wyłącza', () => {
    const {g, gora, dol} = zMijanka()
    znak(g, gora, WSCHOD)
    g.run(1)
    expect(g.world.jednaStrona.rail.size).toBe(39)
    g.tor([
      [65, 0],
      [67, -2],
      [75, -2]
    ])
    g.run(1)
    expect(g.world.jednaStrona.rail.size).toBe(24)
    g.put(g.p, dol.x, dol.y + 2)
    g.do(g.p, {t: 'zburz-tor', layer: 'rail', tiles: [[dol.x, dol.y]]})
    g.run(1)
    // Zwrotnice zostały, więc odcinek nadal ma dwa końce, z których jest dokąd jechać
    expect(g.world.jednaStrona.rail.size).toBe(24)
    expect(odcinekOd(g.game, {...gora, dir: WSCHOD})!.konce).toHaveLength(2)
  })

  it('działa tak samo na torach tramwajowych i zostaje w zapisie', () => {
    const g = new Plac()
    const layer = 'tram' as const
    const tor = g.tor(
      [
        [0, 0],
        [80, 0]
      ],
      {layer, drut: true}
    )
    g.tor(
      [
        [20, 0],
        [22, 2],
        [58, 2],
        [60, 0]
      ],
      {layer, drut: true}
    )
    znak(g, tor[40]!, WSCHOD)
    expect(g.world.podZnak('tram', tor[30]!.x, tor[30]!.y, ZACHOD)).toBe(true)
    expect(g.world.podZnak('rail', tor[30]!.x, tor[30]!.y, ZACHOD)).toBe(false)
    const s = g.world.signals.get(signalId(tor[40]!.x, tor[40]!.y, WSCHOD))!
    expect(JSON.parse(JSON.stringify(s))).toMatchObject({strzalka: true, dir: WSCHOD})
    // Dawny semafor nie ma tego pola i dalej jest semaforem
    const w = new World(new Store(':memory:'), 1)
    w.addSignal({id: signalId(5, 5, 2), x: 5, y: 5, dir: 2, owner: 1, red: false})
    expect(w.strzalki.size).toBe(0)
  })

  it('gracza za nastawnikiem tylko ostrzega', () => {
    const {g, gora} = zMijanka()
    znak(g, gora, ZACHOD)
    const t = g.pociag(DIESEL, 30)
    Object.assign(t, {driver: {kind: 'gracz', id: g.p.id}, throttle: 1})
    // Zwrotnica sama ustawia się na tor, którym wolno, więc gracz musi chcieć inaczej
    t.steer = -1
    expect(g.run(40, () => headTile(t.motion).x > gora.x)).toBe(true)
    if (headTile(t.motion).y === gora.y) expect(dymki(g, g.p).some(s => s.startsWith('Jedziesz pod prąd'))).toBe(true)
  })
})
