import type {Scene} from 'three'
import type {Lamp} from '../../../client/render/lamps.ts'
import {type Gosc, GOSC, type Odpowiedz} from './opowiesc.ts'
import {type Aura, jestPion, type Nastroj, Plan, type Ujecie} from './plan.ts'

/** Wszystko, od czego zależy klatka sceny */
export interface Stan {
  /** Sekundy od pierwszej klatki tej sceny */
  t: number
  dt: number
  /** Przewinięcie rozdziału: 0 = wjeżdża na ekran, 1 = znika */
  p: number
  /** Mysz od środka ekranu, -1..1, wygładzona */
  mx: number
  my: number
  /** Kadr na telefon trzymany pionowo */
  pion: boolean
  /** Który model wybrano i o ile obrócono go palcem */
  wybor: string
  obrot: number
  gosc: Readonly<Gosc>
  powiedz: (w: Odpowiedz) => void
}

export interface Klatka {
  ujecie: Ujecie
  nastroj: Nastroj
  lampy?: readonly Lamp[]
  aura?: Aura
}

export interface Scena {
  readonly scene: Scene
  /** Tyle sekund toczy się przed pierwszą klatką, żeby dym zdążył się rozejść */
  readonly rozbieg: number
  klatka(s: Stan): Klatka
  /** Długa scena rusza z samym początkiem, a resztę dobudowuje w trakcie */
  readonly dalej?: Iterator<void, void>
  /** Do którego miejsca opowieści jest już co pokazać */
  doKad?(): number
  /** Czy przy tym przewinięciu jest już co pokazać */
  zdazyla?(p: number): boolean
}

/** Scenę buduje się po kawałku, bo w tym samym wątku rysuje się już inna */
export type Budowa = (pion: boolean) => Generator<void, Scena>

/** Płótno rozdziału: dostaje gotowy obraz od wspólnego renderera */
export interface Plotno {
  pokaz(zrodlo: OffscreenCanvas | HTMLCanvasElement): void
}

export interface Ekran {
  szer: number
  wys: number
  /** Pikseli obrazu na piksel strony */
  gestosc: number
}

interface Rozdzial {
  id: string
  budowa: Budowa
  plotno: Plotno
  robota: Generator<void, Scena> | null
  scena: Scena | null
  widac: boolean
  blisko: boolean
  p: number
  /** Wygładzone przewinięcie: kółko myszy skacze co sto pikseli, a kamera nie powinna */
  gladkie: number
  t: number
  wybor: string
  obrot: number
  /** Ile sceny strona już zna; -1, zanim zobaczy pierwszą klatkę */
  pokazane: number
  skonczona: boolean
}

/** Co strona wie o rozdziale w tej chwili */
export interface Wiesc {
  id: string
  widac?: boolean
  blisko?: boolean
  p?: number
  wybor?: string
  obrot?: number
}

const BUDOWA_MS = 9
/** Tyle czasu klatki wolno zabrać na dobudowywanie sceny, którą już widać */
const DOBUDOWA_MS = 5
/** Gość przewinął dalej, niż sięga budowa: widzi plakat, więc rysować nie ma po co */
const POGON_MS = 24
const KROK = 1 / 30

/** Prowadzi wszystkie sceny strony jednym rendererem: buduje te, które się zbliżają, i rysuje tylko widoczne */
export class Rezyser {
  readonly #canvas: OffscreenCanvas | HTMLCanvasElement
  readonly #plan: Plan
  readonly #rozdzialy = new Map<string, Rozdzial>()
  readonly #gotowe: (id: string, doKad: number) => void
  readonly #powiedz: (w: Odpowiedz) => void
  readonly #gosc: Gosc = {...GOSC}
  #ekran: Ekran = {szer: 0, wys: 0, gestosc: 1}
  /** Część pełnej gęstości, na którą starcza karty graficznej */
  #oszczednie = 1
  #mx = 0
  #my = 0
  #cel = [0, 0] as [number, number]
  #ostatnio = 0
  #kolej = 0
  #trwa = false
  #plotek: WebGLSync | null = null
  #spoznione = 0
  #klatki = 0

  constructor(
    canvas: OffscreenCanvas | HTMLCanvasElement,
    ekran: Ekran,
    gotowe: (id: string, doKad: number) => void,
    powiedz: (w: Odpowiedz) => void = () => {}
  ) {
    this.#canvas = canvas
    this.#plan = new Plan(canvas, Math.min(ekran.szer, ekran.wys) < 600 ? 1536 : 2560)
    this.#gotowe = gotowe
    this.#powiedz = powiedz
    this.rozmiar(ekran)
  }

  dodaj(id: string, budowa: Budowa, plotno: Plotno): void {
    this.#rozdzialy.set(id, {
      id,
      budowa,
      plotno,
      robota: null,
      scena: null,
      widac: false,
      blisko: false,
      p: 0,
      gladkie: -1,
      t: 0,
      wybor: '',
      obrot: 0,
      pokazane: -1,
      skonczona: false
    })
  }

  rozmiar(e: Ekran): void {
    this.#ekran = e
    const g = e.gestosc * this.#oszczednie
    this.#plan.rozmiar(Math.round(e.szer * g), Math.round(e.wys * g))
  }

  wiesc(w: Wiesc): void {
    const r = this.#rozdzialy.get(w.id)
    if (!r) return
    Object.assign(r, w)
    this.#rusz()
  }

  gosc(zmiana: Partial<Gosc>): void {
    Object.assign(this.#gosc, zmiana)
  }

  mysz(x: number, y: number): void {
    this.#cel = [x, y]
  }

  #rusz(): void {
    if (this.#trwa) return
    this.#trwa = true
    this.#ostatnio = performance.now()
    requestAnimationFrame(this.#petla)
  }

  readonly #petla = (teraz: number): void => {
    const lista = [...this.#rozdzialy.values()]
    const widoczne = lista.filter(r => r.widac)
    const doZrobienia = lista.find(r => !r.scena && r.widac) ?? lista.find(r => !r.scena && r.blisko)
    if (!widoczne.length && !doZrobienia) {
      this.#trwa = false
      return
    }
    requestAnimationFrame(this.#petla)
    // Nowa klatka dopiero, gdy karta skończyła poprzednią: inaczej obrazy ustawiają się w kolejce i kamera goni palec
    if (this.#zajeta()) return
    if (doZrobienia) this.#buduj(doZrobienia)
    const gotowe = widoczne.filter(r => r.scena && this.#zdazyla(r))
    if (!gotowe.length) return
    for (const r of gotowe) this.#dobuduj(r, DOBUDOWA_MS)
    const dt = Math.min(0.05, (teraz - this.#ostatnio) / 1000)
    this.#ostatnio = teraz
    const k = 1 - Math.exp(-dt * 4)
    this.#mx += (this.#cel[0] - this.#mx) * k
    this.#my += (this.#cel[1] - this.#my) * k
    // Gdy na ekranie stykają się dwa rozdziały, rysują się na zmianę
    this.#kolej++
    const r = gotowe[this.#kolej % gotowe.length]!
    this.klatka(r.id, dt * gotowe.length)
    const gl = this.#plan.renderer.getContext() as WebGL2RenderingContext
    this.#plotek = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0)
    gl.flush()
  }

  #zajeta(): boolean {
    if (!this.#plotek) return false
    const gl = this.#plan.renderer.getContext() as WebGL2RenderingContext
    if (gl.getSyncParameter(this.#plotek, gl.SYNC_STATUS) !== gl.SIGNALED) {
      this.#spoznione++
      return true
    }
    gl.deleteSync(this.#plotek)
    this.#plotek = null
    // Karta nie nadąża przez pół kadencji: rzadsze piksele widać mniej niż szarpanie, ale poniżej 0,64 robi się z nich kasza
    if (++this.#klatki >= 40) {
      if (this.#spoznione > 44 && this.#oszczednie > 0.7) {
        this.#oszczednie *= 0.8
        this.rozmiar(this.#ekran)
      }
      this.#klatki = this.#spoznione = 0
    }
    return false
  }

  #buduj(r: Rozdzial): void {
    const pion = jestPion(this.#ekran.szer, this.#ekran.wys)
    r.robota ??= r.budowa(pion)
    const koniec = performance.now() + BUDOWA_MS
    while (performance.now() < koniec) {
      const krok = r.robota.next()
      if (!krok.done) continue
      r.scena = krok.value
      r.robota = null
      return
    }
  }

  #dobuduj(r: Rozdzial, ms: number): void {
    const koniec = performance.now() + ms
    while (!r.skonczona && performance.now() < koniec) r.skonczona = !r.scena!.dalej || r.scena!.dalej.next().done === true
  }

  #zdazyla(r: Rozdzial): boolean {
    if (r.skonczona || r.scena!.zdazyla?.(r.p) !== false) return true
    this.#dobuduj(r, POGON_MS)
    // Kamera ma stanąć od razu na miejscu, a nie dolatywać z początku drogi
    r.gladkie = -1
    return false
  }

  /** Całą scenę od razu, do zdjęć */
  zbuduj(id: string): void {
    const r = this.#rozdzialy.get(id)!
    while (!r.scena) this.#buduj(r)
    while (!r.skonczona) this.#dobuduj(r, 100)
  }

  klatka(id: string, dt: number): void {
    const r = this.#rozdzialy.get(id)!
    const scena = r.scena!
    const pion = jestPion(this.#ekran.szer, this.#ekran.wys)
    r.gladkie = r.gladkie < 0 ? r.p : r.gladkie + (r.p - r.gladkie) * (1 - Math.exp(-dt * 9))
    const stan = (krok: number): Stan => ({
      t: r.t,
      dt: krok,
      p: r.gladkie,
      mx: this.#mx,
      my: this.#my,
      pion,
      wybor: r.wybor,
      obrot: r.obrot,
      gosc: this.#gosc,
      powiedz: this.#powiedz
    })
    if (!r.t && scena.rozbieg) {
      r.t = -scena.rozbieg
      for (; r.t < -KROK / 2; r.t += KROK) scena.klatka(stan(KROK))
      r.t = 0
    }
    const {ujecie, nastroj, lampy = [], aura} = scena.klatka(stan(dt))
    r.t += dt
    this.#plan.rysuj(scena.scene, ujecie, nastroj, lampy, r.t + 20, aura)
    r.plotno.pokaz(this.#canvas)
    const doKad = r.skonczona ? Infinity : (scena.doKad?.() ?? Infinity)
    if (doKad > r.pokazane) {
      r.pokazane = doKad
      this.#gotowe(id, doKad)
    }
  }

  get info(): {trojkaty: number; rysowania: number} {
    const {render} = this.#plan.renderer.info
    return {trojkaty: render.triangles, rysowania: render.calls}
  }
}
