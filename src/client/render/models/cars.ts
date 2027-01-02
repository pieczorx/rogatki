import {specjalne, type SpecjalneAuto} from '../../../shared/sekrety/scenki.ts'
import {autoModelFar, autoModelMid, autoOff} from '../auta/index.ts'
import {Shape, shade, type Vec} from '../kit.ts'

// Ruch uliczny: te same auta co w salonie, tylko prostsze. Jadą w stronę +X, koła stoją na y = 0.

const TYRE = '#24252c'
const HUB = '#c9ced6'
const PANE = '#7fb0c6'
const DARK = '#33353f'

/** Koło: bieżnik, opona i kołpak; od środka nie widać nic, więc nic tam nie ma */
function wheel(s: Shape, x: number, z: number, r: number, wide = 0.05, hub: string = HUB): void {
  const n = 8
  const m = Math.sign(z)
  const at = (i: number, k: number, out: number): Vec => [
    x + Math.cos((i / n) * Math.PI * 2) * r * k,
    r + Math.sin((i / n) * Math.PI * 2) * r * k,
    z + m * out
  ]
  for (let i = 0; i < n; i++) {
    const [a, b] = m > 0 ? [i, i + 1] : [i + 1, i]
    s.quad(at(a, 1, 0), at(b, 1, 0), at(b, 0.58, 0), at(a, 0.58, 0), TYRE).tri(at(a, 0.58, -0.003), at(b, 0.58, -0.003), [x, r, z], hub)
    s.quad(at(b, 1, 0), at(a, 1, 0), at(a, 1, -wide), at(b, 1, -wide), shade(TYRE, 1.25))
  }
}

const strip = (s: Shape, z: number, y: number, h: number, x0: number, x1: number, color: string, out = 0.004): Shape =>
  s
    .quad([x0, y, z + out], [x1, y, z + out], [x1, y + h, z + out], [x0, y + h, z + out], color)
    .quad([x1, y, -z - out], [x0, y, -z - out], [x0, y + h, -z - out], [x1, y + h, -z - out], color)

const tractor = (s: Shape): void => {
  // Ciągnik z przyczepą buraków: cała kolejka za nim też jest częścią krajobrazu
  const red = '#d23a2c'
  s.bevel(0.29, 0.1, 0, 0.2, 0.11, 0.11, red, {r: 0.02, bottom: true, top: '#ea5a44'})
  s.box(0.392, 0.115, 0, 0.012, 0.075, 0.08, DARK)
  for (const m of [-0.035, 0.035]) s.as({neon: 0.9, season: 'czysty'}, q => q.box(0.396, 0.165, m, 0.012, 0.025, 0.025, '#fff6d2'))
  s.box(0.13, 0.08, 0, 0.16, 0.07, 0.17, '#4d5566', {bottom: true})
  for (const [x, z] of [
    [0.05, -0.08],
    [0.05, 0.08],
    [0.19, -0.08],
    [0.19, 0.08]
  ] as const)
    s.box(x, 0.15, z, 0.014, 0.18, 0.014, red)
  s.box(0.12, 0.33, 0, 0.19, 0.022, 0.21, red, {bottom: true})
  s.as({gloss: 0.95, season: 'czysty'}, q => q.quad([0.2, 0.17, 0.075], [0.2, 0.17, -0.075], [0.2, 0.32, -0.075], [0.2, 0.32, 0.075], PANE))
  s.box(0.08, 0.15, 0, 0.06, 0.09, 0.09, '#3f6b8a')
    .box(0.08, 0.24, 0, 0.055, 0.055, 0.055, '#e8bd94')
    .box(0.08, 0.29, 0, 0.075, 0.02, 0.075, '#2f6f4a', {bottom: true})
  s.cylinder(0.33, 0.2, 0.03, 0.012, 0.11, DARK, {sides: 5})
  for (const m of [-1, 1]) {
    wheel(s, 0.12, m * 0.15, 0.1, 0.06, '#f0bf2a')
    wheel(s, 0.34, m * 0.1, 0.055, 0.045, '#f0bf2a')
  }
  s.box(-0.24, 0.1, 0, 0.42, 0.13, 0.28, '#8a5a34', {taperZ: 1.1, taper: 1.04, bottom: true, top: '#7f2c46'})
  strip(s, 0.146, 0.16, 0.012, -0.44, -0.04, '#a8753f', 0.002)
  s.as({season: 'czysty'}, q => {
    for (let i = 0; i < 7; i++)
      q.ico(-0.38 + (i % 4) * 0.095, 0.24 + (i > 3 ? 0.035 : 0), i % 2 ? 0.06 : -0.05, 0.058, i % 2 ? '#a83a5c' : '#c25a7c', {
        seed: i,
        squash: 0.85
      })
  })
  for (const m of [-1, 1]) wheel(s, -0.27, m * 0.145, 0.06, 0.04)
  s.box(0, 0.09, 0, 0.14, 0.025, 0.025, '#4d5566', {bottom: true})
}

const scooter =
  (color: string): ((s: Shape) => void) =>
  s => {
    for (const x of [-0.15, 0.17]) for (const m of [-1, 1]) wheel(s, x, m * 0.022, 0.055, 0.022)
    s.box(-0.1, 0.08, 0, 0.2, 0.1, 0.1, color, {taperZ: 0.7, bottom: true}).box(-0.09, 0.18, 0, 0.2, 0.028, 0.08, TYRE)
    s.box(0.03, 0.06, 0, 0.12, 0.02, 0.1, color, {bottom: true})
    s.quad([0.1, 0.07, 0.065], [0.1, 0.07, -0.065], [0.14, 0.27, -0.055], [0.14, 0.27, 0.055], color).quad(
      [0.085, 0.07, -0.065],
      [0.085, 0.07, 0.065],
      [0.125, 0.27, 0.055],
      [0.125, 0.27, -0.055],
      shade(color, 0.8)
    )
    s.box(0.13, 0.265, 0, 0.018, 0.018, 0.2, TYRE, {bottom: true})
    s.as({neon: 0.9, season: 'czysty'}, q => q.box(0.145, 0.215, 0, 0.02, 0.045, 0.045, '#fff6d2', {bottom: true}))
    s.box(-0.05, 0.2, 0, 0.085, 0.14, 0.13, '#3f6b8a', {taper: 0.85})
      .box(0.03, 0.26, 0.055, 0.13, 0.03, 0.03, '#3f6b8a', {bottom: true})
      .box(0.03, 0.26, -0.055, 0.13, 0.03, 0.03, '#3f6b8a', {bottom: true})
    s.box(0.03, 0.12, 0.035, 0.05, 0.1, 0.035, '#33353f').box(0.03, 0.12, -0.035, 0.05, 0.1, 0.035, '#33353f')
    s.ico(-0.045, 0.395, 0, 0.062, '#f0bf2a', {seed: 1}).box(0.008, 0.375, 0, 0.02, 0.03, 0.07, DARK, {bottom: true})
    // Pizza stygnie w kufrze
    s.box(-0.22, 0.2, 0, 0.14, 0.13, 0.15, '#cf3a2e', {top: '#f7f5ee', bottom: true})
  }

interface Car {
  name: string
  /** Auto z salonu i jego kolor albo własna bryła z przelicznikiem na wspólną skalę */
  auto?: readonly [id: string, color: string]
  make?: readonly [draw: (s: Shape) => void, scale: number]
}

// Kolejność jest umową z `traffic.ts` i z serwerem, który losuje numer auta na przejeździe. Nowe idą na koniec.
const CARS: readonly Car[] = [
  {name: 'czerwony maluch z walizką na dachu', auto: ['maluch', '#d23a2c']},
  {name: 'duży fiat w kolorze musztardy', auto: ['duzyfiat', '#d3a03a']},
  {name: 'polonez, bordowy, jeden właściciel', auto: ['polonez', '#8f2a3a']},
  {name: 'kombi z boksem na narty', auto: ['passerati', '#3f5f8f']},
  {name: 'kurier, który już był i nie zastał', auto: ['kurier', '#f0a020']},
  {name: 'traktor z przyczepą buraków', make: [tractor, 0.88]},
  {name: 'autobus zastępczy prosto z muzeum', auto: ['ogorek', '#a63d3a']},
  {name: 'skuter z pizzą', make: [scooter('#3fa58c'), 0.74]},
  {name: 'seledynowy maluch z walizką na dachu', auto: ['maluch', '#7fbcaa']},
  {name: 'biały duży fiat po dziadku', auto: ['duzyfiat', '#efeadc']},
  {name: 'zielony polonez z hakiem', auto: ['polonez', '#4a7a52']},
  {name: 'srebrne kombi sprowadzone z Niemiec', auto: ['passerati', '#a8b0bc']},
  {name: 'dostawczak z meblościanką w środku', auto: ['lublin', '#e6b83a']},
  {name: 'żółty maluch w drodze nad Bałtyk', auto: ['maluch', '#e6b83a']},
  {name: 'taksówka, licznik bije od wczoraj', auto: ['taryfa', '#f0b82a']},
  {name: 'autobus miejski, linia zero', auto: ['autobus', '#cf3a2e']},
  {name: 'śmieciarka, słychać ją od piątej', auto: ['smieciarka', '#e5822c']},
  {name: 'karetka na sygnale', auto: ['karetka', '#f7f5ee']},
  {name: 'radiowóz, który tylko patrzy', auto: ['radiowoz', '#e8ecf0']},
  {name: 'terenówka, w terenie jeszcze nie była', auto: ['gklasa', '#2c2e38']},
  {name: 'furgonetka z lodami', auto: ['lodziarka', '#fbeef0']},
  {name: 'pikap z sianem i jednym kierunkowskazem', auto: ['f150', '#5a7f5a']},
  {name: 'błękitny garbus z kwiatkiem', auto: ['garbus', '#7fb7c9']},
  {name: 'łada z dywanem na dachu', auto: ['lada', '#efe6cf']},
  {name: 'trabant, dymi i kłania się nisko', auto: ['trabant', '#b9c7e0']},
  {name: 'golf w gazie, butla na dachu', auto: ['golf', '#2f6b45']},
  {name: 'syrena, omija kury', auto: ['syrena', '#8fb9ae']},
  {name: 'multipla, sześć osób i nikt nie patrzy', auto: ['multipla', '#5fa0b0']},
  {name: 'auto na prąd, szuka gniazdka', auto: ['teslunia-3', '#f4f4ef']},
  {name: 'chiński maluch na bateryjkę', auto: ['wulinek', '#f2a9b8']},
  {name: 'kamper, jedzie tam, gdzie wiatr', auto: ['kamper', '#e2693a']},
  {name: 'mini z pasami na masce', auto: ['mini', '#a8202a']},
  {name: 'żuk ze skrzynkami jabłek', auto: ['zuk', '#7f9ab0']},
  {name: 'warszawa, garbata i dumna', auto: ['warszawa', '#5f6f5a']},
  {name: 'tarpan prosto z pola', auto: ['tarpan', '#d98a2e']},
  {name: 'rodzinny elektryk, kabel zawsze w bagażniku', auto: ['teslunia-y', '#3f6f9f']}
]

export const CAR_VARIANTS = CARS.length
const index = (variant: number): number => ((Math.trunc(variant) % CARS.length) + CARS.length) % CARS.length
/** Auta z niespodzianką, które serwer stawia na przejazdach pod numerami od `SPECJALNE`; w zwykłym ruchu ich nie ma */
const Z_NIESPODZIANKA = {
  cyberklocek: {name: 'Cyberklocek, podobno niezniszczalny', auto: ['cyberklocek', '#b9c0c8']},
  tirowicz: {name: 'tir z pierogami, jeszcze ciepłymi', auto: ['tirowicz', '#e2543c']},
  bananowoz: {name: 'bananowóz, dojrzały', auto: ['bananowoz', '#ffd838']},
  betoniarka: {name: 'gruszka pełna betonu', auto: ['betoniarka', '#e8793a']},
  maluch: {name: 'maluch po remoncie, na słowo honoru', auto: ['maluch', '#d8b13c']}
} satisfies Record<SpecjalneAuto, Car>
const wybrane = (variant: number): Car => {
  const auto = specjalne(variant)
  return auto ? Z_NIESPODZIANKA[auto] : CARS[index(variant)]!
}

const own = new Map<Car, Shape>()
function drawn(c: Car): Shape {
  let s = own.get(c)
  if (!s) {
    const [draw, scale] = c.make!
    const raw = new Shape()
    draw(raw)
    own.set(c, (s = new Shape().add(raw, 0, 0, 0, 0, scale)))
  }
  return s
}

/** Samochód jadący w stronę +X, koła na y = 0 */
export const carShape = (variant: number): Shape => {
  const c = wybrane(variant)
  return c.auto ? autoModelMid(...c.auto) : drawn(c)
}
/** To samo auto ze zgaszonymi światłami */
export const parkedShape = (variant: number): Shape => autoOff(carShape(variant))
/** Najprostsza bryła, na podwórka i parkingi przy budynkach */
export const yardShape = (variant: number): Shape => {
  const c = wybrane(variant)
  return autoOff(c.auto ? autoModelFar(...c.auto) : drawn(c))
}

export const carName = (variant: number): string => wybrane(variant).name
