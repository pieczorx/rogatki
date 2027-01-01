import type {Film, Zrodlo} from './film.ts'
import type {Gosc} from './gosc.ts'
import type {Wiesc} from './rezyser.ts'

/** Wspólna część stron ze scenami: liczy przewijanie, zmienia kroki i włącza obraz na żywo, gdy strona już stoi */

const strona = document.documentElement
strona.classList.add('skrypt')
export const spokojnie = matchMedia('(prefers-reduced-motion: reduce)').matches
/** Kto liczy megabajty albo ma jedną kreskę zasięgu, ten zostaje przy obrazach */
const {saveData, effectiveType} = (navigator as {connection?: {saveData?: boolean; effectiveType?: string}}).connection ?? {}
const oszczedza = saveData === true || effectiveType === 'slow-2g' || effectiveType === '2g'

export const wszystkie = <T extends HTMLElement>(co: string, gdzie: ParentNode = document): T[] => [...gdzie.querySelectorAll<T>(co)]

export interface Rozdzial {
  id: string
  el: HTMLElement
  kroki: HTMLElement[]
  wiesc: Wiesc
  /** Numer kroku z ułamkiem */
  miejsce: number
}
export const rozdzialy = new Map<string, Rozdzial>()
for (const el of wszystkie('[data-scena]')) {
  const id = el.dataset.scena!
  rozdzialy.set(id, {id, el, kroki: wszystkie('.krok', el), wiesc: {id}, miejsce: 0})
}

let obraz: Film | null = null
let zmienione = new Set<Rozdzial>()

/** Zmiany lecą do obrazu raz na klatkę, a nie przy każdym drgnięciu kółka */
export function powiedz(r: Rozdzial, co: Partial<Wiesc>): void {
  Object.assign(r.wiesc, co)
  if (!zmienione.size) requestAnimationFrame(wyslij)
  zmienione.add(r)
}
function wyslij(): void {
  const lista = [...zmienione].map(r => ({...r.wiesc}))
  zmienione = new Set()
  obraz?.wiesci(lista)
}

/** Wybory zrobione, zanim scena się wczytała, czekają tutaj */
const wybory: Partial<Gosc> = {}
export function wybrano(zmiana: Partial<Gosc>): void {
  Object.assign(wybory, zmiana)
  obraz?.gosc(zmiana)
}

// --- Przewijanie ---

/** Przewija stronę na środek kroku */
export function doKroku(r: Rozdzial, n: number): void {
  const p = (n + 0.5) / r.kroki.length
  scrollTo({top: r.el.offsetTop + p * (r.el.offsetHeight - innerHeight)})
}

function przewin(poKroku?: (r: Rozdzial) => void): void {
  const wys = innerHeight
  for (const r of rozdzialy.values()) {
    const {top, height} = r.el.getBoundingClientRect()
    if (top > wys * 2 || top + height < -wys) continue
    const droga = height - wys
    // Rozdział przypięty liczy swoją drogę pod ekranem, a zwykły to, jak wjeżdża
    const p = droga > 40 ? -top / droga : (wys - top) / (wys + height)
    const dobre = Math.max(0, Math.min(1, p))
    if (dobre === r.wiesc.p) continue
    r.el.style.setProperty('--p', dobre.toFixed(4))
    if (r.kroki.length) {
      r.miejsce = dobre * r.kroki.length
      const n = Math.min(r.kroki.length - 1, Math.floor(r.miejsce))
      r.kroki.forEach((k, i) => {
        k.classList.toggle('jest', i === n)
        k.classList.toggle('byl', i < n)
        // Plakaty leżą jeden na drugim, więc bez tego telefon pobrałby wszystkie razem z pierwszym ekranem
        if (Math.abs(i - n) < 2 && (i === n || strona.scrollTop > 0) && top < wys * 1.4) k.classList.add('blisko')
      })
      poKroku?.(r)
    }
    powiedz(r, {p: dobre})
  }
}

/** Obracanie palcem albo myszą; w pionie palec nadal przewija stronę */
export function obracaj(r: Rozdzial): void {
  const ekran = r.el.querySelector<HTMLElement>('.ekran')!
  ekran.addEventListener('pointerdown', start => {
    if ((start.target as HTMLElement).closest('button, a')) return
    ekran.setPointerCapture(start.pointerId)
    const obrot = r.wiesc.obrot ?? 0
    const ruch = (e: PointerEvent): void => {
      r.el.classList.add('obracany')
      powiedz(r, {obrot: obrot - (e.clientX - start.clientX) * 0.35})
    }
    const koniec = (): void => ekran.removeEventListener('pointermove', ruch)
    ekran.addEventListener('pointermove', ruch)
    ekran.addEventListener('pointerup', koniec, {once: true})
    ekran.addEventListener('pointercancel', koniec, {once: true})
  })
}

// --- Obraz na żywo: dopiero gdy strona stoi i przeglądarka się nudzi ---

async function wlaczObraz(zrodlo: Zrodlo): Promise<void> {
  const {film} = await import('./film.ts')
  const ekrany = new Map([...rozdzialy.values()].map(r => [r.id, r.el.querySelector<HTMLElement>('.ekran')!]))
  try {
    // Płótno zasłania plakat dopiero, gdy scena ma co pokazać
    obraz = await film(ekrany, zrodlo, id => rozdzialy.get(id)!.el.classList.add('zywy'))
  } catch {
    // Zostają plakaty: strona jest kompletna także bez ruchu
    for (const e of ekrany.values()) e.querySelector('canvas')?.remove()
    return
  }
  obraz.gosc(wybory)
  const widzi = (margines: string, pole: 'widac' | 'blisko'): void => {
    const o = new IntersectionObserver(
      lista => {
        for (const w of lista) powiedz(rozdzialy.get((w.target as HTMLElement).dataset.scena!)!, {[pole]: w.isIntersecting})
      },
      {rootMargin: margines}
    )
    for (const r of rozdzialy.values()) o.observe(r.el)
  }
  widzi('0px', 'widac')
  widzi('120% 0px', 'blisko')
  document.addEventListener('visibilitychange', () => {
    for (const r of rozdzialy.values()) {
      const {top, bottom} = r.el.getBoundingClientRect()
      powiedz(r, {widac: !document.hidden && bottom > 0 && top < innerHeight})
    }
  })
  addEventListener('resize', () => obraz?.rozmiar())
  if (matchMedia('(hover: hover)').matches)
    addEventListener('pointermove', e => obraz?.mysz((e.clientX / innerWidth) * 2 - 1, (e.clientY / innerHeight) * 2 - 1), {passive: true})
}

/** Rusza całą opowieść; `poKroku` woła się po każdym ruchu w rozdziale, który ma kroki */
export function ruszaj(zrodlo: Zrodlo, poKroku?: (r: Rozdzial) => void): void {
  if (!spokojnie) {
    strona.classList.add('film')
    let czeka = false
    const zaraz = (): void => {
      if (czeka) return
      czeka = true
      requestAnimationFrame(() => {
        czeka = false
        przewin(poKroku)
      })
    }
    addEventListener('scroll', zaraz, {passive: true})
    addEventListener('resize', zaraz)
    przewin(poKroku)
  }

  // Kto chodzi po stronie klawiszem Tab, tego przewijanie samo dogania
  for (const r of rozdzialy.values())
    r.el.addEventListener('focusin', e => {
      // W rzędzie, który na telefonie wystaje za ekran, przeglądarka nie dosuwa przycisku, gdy widać choć jego brzeg
      const b = e.target as HTMLElement
      const rzad = b.parentElement!
      if (b.matches(':focus-visible') && rzad.scrollWidth > rzad.clientWidth) {
        const [w, wokol] = [b.getBoundingClientRect(), rzad.getBoundingClientRect()]
        rzad.scrollLeft += w.left + w.width / 2 - wokol.left - wokol.width / 2
      }
      const n = r.kroki.findIndex(k => k.contains(b))
      if (n < 0 || r.kroki[n]!.classList.contains('jest') || spokojnie) return
      doKroku(r, n)
    })

  if (spokojnie || oszczedza) return
  const kiedy = (robota: () => void): void => {
    if ('requestIdleCallback' in window) requestIdleCallback(robota, {timeout: 2500})
    else setTimeout(robota, 400)
  }
  const start = (): void => kiedy(() => void wlaczObraz(zrodlo))
  if (document.readyState === 'complete') start()
  else addEventListener('load', start, {once: true})
}
