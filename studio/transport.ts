import type {Goods} from '../src/shared/catalog/types.ts'
import type {Action, ActionResult, BuildingInfo, StationInfo} from '../src/shared/protocol.ts'
import type {BramkaTransportu, MiejsceTransportu, Sasiad, StanTransportu, TrasaTragarzy} from '../src/shared/transport.ts'

/** Tragarze i taśmy na niby: panel „Transport” ma co pokazać, a przyciski naprawdę coś zmieniają */

export const BRAMKA = {x: 3, y: 3, dir: 2} as const

export function udawanyTransport(ja: number, budynki: readonly BuildingInfo[], stacje: readonly StationInfo[], dane: string) {
  const miejsce = (id: number): MiejsceTransportu => {
    const b = budynki.find(one => one.id === id)
    if (b) return {id, co: 'budynek', type: b.type, nazwa: 'Kozia Wólka', owner: b.owner, x: b.x, y: b.y}
    const s = stacje.find(one => one.id === id)!
    return {id, co: 'przystanek', type: s.type ?? 'peron', nazwa: s.name, owner: s.owner, x: s.x, y: s.y}
  }
  const sasiad = (id: number, pol: number, tam: Goods[], tu: Goods[], type?: string): Sasiad => ({
    ...(type ? {id, co: 'budynek', type, nazwa: 'Kozia Wólka', owner: ja, x: 4, y: 4} : miejsce(id)),
    pol,
    tam,
    tu
  })
  const trasa = (id: number, kierunek: 'stad' | 'tu', drugi: number, reszta: Partial<TrasaTragarzy>): TrasaTragarzy => ({
    id,
    owner: ja,
    ownerName: 'Zwrotniczy',
    kierunek,
    drugi: miejsce(drugi),
    ile: 3,
    pol: 6,
    ruch: {},
    koszt: 0,
    mozliwe: ['wegiel', 'ruda'],
    ...reszta
  })
  const bramka = (ustaw: Partial<BramkaTransportu>): BramkaTransportu => ({
    ...BRAMKA,
    bramka: {dir: BRAMKA.dir, wy: {}, we: {towary: ['stal']}},
    owner: ja,
    ownerName: 'Zwrotniczy',
    dokad: [miejsce(512)],
    skad: [miejsce(512)],
    wyszlo: {wegiel: 118, ruda: 46},
    weszlo: {},
    mozliweWy: ['wegiel', 'ruda', 'stal', 'zboze', 'sol'],
    mozliweWe: ['stal', 'wegiel'],
    ...ustaw
  })
  const pusty = (id: number): StanTransportu => ({id, trasy: [], bramki: [], sasiedzi: [], rady: []})
  const stan = new Map<number, StanTransportu>()
  if (dane !== 'zero') {
    stan.set(511, {
      ...pusty(511),
      sasiedzi: [
        sasiad(201, 3, ['wegiel'], []),
        sasiad(501, 6.4, ['wegiel'], ['wegiel']),
        sasiad(801, 8, ['wegiel'], [], 'cegielnia'),
        sasiad(802, 9, ['wegiel'], [], 'cegielnia'),
        sasiad(803, 11.2, ['wegiel'], [], 'cegielnia'),
        sasiad(804, 14, ['wegiel'], [], 'cegielnia')
      ],
      rady: [
        {kierunek: 'stad', drugi: miejsce(201), ile: 3, pol: 3, towary: ['wegiel']},
        {kierunek: 'stad', drugi: miejsce(501), ile: 5, pol: 6.4, towary: ['wegiel']},
        // Przy sześciu miejscach lista ma się schować, aż ktoś o nią zapyta
        ...(dane === 'duzo'
          ? ([801, 802, 803, 804] as const).map((id, i) => ({
              kierunek: i % 2 ? ('tu' as const) : ('stad' as const),
              drugi: {id, co: 'budynek' as const, type: i ? 'cegielnia' : 'hala-magazyn', nazwa: 'Kozia Wólka', owner: ja, x: 4, y: 4},
              ile: 2 + i,
              pol: 8 + i,
              towary: (i ? ['wegiel'] : ['wegiel', 'stal', 'drewno']) as Goods[]
            }))
          : [])
      ]
    })
    stan.set(501, {
      ...pusty(501),
      trasy: [
        trasa(701, 'tu', 511, {ile: 5, ruch: {wegiel: 84}, koszt: 24.6}),
        trasa(702, 'stad', 201, {
          towary: ['ruda'],
          zostaw: 100,
          stoi: {powod: 'Reszta ma zostać w środku, więc nic nie wychodzi.'}
        }),
        trasa(703, 'stad', 513, {ile: 12, stoi: {powod: 'Nie ma za co zapłacić tragarzom, więc czekają.', zle: true}}),
        ...(dane === 'duzo' ? [trasa(704, 'tu', 512, {owner: 7, ownerName: 'Pani Halina z Kasy', ruch: {stal: 1240, maszyny: 30}, koszt: 940})] : [])
      ],
      bramki: [bramka({})],
      sasiedzi: [sasiad(511, 6, [], ['wegiel']), sasiad(201, 2, ['wegiel', 'ruda'], ['wegiel', 'ruda', 'sol'])]
    })
    stan.set(201, {
      ...pusty(201),
      trasy: [trasa(705, 'tu', 511, {ile: 2, pol: 3, ruch: {wegiel: 40}, koszt: 7.6})],
      sasiedzi: [sasiad(511, 3, [], ['wegiel'])]
    })
  }

  const act = (a: Action): ActionResult | null => {
    const gdzie = [...stan.values()]
    switch (a.t) {
      case 'transport':
        return {ok: true, transport: structuredClone(stan.get(a.id) ?? pusty(a.id))}
      case 'podlacz': {
        const s = stan.get(a.id)!
        const biore = s.rady.filter(r => !!r.zwolnieni === !!a.zwolnieni)
        s.rady = s.rady.filter(r => !biore.includes(r))
        const nowe = biore.map(
          (r, i): TrasaTragarzy =>
            Object.assign(trasa(900 + i + s.trasy.length, r.kierunek, 511, {ile: r.ile, pol: r.pol, koszt: 4.2}), {
              drugi: r.drugi,
              stoi: {powod: 'Czeka na towar.'}
            })
        )
        s.trasy.push(...nowe)
        return {ok: true, trasy: nowe.map(t => t.id)}
      }
      case 'zwolnij-wszystkich': {
        const s = stan.get(a.id)!
        const ida = s.trasy.filter(t => t.owner === ja && (!a.trasy || a.trasy.includes(t.id)))
        s.trasy = s.trasy.filter(t => !ida.includes(t))
        for (const {kierunek, drugi, ile, pol, mozliwe} of ida)
          s.rady.push({kierunek, drugi, ile, pol, towary: mozliwe.slice(0, 1), ...(!a.cofam && {zwolnieni: true})})
        return {ok: true}
      }
      case 'tragarze': {
        const stara = gdzie.flatMap(s => s.trasy).find(t => t.id === a.id)
        const przeplyw = {ile: a.ile, ...(a.towary && {towary: a.towary}), ...(a.zostaw !== null && {zostaw: a.zostaw})}
        if (stara) {
          delete stara.towary
          delete stara.zostaw
          Object.assign(stara, przeplyw)
          return {ok: true}
        }
        for (const [tu, drugi, kierunek] of [
          [a.z, a.do, 'stad'],
          [a.do, a.z, 'tu']
        ] as const) {
          const s = stan.get(tu)
          const o = s?.sasiedzi.find(one => one.id === drugi)
          if (s && o) s.trasy.push({...trasa(Date.now() % 1e6, kierunek, 511, przeplyw), drugi: o, pol: o.pol})
        }
        return {ok: true}
      }
      case 'zwolnij-tragarzy':
        for (const s of gdzie) s.trasy = s.trasy.filter(t => t.id !== a.id)
        return {ok: true}
      case 'bramka':
        for (const s of gdzie)
          s.bramki = s.bramki.flatMap(b => (b.x !== a.x || b.y !== a.y ? [b] : a.ustaw ? [{...b, bramka: {dir: a.dir, ...a.ustaw}}] : []))
        return {ok: true}
      default:
        return null
    }
  }
  return {act}
}
