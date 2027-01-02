import {buildingType} from '../src/shared/catalog/buildings.ts'
import type {Goods} from '../src/shared/catalog/types.ts'
import {distance} from '../src/shared/geo.ts'
import {msg} from '../src/shared/i18n/tlumacz.ts'
import type {Action, ActionResult, BuildingDetails, BuildingInfo, Me} from '../src/shared/protocol.ts'
import {
  type Finanse,
  type Kategoria,
  type KlopotZakladu,
  limitOf,
  type StanMagazynu,
  type StanSurowcow,
  type StanZakladu
} from '../src/shared/surowce.ts'
import {PROMIEN_TRAGARZA} from '../src/shared/transport.ts'
import {zHurtowni, zMagazynu} from '../src/shared/zamawianie.ts'

/** Magazyny, zakłady, dostawy i księga na niby: tyle, żeby panele miały co pokazać i żeby przyciski coś robiły */

type Miejsce = {x: number; y: number; name: string}

// Te same zdania układa serwer w sim/klopoty.ts, więc makieta pokazuje ich prawdziwą długość
const ODLUDZIE = 'Do {n} pól stąd nie ma przystanku z rampą ani zakładu, więc nie ma z kim wymieniać towaru.'
const przy = (co: string, gdzie: string) => msg('{co} ({gdzie})', {co: msg(co), gdzie})
const brakRudy = (m: Miejsce): KlopotZakladu => ({
  rodzaj: 'brak-surowca',
  goods: 'ruda',
  powod: msg('Brakuje: {towar}. Najbliżej ma to {kto}, {n} {n|pole|pola|pól} stąd. Połącz oba miejsca kursem.', {
    towar: msg('Ruda'),
    kto: przy('Kopalnia rudy', m.name),
    n: 86
  }),
  gdzie: {x: m.x, y: m.y}
})
const pelno = (m: Miejsce): KlopotZakladu => ({
  rodzaj: 'pelno',
  goods: 'ruda',
  powod: msg('Plac jest pełny, bo nikt tego stąd nie wozi. Najbliżej weźmie to {kto}, {n} {n|pole|pola|pól} stąd.', {
    kto: przy('Huta', m.name),
    n: 86
  }),
  gdzie: {x: m.x, y: m.y}
})

export function udawaneSurowce(ja: number, [A, B, C]: [Miejsce, Miejsce, Miejsce], dane: string, stacje: [number, number]) {
  const zero = dane === 'zero'
  const duzo = dane === 'duzo'
  const magazyn = (id: number, type: string, x: number, y: number, m: Miejsce, reszta: Partial<StanMagazynu>): StanMagazynu => ({
    id,
    type,
    x,
    y,
    nazwa: m.name,
    stan: {},
    ustaw: {},
    przystanki: [],
    ...reszta
  })
  const zaklad = (id: number, type: string, x: number, y: number, m: Miejsce, reszta: Partial<StanZakladu>): StanZakladu => ({
    id,
    type,
    x,
    y,
    nazwa: m.name,
    stan: {},
    obsada: 0.8,
    tempo: 0,
    ...reszta
  })
  const teraz = Date.now()
  const stan: StanSurowcow = {
    magazyny: zero
      ? []
      : [
          magazyn(501, 'halda', A.x + 1, A.y + 7, A, {stan: {wegiel: 640, ruda: 35}, ustaw: {sol: {limit: 0}}, przystanki: [stacje[0]]}),
          magazyn(502, 'plac-skladowy', B.x + 1, B.y + 7, B, {
            stan: {deski: 180, cegly: 300, drewno: 60},
            naZaklady: {drewno: 40},
            hurt: ['drewno'],
            ustaw: {cegly: {zapas: 150}},
            przystanki: [stacje[1]]
          }),
          ...(duzo
            ? [
                magazyn(503, 'centrum-log', C.x, C.y + 9, C, {
                  stan: {stal: 4200, deski: 3100, cegly: 5000, maszyny: 240, wegiel: 900, kawa: 120, pierogi: 88, meble: 412, miod: 33},
                  przystanki: stacje
                }),
                magazyn(504, 'silos', C.x + 9, C.y, C, {stan: {}, klopot: {powod: msg(ODLUDZIE, {n: PROMIEN_TRAGARZA})}})
              ]
            : [])
        ],
    zaklady: zero
      ? []
      : [
          zaklad(511, 'kopalnia', A.x - 8, A.y + 7, A, {stan: {wegiel: 74}, tempo: 14}),
          zaklad(512, 'huta', B.x - 7, B.y + 7, B, {stan: {wegiel: 60, stal: 12}, klopot: brakRudy(C)}),
          zaklad(513, 'traczka', B.x - 2, B.y + 9, B, {stan: {drewno: 40, deski: 18}, tempo: 9}),
          ...(duzo
            ? [
                zaklad(514, 'odkrywka', C.x + 3, C.y + 3, C, {stan: {ruda: 120}, klopot: pelno(B)}),
                zaklad(515, 'cegielnia', C.x - 7, C.y + 3, C, {obsada: 0.02, klopot: {rodzaj: 'brak-ludzi'}}),
                zaklad(516, 'wyrab', C.x - 30, C.y + 30, C, {stan: {drewno: 90}, klopot: {rodzaj: 'bez-przystanku'}})
              ]
            : [])
        ],
    dostawy: zero
      ? []
      : [
          {
            id: 601,
            player: ja,
            do: 502,
            goods: 'drewno',
            n: 40,
            naZaklady: 40,
            skad: {hurtownia: true},
            x: 0,
            y: 0,
            wyjazd: teraz - 30_000,
            przyjazd: teraz + 65_000,
            koszt: 3600
          },
          {
            id: 602,
            player: ja,
            do: 501,
            goods: 'ruda',
            n: 120,
            skad: {magazyn: 502},
            x: B.x,
            y: B.y,
            wyjazd: teraz - 2000,
            przyjazd: teraz + 190_000,
            koszt: 180
          }
        ],
    zastoje: zero
      ? []
      : [
          {
            id: stacje[0],
            co: 'przystanek',
            goods: 'drewno',
            n: 14,
            powod: msg('{towar}: na tej trasie nikt tego nie chce. Najbliżej weźmie to {kto}, {n} {n|pole|pola|pól} stąd.', {
              towar: msg('Drewno'),
              kto: przy('Tartak', B.name),
              n: 58
            }),
            gdzie: {x: B.x, y: B.y}
          }
        ]
  }

  const budynki: BuildingInfo[] = [...stan.magazyny, ...stan.zaklady].map(b => ({
    id: b.id,
    type: b.type,
    x: b.x,
    y: b.y,
    town: null,
    owner: ja,
    stock: b.stan,
    staff: 0.8,
    ...('ustaw' in b && {ustaw: b.ustaw})
  }))

  const szczegoly = (b: BuildingInfo): BuildingDetails => {
    const {jobs} = buildingType(b.type)
    return {
      id: b.id,
      type: b.type,
      owner: ja,
      ownerName: 'Zwrotniczy',
      ownerCountry: 'pl',
      people: (jobs ?? 0) * 0.8,
      room: jobs ?? 0,
      income: 0,
      margin: null,
      upgrades: [],
      around: {park: false, sklep: false, stacja: true, cud: false},
      appeal: 1
    }
  }

  const zapasy = (): Partial<Record<Goods, number>> => {
    const out: Partial<Record<Goods, number>> = {}
    for (const m of stan.magazyny)
      for (const [g, n] of Object.entries(m.stan) as [Goods, number][]) out[g] = (out[g] ?? 0) + n - (m.naZaklady?.[g] ?? 0)
    return out
  }

  /** Trzy godziny gry: czynsz płynie równo, pociągi szarpią, a budowy i zakupy to pojedyncze skoki */
  const ksiega = (): Finanse => {
    const t0 = Math.floor(teraz / 60_000)
    const ile = zero ? 0 : duzo ? 180 : 96
    const skala = duzo ? 22 : 1
    const los = (i: number, z: number): number => Math.abs(Math.sin(i * 12.9898 + z * 78.233) * 43_758.5453) % 1
    const minuty = Array.from({length: ile}, (_, i) => {
      const plus: Partial<Record<Kategoria, number>> = {czynsz: Math.round((8 + i * 0.12) * skala)}
      const minus: Partial<Record<Kategoria, number>> = {}
      const kursy = Math.round((20 + 30 * los(i, 1) * (1 + Math.sin(i / 14) * 0.7)) * skala)
      if (los(i, 2) > 0.25) plus.bilety = kursy
      if (i > 40 && los(i, 3) > 0.45) plus.towary = Math.round((30 + los(i, 4) * 55) * skala)
      if (los(i, 5) > 0.8) plus.oplaty = Math.round(6 * skala)
      if (i > 60 && los(i, 6) > 0.7) plus.sklepy = Math.round(18 * skala)
      if (i % 23 === 9) plus.misje = 220
      if (i % 31 === 12) minus.pojazdy = Math.round(340 * skala)
      if (i % 27 === 20) minus.tory = Math.round((120 + 90 * los(i, 7)) * skala)
      if (i % 41 === 30) minus.budowa = Math.round(410 * skala)
      if (i > 50 && los(i, 8) > 0.72) minus.dostawy = Math.round(24 * skala)
      if (los(i, 9) > 0.85) minus.oplaty = Math.round(9 * skala)
      if (i % 53 === 17) minus.kary = 120
      return {t: t0 - ile + 1 + i, plus, minus}
    })
    const razem: Finanse['razem'] = {plus: {}, minus: {}}
    for (const m of minuty)
      for (const strona of ['plus', 'minus'] as const)
        for (const [co, n] of Object.entries(m[strona]) as [Kategoria, number][]) razem[strona][co] = (razem[strona][co] ?? 0) + n
    // Gra trwa dłużej niż pamięć księgi
    if (!zero) for (const co of ['bilety', 'czynsz', 'misje'] as const) razem.plus[co] = Math.round((razem.plus[co] ?? 0) * 2.4)
    return {minuty, razem}
  }

  const act = (a: Action, me: Me): ActionResult | null => {
    switch (a.t) {
      case 'surowce':
        stan.dostawy = stan.dostawy.filter(d => {
          if (d.przyjazd > Date.now()) return true
          const m = stan.magazyny.find(one => one.id === d.do)
          if (m) m.stan = {...m.stan, [d.goods]: (m.stan[d.goods] ?? 0) + d.n}
          return false
        })
        me.zapasy = zapasy()
        return {ok: true, surowce: structuredClone(stan)}
      case 'finanse':
        return {ok: true, finanse: ksiega()}
      case 'budynek-info': {
        const b = budynki.find(one => one.id === a.id)
        return b ? {ok: true, building: szczegoly(b)} : null
      }
      case 'ustaw-towar': {
        const m = stan.magazyny.find(one => one.id === a.id)
        if (!m) return null
        m.ustaw = {...m.ustaw}
        if (a.ustaw) m.ustaw[a.goods] = a.ustaw
        else delete m.ustaw[a.goods]
        return {ok: true}
      }
      case 'zamow-towar': {
        const m = stan.magazyny.find(one => one.id === a.do)
        const z = stan.magazyny.find(one => one.id === a.z)
        if (!m || limitOf(buildingType(m.type), a.goods, m.ustaw[a.goods]) < a.n) return {ok: false, error: 'Tyle się nie zmieści'}
        const w = z ? zMagazynu(a.n, distance(z.x, z.y, m.x, m.y)) : zHurtowni(a.goods, a.n)
        if (z) z.stan = {...z.stan, [a.goods]: (z.stan[a.goods] ?? 0) - a.n}
        me.money -= w.koszt
        const at = Date.now()
        stan.dostawy.push({
          id: at,
          player: ja,
          do: m.id,
          goods: a.goods,
          n: a.n,
          skad: z ? {magazyn: z.id} : {hurtownia: true},
          x: z?.x ?? 0,
          y: z?.y ?? 0,
          wyjazd: at,
          przyjazd: at + w.czas,
          koszt: w.koszt
        })
        return {ok: true}
      }
      case 'wez-towar': {
        const m = [...stan.magazyny, ...stan.zaklady].find(one => one.id === a.id)
        if (!m) return null
        m.stan = {...m.stan, [a.goods]: (m.stan[a.goods] ?? 0) - a.count}
        me.bag = {...me.bag, [a.goods]: (me.bag[a.goods] ?? 0) + a.count}
        return {ok: true}
      }
      case 'do-skladu': {
        const m = stan.magazyny.find(one => one.id === a.id)
        if (!m) return null
        for (const [g, n] of Object.entries(me.bag) as [Goods, number][]) m.stan = {...m.stan, [g]: (m.stan[g] ?? 0) + n}
        me.bag = {}
        return {ok: true}
      }
      default:
        return null
    }
  }
  return {budynki, act, zapasy}
}
