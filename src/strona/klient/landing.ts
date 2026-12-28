import '../style/landing.css'
import type {Film} from './landing/film.ts'
import {type Gosc, KROKI, miejsceW, przewiniecieDo} from './landing/opowiesc.ts'
import type {Wiesc} from './landing/rezyser.ts'

const strona = document.documentElement
strona.classList.add('skrypt')
const spokojnie = matchMedia('(prefers-reduced-motion: reduce)').matches
/** Kto liczy megabajty albo ma jedną kreskę zasięgu, ten zostaje przy obrazach */
const {saveData, effectiveType} = (navigator as {connection?: {saveData?: boolean; effectiveType?: string}}).connection ?? {}
const oszczedza = saveData === true || effectiveType === 'slow-2g' || effectiveType === '2g'
const {lang} = strona

interface Rozdzial {
  id: string
  el: HTMLElement
  kroki: HTMLElement[]
  wiesc: Wiesc
  /** Miejsce opowieści albo numer kroku z ułamkiem */
  miejsce: number
  /** Dokąd scena jest zbudowana; -1, dopóki nie ma nic */
  doKad: number
}
const rozdzialy = new Map<string, Rozdzial>()
for (const el of document.querySelectorAll<HTMLElement>('[data-scena]')) {
  const id = el.dataset.scena!
  rozdzialy.set(id, {id, el, kroki: [...el.querySelectorAll<HTMLElement>('.krok')], wiesc: {id}, miejsce: 0, doKad: -1})
}
const opowiesc = rozdzialy.get('opowiesc')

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

/** Wybory zrobione, zanim scena się wczytała, czekają tutaj */
const wybory: Partial<Gosc> = {nazwa: opowiesc?.el.dataset.wies ?? ''}
function wybrano(zmiana: Partial<Gosc>): void {
  Object.assign(wybory, zmiana)
  obraz?.gosc(zmiana)
}

// --- Stan konta ---

const kwota = new Intl.NumberFormat(lang === 'pl' ? 'pl-PL' : 'en-GB', {maximumFractionDigits: 0, useGrouping: 'always'})
const licznik = document.querySelector<HTMLElement>('[data-kwota]')
const progi = opowiesc?.kroki.map(k => Number(k.dataset.konto)) ?? []
const PORT = KROKI.findIndex(k => k.id === 'port')
let statek = 0
let pokazane = 0
let toczy = false

/** Na środku kroku stoi okrągła kwota, a pomiędzy konto rośnie wykładniczo, bo tak właśnie rośnie w grze */
function kontoPrzy(u: number): number {
  const i = Math.max(0, Math.min(progi.length - 2, Math.floor(u - 0.5)))
  const [a, b] = [progi[i]! + 1, progi[i + 1]! + 1]
  const stan = a * (b / a) ** Math.max(0, Math.min(1, (u - i - 0.7) / 0.55)) - 1
  return stan - (u > PORT + 0.12 ? statek : 0)
}
/** Zakup zjeżdża z konta przez chwilę, żeby zabolało */
function tocz(): void {
  toczy = false
  if (!opowiesc || !licznik) return
  const cel = kontoPrzy(opowiesc.miejsce)
  pokazane = Math.abs(cel - pokazane) < Math.max(1, cel * 0.002) ? cel : pokazane + (cel - pokazane) * 0.22
  licznik.textContent = `${kwota.format(Math.round(pokazane))} zł`
  if (pokazane !== cel) policz()
}
function policz(): void {
  if (toczy) return
  toczy = true
  requestAnimationFrame(tocz)
}

// --- Przewijanie ---

/** Płótno zasłania plakat dopiero tam, gdzie scena ma już co pokazać */
const odslon = (r: Rozdzial): void => void r.el.classList.toggle('zywy', r.doKad >= r.miejsce)

function przewin(): void {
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
      r.miejsce = r === opowiesc ? miejsceW(dobre) : dobre * r.kroki.length
      const n = Math.min(r.kroki.length - 1, Math.floor(r.miejsce))
      r.kroki.forEach((k, i) => {
        k.classList.toggle('jest', i === n)
        k.classList.toggle('byl', i < n)
        // Plakaty leżą jeden na drugim, więc bez tego telefon pobrałby wszystkie razem z pierwszym ekranem
        if (Math.abs(i - n) < 2 && (i === n || strona.scrollTop > 0) && top < wys * 1.4) k.classList.add('blisko')
      })
      if (r === opowiesc) policz()
      odslon(r)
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

/** Kto chodzi po stronie klawiszem Tab, tego opowieść sama dogania */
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
    const p = r === opowiesc ? przewiniecieDo(n + 0.5) : (n + 0.5) / r.kroki.length
    scrollTo({top: r.el.offsetTop + p * (r.el.offsetHeight - innerHeight)})
  })

// --- Rzeczy do klikania ---

const wszystkie = <T extends HTMLElement>(co: string, gdzie: ParentNode = document): T[] => [...gdzie.querySelectorAll<T>(co)]
const cena = document.querySelector<HTMLElement>('[data-cena]')
let losowania = 0

for (const grupa of new Set(wszystkie('[data-gosc]').map(b => b.parentElement!))) {
  const przyciski = wszystkie<HTMLButtonElement>('[data-gosc]', grupa)
  for (const b of przyciski)
    b.addEventListener('click', () => {
      const [klucz, wartosc] = [b.dataset.gosc!, b.dataset.wartosc!]
      for (const inny of przyciski) inny.setAttribute('aria-pressed', String(inny === b))
      for (const e of wszystkie(`[data-dla^="${klucz}:"]`)) e.classList.toggle('jest', e.dataset.dla === `${klucz}:${wartosc}`)
      const kosztuje = Number(b.dataset.kosztuje ?? 0)
      if (klucz === 'stroj' && cena) cena.textContent = kwota.format(kosztuje)
      if (klucz === 'statek') {
        statek = kosztuje
        policz()
      }
      if (opowiesc && klucz === 'stroj') powiedz(opowiesc, {obrot: 0})
      wybrano({[klucz]: wartosc, ...(wartosc === 'los' && {los: ++losowania})})
    })
  statek ||= Number(przyciski.find(b => b.dataset.gosc === 'statek' && b.ariaPressed === 'true')?.dataset.kosztuje ?? 0)
}

let opuszczenia = 0
const guzik = document.querySelector<HTMLButtonElement>('[data-szlaban]')
guzik?.addEventListener('click', () => {
  wybrano({szlaban: ++opuszczenia})
  guzik.classList.add('opuszczony')
  setTimeout(() => guzik.classList.remove('opuszczony'), 900)
})

const nazwa = document.querySelector<HTMLInputElement>('[data-nazwa]')
nazwa?.addEventListener('input', () => wybrano({nazwa: nazwa.value.trim() || nazwa.placeholder}))
nazwa?.addEventListener('keydown', e => {
  if (e.key === 'Enter') nazwa.blur()
})

/** Obracanie palcem albo myszą; w pionie palec nadal przewija stronę */
function obracany(r: Rozdzial, wolno: () => boolean): void {
  const ekran = r.el.querySelector<HTMLElement>('.ekran')!
  ekran.addEventListener('pointerdown', start => {
    if (!wolno() || (start.target as HTMLElement).closest('button, a, input, label')) return
    ekran.setPointerCapture(start.pointerId)
    const obrot = r.wiesc.obrot ?? 0
    const ruch = (e: PointerEvent): void => {
      r.el.classList.add('obracany')
      powiedz(r, {obrot: obrot + (e.clientX - start.clientX) * (r === opowiesc ? 0.6 : -0.35)})
    }
    const koniec = (): void => ekran.removeEventListener('pointermove', ruch)
    ekran.addEventListener('pointermove', ruch)
    ekran.addEventListener('pointerup', koniec, {once: true})
    ekran.addEventListener('pointercancel', koniec, {once: true})
  })
}
if (opowiesc) obracany(opowiesc, () => Math.floor(opowiesc.miejsce) === 1)

const garaz = rozdzialy.get('garaz')
if (garaz) {
  const przyciski = wszystkie<HTMLButtonElement>('[data-wybor]', garaz.el)
  for (const b of przyciski)
    b.addEventListener('click', () => {
      for (const inny of przyciski) inny.setAttribute('aria-pressed', String(inny === b))
      for (const e of wszystkie('[data-eksponat]', garaz.el)) e.classList.toggle('jest', e.dataset.eksponat === b.dataset.wybor)
      powiedz(garaz, {wybor: b.dataset.wybor!, obrot: 0})
    })
  obracany(garaz, () => true)
}

// --- Obraz na żywo: dopiero gdy strona stoi i przeglądarka się nudzi ---

async function wlaczObraz(): Promise<void> {
  const {film} = await import('./landing/film.ts')
  const ekrany = new Map([...rozdzialy.values()].map(r => [r.id, r.el.querySelector<HTMLElement>('.ekran')!]))
  const wylamane = document.querySelector<HTMLElement>('[data-wylamane]')
  const protokoly = wszystkie('[data-protokol]')
  try {
    obraz = await film(ekrany, {
      gotowe(id, doKad) {
        const r = rozdzialy.get(id)!
        r.doKad = doKad
        odslon(r)
      },
      odpowiedz(w) {
        if (w.co === 'stroj') {
          if (cena) cena.textContent = kwota.format(w.cena)
          return
        }
        if (wylamane) wylamane.textContent = kwota.format(w.ile)
        for (const p of protokoly) p.hidden = Number(p.dataset.protokol) !== w.auto
      }
    })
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

if (!spokojnie && !oszczedza) {
  const kiedy = (robota: () => void): void => {
    if ('requestIdleCallback' in window) requestIdleCallback(robota, {timeout: 2500})
    else setTimeout(robota, 400)
  }
  const start = (): void => kiedy(() => void wlaczObraz())
  if (document.readyState === 'complete') start()
  else addEventListener('load', start, {once: true})
}
