import '../style/podstawa.css'
import {COOKIE} from '../pasek.ts'

/** Wybrany język pamięta cookie, więc pasek z propozycją już nie wraca */
const remember = (lang: string): void => {
  document.cookie = `${COOKIE}=${lang}; max-age=31536000; path=/; samesite=lax`
}

// Zgoda nie jest potrzebna, bo to same niezbędne pliki, ale wypada powiedzieć, że są
const note = document.querySelector<HTMLElement>('[data-ciastka]')
const SEEN = 'rogatki-ciastka'
try {
  if (note && !localStorage.getItem(SEEN)) note.hidden = false
} catch {
  // Przeglądarka bez pamięci nie zapamięta też odpowiedzi, więc nie ma o co pytać
}
note?.querySelector('button')?.addEventListener('click', () => {
  note.hidden = true
  localStorage.setItem(SEEN, '1')
})

document.addEventListener('click', e => {
  const at = e.target as Element
  const lang = at.closest<HTMLElement>('[data-jezyk]')?.dataset.jezyk
  if (lang) remember(lang)
  if (at.closest('[data-zostan]')) {
    remember(document.documentElement.lang)
    at.closest('[data-pasek]')?.remove()
  }
  for (const list of document.querySelectorAll<HTMLDetailsElement>('details[data-lista][open]')) if (!list.contains(at)) list.open = false
})
