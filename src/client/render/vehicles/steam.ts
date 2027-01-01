import {shade, type Vec} from '../kit.ts'
import {Bryla} from './bryla.ts'
import {eye, moodOf, moustache} from './faces.ts'
import type {End} from './hull.ts'
import {textWidth, write} from './letters.ts'
import {wkladana} from './napis.ts'
import {has, numberOf, paintLook, type Part} from './livery.ts'
import {otulina} from './otulina.ts'
import {
  arch,
  axle,
  beam,
  bell,
  blacha,
  both,
  buffers,
  circle,
  crew,
  DARK,
  drum,
  flat,
  FRAME,
  frame,
  GLASS,
  GOLD,
  grab,
  guard,
  IRON,
  ladder,
  lantern,
  lumps,
  luminance,
  pane,
  place,
  RED,
  rim,
  sides,
  slat,
  STEEL,
  tube,
  turned,
  WHITE,
  wire
} from './parts.ts'

interface Plan {
  /** Osie napędne i toczne z przodu oraz z tyłu */
  drivers: number
  lead: number
  trail: number
  r: number
  /** Blachy, które odrzucają dym od kabiny; kominowe to skrzydła przy samym kominie */
  deflectors: boolean | 'kominowe'
  tender: number
  axles: number
  chimney: 'kapelusz' | 'prosty' | 'niski'
  boiler?: number
  /** Obręcze kół malowane na biało, jak na paradę */
  obrecz?: string
  /** Skrzynie z wodą na całą długość kotła, a nie tylko przy budce */
  skrzynie?: 'dlugie'
  /** Gładka blacha na wszystkim aż po zderzaki, także na cylindrach */
  otulina?: boolean
  /** Napis pod oknem budki, gdy końcówka modelu nic nie mówi */
  napis?: string
}

const PLANS: Readonly<Record<string, Plan>> = {
  px48: {drivers: 4, lead: 0, trail: 0, r: 0.07, deflectors: false, tender: 0.34, axles: 2, chimney: 'kapelusz', boiler: 0.112},
  tkh49: {
    drivers: 3,
    lead: 0,
    trail: 0,
    r: 0.088,
    deflectors: false,
    tender: 0,
    axles: 0,
    chimney: 'prosty',
    boiler: 0.122,
    obrecz: WHITE,
    skrzynie: 'dlugie',
    napis: 'TKh49'
  },
  tkt48: {drivers: 4, lead: 1, trail: 1, r: 0.086, deflectors: false, tender: 0, axles: 0, chimney: 'prosty', boiler: 0.13},
  ok22: {drivers: 3, lead: 2, trail: 0, r: 0.108, deflectors: false, tender: 0.46, axles: 3, chimney: 'prosty', boiler: 0.14},
  ol49: {drivers: 3, lead: 1, trail: 1, r: 0.108, deflectors: true, tender: 0.48, axles: 3, chimney: 'niski'},
  ty2: {drivers: 5, lead: 1, trail: 0, r: 0.079, deflectors: true, tender: 0.52, axles: 4, chimney: 'niski'},
  ty51: {
    drivers: 5,
    lead: 1,
    trail: 0,
    r: 0.084,
    deflectors: 'kominowe',
    tender: 0.62,
    axles: 4,
    chimney: 'niski',
    boiler: 0.15,
    obrecz: WHITE
  },
  'pm36-1': {
    drivers: 3,
    lead: 2,
    trail: 1,
    r: 0.112,
    deflectors: false,
    tender: 0.54,
    axles: 4,
    chimney: 'niski',
    boiler: 0.142,
    otulina: true,
    napis: '36-1'
  },
  mallard: {
    drivers: 3,
    lead: 2,
    trail: 1,
    r: 0.116,
    deflectors: false,
    tender: 0.56,
    axles: 4,
    chimney: 'niski',
    boiler: 0.142,
    otulina: true,
    napis: '4468'
  },
  pm36: {drivers: 3, lead: 2, trail: 1, r: 0.118, deflectors: true, tender: 0.52, axles: 4, chimney: 'niski', boiler: 0.142},
  pt47: {drivers: 4, lead: 1, trail: 1, r: 0.104, deflectors: true, tender: 0.5, axles: 3, chimney: 'niski', boiler: 0.142},
  'stalowy-dziadek': {drivers: 4, lead: 1, trail: 0, r: 0.094, deflectors: false, tender: 0.5, axles: 3, chimney: 'kapelusz', boiler: 0.142}
}
const PLAN: Plan = {drivers: 4, lead: 1, trail: 0, r: 0.085, deflectors: false, tender: 0.5, axles: 3, chimney: 'prosty'}

const WHEEL = '#c9352a'

/** Prawdziwa czerń zlewa się w plamę, więc czarny parowóz jest z ciemnego grafitu, a połysk robi resztę */
const graphite = (color: string): string => (luminance(color) < 0.17 ? (color === '#1d1d20' ? '#363943' : shade(color, 1.7)) : color)

/** Długość tendra i kabiny w układzie członu; z tego korzysta też widok z budki */
export function steamCab(id: string, half: number): {rear: number; front: number; boiler: number; axis: number} {
  const plan = PLANS[id] ?? PLAN
  const small = half < 0.65
  const rear = plan.tender ? -half + plan.tender + 0.05 : -half + 0.2
  return {rear, front: rear + (small ? 0.2 : 0.235), boiler: plan.boiler ?? 0.136, axis: small ? 0.395 : 0.42}
}

/** Parowóz: kocioł z obręczami, kopuły, budka z obsługą, chodzące wiązary, a za tym tender z węglem */
export function steam(p: Part): Bryla {
  const s = new Bryla()
  paintLook(s)
  const {c, v} = p
  const plan = PLANS[v.id] ?? PLAN
  const body = graphite(c.body)
  const black = '#2b2d35'
  const {rear: cabRear, front: cabFront, boiler: r, axis: y} = steamCab(v.id, p.h)
  const frontX = p.h - 0.058
  const smoke = frontX - 0.055
  const smokeLong = 0.2
  const deck = 0.252

  // Ostoja za kołami, pomost z czerwoną krawędzią, belka z przodu
  blacha(
    s,
    [
      [cabRear, 0.1],
      [frontX - 0.02, 0.1],
      [frontX - 0.02, 0.2],
      [frontX - 0.1, 0.235],
      [cabRear, 0.235]
    ],
    0.122,
    0.02,
    shade(WHEEL, 0.62)
  )
  s.box((cabRear + frontX) / 2, 0.13, 0, frontX - cabRear - 0.04, 0.08, 0.2, '#24262c')
  const pomost = plan.otulina ? smoke - 0.32 : frontX - 0.05
  s.box((cabRear + pomost) / 2, deck - 0.004, 0, pomost - cabRear, 0.014, 0.44, WHEEL, {top: '#4d515c', bottom: true})
  if (!plan.otulina)
    s.quad([frontX - 0.05, deck + 0.01, 0.2], [frontX, 0.19, 0.2], [frontX, 0.19, -0.2], [frontX - 0.05, deck + 0.01, -0.2], '#4d515c')
  if (!plan.otulina) s.bevel(frontX - 0.014, 0.108, 0, 0.036, 0.1, 0.46, RED, {r: 0.008, bottom: true})
  buffers(s, p.h, 1, {y: 0.16, z: 0.15, reach: 0.064})
  if (v.id === 'px48' || v.id === 'stalowy-dziadek') cowcatcher(s, frontX + 0.03)
  else guard(s, frontX, 1, {color: plan.otulina ? shade(body, 0.6) : RED, d: 0.36, y1: 0.1})

  if (plan.otulina) otulina(s, p, cabFront - 0.012, frontX + 0.034)
  else boiler(s, p, {rear: cabFront - 0.012, smoke, smokeLong, y, r, body, black, plan})
  if (plan.deflectors === 'kominowe') skrzydla(s, smoke, y + r, shade(body, 1.15), c.accent)
  else if (plan.deflectors) {
    const color = shade(body, 1.12)
    const lean = v.id === 'pm36' ? 0.05 : 0.02
    blacha(
      s,
      [
        [smoke - 0.25, deck + 0.05],
        [smoke - 0.02 - lean, deck + 0.05],
        [smoke + 0.012, deck + 0.12],
        [smoke + 0.012, deck + 0.262],
        [smoke - 0.23, deck + 0.262],
        [smoke - 0.25, deck + 0.24]
      ],
      0.226,
      0.012,
      color,
      c.accent,
      true
    )
    s.drobne(() => {
      both(side => {
        slat(s, frame([smoke - 0.12, deck + 0.16, side * 0.226], [0, 0, side]), 0, 0, 0.2, 0.01, 0.003, c.accent)
        for (const x of [smoke - 0.2, smoke - 0.05]) beam(s, [x, deck, side * 0.216], [x, deck + 0.06, side * 0.216], 0.014, IRON)
      })
    })
  }

  s.ruch('budka', 0, 0, 0, () => cab(s, p, body, cabRear, cabFront, deck, plan.napis))
  gear(s, plan, cabRear, smoke, body)

  if (plan.tender) tender(s, p, plan, body, -p.h + 0.058, -p.h + plan.tender)
  else {
    // Tendrzak: skrzynie z wodą po bokach kotła i węgiel za budką
    if (plan.skrzynie) dlugieSkrzynie(s, cabFront, smoke - 0.12, deck, body, c.accent)
    else
      both(side => {
        s.bevel(cabFront + 0.19, deck + 0.01, side * 0.176, 0.38, 0.16, 0.088, body, {r: 0.014, top: shade(body, 1.25)})
        s.drobne(() => {
          const f = frame([cabFront + 0.19, deck + 0.09, side * 0.22], [0, 0, side])
          rim(s, f, 0, 0, 0.32, 0.1, 0.006, 0.002, c.accent)
          s.cylinder(cabFront + 0.29, deck + 0.17, side * 0.176, 0.026, 0.014, IRON, {sides: 7})
        })
      })
    s.bevel(cabRear - 0.066, 0.12, 0, 0.14, 0.31, 0.43, body, {r: 0.014, top: '#17181c'})
    s.drobne(() => sides(s, cabRear - 0.12, cabRear - 0.012, 0.34, 0.352, 0.2162, c.accent))
    lumps(s, cabRear - 0.066, 0.42, 0.13, 0.4, 0.06, ['#1c1c22', '#26262e', '#121216'], {many: 7, size: 0.05})
    s.bevel(-frontX + 0.014, 0.108, 0, 0.036, 0.1, 0.46, RED, {r: 0.008, bottom: true})
    buffers(s, -p.h, -1, {y: 0.16, z: 0.15, reach: 0.064})
    for (const z of [0.15, -0.15]) lantern(s, [-frontX + 0.01, 0.235, z], -1, 0.026, DARK, {red: true})
  }
  return s
}

interface BoilerPlan {
  rear: number
  smoke: number
  smokeLong: number
  y: number
  r: number
  body: string
  black: string
  plan: Plan
}

const SIDES = 12

function boiler(s: Bryla, p: Part, o: BoilerPlan): void {
  const {c, v} = p
  const {rear, smoke, smokeLong, y, r, body, black, plan} = o
  const front = smoke - smokeLong
  const face = (i: number): string => shade(body, 1 + (i % 2) * 0.05)
  s.look({gloss: 0.68})
  tube(s, rear, front, y, r, SIDES, -2, 8, face)
  tube(s, front, front + 0.012, y, r, SIDES, -3, 9, black, r + 0.012)
  tube(s, front + 0.012, smoke, y, r + 0.012, SIDES, -3, 9, i => shade(black, 1 + (i % 2) * 0.08))
  // Palenisko pod budką rozszerza kocioł w dół
  s.box(rear + 0.07, y - r * 1.05, 0, 0.16, r * 0.8, r * 1.7, shade(body, 0.85), {taperZ: 1.1})

  // Złote obręcze jak na zegarku dziadka
  const span = front - rear
  const hoops = small(p) ? 4 : 5
  for (let i = 0; i < hoops; i++) {
    const x = rear + 0.03 + ((span - 0.045) * i) / (hoops - 1)
    tube(s, x - 0.008, x + 0.008, y, r + 0.0055, SIDES, -2, 8, c.accent)
    for (let k = -2; k < 8; k++) {
      const at = (j: number, q: number, dx: number): Vec => {
        const a = (j / SIDES) * Math.PI * 2
        return [x + dx, y + Math.sin(a) * q, Math.cos(a) * q]
      }
      s.quad(at(k, r + 0.0055, 0.008), at(k, r, 0.008), at(k + 1, r, 0.008), at(k + 1, r + 0.0055, 0.008), shade(c.accent, 0.8))
    }
  }

  // Drzwi dymnicy: wypukłe, z zawiasami i kołem do zamykania
  const door = frame([smoke, y, 0], [1, 0, 0])
  const paint = luminance(c.front) < 0.17 ? '#454954' : c.front
  turned(
    s,
    door,
    [
      [r + 0.012, 0],
      [r * 0.98, 0.012],
      [r * 0.8, 0.012],
      [r * 0.74, 0.024],
      [r * 0.36, 0.036],
      [0, 0.039]
    ],
    SIDES,
    [shade(black, 1.5), black, shade(paint, 0.85), paint, shade(paint, 1.15)]
  )
  if (has(p, 'wasy')) {
    for (const side of [1, -1] as const)
      eye(s, [smoke + 0.02, y + 0.038, side * 0.058], [1, 0.1, side * 0.08], 0.045, moodOf(v.id), side, '#7d808a', 1)
    moustache(s, [smoke + 0.03, y - 0.04, 0], 1, 0.165, '#f3ead6')
  } else {
    s.drobne(() => {
      for (const k of [0.38, -0.38]) slat(s, door, -r * 0.3, r * k, r * 0.95, 0.012, 0.037, IRON)
      for (const [dx, dy] of [
        [1, 0],
        [0, 1]
      ] as const)
        beam(s, place(door, -dx * 0.03, -dy * 0.03, 0.048), place(door, dx * 0.03, dy * 0.03, 0.048), 0.008, STEEL)
      const text = numberOf(p) || v.name.split(' ')[0]!
      const f = frame([smoke + 0.034, y + r * 0.66, 0], [1, 0.18, 0])
      pane(s, f, 0, 0, 0.115, 0.032, '#a8231c', 0.003)
      rim(s, f, 0, 0, 0.115, 0.032, 0.005, 0.006, '#e6e2d4')
      write(s, f, text.slice(0, 8), Math.min(0.02, 0.123 / textWidth(text.slice(0, 8))), '#f7f2e2', {lift: 0.005, bold: 1.2})
    })
  }
  if (has(p, 'latarnia')) {
    lantern(s, [smoke - 0.035, y + r + 0.055, 0], 1, 0.036, black)
    for (const z of [0.165, -0.165]) lantern(s, [smoke + 0.036, 0.247, z], 1, 0.029, black)
  }

  // Tablica relacji na belce pod dymnicą, między latarniami
  wkladana(s, frame([smoke + 0.07, 0.262, 0], [1, 0.45, 0]), 0.24, 0.038, true)

  // Komin, z którego idzie to wszystko
  const top = y + r
  const cx = smoke - 0.1
  s.marks.push({kind: 'komin', at: [cx, top + (plan.chimney === 'kapelusz' ? 0.17 : plan.chimney === 'niski' ? 0.08 : 0.12), 0]})
  const lip = [black, shade(black, 1.15), black, shade(black, 1.3), c.accent, '#0b0b0d']
  if (plan.chimney === 'kapelusz')
    s.lathe(
      cx,
      top - 0.02,
      0,
      [
        [0.05, 0],
        [0.036, 0.028],
        [0.034, 0.085],
        [0.074, 0.135],
        [0.078, 0.152],
        [0.052, 0.186],
        [0.056, 0.196],
        [0.042, 0.194],
        [0, 0.15]
      ],
      [black, shade(black, 1.15), black, shade(black, 1.3), c.accent, shade(black, 1.2), c.accent, '#0b0b0d'],
      8
    )
  else {
    const tall = plan.chimney === 'niski' ? 0.095 : 0.14
    s.lathe(
      cx,
      top - 0.02,
      0,
      [
        [0.062, 0],
        [0.045, 0.026],
        [0.048, tall - 0.02],
        [0.062, tall - 0.012],
        [0.062, tall + 0.008],
        [0.044, tall + 0.008],
        [0, tall - 0.04]
      ],
      lip,
      9
    )
  }

  // Kopuły: zbieralnik pary z gwizdkiem i piasecznica, stopniowane jak wieżyczki
  const dome = (x: number, k: number, color: string, band: string): void => {
    s.lathe(
      x,
      top - 0.022,
      0,
      [
        [0.066 * k, 0],
        [0.058 * k, 0.02 * k],
        [0.058 * k, 0.058 * k],
        [0.065 * k, 0.064 * k],
        [0.05 * k, 0.085 * k],
        [0.018 * k, 0.1 * k],
        [0, 0.102 * k]
      ],
      [shade(color, 0.85), color, band, shade(color, 1.2), shade(color, 1.35), band],
      8,
      Math.PI / 8
    )
  }
  dome(rear + span * 0.76, 0.9, body, c.accent)
  s.look({gloss: 0.85})
  dome(rear + span * 0.36, 1.05, luminance(c.accent) > 0.35 ? c.accent : GOLD, '#ffcf66')
  s.look({gloss: 0.68})
  s.drobne(() => {
    // Gwizdek i zawory bezpieczeństwa
    s.cylinder(rear + 0.07, top - 0.01, 0.022, 0.008, 0.05, GOLD, {sides: 5})
    s.cylinder(rear + 0.07, top + 0.03, 0.022, 0.013, 0.022, '#ffcf66', {sides: 6})
    for (const z of [-0.012, -0.036]) s.cylinder(rear + 0.075, top - 0.012, z, 0.011, 0.036, STEEL, {sides: 6, r2: 0.008})
  })
  if (has(p, 'dzwonek')) {
    bell(s, rear + span * 0.56, top + 0.008, 0, 0.95)
    s.look({gloss: 0.68})
    s.drobne(() => both(side => beam(s, [rear + span * 0.56, top - 0.01, side * 0.05], [rear + span * 0.56, top + 0.07, 0], 0.01, IRON)))
  }

  // Rury i poręcz wzdłuż kotła, sprężarka i smarotłocznia: to one robią z rury maszynę
  s.drobne(() => {
    both(side => {
      const hy = y + r * 0.62
      const hz = side * (r * 0.79 + 0.016)
      beam(s, [rear + 0.02, hy, hz], [smoke - 0.02, hy, hz], 0.009, STEEL)
      for (let i = 0; i < 4; i++) {
        const x = rear + 0.05 + ((smoke - rear - 0.12) * i) / 3
        beam(s, [x, hy - 0.006, side * r * 0.78], [x, hy, hz], 0.01, STEEL)
      }
      wire(
        s,
        [
          [rear + 0.01, y - 0.02, side * (r + 0.012)],
          [rear + span * 0.5, y - 0.02, side * (r + 0.012)],
          [rear + span * 0.56, y + 0.05, side * (r - 0.004)]
        ],
        0.013,
        '#b5713a'
      )
      // Rura parowa z dymnicy do cylindra
      beam(s, [smoke - 0.13, y - r * 0.4, side * r * 0.95], [smoke - 0.115, 0.17, side * 0.2], 0.044, black, 5)
    })
    s.cylinder(rear + span * 0.72, 0.262, -(r + 0.036), 0.028, 0.075, black, {sides: 7, top: STEEL})
    s.cylinder(rear + span * 0.72, 0.345, -(r + 0.036), 0.024, 0.045, IRON, {sides: 7, top: STEEL})
    s.box(rear + span * 0.6, 0.262, r + 0.04, 0.06, 0.05, 0.05, '#7a2a22', {top: STEEL})
  })
  s.look({gloss: 0.55})
}

const small = (p: Part): boolean => p.h < 0.65

/** Skrzydła przy kominie Ty51: porywają dym do góry, zanim zdąży zajrzeć do budki */
function skrzydla(s: Bryla, smoke: number, top: number, color: string, edge: string): void {
  blacha(
    s,
    [
      [smoke - 0.27, top - 0.02],
      [smoke + 0.005, top - 0.02],
      [smoke + 0.012, top + 0.085],
      [smoke - 0.2, top + 0.085]
    ],
    0.088,
    0.01,
    color,
    edge,
    true
  )
  s.drobne(() => {
    for (const x of [smoke - 0.2, smoke - 0.02]) s.box(x, top + 0.03, 0, 0.012, 0.012, 0.16, IRON)
  })
}

/** Skrzynie wodne od budki po dymnicę, z przodu ścięte, żeby było widać tor */
function dlugieSkrzynie(s: Bryla, x0: number, x1: number, deck: number, body: string, accent: string): void {
  const [low, high] = [deck + 0.008, deck + 0.19]
  s.look({gloss: 0.62})
  blacha(
    s,
    [
      [x0, low],
      [x1, low],
      [x1, high - 0.05],
      [x1 - 0.17, high],
      [x0, high]
    ],
    0.223,
    0.1,
    body,
    shade(body, 1.2)
  )
  s.look({gloss: 0.55})
  s.drobne(() =>
    both(side => {
      const f = frame([(x0 + x1) / 2 - 0.03, (low + high) / 2 - 0.012, side * 0.223], [0, 0, side])
      rim(s, f, 0, 0, x1 - x0 - 0.11, 0.115, 0.005, 0.003, WHITE)
      pane(s, f, 0, 0, 0.09, 0.036, accent, 0.003)
      write(s, f, 'FABLOK', 0.017, '#f7f2e2', {lift: 0.005, bold: 1.2})
      s.cylinder(x1 - 0.22, high, side * 0.176, 0.026, 0.014, IRON, {sides: 7})
    })
  )
}

/** Odgarniacz krów z prętów, jak w westernie */
function cowcatcher(s: Bryla, tip: number): void {
  const back = tip - 0.085
  s.box(back + 0.004, 0.092, 0, 0.016, 0.02, 0.4, RED, {bottom: true})
  for (let i = -4; i <= 4; i++) {
    const z = i * 0.047
    beam(s, [back + 0.01, 0.1, z], [tip - Math.abs(i) * 0.014, 0.022, z * 0.72], 0.012, i % 2 ? RED : shade(RED, 0.8), 4)
  }
  for (const side of [1, -1]) beam(s, [tip, 0.024, 0], [tip - 0.058, 0.024, side * 0.142], 0.014, shade(RED, 0.8), 4)
}

/** Budka: ściany z prawdziwymi otworami, palenisko świecące w środku i dach jak czapka */
function cab(s: Bryla, p: Part, body: string, rear: number, front: number, deck: number, napis?: string): void {
  const {c, v} = p
  const mid = (rear + front) / 2
  const l = front - rear
  const top = small(p) ? 0.575 : 0.6
  const z = 0.226
  const sill = deck + 0.16
  const head = top - 0.03
  const t = 0.014
  const wall = (x0: number, x1: number, y0: number, y1: number): void =>
    both(side => s.box((x0 + x1) / 2, y0, side * (z - t / 2), x1 - x0, y1 - y0, t, body))
  // Budka zaczyna się poniżej pomostu, więc z boku ma schodkowy dół
  blacha(
    s,
    [
      [rear, deck - 0.075],
      [front - 0.05, deck - 0.075],
      [front, deck],
      [front, sill],
      [rear, sill]
    ],
    z,
    t,
    body
  )
  wall(rear, rear + 0.028, sill, head)
  wall(front - 0.034, front, sill, head)
  wall(rear, front, head, top)
  s.box(mid, deck - 0.02, 0, l, 0.016, z * 2 - 0.02, '#5b4636', {bottom: true})
  // Przednia ściana z dwoma okienkami nad kotłem
  s.box(front - 0.007, deck, 0, 0.014, top - deck, z * 2 - 0.02, body)
  for (const w of [0.165, -0.165]) {
    const f = frame([front, 0.535, w], [1, 0, 0])
    s.as({gloss: 0.92}, () => pane(s, f, 0, 0, 0.07, 0.075, GLASS, 0.0015, 1))
    s.drobne(() => rim(s, f, 0, 0, 0.07, 0.075, 0.008, 0.008, GOLD))
  }
  // Żar z paleniska widać od strony tendra
  const back = frame([front - 0.0142, deck + 0.1, 0], [-1, 0, 0])
  pane(s, back, 0, 0.06, 0.3, 0.2, '#3a2a24', 0.001)
  s.as({neon: 0.9}, () => flat(s, back, circle(0.042, 7), '#ff7a1c', 0.003))
  s.drobne(() => {
    rim(s, back, 0, 0, 0.066, 0.066, 0.01, 0.012, IRON)
    for (const [a, b, r] of [
      [-0.08, 0.13, 0.018],
      [0, 0.15, 0.024],
      [0.075, 0.13, 0.018]
    ] as const) {
      drum(s, {...back, o: place(back, a, b)}, r, 0.01, 7, GOLD, '#f7f2e2')
      slat(s, {...back, o: place(back, a, b)}, 0, r * 0.3, 0.004, r, 0.0115, RED)
    }
    beam(s, place(back, -0.12, 0.03, 0), place(back, -0.12, 0.12, 0.05), 0.012, RED)
  })
  // Złota obwódka okna i numer pod nim
  s.drobne(() => {
    both(side => {
      const f = frame([mid, (sill + head) / 2, side * z], [0, 0, side])
      rim(s, f, -0.003 * side, 0, l - 0.062, head - sill, 0.006, 0.005, c.accent)
      const g = frame([mid, deck + 0.075, side * z], [0, 0, side])
      rim(s, g, 0, 0, l - 0.05, 0.12, 0.004, 0.003, c.accent)
      const text = napis ?? v.model?.replace(/[^A-Za-z0-9]/g, '').slice(-4) ?? p.look.sign ?? 'DZIAD'
      write(s, g, text, Math.min(0.052, (l - 0.02) / textWidth(text)), '#f2e9cf', {lift: 0.004, bold: 1.2})
      // Podłokietnik, bo łokieć maszynisty to też element parowozu
      s.box(mid, sill - 0.004, side * (z + 0.008), l - 0.07, 0.012, 0.026, '#7a5433', {bottom: true, top: '#a3744a'})
    })
  })
  for (const x of [rear - 0.012, front + 0.02]) grab(s, x, deck + 0.01, sill + 0.05, z - 0.02)
  ladder(s, rear + 0.05, 0.05, deck - 0.02, z + 0.004, z + 0.004, IRON, 0.07)

  crew(s, mid + 0.01, sill - 0.085, 0.165, 1)
  crew(s, mid - 0.05, sill - 0.1, -0.11, -1, {coat: '#6a4a3c', fur: '#5a5660', cap: '#7a2a22', k: 0.95})

  const roof = v.id === 'px48' || luminance(c.accent) < 0.3 ? c.accent : shade(body, 0.9)
  s.as({season: 'odsniezany', gloss: 0.45}, () => arch(s, rear - 0.045, front + 0.03, top, 0.262, 0.078, roof, {n: 6, t: 0.018}))
  s.drobne(() => {
    s.box(mid - 0.02, top + 0.072, 0, 0.09, 0.016, 0.11, shade(roof, 0.8), {top: shade(roof, 1.2)})
  })
}

/** Koła, cylindry i cały ten teatr drągów, który sprawia, że na parowóz patrzy się godzinami */
function gear(s: Bryla, plan: Plan, cabRear: number, smoke: number, body: string): void {
  const {r, drivers} = plan
  const steel = '#dfe4ea'
  const wheelRear = cabRear + 0.03 + plan.trail * 0.13
  const wheelFront = smoke - 0.155 - plan.lead * 0.075
  const gap = Math.min((wheelFront - wheelRear) / Math.max(1, drivers - 1), r * 2.12)
  const start = plan.trail ? wheelRear + r * 0.6 : (wheelFront + wheelRear) / 2 - (gap * (drivers - 1)) / 2
  const z = 0.2
  const crank = r * 0.46
  const n = drivers > 4 ? 10 : 12
  for (let i = 0; i < drivers; i++)
    axle(s, start + i * gap, {r, z, face: WHEEL, tread: plan.obrecz ?? STEEL, hub: steel, spokes: drivers > 4 ? 8 : 10, n, crank})
  const cylinder = smoke - 0.105
  const y = Math.max(0.108, r + 0.012)
  for (let i = 0; i < plan.lead; i++)
    axle(s, plan.lead > 1 ? smoke - 0.18 + i * 0.15 : Math.min(smoke - 0.02, start + gap * (drivers - 1) + r + 0.075), {
      r: 0.05,
      z: 0.186,
      face: WHEEL,
      tread: STEEL,
      spokes: 7,
      n: 9
    })
  if (plan.trail) axle(s, cabRear + 0.055, {r: 0.052, z: 0.19, face: WHEEL, tread: STEEL, spokes: 7, n: 9})
  const last = start + gap * (drivers - 1)

  // Cylindry z suwakiem na wierzchu
  s.look({gloss: 0.7})
  both(side => {
    s.marks.push({kind: 'cylinder', at: [cylinder + 0.07, y, side * 0.24]})
    if (plan.otulina) return
    const at = side * 0.212
    s.barrel(cylinder, y, at, 0.045, 0.13, body, {sides: 9, cap: steel})
    s.barrel(cylinder, y + 0.064, at - side * 0.008, 0.027, 0.15, shade(body, 1.15), {sides: 7, cap: GOLD})
    s.box(cylinder, y + 0.02, at - side * 0.03, 0.11, 0.05, 0.06, shade(body, 0.8))
    s.drobne(() => {
      for (const dx of [-0.05, 0.05]) s.barrel(cylinder + dx, y, at, 0.0485, 0.014, GOLD, {sides: 9})
    })
  })

  const rod = z + 0.012
  const [x0, x1] = [start + crank, last + crank]
  s.look({gloss: 0.85})
  s.ruch('drag', crank, r, 0, () => {
    s.box((x0 + x1) / 2, r - 0.0085, rod, x1 - x0, 0.017, 0.009, steel, {bottom: true})
    s.box((x0 + x1) / 2, r - 0.0085, -rod, x1 - x0, 0.017, 0.009, steel, {bottom: true})
    both(side => {
      for (let i = 0; i < drivers; i++) {
        const f = frame([start + i * gap + crank, r, side * (rod - 0.004)], [0, 0, side])
        drum(s, f, 0.0155, 0.011, 7, shade(steel, 0.8), i % 2 ? RED : steel)
      }
    })
  })
  // Korbowód: z czopa trzeciej osi do krzyżulca
  const main = drivers >= 5 ? 2 : drivers === 4 ? 2 : 1
  const pin = start + main * gap + crank
  const cross = cylinder - 0.065 - 0.022
  const long = cross - pin
  const outer = rod + 0.013
  if (long > 0.06) {
    s.ruch(
      'drag',
      crank,
      r,
      x => Math.max(0, Math.min(1, (x - pin) / long)),
      () =>
        both(side => {
          const a: Vec = [pin, r, side * outer]
          const b: Vec = [cross, y, side * outer]
          const w0 = 0.0125
          const w1 = 0.0085
          const q: Vec[] = [
            [a[0], a[1] - w0, a[2]],
            [b[0], b[1] - w1, b[2]],
            [b[0], b[1] + w1, b[2]],
            [a[0], a[1] + w0, a[2]]
          ]
          const back = q.map((k): Vec => [k[0], k[1], k[2] - side * 0.009])
          const f = side > 0 ? q : [...q].reverse()
          s.quad(f[0]!, f[1]!, f[2]!, f[3]!, steel)
          const [t0, t1, u0, u1] = [q[3]!, q[2]!, back[2]!, back[3]!]
          if (side > 0) s.quad(t0, t1, u0, u1, shade(steel, 1.1))
          else s.quad(t1, t0, u1, u0, shade(steel, 1.1))
          drum(s, frame([pin, r, side * (outer - 0.008)], [0, 0, side]), 0.02, 0.014, 8, shade(steel, 0.8), GOLD)
        })
    )
    s.ruch('drag', crank, r, 1, () =>
      both(side => {
        s.box(cross, y - 0.02, side * (outer - 0.002), 0.03, 0.04, 0.016, shade(steel, 0.85), {top: steel, bottom: true})
        beam(s, [cross, y, side * (outer - 0.006)], [cylinder - 0.05, y, side * (outer - 0.006)], 0.013, steel, 4)
      })
    )
    s.drobne(() => {
      both(side => {
        // Prowadnice krzyżulca, wieszak i drążek suwaka
        for (const dy of [-0.026, 0.026])
          s.box(cross - crank + 0.005, y + dy - 0.003, side * (outer - 0.002), crank * 2 + 0.07, 0.007, 0.012, STEEL, {bottom: true})
        s.box(cross - crank * 2 - 0.03, y - 0.03, side * (outer - 0.01), 0.014, 0.13, 0.02, IRON)
        beam(s, [cross - crank * 2 - 0.03, y + 0.075, side * (outer - 0.006)], [cylinder - 0.07, y + 0.064, side * 0.204], 0.01, steel)
      })
      s.ruch(
        'drag',
        crank * 0.55,
        r,
        x => Math.max(0, Math.min(1, (x - pin) / long)) * 0.9,
        () =>
          both(side =>
            beam(
              s,
              [pin - crank * 0.45, r + 0.012, side * (outer + 0.009)],
              [cross - crank * 2 - 0.03, y + 0.075, side * (outer + 0.002)],
              0.011,
              shade(steel, 0.9)
            )
          )
      )
    })
  }
  s.look({gloss: 0.55})
}

function tender(s: Bryla, p: Part, plan: Plan, body: string, rear: number, front: number): void {
  const {c, v} = p
  const l = front - rear
  const mid = (front + rear) / 2
  const d = 0.44
  const floor = 0.165
  s.box(mid, 0.125, 0, l, 0.045, 0.34, WHEEL, {top: '#4d515c', bottom: true})
  s.box(mid, 0.09, 0, l * 0.8, 0.05, 0.24, '#24262c', {bottom: true})
  s.look({gloss: 0.62})
  s.bevel(mid, floor, 0, l, 0.235, d, body, {r: 0.016, top: '#1a1b20'})
  // Burty węglarki pochylone do środka
  const base = floor + 0.23
  const high = base + 0.072
  both(side => {
    const q: Vec[] = [
      [rear + 0.13, base, side * (d / 2 - 0.012)],
      [front, base, side * (d / 2 - 0.012)],
      [front, high + 0.02, side * (d / 2 - 0.03)],
      [rear + 0.13, high, side * (d / 2 - 0.03)]
    ]
    const inner = q.map((k): Vec => [k[0], k[1], k[2] - side * 0.014])
    if (side > 0) {
      s.quad(q[0]!, q[1]!, q[2]!, q[3]!, body)
      s.quad(inner[1]!, inner[0]!, inner[3]!, inner[2]!, shade(body, 0.6))
      s.quad(q[3]!, q[2]!, inner[2]!, inner[3]!, c.accent)
    } else {
      s.quad(q[1]!, q[0]!, q[3]!, q[2]!, body)
      s.quad(inner[0]!, inner[1]!, inner[2]!, inner[3]!, shade(body, 0.6))
      s.quad(q[2]!, q[3]!, inner[3]!, inner[2]!, c.accent)
    }
  })
  s.quad(
    [rear + 0.13, high, -(d / 2 - 0.03)],
    [rear + 0.13, base, -(d / 2 - 0.012)],
    [rear + 0.13, base, d / 2 - 0.012],
    [rear + 0.13, high, d / 2 - 0.03],
    shade(body, 0.95)
  )
  s.look({gloss: 0.3})
  lumps(s, mid + 0.055, base, l - 0.15, d - 0.07, 0.085, ['#1c1c22', '#272730', '#121216'], {
    seed: v.price & 63,
    many: Math.round(l * 26),
    size: 0.052
  })
  s.look({gloss: 0.55})
  s.drobne(() => {
    both(side => {
      const f = frame([mid, floor + 0.118, side * (d / 2)], [0, 0, side])
      rim(s, f, 0, 0, l - 0.06, 0.16, 0.005, 0.003, c.accent)
      for (const k of [-0.3, -0.1, 0.1, 0.3])
        for (const b of [-0.095, 0.095]) s.box(mid + k * l, floor + 0.114 + b, side * (d / 2), 0.008, 0.008, 0.006, shade(body, 1.4))
    })
    // Wlew wody z klapą
    s.cylinder(rear + 0.065, base, 0, 0.05, 0.022, shade(body, 1.2), {sides: 9, top: IRON})
    s.box(rear + 0.065, base + 0.022, 0, 0.1, 0.008, 0.014, STEEL)
  })
  // Wózki albo osie w widłach
  const at = Array.from({length: plan.axles}, (_, i) => mid + ((i + 0.5) / plan.axles - 0.5) * (l - 0.02))
  for (const x of at) axle(s, x, {r: 0.054, face: WHEEL, tread: STEEL, spokes: 7, n: 9, z: 0.184})
  s.drobne(() => {
    for (const x of at) {
      s.box(x, 0.036, 0, 0.034, 0.036, 0.41, IRON)
      both(side => s.box(x, 0.09, side * 0.196, 0.1, 0.012, 0.016, '#7a2a22', {bottom: true}))
    }
  })
  s.bevel(rear + 0.01, 0.108, 0, 0.034, 0.092, 0.46, RED, {r: 0.008, bottom: true})
  buffers(s, -p.h, -1, {y: 0.158, z: 0.15, reach: 0.06})
  for (const z of [0.15, -0.15]) lantern(s, [rear - 0.002, 0.235, z], -1, 0.026, DARK, {red: true})
  s.drobne(() => {
    for (const dz of [-0.028, 0.028]) beam(s, [rear - 0.006, 0.18, dz], [rear - 0.006, 0.41, dz], 0.009, STEEL)
    for (let i = 0; i < 5; i++) s.box(rear - 0.006, 0.2 + i * 0.045, 0, 0.01, 0.007, 0.056, STEEL)
  })
  // Mostek między budką a tendrem
  s.box(front + 0.03, 0.222, 0, 0.1, 0.014, 0.3, FRAME, {bottom: true, top: '#6d737e'})
}

export const steamPlan = (id: string): {r: number; end: End} => ({r: (PLANS[id] ?? PLAN).r, end: 1})
