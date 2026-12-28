import '../style/wiki.css'
import {search} from '../wiki/szukanie.ts'
import {load, put, row, texts} from './szukaj.ts'

// --- /wiki?q=…: wyniki zamiast spisu poradników ---

const place = document.querySelector<HTMLElement>('[data-wyniki]')
const query = new URLSearchParams(location.search).get('q')?.trim()

async function results(place: HTMLElement, query: string): Promise<void> {
  document.querySelector<HTMLInputElement>('[data-szukaj] input')!.value = query
  const title = document.createElement('h2')
  const note = document.createElement('p')
  place.append(title, note)
  place.hidden = false
  title.textContent = put(texts.results, {q: query})
  try {
    const found = search(await load(), query)
    note.textContent = found.length ? put(texts.count, {n: found.length}) : put(texts.none, {q: query})
    // Gdy nic nie pasuje, spis poradników zostaje, żeby było od czego zacząć
    document.querySelector<HTMLElement>('[data-poradniki]')!.hidden = found.length > 0
    const list = document.createElement('ul')
    for (const entry of found) {
      const item = document.createElement('li')
      item.append(row(entry))
      list.append(item)
    }
    place.append(list)
  } catch {
    note.textContent = texts.broken
  }
}
if (place && query) void results(place, query)

// --- Spis treści poradnika pokazuje, gdzie się teraz czyta ---

const links = new Map([...document.querySelectorAll<HTMLAnchorElement>('[data-spis] a')].map(a => [decodeURIComponent(a.hash.slice(1)), a]))
if (links.size) {
  const heads = [...links.keys()].map(id => document.getElementById(id)!)
  const mark = (): void => {
    const now = heads.findLast(h => h.getBoundingClientRect().top < innerHeight * 0.35) ?? heads[0]!
    for (const [id, a] of links) a.classList.toggle('teraz', id === now.id)
  }
  const watch = new IntersectionObserver(mark, {rootMargin: '0px 0px -65% 0px'})
  for (const h of heads) watch.observe(h)
}
