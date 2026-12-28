import '../style/baza.css'

// Sortowanie, grupy i szukanie w dziale. Karty są już w HTML, więc skrypt tylko je przestawia i chowa.
const form = document.querySelector<HTMLFormElement>('[data-filtry]')
const list = document.querySelector<HTMLElement>('[data-karty]')

if (form && list) {
  const empty = document.querySelector<HTMLElement>('[data-pusto]')!
  const cards = [...list.children] as HTMLElement[]
  const plain = (text: string): string =>
    text
      .toLowerCase()
      .replaceAll('ł', 'l')
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
  const words = new Map(cards.map(c => [c, plain(c.dataset.szukaj ?? '')]))
  const title = (c: HTMLElement): string => c.querySelector('h2')!.textContent
  /** Rzecz bez tej liczby zawsze na końcu, w obie strony */
  const value = (c: HTMLElement, by: string): number => Number(c.getAttribute(`data-${by}`) ?? NaN)

  let sorted = ''
  const update = (): void => {
    const data = new FormData(form)
    const [group, order, text] = ['grupa', 'kolejnosc', 'szukaj'].map(name => String(data.get(name) ?? '')) as [string, string, string]
    const wanted = plain(text).split(/\s+/)
    let shown = 0
    for (const c of cards) {
      c.hidden = (group !== '' && c.dataset.grupa !== group) || !wanted.every(w => words.get(c)!.includes(w))
      if (!c.hidden) shown++
    }
    empty.hidden = shown > 0
    if (order === sorted) return
    sorted = order
    const [by = '', way = '1'] = order.split(':')
    const row = by ? [...cards] : cards
    if (by === 'nazwa') row.sort((a, b) => title(a).localeCompare(title(b), document.documentElement.lang))
    else if (by)
      row.sort((a, b) => {
        const [x, y] = [value(a, by), value(b, by)]
        return Number.isNaN(x) || Number.isNaN(y) ? Number(Number.isNaN(x)) - Number(Number.isNaN(y)) : (x - y) * Number(way)
      })
    list.append(...row)
  }
  form.addEventListener('input', update)
  form.addEventListener('submit', e => e.preventDefault())
  // Po powrocie strzałką przeglądarka pamięta, co było wybrane
  window.addEventListener('pageshow', update)
}
