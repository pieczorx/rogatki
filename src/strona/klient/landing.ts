import '../style/landing.css'
import {obracaj, powiedz, type Rozdzial, rozdzialy, ruszaj, wszystkie, wybrano} from './landing/opowiesc.ts'

const {lang} = document.documentElement

// --- Stan konta ---

const kwota = new Intl.NumberFormat(lang === 'pl' ? 'pl-PL' : 'en-GB', {maximumFractionDigits: 0, useGrouping: 'always'})
const licznik = document.querySelector<HTMLElement>('[data-kwota]')
/** Rozdział, w którym rośnie konto */
const skarbonka = [...rozdzialy.values()].find(r => licznik && r.el.contains(licznik))
const progi = skarbonka?.kroki.map(k => Number(k.dataset.konto)) ?? []
let pokazane = 0
let toczy = false

/** Na środku kroku stoi okrągła kwota, a pomiędzy konto rośnie wykładniczo, bo tak właśnie rośnie w grze */
function kontoPrzy(u: number): number {
  const i = Math.max(0, Math.min(progi.length - 2, Math.floor(u - 0.5)))
  const [a, b] = [progi[i]! + 1, progi[i + 1]! + 1]
  return a * (b / a) ** Math.max(0, Math.min(1, (u - i - 0.7) / 0.55)) - 1
}
/** Kwota dobiega do celu przez chwilę, jak w bankomacie, który się waha */
function tocz(): void {
  toczy = false
  if (!skarbonka || !licznik) return
  const cel = kontoPrzy(skarbonka.miejsce)
  pokazane = Math.abs(cel - pokazane) < Math.max(1, cel * 0.002) ? cel : pokazane + (cel - pokazane) * 0.22
  licznik.textContent = `${kwota.format(Math.round(pokazane))} zł`
  if (pokazane !== cel) policz()
}
function policz(): void {
  if (toczy) return
  toczy = true
  requestAnimationFrame(tocz)
}

// --- Rzeczy do klikania ---

let losowania = 0

for (const grupa of new Set(wszystkie('[data-gosc]').map(b => b.parentElement!))) {
  const przyciski = wszystkie<HTMLButtonElement>('[data-gosc]', grupa)
  for (const b of przyciski)
    b.addEventListener('click', () => {
      const [klucz, wartosc] = [b.dataset.gosc!, b.dataset.wartosc!]
      for (const inny of przyciski) inny.setAttribute('aria-pressed', String(inny === b))
      wybrano({[klucz]: wartosc, ...(wartosc === 'los' && {los: ++losowania})})
    })
}

const garaz = rozdzialy.get('garaz')
if (garaz) {
  const przyciski = wszystkie<HTMLButtonElement>('[data-wybor]', garaz.el)
  for (const b of przyciski)
    b.addEventListener('click', () => {
      for (const inny of przyciski) inny.setAttribute('aria-pressed', String(inny === b))
      for (const e of wszystkie('[data-eksponat]', garaz.el)) e.classList.toggle('jest', e.dataset.eksponat === b.dataset.wybor)
      powiedz(garaz, {wybor: b.dataset.wybor!, obrot: 0})
    })
  obracaj(garaz)
}

ruszaj(
  {
    watek: () => new Worker(new URL('./landing/pracownik.ts', import.meta.url), {type: 'module'}),
    sceny: () => import('./landing/sceny.ts').then(m => m.SCENY)
  },
  (r: Rozdzial) => r === skarbonka && policz()
)
