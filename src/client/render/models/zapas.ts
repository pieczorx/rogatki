import {type Goods, GOODS} from '../../../shared/catalog/types.ts'
import {clamp} from '../../../shared/geo.ts'
import {Shape} from '../kit.ts'
import {Bryla, zapelnij} from '../vehicles/bryla.ts'
import {BARWY, halda, sterta} from '../vehicles/ladunki.ts'
import {plate, wall} from './miasto/klocki.ts'
import {type Maszyna, type Pole, ROZMIARY, SKLADY} from './sklady.ts'
import {chwytak, lina, most, naHaku, naWidlach, obrotnica, widlowy, wozekMostu} from './suwnice.ts'

// Co leży na placu, w hali i na rampie: z listy towarów robi listę brył z zapełnieniem. Gra rysuje je z instancji
// (render/zapasy.ts), a studio i obrazki sklejają na stałe, więc wszędzie widać to samo.

export interface Partia {
  goods: Goods
  n: number
  /** Jaka część miejsca na ten towar jest zajęta, 0-1 */
  fill: number
}

/** Jedna bryła na składzie. Bryły o tym samym `model` są takie same. */
export interface Kupka {
  /** Które to miejsce i co na nim leży */
  klucz: string
  model: string
  make: () => Bryla
  x: number
  y: number
  z: number
  pelno: number
}

const KOLEJNOSC = new Map((Object.keys(GOODS) as Goods[]).map((g, i) => [g, i]))

/** Towary w stałej kolejności, razem z tym, jaką część miejsca zajmują */
export function partie(stock: Partial<Record<Goods, number>>, miejsce: (goods: Goods) => number): Partia[] {
  return (Object.entries(stock) as [Goods, number][])
    .filter(([goods, n]) => n >= 1 && KOLEJNOSC.has(goods))
    .map(([goods, n]) => ({goods, n, fill: clamp(n / Math.max(1, miejsce(goods)), 0, 1)}))
    .sort((a, b) => KOLEJNOSC.get(a.goods)! - KOLEJNOSC.get(b.goods)!)
}

/** Gdy miejsc jest mniej niż towarów, na wierzchu leży to, czego jest najwięcej */
const najwiecej = (co: readonly Partia[], ile: number): readonly Partia[] => {
  if (co.length <= ile) return co
  const wybrane = new Set([...co].sort((a, b) => b.n - a.n).slice(0, ile))
  return co.filter(p => wybrane.has(p))
}

/** Pierwsze skrzynki widać szybciej, niż wynikałoby z liczb: dziesięć sztuk na wielkim placu to też towar */
const widocznie = (fill: number): number => Math.max(0.02, fill ** 0.6)

function slupek(o: Pole, goods: Goods): Bryla {
  const s = new Bryla().look({season: 'czysty', gloss: 0.4, neon: 0.3})
  s.ruch('slupek', 0, o.y, 0, () => void plate(s, wall(o.x, o.z, o.turn ?? 0), 0, o.y, o.w, o.h, BARWY[goods][0]!, 0.002))
  return s
}

/** Światła bram: pierwsze pali się, gdy leży tam cokolwiek, a ostatnie dopiero przy pełnym składzie */
function swiatla(list: readonly Pole[]): Bryla {
  const s = new Bryla()
  for (const [i, o] of list.entries())
    s.ruch('sztuka', 0, 0, i ? (i + 0.35) / list.length : 0.004, () => {
      const w = wall(o.x, o.z, o.turn ?? 0)
      s.look({season: 'czysty', neon: 0.85})
      plate(s, w, 0, o.y, o.w, o.h, o.color ?? '#ffd89a', 0.0195)
      if (o.w < 0.2) return
      // Zarys regałów i palet w głębi
      s.look({season: 'czysty', neon: 0.4})
      const ciemne = ['#9a6a3a', '#7d5230', '#b98a55']
      for (let k = 0; k < 3; k++) {
        const wys = o.h * (0.3 + ((i * 5 + k * 3) % 4) * 0.12)
        plate(s, w, (k - 1) * o.w * 0.3, o.y, o.w * 0.25, wys, ciemne[(i + k) % 3]!, 0.0205)
        s.drobne(() => void plate(s, w, (k - 1) * o.w * 0.3, o.y + wys * 0.48, o.w * 0.25, 0.012, '#5a3a24', 0.0212))
      }
    })
  return s
}

const przy = (klucz: string, model: string, make: () => Bryla, pelno: number, x = 0, y = 0, z = 0): Kupka => ({
  klucz,
  model,
  make,
  x,
  y,
  z,
  pelno
})

/** Wszystko, co widać na składzie tego typu; `wierzch` to wysokość, na której stoją sterty */
export function kupki(id: string, towary: readonly Partia[], wierzch = 0): Kupka[] {
  const sklad = SKLADY[id]
  if (!sklad || !towary.length) return []
  const out: Kupka[] = []
  const {stosy, haldy, slupki, swiatla: bramy} = sklad
  if (stosy) {
    const co = najwiecej(towary, stosy.length)
    const naTowar = Math.floor(stosy.length / co.length)
    const reszta = stosy.length % co.length
    let i = 0
    for (const [g, {goods, fill}] of co.entries()) {
      const ile = naTowar + (g < reszta ? 1 : 0)
      const razem = widocznie(fill) * ile
      for (let j = 0; j < ile; j++, i++) {
        const {x, z, y = 0, duzy} = stosy[i]!
        const [bok, gora] = ROZMIARY[duzy]
        if (razem <= j) continue
        const pelno = Math.min(1, razem - j)
        out.push(przy(`s${i}${goods}`, `s${duzy}${goods}`, () => sterta(goods, bok, gora), pelno, x, wierzch + y, z))
      }
    }
  }
  if (haldy) {
    const uklad = haldy[Math.min(towary.length, haldy.length) - 1]!
    for (const [i, {goods, fill}] of najwiecej(towary, uklad.length).entries()) {
      const {x, z, r, h} = uklad[i]!
      out.push(przy(`h${r}${i}${goods}`, `h${r}${h}${goods}`, () => halda(goods, r, h), Math.max(0.004, fill), x, wierzch, z))
    }
  }
  if (slupki)
    for (const [i, {goods, fill}] of najwiecej(towary, slupki.length).entries())
      out.push(przy(`p${i}${goods}`, `p${id}${i}${goods}`, () => slupek(slupki[i]!, goods), Math.max(0.02, fill)))
  if (bramy) out.push(przy('swiatla', `b${id}`, () => swiatla(bramy), 1 - towary.reduce((a, p) => a * (1 - widocznie(p.fill)), 1)))
  return out
}

/** Ładunek z innym zapełnieniem niż pełne, wklejony na stałe */
const pelny = (s: Bryla): Shape => zapelnij(s, 1)

/** Maszyna w pół roboty: z ładunkiem w powietrzu, między wagonem a składem */
function wRobocie(s: Shape, o: Maszyna, goods: Goods, wierzch: number, i: number): void {
  if (o.typ === 'wozek') {
    const x = (o.x[0] + o.x[1]) / 2
    s.add(widlowy(o.kolor), x, wierzch, o.z, i ? Math.PI : 0).add(naWidlach(goods), x + (i ? -0.2 : 0.2), wierzch + 0.04, o.z)
    return
  }
  if (o.typ === 'zuraw') {
    const kat = o.kat[0] + (o.kat[1] - o.kat[0]) * 0.4
    const [x, z] = [o.x + Math.cos(kat) * o.zasieg, o.z - Math.sin(kat) * o.zasieg]
    const y = o.y + 0.25
    s.add(obrotnica(o), o.x, o.y, o.z, kat)
      .add(chwytak(false), x, y, z, kat)
      .add(pelny(naHaku(goods, false)), x, y, z, kat)
    for (let k = 0; k < 8; k++) s.box(x, y + 0.1 + (k * (o.h - 0.35)) / 8, z, 0.008, (o.h - 0.35) / 8, 0.008, '#3a3d45')
    return
  }
  const x = o.x[0] + (o.x[1] - o.x[0]) * (i ? 0.72 : 0.36)
  const z = o.wozek[0] + (o.wozek[1] - o.wozek[0]) * 0.45
  const [szyny, y] = [o.h + 0.085, o.h - 0.42]
  s.add(most(o, wierzch), x)
    .add(wozekMostu(o), x, szyny, z)
    .add(chwytak(o.kontener === true), x, y, z)
    .add(pelny(naHaku(goods, o.kontener === true)), x, y, z)
  const liny = lina(o.kontener ? 0.12 : 0)
  for (let k = 0; k < liny.position.length; k += 3) liny.position[k + 1] = liny.position[k + 1]! * (szyny - y - 0.05)
  s.add(liny, x, szyny, z)
}

/** Zapas zastygły do zdjęcia: po tyle samo każdego towaru, a maszyny w pół roboty */
export function zapasNaZdjeciu(id: string, towary: readonly Goods[], fill: number, wierzch = 0): Shape {
  const s = new Shape()
  const co = partie(Object.fromEntries(towary.map(g => [g, 1000 * fill])), () => 1000)
  for (const k of kupki(id, co, wierzch)) s.add(zapelnij(k.make(), k.pelno), k.x, k.y, k.z)
  for (const [i, m] of (SKLADY[id]?.maszyny ?? []).entries()) wRobocie(s, m, towary[i % towary.length] ?? 'cegly', wierzch, i)
  return s
}

/** Co leży na obrazku w bazie i na półce: to, po co ten skład się stawia */
export const NA_ZDJECIU: Readonly<Record<string, readonly Goods[]>> = {
  'plac-skladowy': ['drewno', 'deski', 'cegly', 'marmur'],
  halda: ['wegiel'],
  silos: ['zboze', 'kawa', 'sol'],
  'zbiorniki-paliw': ['ropa', 'paliwo'],
  chlodnia: ['lod', 'jagody'],
  sejf: ['bizuteria'],
  'hala-magazyn': ['stal', 'deski', 'maszyny', 'meble'],
  magazyn: ['meble', 'deski', 'szklo'],
  'magazyn-port': ['kawa', 'cegly', 'herbata'],
  'centrum-log': ['maszyny', 'meble', 'cegly', 'stal', 'szklo'],
  traczka: ['drewno', 'deski'],
  cegielnia: ['cegly'],
  maszynownia: ['stal', 'maszyny'],
  'rail-ladownia': ['drewno', 'stal', 'cegly'],
  'rail-terminal': ['maszyny', 'stal', 'deski', 'cegly'],
  'bus-rampa': ['meble', 'cegly'],
  'bus-arbuz': ['miod', 'dynie', 'kokosy'],
  'bus-baza': ['deski', 'cegly', 'maszyny'],
  'bus-karton': ['meble', 'maszyny', 'pierogi', 'deski', 'szklo'],
  'woda-nabrzeze': ['drewno', 'kawa', 'marmur'],
  'woda-kontenery': ['stal', 'maszyny', 'kawa', 'cegly']
}

/** Model razem z tym, co na nim leży: pusty plac nie mówi, do czego służy */
export function zTowarem(s: Shape, id: string, wierzch = 0): Shape {
  const co = NA_ZDJECIU[id]
  return co ? new Shape().add(s).add(zapasNaZdjeciu(id, co, 0.75, wierzch)) : s
}
