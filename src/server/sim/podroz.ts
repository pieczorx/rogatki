import {RUN_SPEED} from '../../shared/balance.ts'
import {statekType} from '../../shared/catalog/statki.ts'
import {GEARS} from '../../shared/characters.ts'
import {landPace} from '../../shared/dzialanie.ts'
import {chunkAt, distance, DX, DY, type Point} from '../../shared/geo.ts'
import {celZa, kierunek} from '../../shared/kursy.ts'
import {type KrokPodrozy, NA_PERONIE_S, type Podroz, type Przesiadka} from '../../shared/podroz.ts'
import {przerzedz} from '../../shared/rejs.ts'
import {naPasie} from '../../shared/wsiadanie.ts'
import type {Game} from '../game.ts'
import type {Player, Station} from '../types.ts'
import {peronyOf, stronaCelu} from './perony.ts'
import {Piechota, poKresce} from './pieszo.ts'
import {wiezie} from './podrozni.ts'
import {type Bieg, biegTeraz, ktoraStrona, type Rozklad, rozkladOf, szkicOdcinka, zaBilet} from './rozklad.ts'
import {crewOn} from './statki.ts'

/**
 * Najszybsza droga do pineski: pieszo, wszystkim, co jeździ i pływa z maszynistą, i z przesiadkami. Liczy się turami: w każdej
 * wsiada się o jeden raz więcej, więc po kilku turach wiadomo, gdzie i kiedy da się być najwcześniej. Wszystko idzie na raty.
 */

/** Tyle razy najwyżej się wsiada */
const NAJWIECEJ_JAZD = 5
/** Każde wsiadanie to ryzyko spóźnienia: za taką oszczędność nikomu nie chce się przesiadać */
const KARA_S = 6
/** A pojazd, do którego gracz już idzie, dostaje tyle fory: plan nie może zmieniać zdania dla paru sekund */
const UPOR_S = 10
/** Dalej niż tyle pól nikt nie przechodzi z przystanku na przystanek, i tylu najbliższych się ogląda */
const PRZEJSCIE = 160
const NAJWIECEJ_SASIADOW = 40
/** Przebieranie nogami to nie wyścig: płoty, drzewa i zakręty */
const NOGI = 0.92
/** Co tyle pojazdów robi się przerwę */
const PORCJA = 120
/** A tylu wysiadających szuka przesiadki jednym ciągiem */
const PRZESIADEK = 12
/** Tyle punktów najwyżej ma kreska jednego przejazdu na mapie */
const NAJWIECEJ_PUNKTOW = 160
/** Droga krótsza od tylu pól to nie osobny krok, tylko stanie w miejscu */
const NA_MIEJSCU = 1.5

/** Gdzie i kiedy da się być. Prowadzi do poprzedniego miejsca, więc od końca układa się z tego cała droga. */
interface Etykieta {
  nr: number
  /** Sekundy od `Rozklad.czas` i dopłata za wsiadanie */
  t: number
  kara: number
  skad: Etykieta | null
  /** Null = przyszedł tu pieszo */
  jazda: {b: Bieg; z: number; do: number} | null
}

const koszt = (e: Etykieta): number => e.t + e.kara
/** O tyle wcześniej trzeba stać na peronie. Im dłużej się idzie, tym łatwiej się spóźnić, a wtedy czeka się cały obieg. */
const zapas = (idzie: number): number => NA_PERONIE_S + idzie * 0.1

/** Pola na sekundę. Rower i hulajnoga jadą raz ulicą, a raz łąką. */
function tempoOf(g: Game, p: Player): number {
  const buffs = g.sessions.get(p.id)?.buffs
  const gear = p.gear === null ? 1 : (GEARS[p.gear].speed + GEARS[p.gear].field) / 2
  return RUN_SPEED * NOGI * Math.max(1, gear) * (buffs ? landPace(p.items, buffs, g.time) : 1)
}

/** Chwile następnych postojów: `i` rośnie bez końca, a co pełny obieg dochodzi jego czas */
const przyjazdNa = (b: Bieg, i: number): number => b.przyjazd[i % b.stops.length]! + Math.floor(i / b.stops.length) * b.okres
const odjazdZ = (b: Bieg, i: number): number => b.odjazd[i % b.stops.length]! + Math.floor(i / b.stops.length) * b.okres

/** Miejsce na lądzie przy przystanku; sam przystanek leży na torze albo na wodzie */
const przy = (s: Station): Point => ({x: s.x + 0.5 + DX[s.side], y: s.y + 0.5 + DY[s.side]})

const sasiedztwa = new WeakMap<Station, {wersja: number; lista: Station[]}>()
function sasiedzi(g: Game, s: Station): Station[] {
  const wersja = g.world.stationsVersion
  const old = sasiedztwa.get(s)
  if (old?.wersja === wersja) return old.lista
  const lista: {o: Station; far: number}[] = []
  for (const id of g.world.stationGrid.near(s.x, s.y, PRZEJSCIE)) {
    const o = g.world.stations.get(id)!
    const far = distance(o.x, o.y, s.x, s.y)
    if (o !== s && far <= PRZEJSCIE) lista.push({o, far})
  }
  const out = lista
    .sort((a, b) => a.far - b.far)
    .slice(0, NAJWIECEJ_SASIADOW)
    .map(one => one.o)
  sasiedztwa.set(s, {wersja, lista: out})
  return out
}

/** Wszystko, co wie jedno pytanie */
interface Pytanie {
  g: Game
  p: Player
  cel: Point
  r: Rozklad
  teraz: number
  tempo: number
  znane: ReadonlySet<number>
  odGracza: Piechota
  odCelu: Piechota
  /** Sekundy samego chodzenia; nieskończoność, gdy się nie da albo gracz jedzie i nie ma jak wysiąść */
  pieszo: number
  /** Pojazd, w którym już siedzi */
  jade: Bieg | null
  /** Pojazd, do którego prowadził poprzedni plan */
  czym: number | null
}

interface Wynik {
  koniec: Etykieta | null
  /** Sekundy od teraz */
  s: number
}

/** Najwcześniejszy przyjazd; `koniec` puste = najszybciej pieszo, a null = nie ma żadnej drogi */
function* szukaj(q: Pytanie, unikaj: boolean): Generator<void, Wynik | null> {
  const {g, p, r, teraz, tempo, znane, odGracza, odCelu, jade, czym} = q
  const n = r.przystanki.length
  const najlepiej = new Float64Array(n).fill(Infinity)
  let koniec: Etykieta | null = null
  let limit = q.pieszo + teraz
  const biegi = r.biegi.filter(({t, statek}) => {
    if (t.owner === p.id) return true
    // Na pełny statek nikt obcy nie wejdzie
    return !unikaj && (!statek || crewOn(g, statek).length < statekType(statek.type).seats)
  })
  /** Do pojazdu wsiada się tylko tam, gdzie gracz już był, albo u siebie: mapa ma jeszcze co odkrywać */
  const mozna = r.przystanki.map(s => s.owner === p.id || znane.has(chunkAt(s.x, s.y)))
  const doCelu = new Float64Array(n).fill(-1)
  const zostalo = (nr: number): number => {
    if (doCelu[nr]! < 0) doCelu[nr] = odCelu.do(przy(r.przystanki[nr]!)) / tempo
    return doCelu[nr]!
  }

  let nowe = new Map<number, Etykieta>()
  const zapisz = (e: Etykieta): void => {
    if (koszt(e) >= najlepiej[e.nr]! - 0.5 || koszt(e) >= limit) return
    najlepiej[e.nr] = koszt(e)
    nowe.set(e.nr, e)
  }
  /** Kto wysiadł, ten idzie do celu albo na inny przystanek */
  const wysiadka = (e: Etykieta): void => {
    const razem = koszt(e) + zostalo(e.nr)
    if (razem < limit) {
      limit = razem
      koniec = e
    }
  }
  const przejscia = (z: Etykieta): void => {
    const s = r.przystanki[z.nr]!
    for (const o of sasiedzi(g, s)) {
      const nr = r.nr.get(o.id)
      if (nr === undefined || !mozna[nr] || koszt(z) + distance(s.x, s.y, o.x, o.y) / tempo >= Math.min(limit, najlepiej[nr]!)) continue
      const pola = poKresce(g, przy(s), przy(o), znane)
      if (pola < Infinity) zapisz({nr, t: z.t + pola / tempo, kara: z.kara, skad: z, jazda: null})
    }
  }
  /** Najpierw wszyscy próbują dojść do celu, bo znany już czas skreśla większość przesiadek */
  function* wysiadaja(): Generator<void> {
    const lista = [...nowe.values()]
    for (const e of lista) wysiadka(e)
    for (const [i, e] of lista.entries()) {
      if (i % PRZESIADEK === PRZESIADEK - 1) yield
      if (koszt(e) < limit) przejscia(e)
    }
  }
  /** Od postoju `z` pojazd staje kolejno na wszystkich przystankach obiegu */
  const jedz = (b: Bieg, z: number, skad: Etykieta | null, kara: number, ile = b.stops.length): void => {
    for (let i = z + 1; i <= z + ile; i++) {
      const nr = b.nr[i % b.stops.length]!
      if (nr < 0) continue
      const e = {nr, t: przyjazdNa(b, i), kara, skad, jazda: {b, z, do: i}}
      if (koszt(e) >= limit) break
      zapisz(e)
    }
  }

  // Tura zerowa: tam, dokąd da się dojść od razu, i tam, dokąd zawiezie pojazd, w którym się siedzi
  if (jade) {
    // Kto nie chce płacić, ten z cudzego pojazdu wysiada przy pierwszej okazji
    jedz(jade, jade.od ? 0 : -1, null, 0, unikaj && jade.t.owner !== p.id ? 1 : jade.stops.length)
    yield* wysiadaja()
  }
  if (!jade || jade.od)
    for (const [nr, s] of r.przystanki.entries()) {
      if (!mozna[nr] || teraz + distance(s.x, s.y, p.x, p.y) / tempo > limit + 5) continue
      zapisz({nr, t: teraz + odGracza.do(przy(s)) / tempo, kara: 0, skad: null, jazda: null})
    }

  for (let tura = 0; tura < NAJWIECEJ_JAZD && nowe.size; tura++) {
    const stare = nowe
    nowe = new Map()
    for (const [nr, b] of biegi.entries()) {
      if (nr % PORCJA === PORCJA - 1) yield
      // Pierwszy postój, na który da się zdążyć. Kto wsiadł najwcześniej, ten zajedzie wszędzie nie później od innych.
      let z = Infinity
      let skad: Etykieta | null = null
      for (let i = 0; i < b.stops.length; i++) {
        const e = b.nr[i]! < 0 || !mozna[b.nr[i]!] ? undefined : stare.get(b.nr[i]!)
        if (!e || e.jazda?.b === b) continue
        const spoznil = e.t + (e.skad || e.jazda ? NA_PERONIE_S : zapas(e.t - teraz)) - b.odjazd[i]!
        const at = i + (spoznil <= 0 ? 0 : Math.ceil(spoznil / b.okres)) * b.stops.length
        if (at < z) [z, skad] = [at, e]
      }
      if (skad) jedz(b, z, skad, skad.kara + (tura === 0 && b.t.id === czym ? -UPOR_S : KARA_S))
    }
    yield
    yield* wysiadaja()
  }
  if (koniec) return {koniec: blizej(q, koniec, mozna), s: limit - teraz - (koniec as Etykieta).kara}
  return limit < Infinity ? {koniec: null, s: q.pieszo} : null
}

/** Ten sam kurs da się zwykle złapać na kilku przystankach. Najwygodniej na tym, do którego jest najbliżej. */
function blizej({r, teraz, tempo, odGracza}: Pytanie, koniec: Etykieta, mozna: readonly boolean[]): Etykieta {
  const poKolei: Etykieta[] = []
  for (let e: Etykieta | null = koniec; e; e = e.skad) poKolei.unshift(e)
  const at = poKolei.findIndex(e => e.jazda && e.skad && !e.skad.skad && !e.skad.jazda)
  const jedzie = poKolei[at]
  if (!jedzie?.jazda || !jedzie.skad) return koniec
  const {b, do: na} = jedzie.jazda
  let best: {e: Etykieta; z: number; ile: number} | null = null
  for (let z = Math.max(0, na - b.stops.length); z < na; z++) {
    const nr = b.nr[z % b.stops.length]!
    if (nr < 0 || !mozna[nr]) continue
    const idzie = odGracza.do(przy(r.przystanki[nr]!)) / tempo
    if (teraz + idzie + zapas(idzie) > odjazdZ(b, z)) continue
    const ile = idzie + (przyjazdNa(b, na) - odjazdZ(b, z)) / 4
    if (!best || ile < best.ile) best = {e: {nr, t: teraz + idzie, kara: 0, skad: null, jazda: null}, z, ile}
  }
  if (!best) return koniec
  const {e, z} = best
  // Dalsze etykiety wskazują na tę po kolei, więc trzeba przepisać cały ogon
  return poKolei.slice(at).reduce<Etykieta>((skad, one, i) => (i ? {...one, skad} : {...one, skad: e, jazda: {b, z, do: na}}), e)
}

// --- Kroki ---

const plaskie = (punkty: readonly Point[], tolerancja: number): number[] =>
  przerzedz(punkty, tolerancja).flatMap(p => [Math.round(p.x * 10) / 10, Math.round(p.y * 10) / 10])

function przesiadkaNa(g: Game, s: Station, strona: 0 | 1): Przesiadka {
  const at = naPasie(g.world, s, strona, 0) ?? naPasie(g.world, s, 0, 0) ?? przy(s)
  return {id: s.id, name: s.name, x: at.x, y: at.y}
}

/** Kreska przejazdu. Cudza linia w nieodkrytej okolicy to prosta od przystanku do przystanku, a nie mapa cudzych torów. */
function kreska({p, znane}: Pytanie, b: Bieg, z: number, na: number): number[] {
  // Kto siedzi w jadącym pojeździe, ten jest gdzieś w połowie odcinka
  const punkty: Point[] = z < 0 ? [{x: p.x, y: p.y}] : []
  if (!na) punkty.push({x: b.stops[0]!.x + 0.5, y: b.stops[0]!.y + 0.5})
  for (let i = Math.max(0, z); i < na; i++) {
    const [a, c] = [b.stops[i % b.stops.length]!, b.stops[(i + 1) % b.stops.length]!]
    const szkic = szkicOdcinka(a, c)
    const droga: Point[] = []
    for (let k = 0; k < (szkic?.length ?? 0); k += 2) droga.push({x: szkic![k]! + 0.5, y: szkic![k + 1]! + 0.5})
    const wolno = b.t.owner === p.id || droga.every(at => znane.has(chunkAt(at.x, at.y)))
    punkty.push({x: a.x + 0.5, y: a.y + 0.5}, ...(wolno ? droga : []))
    if (i === na - 1) punkty.push({x: c.x + 0.5, y: c.y + 0.5})
  }
  let out = punkty
  for (let tolerancja = 1; out.length > NAJWIECEJ_PUNKTOW; tolerancja *= 2) out = przerzedz(punkty, tolerancja)
  return out.flatMap(at => [Math.round(at.x), Math.round(at.y)])
}

/** Zamienia łańcuch etykiet na to, co gracz ma po kolei zrobić */
function kroki(q: Pytanie, {koniec}: Wynik): {kroki: KrokPodrozy[]; cena: number} {
  const {g, p, r, teraz, tempo, odGracza, odCelu, cel} = q
  const out: KrokPodrozy[] = []
  let cena = 0
  let tu: Point = {x: p.x, y: p.y}
  let czas = teraz
  const idz = (na: Point, s: number, droga: readonly Point[], przystanek?: Przesiadka): void => {
    // Przejście na drugą stronę tego samego przystanku to też kilka kroków
    const pola = Math.max(s * tempo, distance(tu.x, tu.y, na.x, na.y))
    const ile = pola / tempo
    if (pola >= NA_MIEJSCU)
      out.push({
        t: 'pieszo',
        x: na.x,
        y: na.y,
        s: Math.round(ile),
        pola: Math.round(pola),
        trasa: plaskie(droga, 2),
        ...(przystanek && {na: przystanek})
      })
    tu = na
    czas += ile
  }
  const poKolei: Etykieta[] = []
  for (let e = koniec; e; e = e.skad) if (e.jazda) poKolei.unshift(e)
  for (const e of poKolei) {
    const {b, z, do: na} = e.jazda!
    const {t} = b
    const ile = b.stops.length
    const wsiadl = e.skad === null
    const [skad, dokad] = [b.stops[Math.max(0, z) % ile]!, b.stops[na % ile]!]
    const nastepny = b.stops[(z + 1) % ile]!
    const strona = ktoraStrona(t, skad, nastepny) ?? stronaCelu(g, skad, dokad.id, peronyOf(g, skad))
    const od = przesiadkaNa(g, skad, strona)
    if (!wsiadl) idz(od, e.skad!.t - czas, e.skad!.skad || e.skad!.jazda ? [tu, od] : odGracza.droga(od), od)
    const czeka = wsiadl ? 0 : Math.max(0, przyjazdNa(b, z) - czas)
    const jedzie = Math.max(1, przyjazdNa(b, na) - czas - czeka)
    const drozej = b.stops[(na + 1) % ile]!
    const wysiada = przesiadkaNa(g, dokad, ktoraStrona(t, dokad, drozej) ?? 0)
    let bilet = 0
    if (t.owner !== p.id) for (let i = Math.max(0, z); i < na; i++) bilet += zaBilet(t, b.stops[i % ile]!, b.stops[(i + 1) % ile]!)
    cena += bilet
    const tablica = kierunek({stops: t.stops, tryb: t.tryb, ...wKurs(celZa(t, b.od + z + 1))})
    out.push({
      t: 'jazda',
      pojazd: t.id,
      ...(b.statek && {statek: b.statek.id}),
      name: b.statek?.name ?? t.name,
      ...(t.linia && {linia: t.linia}),
      layer: t.layer,
      ...(tablica !== undefined && {kierunek: tablica}),
      z: od,
      na: wysiada,
      czeka: Math.round(czeka),
      s: Math.round(jedzie),
      postoj: na - z,
      ...(t.owner !== p.id && {cena: Math.round(bilet)}),
      ...(wsiadl && {wsiadl}),
      trasa: kreska(q, b, z, na)
    })
    czas += czeka + jedzie
    tu = wysiada
  }
  const zostalo = koniec ? odCelu.do(przy(r.przystanki[koniec.nr]!)) / tempo : q.pieszo
  idz(cel, zostalo, koniec ? [tu, ...odCelu.droga(tu).reverse().slice(1)] : odGracza.droga(cel))
  return {kroki: out, cena: Math.round(cena)}
}
const wKurs = ({next, wstecz}: {next: number; wstecz: boolean}): {next: number; wstecz?: true} => ({
  next,
  ...(wstecz && {wstecz: true as const})
})

/**
 * Cała podróż do pineski. Null = z tego miejsca nie da się prowadzić, bo gracz jedzie czymś bez rozkładu.
 * `czym` to pojazd, do którego prowadził poprzedni plan.
 */
export function* zaplanuj(g: Game, p: Player, cel: Point, unikaj: boolean, czym: number | null = null): Generator<void, Podroz | null> {
  const r = yield* rozkladOf(g)
  const znane = g.sessions.get(p.id)?.explored ?? new Set<number>()
  const tu = {x: p.x, y: p.y}
  const srodek = {x: cel.x + 0.5, y: cel.y + 0.5}
  const [odGracza, odCelu] = [new Piechota(g, tu, znane), new Piechota(g, srodek, znane)]
  yield* odGracza.licz(srodek)
  yield* odCelu.licz(tu)
  // Dopiero teraz, bo przez te kilka taktów pojazd mógł ruszyć albo stanąć
  const pojazd = wiezie(g, p)
  const jade = pojazd && biegTeraz(g, r, pojazd)
  if ((pojazd && !jade) || (!pojazd && p.statek !== null) || p.auto !== null) return null
  const tempo = tempoOf(g, p)
  const stoi = !jade || jade.od === -1
  const q: Pytanie = {
    g,
    p,
    cel: srodek,
    r,
    teraz: (g.time - r.czas) / 1000,
    tempo,
    znane,
    odGracza,
    odCelu,
    pieszo: stoi ? odGracza.do(srodek) / tempo : Infinity,
    jade,
    czym
  }
  const wynik = yield* szukaj(q, unikaj)
  const pieszo = q.pieszo < Infinity ? Math.round(q.pieszo) : null
  const gotowe = wynik && kroki(q, wynik)
  // Kto unika opłat, ma wiedzieć, ile czasu go to kosztuje
  const platny = unikaj && !wynik?.koniec ? yield* szukaj(q, false) : null
  return {
    kroki: gotowe?.kroki ?? [],
    s: Math.round(wynik?.s ?? 0),
    cena: gotowe?.cena ?? 0,
    pieszo,
    ...(platny?.koniec && {platna: {s: Math.round(platny.s), cena: kroki(q, platny).cena}})
  }
}
