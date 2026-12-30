import {afterEach, beforeEach, describe, expect, it, vi} from 'vitest'
import {Controls, type Handlers} from '../src/client/input/controls.ts'
import {ui, wheel} from '../src/client/state.ts'

vi.mock('../src/client/input/galka.css', () => ({}))
vi.mock('../src/client/input/menu.ts', () => ({
  Nawigacja: class {
    wlaczona = false
  }
}))

/** Przeglądarka, która na prośbę o mysz zgadza się, odmawia albo milczy */
class Element extends EventTarget {
  style = {}
  dataset = {}
  classList = {add: () => undefined, remove: () => undefined}
  append(): void {}
  setPointerCapture(): void {}
}
let zgoda: 'tak' | 'nie' | 'cisza'
const gest = {isActive: true}
const prosba = vi.fn()
const wywolane = vi.fn()

function start() {
  const win = Object.assign(new EventTarget(), {
    innerWidth: 1000,
    innerHeight: 700,
    setTimeout: (co: () => void, ile: number) => setTimeout(co, ile)
  })
  const canvas = new Element()
  const page = Object.assign(new EventTarget(), {
    createElement: () => new Element(),
    body: new Element(),
    documentElement: new Element(),
    activeElement: null,
    pointerLockElement: null as Element | null,
    exitPointerLock: () => zamknij(null)
  })
  const zamknij = (co: Element | null): void => {
    page.pointerLockElement = co
    page.dispatchEvent(new Event('pointerlockchange'))
  }
  Object.assign(canvas, {
    requestPointerLock: () => {
      prosba()
      if (zgoda === 'nie') return Promise.reject(new Error('NotAllowedError'))
      if (zgoda === 'tak') zamknij(canvas)
      return Promise.resolve()
    }
  })
  vi.stubGlobal('window', win)
  vi.stubGlobal('document', page)
  vi.stubGlobal('HTMLElement', Element)
  vi.stubGlobal('navigator', {userActivation: gest})
  const handlers = new Proxy(
    {},
    {
      get:
        (_, name) =>
        (...a: unknown[]) =>
          wywolane(name, ...a)
    }
  ) as Handlers
  const controls = new Controls(canvas as unknown as HTMLCanvasElement, handlers)
  controls.menu(false)
  const mysz = (typ: string, x: number, y = 300): void => {
    const e = Object.assign(new Event(typ), {
      pointerType: 'mouse',
      pointerId: 1,
      button: 0,
      clientX: x,
      clientY: y,
      movementX: 0,
      movementY: 0
    })
    if (typ === 'pointerdown') canvas.dispatchEvent(e)
    else {
      Object.defineProperty(e, 'target', {value: canvas})
      win.dispatchEvent(e)
    }
  }
  const obrot = (): number => {
    wywolane.mockClear()
    controls.update(0.1)
    return wywolane.mock.calls.filter(c => c[0] === 'rotate').reduce((n, c) => n + c[1], 0)
  }
  return {controls, page, mysz, obrot, esc: () => zamknij(null)}
}

beforeEach(() => {
  vi.useFakeTimers({toFake: ['setTimeout', 'clearTimeout', 'performance']})
  zgoda = 'tak'
  gest.isActive = true
  prosba.mockClear()
  wywolane.mockClear()
  Object.assign(ui, {phase: 'gra', grabbed: false, wolnaMysz: false})
})
afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllGlobals()
  Object.assign(ui, {phase: 'start', grabbed: false, wolnaMysz: false})
  wheel.auto = null
})

describe('mysz w widoku z oczu', () => {
  it('gdy aplikacja odmawia, widok obraca się przy brzegu ekranu i przeciąganiem', async () => {
    const {controls, page, mysz, obrot} = start()
    zgoda = 'nie'
    controls.inside(true)
    await vi.advanceTimersByTimeAsync(1)
    expect(ui.wolnaMysz).toBe(true)
    mysz('pointermove', 500)
    expect(obrot()).toBe(0)
    mysz('pointermove', 995)
    const wPrawo = obrot()
    expect(wPrawo).toBeLessThan(0)
    mysz('pointermove', 900)
    expect(Math.abs(obrot())).toBeLessThan(Math.abs(wPrawo))
    mysz('pointermove', 5)
    expect(obrot()).toBeGreaterThan(0)
    // Za kierownicą mysz leżąca przy brzegu nie odwraca głowy od drogi
    wheel.auto = {} as typeof wheel.auto
    expect(obrot()).toBe(0)
    wheel.auto = null
    page.documentElement.dispatchEvent(new Event('mouseleave'))
    expect(obrot()).toBe(0)
    mysz('pointerdown', 500)
    wywolane.mockClear()
    mysz('pointermove', 560)
    expect(wywolane.mock.calls.some(c => c[0] === 'rotate' && c[1] < 0)).toBe(true)
  })

  it('kto nie odpowiada na prośbę, ten też odmówił, a późniejsza zgoda wszystko odwraca', async () => {
    const {controls, mysz} = start()
    zgoda = 'cisza'
    controls.inside(true)
    expect(ui.wolnaMysz).toBe(false)
    await vi.advanceTimersByTimeAsync(1100)
    expect(ui.wolnaMysz).toBe(true)
    zgoda = 'tak'
    mysz('pointerdown', 500)
    expect(ui).toMatchObject({grabbed: true, wolnaMysz: false})
  })

  it('sterowana skryptem zostawia mysz człowiekowi przy komputerze, a rozglądać się i tak da', () => {
    const {controls, mysz} = start()
    vi.stubGlobal('navigator', {userActivation: gest, webdriver: true})
    controls.inside(true)
    mysz('pointerdown', 500)
    expect(prosba).not.toHaveBeenCalled()
    expect(ui).toMatchObject({grabbed: false, wolnaMysz: true})
  })

  it('nie prosi bez gestu, bo taka odmowa nic by nie znaczyła', () => {
    const {controls, mysz} = start()
    gest.isActive = false
    zgoda = 'nie'
    controls.inside(true)
    expect(prosba).not.toHaveBeenCalled()
    expect(ui.wolnaMysz).toBe(false)
    gest.isActive = true
    zgoda = 'tak'
    mysz('pointerdown', 500)
    expect(ui.grabbed).toBe(true)
  })

  it('tuż po Esc przeglądarka odmawia, więc jedno kliknięcie czeka na swoją chwilę', async () => {
    const {controls, mysz, esc} = start()
    controls.inside(true)
    expect(ui.grabbed).toBe(true)
    esc()
    await vi.advanceTimersByTimeAsync(200)
    mysz('pointerdown', 500)
    mysz('pointerup', 500)
    expect(prosba).toHaveBeenCalledTimes(1)
    await vi.advanceTimersByTimeAsync(1200)
    expect(prosba).toHaveBeenCalledTimes(2)
    expect(ui.grabbed).toBe(true)
  })

  it('panel uwalnia mysz bez czekania, a kliknięcie, które ją oddaje, nie wysyła postaci na spacer', () => {
    const {controls, mysz} = start()
    controls.inside(true)
    controls.menu(true)
    expect(ui.grabbed).toBe(false)
    gest.isActive = false
    controls.menu(false)
    expect(ui.grabbed).toBe(false)
    gest.isActive = true
    mysz('pointerdown', 500)
    expect(ui.grabbed).toBe(true)
    mysz('pointerup', 500)
    expect(wywolane.mock.calls.map(c => c[0])).not.toContain('tap')
  })
})
