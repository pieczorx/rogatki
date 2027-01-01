import '../style/podstawa.css'
import {przemianuj} from '../../shared/przenosiny.ts'
import {COOKIE} from '../pasek.ts'
import {zacznij} from './analityka.ts'
import {klikZgody, zapytaj} from './zgoda.ts'

przemianuj()

/** Strona stoi w oknie wiki w grze: bez ciasteczek, reklam i własnego menu, bo gracz już to wszystko ma */
const ramka = window.frameElement
if (ramka) void import('./wgrze.ts').then(w => w.wGrze(ramka))

/** Wybrany język pamięta cookie, więc pasek z propozycją już nie wraca */
const remember = (lang: string): void => {
  document.cookie = `${COOKIE}=${lang}; max-age=31536000; path=/; samesite=lax`
}

zacznij('strona')
if (!ramka) zapytaj()

if (!ramka && document.querySelector('[data-ogloszenie]'))
  void import('./ogloszenia.ts')
    .then(o => o.pokaz())
    // Bloker albo sieć: w miejscu reklamy zostaje żart
    .catch(() => undefined)

document.addEventListener('click', e => {
  const at = e.target as Element
  if (klikZgody(at)) return
  const lang = at.closest<HTMLElement>('[data-jezyk]')?.dataset.jezyk
  if (lang) remember(lang)
  if (at.closest('[data-zostan]')) {
    remember(document.documentElement.lang)
    at.closest('[data-pasek]')?.remove()
  }
  for (const list of document.querySelectorAll<HTMLDetailsElement>('details[data-lista][open]')) if (!list.contains(at)) list.open = false
})
