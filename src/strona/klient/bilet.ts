import '../style/bilet.css'
import {doKroku, obracaj, powiedz, type Rozdzial, rozdzialy, ruszaj, wszystkie} from './landing/opowiesc.ts'

/** Karnet przy dole ekranu: wagon, który przejechał, kasuje swoje pole, a kliknięte pole przywołuje wagon */
const sklad = rozdzialy.get('sklad')
const pola = wszystkie<HTMLButtonElement>('[data-wagon]')
let wagon = -1

function skasuj(r: Rozdzial): void {
  const teraz = Math.min(r.kroki.length - 1, Math.floor(r.miejsce))
  if (teraz === wagon) return
  wagon = teraz
  pola.forEach((b, i) => {
    b.classList.toggle('skasowane', i + 1 <= teraz)
    if (i + 1 === teraz) b.setAttribute('aria-current', 'true')
    else b.removeAttribute('aria-current')
  })
  r.el.classList.toggle('z-okazem', teraz > 0 && teraz <= pola.length)
  // Następny okaz staje przodem, choćby poprzedni odjechał bokiem
  powiedz(r, {obrot: 0})
}

if (sklad) {
  for (const b of pola) b.addEventListener('click', () => doKroku(sklad, Number(b.dataset.wagon)))
  obracaj(sklad)
}

ruszaj(
  {
    watek: () => new Worker(new URL('./bilet/pracownik.ts', import.meta.url), {type: 'module'}),
    sceny: () => import('./bilet/sceny.ts').then(m => m.SCENY_BILETU)
  },
  skasuj
)
