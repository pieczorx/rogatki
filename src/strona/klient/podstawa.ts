import '../style/podstawa.css'
import {przemianuj} from '../../shared/przenosiny.ts'
import {COOKIE} from '../pasek.ts'
import {zapiszZgode, type Zgoda} from '../reklamy.ts'

przemianuj()

/** Strona stoi w oknie wiki w grze: bez ciasteczek, reklam i własnego menu, bo gracz już to wszystko ma */
const ramka = window.frameElement
if (ramka) void import('./wgrze.ts').then(w => w.wGrze(ramka))

/** Wybrany język pamięta cookie, więc pasek z propozycją już nie wraca */
const remember = (lang: string): void => {
  document.cookie = `${COOKIE}=${lang}; max-age=31536000; path=/; samesite=lax`
}

// Zgoda nie jest potrzebna, bo to same niezbędne pliki, ale wypada powiedzieć, że są
const note = document.querySelector<HTMLElement>('[data-ciastka]')
const SEEN = 'wykolejka-ciastka'
try {
  // Nic nie może leżeć na reklamie, bo kto zamyka to okno, trafiłby w nią palcem
  if (note && !ramka && !localStorage.getItem(SEEN) && !document.querySelector('[data-ogloszenie]')) note.hidden = false
} catch {
  // Przeglądarka bez pamięci nie zapamięta też odpowiedzi, więc nie ma o co pytać
}
note?.querySelector('button')?.addEventListener('click', () => {
  note.hidden = true
  localStorage.setItem(SEEN, '1')
})

// --- Zgoda na reklamy. Okno i odnośnik w stopce wstawia serwer, a gdy reklam nie ma, nie ma też ich. ---

const zgoda = document.querySelector<HTMLElement>('[data-zgoda]')
if (zgoda?.hasAttribute('data-pyta')) {
  zgoda.hidden = false
  // Dwa okna naraz to o jedno za dużo; ciasteczka poczekają na następną stronę
  if (note) note.hidden = true
}
function odpowiedz(wybor: Zgoda): void {
  zapiszZgode(wybor)
  // Nowe odwiedziny, bo to serwer decyduje, czy na stronie wolno działać skryptom Google
  location.reload()
}
if (!ramka && document.querySelector('[data-ogloszenie]'))
  void import('./ogloszenia.ts')
    .then(o => o.pokaz())
    // Bloker albo sieć: w miejscu reklamy zostaje żart
    .catch(() => undefined)

document.addEventListener('click', e => {
  const at = e.target as Element
  if (zgoda && at.closest('[data-zmien-zgode]')) {
    zgoda.hidden = false
    zgoda.querySelector('button')?.focus()
    return
  }
  const wybor = at.closest<HTMLElement>('[data-odpowiedz]')?.dataset.odpowiedz
  // Kto sam wrócił do pytania, ten chce przejrzeć szczegóły, więc Google też pyta od nowa
  if (wybor) odpowiedz(wybor === 'nie' ? 'nie' : zgoda?.hasAttribute('data-pyta') ? 'tak' : 'ponow')
  const lang = at.closest<HTMLElement>('[data-jezyk]')?.dataset.jezyk
  if (lang) remember(lang)
  if (at.closest('[data-zostan]')) {
    remember(document.documentElement.lang)
    at.closest('[data-pasek]')?.remove()
  }
  for (const list of document.querySelectorAll<HTMLDetailsElement>('details[data-lista][open]')) if (!list.contains(at)) list.open = false
})
