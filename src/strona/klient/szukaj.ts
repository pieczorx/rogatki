import '../style/szukaj.css'
import type {SearchTexts} from '../tresc/wiki.ts'
import {type Entry, type Index, prepare, search} from '../wiki/szukanie.ts'
import {zglos} from './analityka.ts'

/** Ożywia pole z `Szukaj.vue`: podpowiedzi w trakcie pisania, strzałki, Enter i Escape */

const form = document.querySelector<HTMLFormElement>('[data-szukaj]')

export const texts = JSON.parse(form?.dataset.napisy ?? '{}') as SearchTexts

export const put = (text: string, values: Record<string, string | number>): string =>
  text.replace(/\{(\w+)\}/g, (_, key: string) => String(values[key] ?? ''))

let index: Promise<Index> | null = null
/** Spis waży więcej niż reszta skryptu, więc ładuje się dopiero, gdy ktoś chce szukać */
export const load = (): Promise<Index> =>
  (index ??= fetch(form!.dataset.szukaj!)
    .then(r => (r.ok ? (r.json() as Promise<Entry[]>) : Promise.reject(new Error(String(r.status)))))
    .then(prepare)
    .catch((error: unknown) => {
      index = null
      throw error
    }))

const el = <K extends keyof HTMLElementTagNameMap>(name: K, className: string, text = ''): HTMLElementTagNameMap[K] => {
  const node = document.createElement(name)
  node.className = className
  node.textContent = text
  return node
}

/** Wiersz z wynikiem: ten sam w podpowiedziach i na stronie z wynikami */
export function row(entry: Entry): HTMLAnchorElement {
  const link = el('a', 'wynik')
  link.href = entry.url
  if (entry.image) {
    const image = el('img', '')
    image.src = entry.image
    image.alt = ''
    image.width = 64
    image.height = 48
    link.append(image)
  } else link.append(el('i', ''))
  const body = el('span', 'co')
  body.append(el('b', '', entry.title))
  if (entry.section) body.append(' ', el('small', '', entry.section))
  body.append(el('span', '', entry.text))
  link.append(body)
  return link
}

const SHOWN = 7

/** Fraza idzie do statystyk dopiero, gdy ktoś przestał pisać; `ile` to liczba wyników, więc widać, czego w wiki brakuje */
let cisza = 0
function zanotuj(query: string, ile: number): void {
  clearTimeout(cisza)
  if (query.length > 1) cisza = window.setTimeout(() => zglos('szukanie', {co: query.toLowerCase(), ile}), 1500)
}

function bring(form: HTMLFormElement): void {
  const input = form.querySelector('input')!
  const list = form.querySelector<HTMLElement>('[role=listbox]')!
  const status = form.querySelector<HTMLElement>('[role=status]')!
  let at = -1

  input.setAttribute('role', 'combobox')
  input.setAttribute('aria-autocomplete', 'list')
  input.setAttribute('aria-controls', list.id)
  input.setAttribute('aria-expanded', 'false')

  const options = (): HTMLElement[] => [...list.querySelectorAll<HTMLElement>('[role=option]')]
  const show = (open: boolean): void => {
    list.hidden = !open
    input.setAttribute('aria-expanded', String(open))
    if (!open) mark(-1)
  }
  function mark(i: number): void {
    at = i
    input.removeAttribute('aria-activedescendant')
    for (const [n, option] of options().entries()) {
      option.setAttribute('aria-selected', String(n === i))
      if (n !== i) continue
      input.setAttribute('aria-activedescendant', option.id)
      option.scrollIntoView({block: 'nearest'})
    }
  }

  async function look(): Promise<void> {
    const query = input.value.trim()
    if (!query) {
      show(false)
      status.textContent = ''
      return
    }
    let found: Entry[]
    try {
      found = search(await load(), query)
    } catch {
      status.textContent = texts.broken
      return
    }
    // Zanim spis się wczytał, ktoś mógł dopisać kolejne litery
    if (query !== input.value.trim()) return
    status.textContent = found.length ? put(texts.count, {n: found.length}) : put(texts.none, {q: query})
    zanotuj(query, found.length)
    list.replaceChildren(
      ...(found.length
        ? found.slice(0, SHOWN).map((entry, i) => {
            const option = row(entry)
            option.id = `szukaj-${i}`
            option.tabIndex = -1
            option.setAttribute('role', 'option')
            option.setAttribute('aria-selected', 'false')
            return option
          })
        : [el('p', 'pusto', put(texts.none, {q: query}))])
    )
    if (found.length > SHOWN) {
      const more = el('a', 'wszystkie', `${texts.all} (${found.length})`)
      more.href = `${form.getAttribute('action')}?q=${encodeURIComponent(query)}`
      more.id = 'szukaj-wszystkie'
      more.tabIndex = -1
      more.setAttribute('role', 'option')
      more.setAttribute('aria-selected', 'false')
      list.append(more)
    }
    show(true)
    mark(-1)
  }

  const warm = (): void => void load().catch(() => undefined)
  input.addEventListener('focus', warm)
  input.addEventListener('input', () => void look())
  input.addEventListener('click', () => list.hidden && void look())
  input.addEventListener('keydown', e => {
    const all = options()
    if (e.key === 'Escape') {
      if (list.hidden) input.value = ''
      show(false)
      e.preventDefault()
    } else if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault()
      if (list.hidden) return void look()
      if (!all.length) return
      // Pod ostatnim i nad pierwszym jest samo pole, więc strzałkami da się do niego wrócić
      const next = at + (e.key === 'ArrowDown' ? 1 : -1)
      mark(next >= all.length ? -1 : next < -1 ? all.length - 1 : next)
    } else if (e.key === 'Enter' && at >= 0) {
      e.preventDefault()
      all[at]?.click()
    }
  })
  document.addEventListener('pointerdown', e => {
    if (!form.contains(e.target as Node)) show(false)
  })
  form.addEventListener('focusout', e => {
    if (e.relatedTarget && !form.contains(e.relatedTarget as Node)) show(false)
  })
  document.addEventListener('keydown', e => {
    if (e.key !== '/' || e.ctrlKey || e.metaKey || e.altKey) return
    if (e.target instanceof HTMLElement && e.target.closest('input, textarea, select, [contenteditable]')) return
    e.preventDefault()
    input.focus()
    input.select()
  })
}

if (form) bring(form)
