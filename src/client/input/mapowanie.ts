/**
 * Gamepad API -> StanPada. Układ standardowy W3C dla wszystkich padów, a do tego surowe układy Sony.
 *
 * Firefox rozpoznaje DualSense dopiero od 152.0.2 (https://bugzilla.mozilla.org/show_bug.cgi?id=1849039).
 * Starszy podaje `mapping: ''` i osie tak, jak daje je system, więc układ poznajemy po ich liczbie:
 * - Windows: numer osi = kod HID minus 0x30, krzyżak na osi 9 (WindowsGamepad.cpp),
 * - Linux ze sterownikiem hid-playstation: 8 osi i 13 przycisków w kolejności evdev (tak samo jak MapperPs4Ps5 w Chromium),
 * - macOS: 7 osi w kolejności z deskryptora, inaczej przez kabel i inaczej przez Bluetooth (CocoaGamepad.cpp).
 */
import {DUALSENSE, DUALSENSE_EDGE, neutralny, SONY} from './dualsense.ts'
import type {Przyciski, StanPada} from './dualsense.ts'

export type Model = 'dualsense' | 'edge' | 'dualshock4' | 'inny'

const DUALSHOCK4 = new Set([0x05c4, 0x09cc, 0x0ba0])

export function modelPada(vendor: number, product: number): Model {
  if (vendor !== SONY) return 'inny'
  if (product === DUALSENSE) return 'dualsense'
  if (product === DUALSENSE_EDGE) return 'edge'
  return DUALSHOCK4.has(product) ? 'dualshock4' : 'inny'
}

/** Chrome: „… Vendor: 054c Product: 0ce6)”, Firefox: „054c-0ce6-…”, Safari: „54c-ce6-…” albo sama nazwa */
export function rozpoznaj(id: string): Model {
  const m = /vendor:\s*([0-9a-f]{1,4})\s+product:\s*([0-9a-f]{1,4})/i.exec(id) ?? /^([0-9a-f]{1,4})-([0-9a-f]{1,4})-/i.exec(id)
  if (m) return modelPada(parseInt(m[1]!, 16), parseInt(m[2]!, 16))
  if (/dualsense edge/i.test(id)) return 'edge'
  if (/dualsense/i.test(id)) return 'dualsense'
  return /dualshock/i.test(id) ? 'dualshock4' : 'inny'
}

/** Oś -1..1 na spust 0..1. Dokładne zero znaczy „jeszcze nie było danych”, a nie spust wciśnięty do połowy. */
const spustZOsi = (v: number | undefined): number => (v ? (v + 1) / 2 : 0)

/** Krzyżak na jednej osi: -1 to góra i dalej zgodnie z zegarem do 1, puszczony ma wartość ponad 1 (progi jak w Chromium) */
function krzyzakZOsi(v: number): Pick<Przyciski, 'gora' | 'dol' | 'lewo' | 'prawo'> {
  const jest = v !== 0 && v >= -1 && v <= 1
  return {
    gora: jest && (v < -0.7 || v >= 0.95),
    prawo: jest && v >= -0.75 && v < -0.1,
    dol: jest && v >= -0.2 && v < 0.45,
    lewo: jest && v >= 0.4
  }
}

export type OdczytPada = Pick<Gamepad, 'id' | 'mapping' | 'axes' | 'buttons'>

export function czytajGamepad(pad: OdczytPada, model: Model = rozpoznaj(pad.id)): StanPada {
  const {axes, buttons} = pad
  const o = (i: number): number => axes[i] ?? 0
  const p = (i: number): boolean => buttons[i]?.pressed ?? false
  const wartosc = (i: number): number => buttons[i]?.value || (p(i) ? 1 : 0)
  const stan = neutralny()
  stan.lewy = {x: o(0), y: o(1)}

  if (pad.mapping === '' && model !== 'inny' && axes.length === 8) {
    stan.prawy = {x: o(3), y: o(4)}
    stan.l2 = spustZOsi(axes[2])
    stan.r2 = spustZOsi(axes[5])
    Object.assign(stan.przyciski, {
      krzyzyk: p(0),
      kolko: p(1),
      trojkat: p(2),
      kwadrat: p(3),
      l1: p(4),
      r1: p(5),
      create: p(8),
      options: p(9),
      ps: p(10),
      l3: p(11),
      r3: p(12),
      lewo: o(6) < -0.5,
      prawo: o(6) > 0.5,
      gora: o(7) < -0.5,
      dol: o(7) > 0.5
    } satisfies Partial<Przyciski>)
  } else if (pad.mapping === '' && model !== 'inny' && (axes.length === 7 || axes.length >= 10)) {
    const windows = axes.length >= 10
    const kabel = buttons.length >= 15
    const [prawyY, l2, r2, krzyzak] = windows ? [5, 3, 4, 9] : kabel ? [3, 4, 5, 6] : [3, 5, 6, 4]
    stan.prawy = {x: o(2), y: o(prawyY)}
    stan.l2 = spustZOsi(axes[l2])
    stan.r2 = spustZOsi(axes[r2])
    Object.assign(stan.przyciski, krzyzakZOsi(o(krzyzak)), {
      kwadrat: p(0),
      krzyzyk: p(1),
      kolko: p(2),
      trojkat: p(3),
      l1: p(4),
      r1: p(5),
      create: p(8),
      options: p(9),
      l3: p(10),
      r3: p(11),
      ps: p(12),
      touchpad: p(13),
      mute: p(14)
    } satisfies Partial<Przyciski>)
  } else {
    stan.prawy = {x: o(2), y: o(3)}
    stan.l2 = wartosc(6)
    stan.r2 = wartosc(7)
    Object.assign(stan.przyciski, {
      krzyzyk: p(0),
      kolko: p(1),
      kwadrat: p(2),
      trojkat: p(3),
      l1: p(4),
      r1: p(5),
      create: p(8),
      options: p(9),
      l3: p(10),
      r3: p(11),
      gora: p(12),
      dol: p(13),
      lewo: p(14),
      prawo: p(15),
      ps: p(16),
      touchpad: p(17)
    } satisfies Partial<Przyciski>)
    // Nieznane pady na Windowsie często mają krzyżak właśnie tutaj, a nie w przyciskach
    if (pad.mapping === '' && axes.length >= 10) Object.assign(stan.przyciski, krzyzakZOsi(o(9)))
  }
  stan.przyciski.l2 = stan.l2 > 0.5
  stan.przyciski.r2 = stan.r2 > 0.5
  return stan
}
