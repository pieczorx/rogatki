import type {Goods} from '../../../shared/catalog/types.ts'
import {Shape, shade, type Vec} from '../kit.ts'
import {Bryla} from '../vehicles/bryla.ts'
import {kontenery, sterta} from '../vehicles/ladunki.ts'
import {neon, on, plate, T, wallOf} from './miasto/klocki.ts'
import type {Suwnica, Zuraw} from './sklady.ts'
import {beam, stick} from './tools.ts'

// Maszyny, które przekładają towar. Każda składa się z kilku brył, a rusza nimi `render/zapasy.ts`: most po szynach,
// wózek po moście, lina w dół. Lina ma długość 1 w dół od zera, więc wystarczy ją rozciągnąć.

const CZARNY = '#23262e'

/** Wózek widłowy z daszkiem, widłami w stronę +X */
export function widlowy(color: string): Shape {
  const s = new Bryla().look({season: 'odsniezany', gloss: 0.4})
  s.bevel(-0.03, 0.035, 0, 0.15, 0.07, 0.11, color, {r: 0.012, top: shade(color, 1.15), bottom: true})
  s.box(-0.085, 0.1, 0, 0.05, 0.05, 0.1, '#3a3d45')
  for (const a of [-0.07, 0.045]) for (const b of [-0.045, 0.045]) stick(s, [a, 0.1, b], [a * 0.8, 0.235, b], 0.006, T.grafit)
  s.box(-0.01, 0.232, 0, 0.12, 0.012, 0.11, color, {bottom: true})
  for (const b of [-0.032, 0.032]) {
    s.box(0.062, 0.02, b, 0.012, 0.26, 0.012, T.stal)
    s.box(0.115, 0.026, b, 0.1, 0.009, 0.02, '#8d949e', {bottom: true})
  }
  for (const a of [-0.075, 0.035])
    for (const b of [-0.058, 0.058]) s.barrel(a, 0.028, b, 0.028, 0.022, '#1f2026', {along: 'z', sides: 7, cap: '#aab1ba'})
  return s
}

/** Ciężar na linie: kontener albo paleta w zawiesiach. Góra ładunku jest w zerze. */
export function naHaku(goods: Goods, kontener: boolean): Bryla {
  const s = new Bryla()
  if (kontener) {
    const w = 0.52
    kontenery(s, goods, {x: 0, half: w / 2 + 0.01, z: 0.12, dno: -0.27, gora: 0}, 1, {h: 0.24, d: 0.25})
    return s
  }
  const [bok, h] = [0.26, 0.2]
  s.add(sterta(goods, bok, h - 0.02), 0, -h - 0.09, 0)
  for (const x of [-1, 1])
    for (const z of [-1, 1]) stick(s, [x * bok * 0.5, -h - 0.08, z * bok * 0.5], [x * 0.02, 0, z * 0.02], 0.005, '#d8c8a0')
  return s
}

/** To samo na widłach: paleta bez zawiesi, dół w zerze */
export function naWidlach(goods: Goods): Bryla {
  const s = new Bryla()
  s.add(sterta(goods, 0.24, 0.2), 0, 0, 0)
  return s
}

/** Pasy ostrzegawcze na boku belki wzdłuż Z */
function pasy(s: Shape, x: number, y: number, z0: number, z1: number, h: number, out: 1 | -1): void {
  const w = wallOf(x, (z0 + z1) / 2, 0, z1 - z0, out > 0 ? 1 : 3)
  const n = Math.round((z1 - z0) / 0.07)
  for (let i = 0; i < n; i += 2) plate(s, w, -(z1 - z0) / 2 + ((i + 0.5) * (z1 - z0)) / n, y, (z1 - z0) / n, h, CZARNY, 0.002)
}

/** Szerokość mostu wzdłuż toru */
const szeroko = (m: Suwnica): number => (m.kontener ? 0.68 : 0.46)

/** Most na dwóch parach nóg, nad torem i składem; z wysięgnikiem sięga nad statek */
export function most(m: Suwnica, wierzch: number): Bryla {
  const s = new Bryla().look({season: 'odsniezany', gloss: 0.35})
  const [a, b] = m.nogi
  const {h, kolor} = m
  const x = szeroko(m) / 2
  const ciemny = shade(kolor, 0.78)
  const przod = m.wysiegnik ? -1.12 : a - 0.05
  const tyl = m.wysiegnik ? 1.95 : b + 0.08
  for (const e of [-1, 1]) {
    // Nogi: od toru stoją na ziemi, od składu na wierzchu rampy
    for (const z of [a, b]) {
      const dol = z < 0.3 ? 0.03 : wierzch + 0.03
      beam(s, [e * x, dol + 0.05, z], [e * x * 0.86, h, z], 0.05, 0.05, kolor)
      s.box(e * x, dol, z, 0.13, 0.07, 0.07, CZARNY)
      s.box(e * x, dol + 0.05, z, 0.1, 0.03, 0.06, ciemny)
    }
    s.box(e * x * 0.86, h, (przod + tyl) / 2, 0.055, 0.085, tyl - przod, kolor, {bottom: true, top: shade(kolor, 1.15)})
    pasy(s, e * (x * 0.86 + 0.0275), h + 0.012, przod, przod + 0.42, 0.06, e as 1 | -1)
  }
  // Poprzeczki, żeby nogi się nie rozjechały, i krzyżulce
  for (const z of [a, b]) {
    const dol = z < 0.3 ? 0.03 : wierzch + 0.03
    s.box(0, z < 0.3 && !m.wysiegnik ? h - 0.05 : dol + 0.02, z, 2 * x, 0.04, 0.035, ciemny, {bottom: true})
    // Od strony toru skład musi się zmieścić pod spodem, ale obok niego jest miejsce na zastrzały
    for (const e of [-1, 1]) stick(s, [e * x * 0.9, h - 0.34, z], [e * x * 0.35, h, z], 0.014, kolor)
  }
  for (const z of [przod + 0.03, tyl - 0.03]) s.box(0, h + 0.01, z, 2 * x * 0.86, 0.06, 0.05, ciemny, {bottom: true})
  if (m.wysiegnik) {
    // Wieża z odciągami trzyma wysięgnik nad wodą
    for (const e of [-1, 1]) {
      beam(s, [e * x * 0.86, h + 0.08, a], [e * x * 0.4, h + 0.62, a + 0.08], 0.04, 0.04, kolor)
      stick(s, [e * x * 0.4, h + 0.6, a + 0.08], [e * x * 0.8, h + 0.08, przod + 0.2], 0.01, T.stal)
      stick(s, [e * x * 0.4, h + 0.6, a + 0.08], [e * x * 0.8, h + 0.08, tyl - 0.15], 0.01, T.stal)
    }
    s.box(0, h + 0.6, a + 0.08, x * 0.9, 0.04, 0.05, ciemny, {bottom: true})
    // Maszynownia z tyłu równoważy wszystko z przodu
    s.box(0, h + 0.085, tyl - 0.28, 2 * x * 0.8, 0.2, 0.32, '#f1efe6', {top: ciemny})
    neon(s, q => q.box(0, h + 0.64, a + 0.08, 0.035, 0.035, 0.035, '#ff4a35'))
  } else neon(s, q => q.box(0, h + 0.07, tyl - 0.03, 0.035, 0.035, 0.035, '#ff4a35'))
  return s
}

/** Wózek z kabiną, który jeździ po moście; zero leży na wierzchu szyn mostu */
export function wozekMostu(m: Suwnica): Bryla {
  const s = new Bryla().look({season: 'odsniezany', gloss: 0.35})
  const x = szeroko(m) / 2
  s.box(0, 0, 0, 2 * x * 0.92, 0.035, 0.2, CZARNY, {bottom: true})
  s.box(0, 0.035, 0, x * 0.9, 0.08, 0.15, '#f1efe6', {top: shade(m.kolor, 0.9)})
  s.barrel(0, 0.075, 0.09, 0.034, x * 0.7, T.stal, {along: 'x', sides: 7})
  // Kabina pod mostem: operator widzi wszystko oprócz tego, co pod spodem
  const k = x * 0.5
  s.box(k, -0.2, 0.15, 0.13, 0.15, 0.12, '#f1efe6', {bottom: true})
  s.as({gloss: 0.9}, q => {
    for (const side of [1, 2, 3] as const) plate(q, wallOf(k, 0.15, 0.13, 0.12, side, -0.2), 0, 0.045, 0.1, 0.085, T.szyba, 0.003, 0.8)
  })
  return s
}

/** Lina: od zera w dół na długość 1 */
export function lina(rozstaw: number): Bryla {
  const s = new Bryla().look({season: 'czysty'})
  for (const x of rozstaw ? [-1, 1] : [0])
    for (const z of rozstaw ? [-1, 1] : [0])
      stick(s, [x * rozstaw, -1, z * rozstaw * 0.5], [x * rozstaw, 0, z * rozstaw * 0.5], 0.006, '#3a3d45')
  return s
}

/** To, czym się chwyta: rama na kontenery albo zblocze z hakiem. Dół jest w zerze. */
export function chwytak(kontener: boolean): Bryla {
  const s = new Bryla().look({season: 'odsniezany', gloss: 0.4})
  if (kontener) {
    s.box(0, 0.012, 0, 0.5, 0.03, 0.05, '#f0bf2a', {bottom: true})
    for (const e of [-1, 1]) s.box(e * 0.24, 0, 0, 0.035, 0.035, 0.24, '#f0bf2a', {bottom: true})
    s.box(0, 0.04, 0, 0.2, 0.03, 0.12, CZARNY, {bottom: true})
  } else {
    s.box(0, 0.045, 0, 0.055, 0.06, 0.045, '#f0bf2a', {bottom: true})
    for (const [p, q] of [
      [
        [0, 0.045, 0],
        [0, 0.015, 0]
      ],
      [
        [0, 0.015, 0],
        [0.022, 0, 0]
      ],
      [
        [0.022, 0, 0],
        [0.034, 0.02, 0]
      ]
    ] as [Vec, Vec][])
      stick(s, p, q, 0.008, CZARNY)
  }
  return s
}

/** Obrotnica żurawia: kabina, przeciwwaga i kratowy wysięgnik w stronę +X. Zero to wierzch wieży. */
export function obrotnica(m: Zuraw): Bryla {
  const s = new Bryla().look({season: 'odsniezany', gloss: 0.35})
  const {kolor, zasieg, h} = m
  const ciemny = shade(kolor, 0.75)
  s.cylinder(0, 0, 0, 0.17, 0.05, CZARNY, {sides: 10})
  s.box(-0.06, 0.05, 0, 0.42, 0.26, 0.3, kolor, {top: shade(kolor, 1.15), bottom: true})
  s.box(-0.3, 0.07, 0, 0.12, 0.2, 0.34, '#4d5566', {bottom: true})
  // Kabina po prawej, z oknem na robotę
  s.box(0.16, 0.05, 0.12, 0.16, 0.2, 0.15, '#f1efe6', {top: ciemny, bottom: true})
  s.as({gloss: 0.9}, q => {
    for (const side of [0, 1] as const) plate(q, wallOf(0.16, 0.12, 0.16, 0.15, side), 0, 0.12, 0.12, 0.1, T.szyba, 0.003, 0.8)
  })
  // Kratownica: dwa pasy dolne, jeden górny i zastrzały
  const [start, koniec]: [Vec, Vec] = [
    [0.12, 0.24, 0],
    [zasieg, h, 0]
  ]
  const at = (t: number, dy: number, z: number): Vec => [
    start[0] + (koniec[0] - start[0]) * t,
    start[1] + (koniec[1] - start[1]) * t + dy * (1 - t * 0.75),
    z * (1 - t * 0.7)
  ]
  for (const z of [-0.07, 0.07]) beam(s, at(0, 0, z), at(1, 0, z), 0.022, 0.022, kolor)
  beam(s, at(0, 0.12, 0), at(1, 0.12, 0), 0.022, 0.022, kolor)
  const n = 7
  for (let i = 0; i < n; i++)
    for (const z of [-0.07, 0.07]) {
      stick(s, at(i / n, 0, z), at((i + 0.5) / n, 0.12, 0), 0.007, ciemny)
      stick(s, at((i + 0.5) / n, 0.12, 0), at((i + 1) / n, 0, z), 0.007, ciemny)
    }
  // Koziołek z linami do czubka
  for (const z of [-0.08, 0.08]) stick(s, [-0.18, 0.3, z], [-0.1, 0.62, 0], 0.013, kolor)
  stick(s, [0.05, 0.3, 0], [-0.1, 0.62, 0], 0.013, kolor)
  stick(s, [-0.1, 0.62, 0], at(0.96, 0.12, 0), 0.006, T.stal)
  stick(s, [-0.1, 0.62, 0], [-0.32, 0.27, 0], 0.006, T.stal)
  s.barrel(zasieg, h, 0, 0.03, 0.05, CZARNY, {along: 'z', sides: 7})
  neon(s, q => q.box(zasieg, h + 0.04, 0, 0.028, 0.028, 0.028, '#ff4a35'))
  // Mewa siada zawsze na samym końcu
  s.as({season: 'czysty'}, q => {
    const p = on({x: 0, y: 0, z: 0, rx: 1, rz: 0, ox: 0, oz: 1}, zasieg * 0.6, start[1] + (h - start[1]) * 0.56 + 0.12, 0)
    q.ico(p[0], p[1] + 0.02, p[2], 0.03, ['#f7f5ee', '#dfe2e6'], {squash: 0.8}).ico(p[0] + 0.025, p[1] + 0.05, p[2], 0.017, '#fbf9f2')
  })
  return s
}
