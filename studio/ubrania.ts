// Arkusz ubrań. Parametry adresu:
//   co=znaki                     znaki marek
//   kolumny=10&od=0&ile=60       co i ile naraz
import {BRAND_LIST, znakMarki} from '../src/shared/catalog/marki.ts'

const query = new URLSearchParams(location.search)
const number = (name: string, fallback: number): number => (query.has(name) ? Number(query.get(name)) : fallback)
const arkusz = document.querySelector<HTMLElement>('#a')!
arkusz.style.gridTemplateColumns = `repeat(${number('kolumny', 14)}, 1fr)`

function znaki(): void {
  for (const b of BRAND_LIST.slice(number('od', 0), number('od', 0) + number('ile', 200))) {
    const f = document.createElement('figure')
    const kawalki = znakMarki(b.znak)
      .map(k => `<polygon points="${k.p.map(([x, y]) => `${x},${-y}`).join(' ')}" fill="${b.kolory[k.kolor]}"/>`)
      .join('')
    f.innerHTML = `<svg viewBox="-11 -11 22 22" style="background:#c9d6dc">${kawalki}</svg>${b.name}`
    arkusz.append(f)
  }
}

znaki()
Object.assign(window, {gotowe: true})
