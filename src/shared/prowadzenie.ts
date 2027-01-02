import {drogaPod, roadType} from './drogi.ts'
import {clamp, opposite, type Point, smooth} from './geo.ts'
import type {DriveView, Pedals, Rig} from './jazda.ts'
import {zLicznika} from './licznik.ts'
import {czytaj, type Miejsce, naLinii, type Odcinek, PAS, type Plyta, type Przekroj, rzut} from './pasy.ts'
import {type PlytaWezla, SZEROKO, typWezla} from './wezly.ts'

/**
 * Ograniczniki przy krawędzi jezdni i wspomaganie skręcania. Oba pytają o te same pasy, po których jeździ ruch w tle, więc
 * działają na skosach, łukach, skrzyżowaniach, rondach i węzłach bez osobnych reguł. Opis: docs/DROGI.md.
 */

// --- Krawędź jezdni ---

/** Jak pilnuje krawędź: poniżej `prog` nie robi nic, więc da się zjechać na pole, parking, do stacji i na prom */
export interface Ogranicznik {
  prog: number
  /** Tyle może wystawać bok auta, zanim krawędź trzyma na dobre */
  zapas: number
  twardo: number
}
/** Zwykła ulica: na dobre trzyma od 47 na godzinę, czyli od prędkości, przy której potrąca się ludzi (RUN_OVER) */
const ULICA: Ogranicznik = {prog: zLicznika(40), zapas: 0.07, twardo: 1}
/** Autostrada, ekspresówka i każda jezdnia z barierą */
const SZOSA: Ogranicznik = {prog: zLicznika(30), zapas: 0.03, twardo: 1.8}
/** Na rondzie nie ma dokąd zjechać, a kręci się wolno, więc trzyma wcześniej niż ulica */
const KOLO: Ogranicznik = {prog: zLicznika(32), zapas: 0.07, twardo: 1}
const NAJNIZSZY = Math.min(ULICA.prog, SZOSA.prog, KOLO.prog)
/** Od progu do progu z tym dodatkiem krawędź dopiero łapie: dzięki temu auto przy niej nie drży */
const ROZBIEG = 0.42
/** Gdy nikt nie powie, jak szerokie jest auto */
const POL_AUTA = 0.14

/** Jaka krawędź leży przy tej drodze: nawierzchnia i przekrój, a null to zwykła ulica 1+1 */
export const ogranicznik = (surface: number, przekroj: Przekroj | null): Ogranicznik =>
  przekroj?.srodek === 'bariera' || roadType(surface).limit > 9 ? SZOSA : ULICA

/** Od osi pasa do krawędzi jezdni, osobno po lewej i po prawej stronie jadącego */
type Luzy = readonly [lewo: number, prawo: number]
/** Na zwykłej drodze 1+1 z lewej jest jeszcze cały drugi pas */
const ZWYKLE: Luzy = [0.428, 0.152]
/** Pas przez skrzyżowanie: z lewej wolne pole, z prawej róg chodnika */
const KRZYZ: Luzy = [0.43, 0.17]
const LACZNICA: Luzy = [SZEROKO, SZEROKO]
/** Wstęga pasa na rondzie, tak szeroka, jak rysuje ją render/wezly.ts */
const RONDO: Luzy = [0.22, 0.22]

const tabele = new WeakMap<Przekroj, readonly Luzy[]>()
/** Krawędzie dla każdego pasa przekroju. Granica między dwoma pasami krawędzią nie jest, a pas zieleni i bariera są. */
function luzyPrzekroju(p: Przekroj): readonly Luzy[] {
  let out = tabele.get(p)
  if (out) return out
  out = p.pasy.map(pas => {
    const o = pas.at - p.wide / 2
    const strona = (k: number): number => {
      if (p.pasy.some(q => Math.abs(q.at - pas.at - k * PAS) < 0.03)) return PAS
      return o * k > -0.001 ? p.half - Math.abs(o) : Math.abs(o) - p.przerwa
    }
    return [strona(-pas.way), strona(pas.way)] as const
  })
  tabele.set(p, out)
  return out
}

const zwroc = (a: number): number => Math.atan2(Math.sin(a), Math.cos(a))
const tmp: Miejsce = {x: 0, y: 0, z: 0, angle: 0}

const toWezel = (p: Plyta): p is PlytaWezla => p.rodzaj === 'wezel'
/** Pasy płyty razem z tymi, za którymi nie ma jeszcze drogi: auto gracza wjedzie i tam */
const pasyPlyty = (p: Plyta): readonly (Odcinek & {trasa?: Przekroj})[] => (toWezel(p) ? p.pasy : p.odcinki)

/** Środek dużego skrzyżowania albo ronda na dwa pasy: między pasami jest tam jezdnia, więc niczego się nie pilnuje */
function naPlacu(p: Plyta, px: number, py: number, half: number): boolean {
  if (p.rodzaj === 'skrzyzowanie')
    return p.w * p.h > 1 && Math.min(px - p.x, p.x + p.w - px, py - p.y, p.y + p.h - py) > 0.25 + half
  const r = toWezel(p) && typWezla(p.wezel.type)?.rondo?.r
  if (!r || r.length < 2) return false
  const far = Math.hypot(px - p.x - p.w / 2, py - p.y - p.h / 2)
  return far < Math.max(...r) + RONDO[1] - half && far > Math.min(...r) - RONDO[0] + half
}

export interface Krawedz {
  /** O ile auto wystaje za krawędź; ujemne, gdy całe jest na jezdni */
  wystaje: number
  /** W stronę pobocza, o długości jeden */
  nx: number
  ny: number
  /** Dokąd biegnie droga, w tę stronę, w którą jedzie auto */
  kat: number
  jaka: Ogranicznik
}

/** Najbliższa krawędź jezdni pod autem na wysokości `z`; null, gdy nie ma tu drogi dla aut */
export function krawedz(view: DriveView, px: number, py: number, z: number, angle: number, half = POL_AUTA): Krawedz | null {
  const {mapa} = view
  if (!mapa) return null
  const q = drogaPod(view, px, py)
  const zapis = q && czytaj(view.pasy?.(q.x, q.y) ?? 0)
  const przekroj = zapis && 'przekroj' in zapis ? zapis.przekroj : null
  let out: Krawedz | null = null
  for (const plyta of mapa.podKolami(px, py)) {
    // Ulica pod estakadą nie trzyma nikogo, kto jedzie górą
    if (z > 0.3 && !toWezel(plyta)) continue
    const typ = toWezel(plyta) ? typWezla(plyta.wezel.type) : undefined
    const luzy = przekroj && plyta.rodzaj !== 'skrzyzowanie' && !typ ? luzyPrzekroju(przekroj) : null
    for (const o of pasyPlyty(plyta)) {
      // Na końcu drogi pas zawraca, ale auto może jechać dalej prosto, więc pilnuje się tylko boków
      const koniec = !typ && o.wyjazd === opposite(o.wjazd)
      const hit = koniec ? wBok(o, px, py) : rzut(o.linia, px, py, z, 0.3)
      if (!hit) continue
      const [lewo, prawo] = koniec
        ? naKoncu(o, przekroj)
        : typ
          ? o.trasa && o.nr >= 0
            ? (luzyPrzekroju(o.trasa)[o.nr] ?? LACZNICA)
            : typ.grupa !== 'rondo'
              ? LACZNICA
              : typ.rondo
                ? RONDO
                : KRZYZ
          : plyta.rodzaj === 'skrzyzowanie'
            ? KRZYZ
            : (luzy?.[o.nr] ?? ZWYKLE)
      const strona = hit.bok < 0 ? -1 : 1
      // Szerokie auto na wąskiej drodze wystaje zawsze, a środkiem pasa jechać mu wolno
      const wystaje = Math.abs(hit.bok) - Math.max(0.04, (strona < 0 ? lewo : prawo) - half)
      if (out && wystaje >= out.wystaje) continue
      const a = koniec ? o.linia.p[3]! : naLinii(o.linia, hit.s, tmp).angle
      const kat = Math.cos(a - angle) < 0 ? a + Math.PI : a
      const surface = typ ? (plyta as PlytaWezla).wezel.kind : q ? view.surface(q.x, q.y) : 0
      const jaka = typ?.grupa === 'rondo' ? KOLO : ogranicznik(surface, o.trasa ?? przekroj)
      out = {wystaje, nx: -Math.sin(a) * strona, ny: Math.cos(a) * strona, kat, jaka}
    }
    if (out && out.wystaje > 0 && naPlacu(plyta, px, py, half)) out.wystaje = 0
  }
  return out
}
/** Zawracając na końcu drogi, przejeżdża się w poprzek wszystkich pasów, także przez pas zieleni */
const naKoncu = ({nr}: Odcinek, p: Przekroj | null): Luzy => {
  const pas = p?.pasy[nr]
  if (!pas) return ZWYKLE
  const o = Math.abs(pas.at - p.wide / 2)
  return [p.half + o, p.half - o]
}
const wBok = ({linia: {p}}: Odcinek, px: number, py: number): {s: number; bok: number} => ({
  s: 0,
  bok: (py - p[1]!) * Math.cos(p[3]!) - (px - p[0]!) * Math.sin(p[3]!)
})

/** Krok auta po spotkaniu z krawędzią i jak mocno go ona dotknęła, od 0 do 1 */
export interface Prowadzi {
  dx: number
  dy: number
  sila: number
}

/**
 * Auto chce przesunąć się o (dx, dy). Powyżej progu krawędź nie puszcza go dalej w bok, obraca maskę wzdłuż drogi i hamuje
 * tym mocniej, im bardziej ktoś się na nią pcha, ale nigdy poniżej progu. Kto naprawdę chce zjechać, ten po chwili zwalnia
 * do progu i zjeżdża, więc nikt nie zostaje uwięziony. Zmienia `r`; null, gdy krawędź nie ma nic do powiedzenia.
 */
export function prowadz(view: DriveView, r: Rig, z: number, dx: number, dy: number, dt: number, half?: number): Prowadzi | null {
  const v = Math.hypot(r.v, r.side)
  if (!view.mapa || r.v <= 0 || v <= NAJNIZSZY) return null
  let k = krawedz(view, r.x + dx, r.y + dy, z, r.angle, half)
  if (!k) {
    // Szybkie auto przeskakuje pobocze w jednej klatce, więc wtedy liczy się krawędź, zza której wyskoczyło
    k = krawedz(view, r.x, r.y, z, r.angle, half)
    if (k) k.wystaje += dx * k.nx + dy * k.ny
  }
  if (!k || k.wystaje <= 0) return null
  const {prog, zapas, twardo} = k.jaka
  const nad = clamp((v - prog) / ROZBIEG, 0, 1)
  if (!nad) return null
  const gleb = Math.min(1, k.wystaje / zapas)
  const na = dx * k.nx + dy * k.ny
  const przed = k.wystaje - na
  // Coraz wolniej w bok, aż do zera na końcu zapasu; kto jest już za nim, tego krawędź powoli ściąga z powrotem
  const wolno = przed < zapas ? (zapas - przed) * (1 - Math.exp(-14 * dt)) : -Math.min(0.9 * dt, (przed - zapas) * (1 - Math.exp(-5 * dt)))
  const cofnij = Math.max(0, na - wolno) * nad
  const [fx, fy] = [Math.cos(r.angle), Math.sin(r.angle)]
  // Jak bardzo pęd auta patrzy w pobocze
  const wPobocze = ((fx * r.v - fy * r.side) * k.nx + (fy * r.v + fx * r.side) * k.ny) / v
  if (wPobocze > 0) {
    const ile = gleb * nad
    r.angle += zwroc(k.kat - r.angle) * Math.min(1, 5 * twardo * dt) * ile
    const nowa = Math.max(prog, v - (0.4 + 30 * wPobocze) * twardo * ile * dt) / v
    r.v *= nowa
    r.side *= nowa
  }
  return {dx: dx - k.nx * cofnij, dy: dy - k.ny * cofnij, sila: gleb * nad * clamp(wPobocze * 4, 0, 1)}
}

// --- Wspomaganie skręcania ---

/** Poniżej tej prędkości manewruje się samemu: parkowanie, zawracanie i podjazd pod dystrybutor */
const MANEWRY = 0.7
/** Tyle skrętu wspomaganie bierze samo, gdy nikt nie trzyma kierownicy: na ostry zakręt trzeba skręcić */
const SAMO = 0.55
/** O tyle ciaśniej skręca auto, gdy gracz skręca tam, gdzie prowadzi łuk */
const CIASNIEJ = 1.35
/** Auto na dalekim pasie nie jest zagubione, tylko wyprzedza: do pasa dociąga się tylko z bliska */
const PRZY_PASIE: readonly [number, number] = [0.1, 0.24]

/** Pasuje do tego, co robi kierownica: w prawo, gdy skręca w prawo, a prosto, gdy nie skręca wcale */
const nieTam = (o: Odcinek, strona: number): number => (o.skret === 0 ? (strona ? 0.1 : 0) : o.skret === strona ? 0 : 0.34)

/** Łącznica, która dopiero odchodzi, skrętu jeszcze nie ma, więc liczy się też, w którą stronę pas ucieka przed maską */
function ucieka(r: Rig, o: Odcinek, s: number, strona: number): number {
  if (!strona) return 0
  const q = naLinii(o.linia, Math.min(s, o.linia.long), tmp)
  return clamp(((q.y - r.y) * Math.cos(r.angle) - (q.x - r.x) * Math.sin(r.angle)) * strona, -0.4, 0.4) * 0.5
}

/** Pas, którym auto właśnie jedzie, także w połowie zakrętu */
function mojPas(view: DriveView, r: Rig, z: number, strona: number, lekko: number): {o: Odcinek; s: number; bok: number} | null {
  let out: {o: Odcinek; s: number; bok: number} | null = null
  let best = Infinity
  for (const plyta of view.mapa!.podKolami(r.x, r.y))
    for (const o of pasyPlyty(plyta)) {
      if (o.rodzaj === 'tramwaj') continue
      const hit = rzut(o.linia, r.x, r.y, z, 0.3)
      if (!hit || Math.abs(hit.bok) > 0.34) continue
      const skos = Math.abs(zwroc(naLinii(o.linia, hit.s, tmp).angle - r.angle))
      if (skos > 1.05) continue
      const kara = Math.abs(hit.bok) * 1.2 + skos * 0.5 + nieTam(o, strona) - ucieka(r, o, hit.s + 0.8 + r.v * 0.15, lekko)
      if (kara < best) [best, out] = [kara, {o, ...hit}]
    }
  return out
}

/** Co wspomaganie dokłada do pedałów w tej klatce; `mocniej` mnoży skręt */
export interface Pomoc extends Pick<Pedals, 'gas' | 'brake' | 'wheel'> {
  mocniej: number
}

/**
 * Dociąga auto do pasa i do łuku, gdy gracz jedzie mniej więcej wzdłuż drogi. Kto sam kręci, ten ma pierwszeństwo: im więcej
 * chce skręcić niż droga, tym mniej wspomaganie się wtrąca (`r.wola`), a wraca chwilę po puszczeniu kierownicy. Gdy gracz
 * skręca w boczną ulicę za szybko, auto samo przyhamowuje i skręca ciaśniej. `zwrot` to skręt na sekundę przy tej prędkości.
 */
export function wspomagaj(view: DriveView, r: Rig, p: Pedals, z: number, zwrot: number, dt: number): Pomoc {
  const out: Pomoc = {gas: p.gas, brake: p.brake, wheel: p.wheel, mocniej: 1}
  const w = p.wheel
  const reka = Math.abs(w)
  const byl = r.zamiar ?? 0
  r.zamiar = reka > 0.3 ? clamp(byl + Math.sign(w) * 5 * dt, -1, 1) : byl - Math.sign(byl) * Math.min(Math.abs(byl), 2 * dt)
  const strona = reka > 0.3 ? Math.sign(w) : Math.abs(r.zamiar) > 0.6 ? Math.sign(r.zamiar) : 0
  // Na skrzyżowaniu skręca się na dobre, a na zjazd z autostrady wystarczy lekko wychylić gałkę
  const lekko = strona || (reka > 0.12 ? Math.sign(w) : 0)
  const start = !view.mapa || p.hand || r.v < MANEWRY ? null : mojPas(view, r, z, strona, lekko)
  let want = 0
  if (start) {
    const cel = przedMaska(view, r, start, 0.25 + r.v * 0.16, strona, lekko)
    const bok = start.bok * smooth(...PRZY_PASIE, Math.abs(start.bok))
    const [gx, gy] = [cel.x - Math.sin(cel.angle) * bok - r.x, cel.y + Math.cos(cel.angle) * bok - r.y]
    // Łuk, który przechodzi przez punkt na pasie przed maską
    want = ((2 * Math.sin(zwroc(Math.atan2(gy, gx) - r.angle))) / Math.max(0.25, Math.hypot(gx, gy))) * (r.v / zwrot)
  }
  const ile = Math.abs(want)
  const cel = reka < 0.08 ? clamp(want, -SAMO, SAMO) : clamp(want, -1, 1)
  // Krótkie stuknięcie poprawia tor tyle, ile trzeba, a kto trzyma dłużej, ten skręca naprawdę
  const zgodnie = Math.sign(want) === Math.sign(w)
  const chce = reka > 0.08 && (!start || (zgodnie ? reka - ile : reka + ile) > 0.15)
  const byla = r.wola ?? 0
  r.wola = chce ? Math.min(1, byla + 3.5 * dt) : Math.max(0, byla - 6 * dt)
  if (!start) return out
  out.wheel = reka < 0.08 ? cel * (1 - r.wola) : cel + (w - cel) * (0.25 + 0.75 * r.wola)
  if (zgodnie && ile > 1 && reka > (start.o.skret ? 0.5 : 0.12)) {
    out.mocniej = Math.min(CIASNIEJ, ile)
    const zaSzybko = ile - CIASNIEJ
    if (zaSzybko > 0 && r.v > 1.6) {
      out.gas = 0
      out.brake = Math.max(out.brake, Math.min(0.8, zaSzybko * 0.7))
    }
  }
  return out
}

/** Punkt na pasie `far` przed autem, także na następnych pasach */
function przedMaska(view: DriveView, r: Rig, {o, s}: {o: Odcinek; s: number}, far: number, strona: number, lekko: number): Point & {angle: number} {
  s += far
  for (let i = 0; i < 6 && s > o.linia.long; i++) {
    let next: Odcinek | undefined
    let best = Infinity
    for (const k of view.mapa!.dalej(o)) {
      const kara = nieTam(k, strona) + (k.wyjazd === opposite(k.wjazd) ? 1 : 0) - ucieka(r, k, 1, lekko)
      if (kara < best) [best, next] = [kara, k]
    }
    // Za końcem drogi patrzy się dalej prosto
    if (!next || best >= 1) break
    s -= o.linia.long
    o = next
  }
  return {...naLinii(o.linia, Math.min(s, o.linia.long + 1), tmp)}
}
