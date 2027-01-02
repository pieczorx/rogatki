import type {DzialSekretow} from '../../../shared/sekrety/index.ts'
import {vehicle} from '../../../shared/catalog/vehicles.ts'
import {autoModel} from '../../render/auta/index.ts'
import {Shape} from '../../render/kit.ts'
import {BODIES} from '../../render/models/zwierzeta.ts'
import {type Rekwizyt, rekwizyt} from '../../render/sekrety/modele.ts'
import {vehicleSection, vehicleWhole} from '../../render/vehicles/index.ts'
import {partShape} from '../../render/wildlife.ts'
import {bryla, podstawka} from '../bryly.ts'

/**
 * Obrazki odkrytych sekretów: mała scenka na podstawce, z tych samych modeli, które chodzą po świecie.
 * Kto nie ma tu swojej, dostaje pieczątkę ze znakiem działu, więc nowy sekret niczego tu nie wymaga.
 */
export const ZNAKI_DZIALOW: Record<DzialSekretow, string> = {
  pociagi: 'pociag',
  ludzie: 'osoba',
  zwierzeta: 'lis',
  pogoda: 'burza',
  budynki: 'budynki',
  drogi: 'krzyzowka',
  woda: 'prom',
  rzeczy: 'ubranie',
  nazwy: 'olowek',
  ekran: 'pad',
  daty: 'kalendarz',
  razem: 'ludzie',
  rzadkie: 'kometa'
}

const TRAWA = '#7fae4a'
const PERON = '#c9c2b4'
const ASFALT = '#565c6e'
const ZWIR = '#a29a92'
const SNIEG = '#f2f6fb'
const NOC = '#3b4a78'
const SZYNA = '#aeb6c2'

const na = (gora: string, w = 0.56, d = 0.5): Shape => podstawka(new Shape().look({season: 'czysty'}), gora, w, d)
type Rzecz = readonly [name: Rekwizyt, x: number, y: number, z: number, skala: number, obrot?: number]
const z = (gora: string, ...rzeczy: readonly Rzecz[]): Shape => {
  const s = na(gora)
  for (const [name, x, y, zz, skala, obrot = 0] of rzeczy) s.add(rekwizyt(name), x, y, zz, obrot, skala)
  return s
}
/** Dwie szyny w poprzek podstawki */
const tory = (s: Shape): Shape => {
  for (const x of [-0.36, -0.12, 0.12, 0.36]) s.box(x, 0, 0, 0.09, 0.025, 0.56, '#7a5a40')
  for (const zz of [-0.17, 0.17]) s.box(0, 0.025, zz, 1.04, 0.045, 0.035, SZYNA)
  return s
}
/** Wagon krótszy niż naprawdę i to, co siedzi mu na dachu */
const naDachu = (co: readonly Rzecz[]): Shape => {
  const s = tory(na(ZWIR)).add(vehicleSection(vehicle('en57'), 1), 0, 0.06, 0, 0, 0.62)
  for (const [name, x, y, zz, skala, obrot = 0] of co) s.add(rekwizyt(name), x, y, zz, obrot, skala)
  return s
}
const czworonog = (s: Shape, name: 'bizon' | 'bobr', x: number, y: number, skala: number, obrot: number): Shape => {
  const b = BODIES[name]
  const zwierz = new Shape().add(partShape(name)).add(partShape(`${name}Glowa`), b.neck[0], b.neck[1], 0)
  for (const k of [1, -1]) for (const m of [1, -1]) zwierz.add(partShape(`${name}Noga`), k * b.long * 0.62, b.legs, m * b.wide * 0.6)
  return s.add(zwierz, x, y, 0, obrot, skala)
}
const krople = (s: Shape): Shape => {
  for (const [x, y, zz, r] of [
    [-0.4, 0.28, 0.2, 0.05],
    [-0.28, 0.5, 0.28, 0.04],
    [0.36, 0.34, 0.26, 0.05],
    [0.42, 0.56, 0.02, 0.035],
    [-0.44, 0.56, -0.05, 0.04],
    [0.14, 0.16, 0.36, 0.045]
  ] as const)
    s.ico(x, y, zz, r, '#7cc3ea', {squash: 1.3})
  return s
}
const tecza = (s: Shape): Shape => {
  for (const [i, kolor] of ['#ff4b3e', '#ff9b2f', '#ffe14a', '#54d06a', '#3f9df0', '#9a62e0'].entries()) {
    const r = 0.78 - i * 0.055
    s.tube(
      Array.from(
        {length: 9},
        (_, j) => [-0.42 + 0.5 - Math.cos((j / 16) * Math.PI) * r, Math.sin((j / 16) * Math.PI) * r + 0.02, -0.12] as const
      ),
      0.03,
      kolor,
      {sides: 5}
    )
  }
  return s
}

/** Gruby zygzak, bo prawdziwy piorun na małym obrazku byłby włosem */
const blyskawica = (s: Shape): Shape =>
  s.as({neon: 0.8}, q =>
    q.tube(
      [
        [0.3, 1.22, 0],
        [0.1, 0.98, 0],
        [0.24, 0.94, 0],
        [0.0, 0.66, 0]
      ],
      0.045,
      '#ffd23f',
      {sides: 4, r2: 0.012}
    )
  )

export const OBRAZKI: Readonly<Partial<Record<string, () => Shape>>> = {
  teslunia: () =>
    na(ASFALT)
      .add(autoModel('teslunia-3', '#e9edf2'), 0, 0, 0, 0.35, 1.45)
      .add(rekwizyt('plomien'), 0.2, 0.28, -0.04, 0, 2.4)
      .add(rekwizyt('plomien'), 0.02, 0.34, 0, 0.9, 2.9)
      .add(rekwizyt('plomien'), -0.18, 0.28, 0.06, 0.4, 2.2),
  'cyberklocek-caly': () => z(ASFALT, ['cyberklocek', 0, 0, 0, 1.5, 0.4]),
  'delorian-88': () =>
    na(ASFALT)
      .add(autoModel('delorean', '#b9c0c8'), 0.08, 0, 0, 0.25, 1.5)
      .add(rekwizyt('plomien'), -0.44, 0, 0.16, 0, 1.5)
      .add(rekwizyt('plomien'), -0.42, 0, -0.1, 0.8, 1.9)
      .add(rekwizyt('plomien'), -0.3, 0, 0.3, 0.4, 1.2),
  'maluch-sam': () =>
    na(ASFALT)
      .add(rekwizyt('malucha'), -0.02, 0.04, -0.04, 0.4, 1.7)
      .add(rekwizyt('kolo'), 0.4, 0.08, 0.3, 0.9, 1.7)
      .add(rekwizyt('drzwi'), -0.36, 0.02, 0.34, 0.5, 1.5)
      .add(rekwizyt('srubka'), 0.16, 0.02, 0.4, 0.5, 2.4),
  'deszcz-pierogow': () =>
    z(
      ASFALT,
      ['tirowicz', -0.02, 0, -0.1, 0.92, 0.3],
      ['pierog', -0.3, 0, 0.32, 2.2, 0.4],
      ['pierog', 0.02, 0, 0.38, 2.2, 1.6],
      ['pierog', 0.36, 0, 0.3, 2.2, -0.5],
      ['golab', 0.2, 0, 0.42, 1.5, 2.6]
    ),
  'skorki-banana': () =>
    z(ASFALT, ['bananowoz', 0, 0, -0.08, 1.5, 0.4], ['skorka', -0.3, 0, 0.3, 2.2, 0.4], ['skorka', 0.36, 0, 0.34, 2.2, 2]),
  'gruszka-pomnik': () => z(TRAWA, ['pomnik', 0, 0, 0, 0.92, 0.45]),
  'rytm-trabienia': () => naDachu([['magnetofon', 0, 0.46, 0, 1.3, -1.2]]),
  'drezyna-ekspres': () => tory(na(ZWIR)).add(vehicleWhole(vehicle('drezyna')), 0, 0.06, 0, 0, 1.05),
  'trzy-co-do-sekundy': () =>
    z(PERON, ['zegar', -0.3, 0, 0.02, 0.72, -1.2], ['zegar', 0, 0, -0.1, 0.9, -1.2], ['zegar', 0.3, 0, 0.02, 0.72, -1.2]),
  'mis-pasazer': () => z(PERON, ['lawka', 0, 0, -0.08, 1.3, 0.2], ['mis', 0, 0.24, 0, 1.9, -1]),
  ochlapani: () => krople(z(PERON, ['parasol', 0, 0.2, 0, 1.6, 0.3])),

  'lezaki-na-peronie': () =>
    z(PERON, ['lezakZolty', -0.24, 0, 0.06, 1.25, -1], ['lezakNiebieski', 0.14, 0, -0.06, 1.25, -1], ['grill', 0.42, 0, 0.28, 0.85]),
  'fala-na-peronie': () => {
    const s = na(PERON, 0.62)
    for (let i = 0; i < 5; i++) s.add(rekwizyt('walizka'), -0.44 + i * 0.22, Math.sin((i / 4) * Math.PI) * 0.34, 0, -1.2, 0.72)
    return s
  },
  'jednak-zdazyl': () =>
    tory(na(ZWIR))
      .add(vehicleSection(vehicle('en57'), 1), 0.16, 0.06, 0, 0, 0.5)
      .add(rekwizyt('walizka'), -0.42, 0.2, 0.26, 0.9, 0.9)
      .add(rekwizyt('kapelusz'), -0.5, 0.46, 0.06, 0.4, 2.4),
  salut: () => z(PERON, ['czapka', 0, 0, 0, 4.2, -0.5]),
  potancowka: () => z(PERON, ['magnetofon', 0, 0, 0, 2.3, -1.1]),
  'golab-na-glowie': () => z(TRAWA, ['golab', 0, 0, 0, 5, -0.5]),
  'zywy-pomnik': () =>
    na(TRAWA)
      .bevel(0, 0, 0, 0.5, 0.26, 0.5, '#bdb7ad', {r: 0.04})
      .add(rekwizyt('moneta'), 0.08, 0.27, 0.12, 0, 2.6)
      .add(rekwizyt('golab'), -0.06, 0.26, -0.04, -0.6, 2.8),
  'gazeta-na-drzemke': () => z(PERON, ['lawka', 0, 0, 0, 1.6, 0.2], ['gazeta', 0, 0.3, 0.04, 1.5, 0.2]),
  'babcia-z-lodowka': () => z(PERON, ['lodowka', 0, 0, 0, 1.5, -1]),
  'do-koluszek': () => z(PERON, ['walizka', 0.02, 0, 0, 1.9, 0.4]),
  'czeka-na-tramwaj': () => tory(na('#8f9a72')).add(vehicleSection(vehicle('lodz-805na'), 0), 0, 0.06, 0, 0, 0.66),
  'pan-z-laptopem': () => z(PERON, ['lawka', 0, 0, -0.04, 1.5, 0.15], ['laptop', 0, 0.28, 0, 2.2, -1.2]),

  'krowa-pasazerka': () => z(PERON, ['krowa', 0, 0, 0, 1.25, 0.5]),
  'bocian-listonosz': () =>
    z(TRAWA, ['torba', -0.1, 0, 0, 2.6, 0.3], ['koperta', 0.3, 0.02, 0.22, 2.6, 0.5], ['koperta', 0.16, 0.02, 0.38, 2.6, -0.4]),
  'kaczki-gesiego': () =>
    na(ASFALT)
      .add(partShape('kaczka'), 0.28, 0.05, 0, 0, 2.3)
      .add(partShape('kaczatko'), -0.02, 0.02, 0.03, 0, 1.7)
      .add(partShape('kaczatko'), -0.22, 0.02, -0.03, 0.1, 1.7)
      .add(partShape('kaczatko'), -0.42, 0.02, 0.02, -0.1, 1.7),
  'kot-na-dachu': () =>
    naDachu([
      ['kot', 0.05, 0.46, 0, 1.9, 0.2],
      ['kociOgon', -0.1, 0.5, 0, 1.9, 0.2]
    ]),
  'dzik-z-walizka': () => {
    const s = na(PERON).add(partShape('dzik'), -0.08, 0, -0.08, 0.35, 1.5)
    for (const [x, m] of [
      [0.08, 1],
      [0.08, -1],
      [-0.12, 1],
      [-0.12, -1]
    ] as const)
      s.add(new Shape().add(partShape('dzikNoga'), x, 0.14, m * 0.044), -0.08, 0, -0.08, 0.35, 1.5)
    return s.add(rekwizyt('walizka'), 0.32, 0, 0.28, 0.3, 0.9)
  },
  'kret-w-kasku': () => z(ZWIR, ['helm', -0.06, 0, -0.02, 3.4, 0.5], ['srubka', 0.34, 0.03, 0.3, 4, 0.6]),
  'zubr-na-torach': () => czworonog(tory(na(ZWIR)), 'bizon', 0, 0.05, 1, 0.35),
  'lis-detektyw': () => {
    const s = na(NOC).add(partShape('lis'), -0.04, 0, 0, 0.4, 2)
    for (const [x, m] of [
      [0.07, 1],
      [0.07, -1],
      [-0.08, 1],
      [-0.08, -1]
    ] as const)
      s.add(new Shape().add(partShape('lisNoga'), x, 0.11, m * 0.024), -0.04, 0, 0, 0.4, 2)
    return s
      .add(rekwizyt('kapelusz'), -0.04 + Math.cos(0.4) * 0.236, 0.4, -Math.sin(0.4) * 0.236, 0.4, 1.7)
      .add(rekwizyt('lupa'), 0.42, 0.02, 0.14, 0.2, 2)
  },
  'jez-ze-stopem': () => na(PERON).add(partShape('jez'), -0.06, 0, 0, 0.3, 3.2).add(rekwizyt('stop'), 0.24, 0, -0.06, -1.1, 2.4),
  'bobr-rzeczoznawca': () =>
    czworonog(z(TRAWA, ['podkladka', 0.4, 0.02, 0.28, 2.2, 2.4]), 'bobr', -0.06, 0, 2, 0.35).add(
      rekwizyt('helm'),
      -0.06 + Math.cos(0.35) * 0.32,
      0.38,
      -Math.sin(0.35) * 0.32,
      0.35,
      1.75
    ),

  'semafor-dyskoteka': () => {
    const s = blyskawica(new Shape().add(bryla('semafor')!))
    for (const [x, y, kolor] of [
      [-0.42, 0.3, '#ff5ad0'],
      [0.4, 0.42, '#45a7ff'],
      [-0.36, 0.72, '#4dff9a'],
      [0.36, 0.14, '#ffc83d']
    ] as const)
      s.ico(x, y, 0.12, 0.05, kolor)
    return s
  },
  'balwan-konduktor': () => {
    const s = na(SNIEG)
    for (const [y, r] of [
      [0, 0.16],
      [0.26, 0.12],
      [0.44, 0.09]
    ] as const)
      s.add(rekwizyt('sniegowa'), 0, y * 1.5, 0, 0, r * 1.5)
    return s
      .add(rekwizyt('dodatki'), 0, 0, 0, -0.5, 1.5)
      .add(rekwizyt('marchewka'), 0.11, 0.515 * 1.5 + 0.02, 0.06, -0.5, 1.5)
      .add(rekwizyt('czapka'), 0, 0.585 * 1.5, 0, -0.5, 1.5)
  },
  'koniec-teczy': () => tecza(na(TRAWA)).add(rekwizyt('garnek'), -0.22, 0, 0.08, 0.3, 2).add(rekwizyt('moneta'), 0.24, 0, 0.26, 0, 3),
  'jajko-na-szynie': () =>
    z(ZWIR, ['solniczka', 0.34, 0, 0.3, 3, 0])
      .box(0, 0, 0, 1.04, 0.06, 0.1, '#7f8b9c')
      .box(0, 0.06, 0, 1.04, 0.05, 0.2, SZYNA)
      .add(rekwizyt('jajko'), -0.06, 0.115, 0, 0.3, 3),
  'latarnik-we-mgle': () => z('#8d93a3', ['latarka', 0, 0, 0, 2.6, 0.3]),
  'trzecia-trzydziesci-trzy': () => z(NOC, ['zegar', 0, 0, 0, 1.15, -1.1]),
  'wilk-czy-york': () => z(NOC, ['york', 0, 0, 0, 3.6, -0.4]),
  'odlot-z-parasolem': () => z(TRAWA, ['parasol', 0.06, 0.3, 0, 2, 0.4], ['kapelusz', -0.24, 0.02, 0.26, 2.2, 0.4])
}
