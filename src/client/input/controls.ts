import {wezWiadukt} from '../przejscie.ts'
import {actions, roboty, ster, tory, turnable, ui, wheel} from '../state.ts'
import './galka.css'
import {DRGNIECIE, Krawedz, rolaPoRuchu} from './krawedz.ts'
import {Nawigacja} from './menu.ts'
import {pad, type Przycisk} from './pad.ts'
import {exitOf} from '../wysiadka.ts'

/** Co gra robi z wejściem. Współrzędne wskaźnika są w pikselach okna. */
export interface Handlers {
  tap: (x: number, y: number) => void
  hover: (x: number, y: number) => void
  /** Przeciąganie z narzędziem w ręku; false z `dragStart` = tu nie ma czego ciągnąć, więc palec obraca kamerę */
  dragStart: (x: number, y: number) => boolean
  dragMove: (x: number, y: number) => void
  dragEnd: (x: number, y: number) => void
  /** `up` działa tylko w widoku z oczu */
  rotate: (by: number, up?: number) => void
  zoom: (by: number) => void
  /** Widok z oczu i z powrotem */
  eyes: () => void
  main: () => void
  back: () => void
  honk: () => void
  turnRound: () => void
  map: () => void
  chat: () => void
  tools: () => void
  /** Pasek narzędzi po kolei */
  cycle: (by: number) => void
  /** Następna albo poprzednia podpowiedź */
  next: (by: number) => void
  /** Chodzenie po przyciskach całego ekranu */
  hud: () => void
  /** Koło gestów */
  gestures: () => void
  throttle: (value: -1 | 0 | 1) => void
  steer: (value: -1 | 0 | 1) => void
  /** Wysiadanie z pociągu, auta i statku */
  leave: () => void
}

type Mode = 'mysz' | 'klawiatura' | 'dotyk' | 'pad'

const TAP_PX = 9
const STICK = 58
/** Radianów na piksel w widoku z oczu */
const MOUSE = 0.0023
const TOUCH = 0.0052
/** Gdy ktoś uwolni mysz klawiszem Esc, Chrome przez 1,25 s odmawia każdej kolejnej prośbie, nawet po kliknięciu */
const PO_ESC = 1300
/** Aplikacja, w której otwarto grę, potrafi w ogóle nie odpowiedzieć na prośbę o mysz */
const CISZA = 1000
/** Pas przy lewym i prawym brzegu (część szerokości okna), w którym wolna mysz obraca widok */
const BRZEG = 0.12
/** -1 to sam lewy brzeg, 1 prawy, a poza pasami jest 0 */
const przyBrzegu = (x: number): number => {
  const bok = (x / window.innerWidth) * 2 - 1
  return Math.sign(bok) * Math.max(0, (Math.abs(bok) - 1) / (BRZEG * 2) + 1)
}

const typing = (e: Event): boolean =>
  e.target instanceof HTMLElement && e.target.closest('input, textarea, select, [contenteditable]') !== null

/** Czy przycisk widać i nic go nie zasłania: klawisz ma działać wtedy, kiedy zadziałałoby kliknięcie */
function doKlikniecia(css: string): boolean {
  for (const el of document.querySelectorAll(css)) {
    if (!el.checkVisibility?.({visibilityProperty: true})) continue
    const {left, top, width, height} = el.getBoundingClientRect()
    if (el.contains(document.elementFromPoint(left + width / 2, top + height / 2))) return true
  }
  return false
}

interface Finger {
  x: number
  y: number
  startX: number
  startY: number
  at: number
  role: 'nic' | 'galka' | 'kamera' | 'ciagnie' | 'pudlo' | 'para'
}

/** Klawiatura, mysz, dotyk i pad sprowadzone do kilku poleceń */
export class Controls {
  /** Dokąd idzie postać na ekranie: x w prawo, y w dół, długość do 1 */
  readonly move = {x: 0, y: 0, run: false}
  /** Lewa gałka pada z narzędziem w ręku rusza celownikiem, a nie postacią */
  readonly aim = {x: 0, y: 0}
  /** Wskaźnik przy brzegu ekranu z narzędziem w ręku ciągnie tam widok: kierunek na ekranie razem z siłą */
  brzegiem = {x: 0, y: 0}
  readonly #handlers: Handlers
  readonly #canvas: HTMLCanvasElement
  readonly #keys = new Set<string>()
  readonly #fingers = new Map<number, Finger>()
  readonly #stick: HTMLDivElement
  readonly #knob: HTMLDivElement
  #stickAt = {x: 0, y: 0}
  #stickMove = {x: 0, y: 0}
  #pinch: {far: number; angle: number} | null = null
  #padThrottle: -1 | 0 | 1 = 0
  #mode: Mode = 'mysz'
  /** Widok z oczu: mysz i gałka kręcą głową, a strzałki w bok obracają */
  #inside = false
  /** Kiedy mysz uwolnił gracz, a nie gra, i zegar następnej prośby albo czekania na odpowiedź */
  #poEsc = -Infinity
  #puszczona = false
  #zegar = 0
  #brzeg = 0
  readonly #krawedz = new Krawedz()
  readonly #menu: Nawigacja

  constructor(canvas: HTMLCanvasElement, handlers: Handlers) {
    this.#canvas = canvas
    this.#handlers = handlers
    this.#stick = document.createElement('div')
    this.#stick.className = 'galka'
    this.#knob = document.createElement('div')
    this.#stick.append(this.#knob)
    document.body.append(this.#stick)

    canvas.style.touchAction = 'none'
    canvas.addEventListener('pointerdown', this.#down)
    window.addEventListener('pointermove', this.#move)
    window.addEventListener('pointerup', this.#up)
    window.addEventListener('pointercancel', this.#up)
    canvas.addEventListener('contextmenu', e => e.preventDefault())
    canvas.addEventListener('wheel', this.#wheel, {passive: false})
    window.addEventListener('keydown', this.#key)
    window.addEventListener('keyup', e => this.#release(e.code))
    window.addEventListener('blur', () => this.pusc())
    document.documentElement.addEventListener('mouseleave', () => {
      this.#brzeg = 0
      this.#krawedz.pusc()
    })

    document.addEventListener('pointerlockchange', () => {
      ui.grabbed = document.pointerLockElement === canvas
      clearTimeout(this.#zegar)
      this.#brzeg = 0
      if (ui.grabbed) ui.wolnaMysz = false
      else if (!this.#puszczona) this.#poEsc = performance.now()
      this.#puszczona = false
    })
    // Starsze przeglądarki nie zwracają obietnicy, tylko zgłaszają odmowę tędy
    document.addEventListener('pointerlockerror', this.#odmowa)

    pad.ostatnieWejscie.subscribe(mode => {
      this.#mode = mode
      document.documentElement.dataset.wejscie = mode
    })
    pad.on('przycisk', (button, {repeat, galka}) => {
      if (!this.#menu.wlaczona && !galka) this.#button(button, repeat)
      else if (button === 'options' && ui.phase === 'gra' && !repeat) handlers.back()
    })
    pad.on('puszczenie', button => {
      if (button === 'l3') this.#keys.delete('pad-bieg')
    })
    this.#menu = new Nawigacja(pad, {cofnij: () => handlers.back()})
  }

  get mode(): Mode {
    return this.#mode
  }

  /** Klawiatura i pad chodzą po panelach, gdy jakiś jest otwarty, a w pozostałym czasie po świecie */
  menu(open: boolean): void {
    this.#menu.wlaczona = open
    if (open) {
      this.#keys.clear()
      this.#letGo()
    } else if (this.#inside) this.#grab()
  }

  /** Wszystko, co trzymano, przestaje działać: okno poszło w tło albo na wierzch wjechała plansza z aktualizacją */
  pusc(): void {
    this.#keys.clear()
    this.#fingers.clear()
    this.#hideStick()
    this.#brzeg = 0
    this.#krawedz.pusc()
  }

  inside(on: boolean): void {
    if (this.#inside === on) return
    this.#inside = on
    if (on) this.#grab()
    else this.#letGo()
  }

  /**
   * Mysz znika i kręci głową. Przeglądarka pozwala na to tylko tuż po kliknięciu albo klawiszu innym niż Esc, więc prośba
   * nie w porę czeka na lepszą chwilę. Dzięki temu odmowa znaczy, że myszy nie dostaniemy tu wcale.
   */
  #grab(): void {
    clearTimeout(this.#zegar)
    if (!this.#inside || this.#menu.wlaczona || this.#mode === 'dotyk' || this.#mode === 'pad' || ui.grabbed) return
    if (navigator.userActivation?.isActive === false) return
    const zaWczesnie = this.#poEsc + PO_ESC - performance.now()
    if (zaWczesnie > 0) {
      this.#zegar = window.setTimeout(() => this.#grab(), zaWczesnie)
      return
    }
    // Gra sterowana skryptem zabrałaby prawdziwą mysz komuś, kto pracuje obok
    if (navigator.webdriver || !this.#canvas.requestPointerLock) {
      this.#odmowa()
      return
    }
    this.#zegar = window.setTimeout(this.#odmowa, CISZA)
    Promise.resolve(this.#canvas.requestPointerLock()).catch(this.#odmowa)
  }

  /** Bez zamkniętej myszy rozgląda się przeciąganiem albo przy brzegu ekranu. Następne kliknięcie i tak spróbuje jeszcze raz. */
  readonly #odmowa = (): void => {
    clearTimeout(this.#zegar)
    if (!ui.grabbed) ui.wolnaMysz = true
  }

  #letGo(): void {
    clearTimeout(this.#zegar)
    if (document.pointerLockElement !== this.#canvas) return
    this.#puszczona = true
    document.exitPointerLock()
  }

  // --- Klawiatura ---

  readonly #key = (e: KeyboardEvent): void => {
    if (typing(e) || e.ctrlKey || e.metaKey || e.altKey) return
    const {code} = e
    if (code === 'Escape') {
      this.#handlers.back()
      return
    }
    if (ui.phase !== 'gra') return
    // Wysiąść da się zawsze, także z otwartym panelem i przy podpowiedzi czegoś innego
    if (code === 'KeyX') {
      if (!e.repeat) this.#handlers.leave()
      return
    }
    // Ten sam klawisz otwiera i zamyka, jak H, J, K i L
    if (code === 'KeyM' && ui.panel) {
      if (!e.repeat) this.#handlers.map()
      return
    }
    if (this.#menu.wlaczona) {
      // Panel nie używa tych klawiszy, a podpowiedź i pulpit obok niego dalej widać i da się je kliknąć
      if (e.repeat) return
      if (code === 'KeyE' && doKlikniecia('.podpowiedzi .glowna')) this.#handlers.main()
      else if (code === 'KeyT' && ui.drive && doKlikniecia('.pulpit .wysiadka, .podpowiedzi .glowna')) this.#handlers.turnRound()
      return
    }
    if (code === 'Space' || code.startsWith('Arrow') || code === 'Enter' || code === 'Tab') e.preventDefault()
    // Przycisk panelu, który został z fokusem, nie może kliknąć się drugi raz od spacji
    if (code === 'Space' && document.activeElement instanceof HTMLButtonElement) document.activeElement.blur()
    const first = !this.#keys.has(code)
    this.#keys.add(code)
    if (!first) return
    const h = this.#handlers
    if (ui.drive) {
      if (code === 'KeyW' || code === 'ArrowUp') h.throttle(1)
      else if (code === 'KeyS' || code === 'ArrowDown') h.throttle(-1)
      else if (code === 'KeyA' || code === 'ArrowLeft') h.steer(ui.drive.steer === -1 ? 0 : -1)
      else if (code === 'KeyD' || code === 'ArrowRight') h.steer(ui.drive.steer === 1 ? 0 : 1)
    }
    if (code === 'KeyE') h.main()
    // Za kierownicą spacja to hamulec ręczny, a obie ręce są zajęte, więc narzędzia czekają
    else if (ster.statek && ((code === 'KeyB' && !ui.tool) || code.startsWith('Digit'))) return
    else if (wheel.auto && (code === 'Space' || code === 'KeyB' || code.startsWith('Digit'))) return
    else if (code === 'Space') h.honk()
    else if (code === 'KeyT') (wheel.auto ? h.honk : h.turnRound)()
    else if (code === 'KeyR' && turnable(ui.tool)) actions.turnTool()
    else if (code === 'KeyZ' && ui.tool && roboty.cofnij) actions.cofnij()
    else if (code === 'KeyN' && ui.tool?.kind === 'tor') tory.laczy = !tory.laczy
    else if (code === 'KeyG' && ui.tool) wezWiadukt()
    else if (code === 'KeyV') h.eyes()
    else if (code === 'KeyM') h.map()
    else if (code === 'Enter') h.chat()
    else if (code === 'KeyB') h.tools()
    else if (code === 'Tab') h.next(e.shiftKey ? -1 : 1)
    else if (/^Digit\d$/.test(code)) h.cycle((Number(code.slice(5)) || 10) * 100)
  }

  #release(code: string): void {
    if (!this.#keys.delete(code) || !ui.drive) return
    if (code === 'KeyS' || code === 'ArrowDown') this.#handlers.throttle(0)
  }

  // --- Mysz i dotyk ---

  readonly #down = (e: PointerEvent): void => {
    if (ui.phase !== 'gra') return
    // Kliknięcie w świat zabiera fokus polu tekstowemu
    if (document.activeElement instanceof HTMLElement) document.activeElement.blur()
    if (ui.grabbed) {
      if (e.button === 0) this.#handlers.main()
      else if (e.button === 2) this.#handlers.honk()
      return
    }
    if (this.#inside && e.pointerType === 'mouse') this.#grab()
    this.#canvas.setPointerCapture(e.pointerId)
    const f: Finger = {x: e.clientX, y: e.clientY, startX: e.clientX, startY: e.clientY, at: performance.now(), role: 'nic'}
    this.#fingers.set(e.pointerId, f)
    if (e.pointerType === 'mouse') {
      if (e.button !== 0) f.role = 'kamera'
      return
    }
    const walking = !ui.tool && !ui.drive && !ui.me?.riding
    const corner = e.clientX < window.innerWidth * 0.46 && e.clientY > window.innerHeight * 0.5
    if (walking && corner && ![...this.#fingers.values()].some(o => o.role === 'galka')) {
      f.role = 'galka'
      this.#stickAt = {x: e.clientX, y: e.clientY}
      return
    }
    const others = [...this.#fingers.values()].filter(o => o !== f && o.role !== 'galka')
    if (others.length === 1) {
      others[0]!.role = f.role = 'para'
      this.#pinch = null
    }
  }

  readonly #move = (e: PointerEvent): void => {
    if (ui.grabbed) {
      // Chrome potrafi raz na jakiś czas zgłosić ruch o pół ekranu
      const cut = (v: number): number => Math.max(-160, Math.min(160, v))
      this.#handlers.rotate(-cut(e.movementX) * MOUSE, -cut(e.movementY) * MOUSE)
      return
    }
    const f = this.#fingers.get(e.pointerId)
    this.#brzeg = 0
    if (e.pointerType === 'mouse') this.#przyKrawedzi(e.clientX, e.clientY)
    if (!f) {
      if (e.pointerType !== 'mouse' || e.target !== this.#canvas) return
      this.#brzeg = przyBrzegu(e.clientX)
      this.#handlers.hover(e.clientX, e.clientY)
      return
    }
    const dx = e.clientX - f.x
    const dy = e.clientY - f.y
    f.x = e.clientX
    f.y = e.clientY
    const far = Math.hypot(f.x - f.startX, f.y - f.startY)
    if (f.role === 'galka') {
      this.#moveStick(f)
      return
    }
    if (f.role === 'para') {
      this.#pinching()
      return
    }
    if (f.role === 'nic' && far > TAP_PX)
      f.role = rolaPoRuchu(e.pointerType === 'mouse', ui.tool !== null, ui.tool !== null && this.#handlers.dragStart(f.startX, f.startY))
    if (f.role === 'ciagnie') this.#handlers.dragMove(f.x, f.y)
    else if (f.role === 'pudlo') this.#handlers.hover(f.x, f.y)
    else if (f.role === 'kamera') {
      if (this.#inside) this.#handlers.rotate(-dx * TOUCH, -dy * TOUCH)
      else this.#handlers.rotate(-dx * 0.0062)
    }
  }

  readonly #up = (e: PointerEvent): void => {
    const f = this.#fingers.get(e.pointerId)
    if (!f) return
    this.#fingers.delete(e.pointerId)
    if (f.role === 'galka') {
      const tap = performance.now() - f.at < 220 && Math.hypot(f.x - f.startX, f.y - f.startY) < TAP_PX
      this.#hideStick()
      if (tap && e.type === 'pointerup') this.#handlers.tap(f.x, f.y)
      return
    }
    if (f.role === 'para') {
      for (const o of this.#fingers.values()) if (o.role === 'para') o.role = 'kamera'
      this.#pinch = null
      return
    }
    // Kliknięcie, które właśnie oddało mysz grze, nie wysyła już postaci na spacer
    if (e.type !== 'pointerup' || ui.grabbed) return
    if (f.role === 'ciagnie') this.#handlers.dragEnd(f.x, f.y)
    else if (f.role === 'nic' || (f.role === 'pudlo' && Math.hypot(f.x - f.startX, f.y - f.startY) < DRGNIECIE))
      this.#handlers.tap(f.x, f.y)
    // Prawy przycisk bez ruchu to „odłóż”
    else if (f.role === 'kamera' && e.button === 2 && Math.hypot(f.x - f.startX, f.y - f.startY) < TAP_PX) this.#handlers.back()
  }

  /** W trakcie ciągnięcia mysz należy do gry, więc o panel pod nią trzeba zapytać osobno */
  #przyKrawedzi(x: number, y: number): void {
    if (!ui.tool) return this.#krawedz.pusc()
    const {innerWidth: w, innerHeight: h} = window
    this.#krawedz.ustaw(x, y, w, h)
    if (this.#krawedz.blisko && document.elementFromPoint(x, y) !== this.#canvas) this.#krawedz.pusc()
  }

  #moveStick(f: Finger): void {
    let dx = f.x - this.#stickAt.x
    let dy = f.y - this.#stickAt.y
    const l = Math.hypot(dx, dy)
    if (l > STICK) {
      // Gałka idzie za palcem, żeby zawracanie nie wymagało powrotu na środek
      this.#stickAt.x += dx * (1 - STICK / l)
      this.#stickAt.y += dy * (1 - STICK / l)
      dx *= STICK / l
      dy *= STICK / l
    }
    this.#stick.classList.add('widoczna')
    this.#stick.style.transform = `translate(${this.#stickAt.x}px, ${this.#stickAt.y}px)`
    this.#knob.style.transform = `translate(${dx}px, ${dy}px)`
    this.#stickMove = l < 8 ? {x: 0, y: 0} : {x: dx / STICK, y: dy / STICK}
  }

  #hideStick(): void {
    this.#stick.classList.remove('widoczna')
    this.#stickMove = {x: 0, y: 0}
  }

  #pinching(): void {
    const [a, b] = [...this.#fingers.values()].filter(f => f.role === 'para')
    if (!a || !b) return
    const far = Math.hypot(a.x - b.x, a.y - b.y)
    const angle = Math.atan2(b.y - a.y, b.x - a.x)
    if (this.#pinch) {
      this.#handlers.zoom(this.#pinch.far / Math.max(20, far))
      let turn = angle - this.#pinch.angle
      if (turn > Math.PI) turn -= Math.PI * 2
      if (turn < -Math.PI) turn += Math.PI * 2
      this.#handlers.rotate(turn)
    }
    this.#pinch = {far, angle}
  }

  readonly #wheel = (e: WheelEvent): void => {
    e.preventDefault()
    // Gładzik wysyła dużo małych kroków, a kółko mało dużych
    this.#handlers.zoom(Math.exp(Math.max(-120, Math.min(120, e.deltaY)) * 0.0016))
  }

  // --- Pad ---

  #button(b: Przycisk, repeat: boolean): void {
    if (ui.phase !== 'gra') return
    const h = this.#handlers
    if (b === 'l3' && !repeat) this.#keys.add('pad-bieg')
    // Pieszo trójkąt sięga po narzędzia, a w środku pojazdu i tak nie ma czego nimi robić
    if (b === 'trojkat' && !repeat && !ui.tool && exitOf(ui.me)) {
      h.leave()
      return
    }
    if (repeat || ((wheel.auto || ster.statek) && (b === 'l1' || b === 'r1' || (b === 'trojkat' && !ui.tool)))) return
    if (b === 'krzyzyk') h.main()
    else if (b === 'kolko') h.back()
    else if (b === 'kwadrat') h.honk()
    else if (b === 'trojkat') h.tools()
    else if (b === 'l1') h.cycle(-1)
    else if (b === 'r1') h.cycle(1)
    else if (b === 'r3') h.turnRound()
    else if (b === 'create') h.eyes()
    else if (b === 'touchpad') h.map()
    else if (b === 'options') h.hud()
    else if (b === 'dol') h.next(1)
    else if (ui.drive) {
      if (b === 'lewo') h.steer(ui.drive.steer === -1 ? 0 : -1)
      else if (b === 'prawo') h.steer(ui.drive.steer === 1 ? 0 : 1)
      else if (b === 'gora') h.steer(0)
    } else if (b === 'prawo') h.next(1)
    else if (b === 'lewo') h.next(-1)
    else if (b === 'gora' && !wezWiadukt()) h.gestures()
  }

  // --- Klatka ---

  update(dt: number): void {
    const h = this.#handlers
    const held = (...codes: string[]): number => (codes.some(c => this.#keys.has(c)) ? 1 : 0)
    // Z góry obraca się świat, a z oczu głowa, więc w drugą stronę
    const side = this.#inside ? -1 : 1
    const arrows = this.#inside && !ui.drive && !wheel.auto && !ster.statek
    const spin = held(turnable(ui.tool) ? '' : 'KeyR', arrows ? 'ArrowRight' : '') - held('KeyQ', arrows ? 'ArrowLeft' : '')
    if (spin) h.rotate(spin * side * dt * 1.9)
    // Za kierownicą mysz leży, gdzie popadnie, i nie może sama odwracać głowy od drogi
    if (this.#brzeg && ui.wolnaMysz && this.#inside && !this.#menu.wlaczona && !ui.drive && !wheel.auto && !ster.statek)
      h.rotate(-this.#brzeg * dt * 2.2)
    this.brzegiem = ui.tool && !this.#menu.wlaczona ? this.#krawedz.krok(dt) : {x: 0, y: 0}
    if (held('Equal', 'NumpadAdd')) h.zoom(Math.exp(-dt * 1.4))
    if (held('Minus', 'NumpadSubtract')) h.zoom(Math.exp(dt * 1.4))

    let x = held('KeyD', arrows ? '' : 'ArrowRight') - held('KeyA', arrows ? '' : 'ArrowLeft')
    let y = held('KeyS', 'ArrowDown') - held('KeyW', 'ArrowUp')
    let run = held('ShiftLeft', 'ShiftRight') === 1
    if (this.#stickMove.x || this.#stickMove.y) {
      ;({x, y} = this.#stickMove)
      run = Math.hypot(x, y) > 0.86
    }
    this.aim.x = this.aim.y = 0
    const {stan} = pad
    if (stan.polaczony && !this.#menu.wlaczona && ui.phase === 'gra') {
      const {lewy, prawy, l2, r2} = stan
      if (ui.drive) {
        const throttle = l2 > 0.12 ? -1 : r2 > 0.12 ? 1 : 0
        // Puszczenie gazu zostawia pociąg rozpędzony luzem, więc wysyłamy tylko zmiany
        if (throttle !== this.#padThrottle) h.throttle((this.#padThrottle = throttle))
      } else if (ui.tool) {
        this.aim.x = lewy.x
        this.aim.y = lewy.y
      } else if (lewy.x || lewy.y) {
        x = lewy.x
        y = lewy.y
        run = r2 > 0.3 || this.#keys.has('pad-bieg')
        if (Math.hypot(x, y) < 0.05) this.#keys.delete('pad-bieg')
      }
      if (this.#inside) {
        if (prawy.x || prawy.y) h.rotate(-prawy.x * dt * 2.7, -prawy.y * dt * 1.9)
      } else {
        if (prawy.x) h.rotate(prawy.x * dt * 2.4)
        if (prawy.y) h.zoom(Math.exp(prawy.y * dt * 1.5))
      }
    }
    const l = Math.hypot(x, y)
    this.move.x = l > 1 ? x / l : x
    this.move.y = l > 1 ? y / l : y
    this.move.run = run
  }
}
