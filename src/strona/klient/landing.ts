import '../style/landing.css'
import type {Film} from './landing/film.ts'
import type {Wiesc} from './landing/rezyser.ts'

const strona = document.documentElement
const spokojnie = matchMedia('(prefers-reduced-motion: reduce)').matches
const oszczedza = (navigator as {connection?: {saveData?: boolean}}).connection?.saveData === true
const {lang} = strona

interface Rozdzial {
  id: string
  el: HTMLElement
  kroki: HTMLElement[]
  wiesc: Wiesc
}
const rozdzialy = new Map<string, Rozdzial>()
for (const el of document.querySelectorAll<HTMLElement>('[data-scena]')) {
  const id = el.dataset.scena!
  rozdzialy.set(id, {id, el, kroki: [...el.querySelectorAll<HTMLElement>('.krok')], wiesc: {id}})
}

let obraz: Film | null = null
let zmienione = new Set<Rozdzial>()

/** Zmiany lecą do obrazu raz na klatkę, a nie przy każdym drgnięciu kółka */
function powiedz(r: Rozdzial, co: Partial<Wiesc>): void {
  Object.assign(r.wiesc, co)
  if (!zmienione.size) requestAnimationFrame(wyslij)
  zmienione.add(r)
}
function wyslij(): void {
  const lista = [...zmienione].map(r => ({...r.wiesc}))
  zmienione = new Set()
  obraz?.wiesci(lista)
}

// --- Przewijanie ---

const kwota = new Intl.NumberFormat(lang === 'pl' ? 'pl-PL' : 'en-GB', {maximumFractionDigits: 0, useGrouping: 'always'})
const licznik = document.querySelector<HTMLElement>('[data-kwota]')
const progi = [...document.querySelectorAll<HTMLElement>('[data-stan]')].map(e => Number(e.dataset.stan))

/** Na środku każdego zdania stoi okrągła kwota, a pomiędzy konto rośnie wykładniczo, bo tak właśnie rośnie w grze */
function kontoPrzy(p: number): number {
  const gdzie = Math.max(0, Math.min(progi.length - 1.001, p * progi.length - 0.5))
  const i = Math.floor(gdzie)
  const [a, b] = [progi[i]!, progi[i + 1]!]
  return a * (b / a) ** Math.max(0, Math.min(1, (gdzie - i - 0.22) / 0.56))
}

function przewin(): void {
  const wys = innerHeight
  for (const r of rozdzialy.values()) {
    const {top, height} = r.el.getBoundingClientRect()
    if (top > wys * 2 || top + height < -wys) continue
    const droga = height - wys
    // Plakaty kolejnych zdań leżą jeden na drugim, więc bez tego telefon pobrałby wszystkie razem z pierwszym ekranem
    r.el.classList.toggle('blisko', top < wys * 1.4)
    // Rozdział przypięty liczy swoją drogę pod ekranem, a zwykły to, jak wjeżdża
    const p = droga > 40 ? -top / droga : (wys - top) / (wys + height)
    const dobre = Math.max(0, Math.min(1, p))
    if (dobre === r.wiesc.p) continue
    r.el.style.setProperty('--p', dobre.toFixed(4))
    if (r.kroki.length) {
      const n = Math.min(r.kroki.length - 1, Math.floor(dobre * r.kroki.length))
      r.kroki.forEach((k, i) => {
        k.classList.toggle('jest', i === n)
        k.classList.toggle('byl', i < n)
      })
      if (r.id === 'imperium' && licznik) licznik.textContent = `${kwota.format(Math.round(kontoPrzy(dobre)))} zł`
    }
    powiedz(r, {p: dobre})
  }
}

if (!spokojnie) {
  strona.classList.add('film')
  let czeka = false
  const zaraz = (): void => {
    if (czeka) return
    czeka = true
    requestAnimationFrame(() => {
      czeka = false
      przewin()
    })
  }
  addEventListener('scroll', zaraz, {passive: true})
  addEventListener('resize', zaraz)
  przewin()
}

// --- Garaż ---

const garaz = rozdzialy.get('garaz')
if (garaz && !spokojnie) {
  const ekran = garaz.el.querySelector<HTMLElement>('.ekran')!
  const przyciski = [...garaz.el.querySelectorAll<HTMLButtonElement>('[data-wybor]')]
  for (const b of przyciski)
    b.addEventListener('click', () => {
      for (const inny of przyciski) inny.setAttribute('aria-pressed', String(inny === b))
      for (const e of garaz.el.querySelectorAll<HTMLElement>('[data-eksponat]'))
        e.classList.toggle('jest', e.dataset.eksponat === b.dataset.wybor)
      powiedz(garaz, {wybor: b.dataset.wybor!, obrot: 0})
    })
  ekran.addEventListener('pointerdown', start => {
    if ((start.target as HTMLElement).closest('button')) return
    ekran.setPointerCapture(start.pointerId)
    const obrot = garaz.wiesc.obrot ?? 0
    const ruch = (e: PointerEvent): void => {
      garaz.el.classList.add('obracany')
      powiedz(garaz, {obrot: obrot - (e.clientX - start.clientX) * 0.35})
    }
    const koniec = (): void => ekran.removeEventListener('pointermove', ruch)
    ekran.addEventListener('pointermove', ruch)
    ekran.addEventListener('pointerup', koniec, {once: true})
    ekran.addEventListener('pointercancel', koniec, {once: true})
  })
}

// --- Obraz na żywo: dopiero gdy strona stoi i przeglądarka się nudzi ---

async function wlaczObraz(): Promise<void> {
  const {film} = await import('./landing/film.ts')
  const ekrany = new Map([...rozdzialy.values()].map(r => [r.id, r.el.querySelector<HTMLElement>('.ekran')!]))
  try {
    obraz = await film(ekrany, id => rozdzialy.get(id)!.el.classList.add('zywy'))
  } catch {
    // Zostają plakaty: strona jest kompletna także bez ruchu
    for (const e of ekrany.values()) e.querySelector('canvas')?.remove()
    return
  }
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

if (!spokojnie && !oszczedza) {
  const kiedy = (robota: () => void): void => {
    if ('requestIdleCallback' in window) requestIdleCallback(robota, {timeout: 2500})
    else setTimeout(robota, 400)
  }
  const start = (): void => kiedy(() => void wlaczObraz())
  if (document.readyState === 'complete') start()
  else addEventListener('load', start, {once: true})
}
