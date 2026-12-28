// Arkusz ubrań. Parametry adresu:
//   co=znaki                     znaki marek
//   co=rzeczy&slot=stopy         same ubrania na niewidzialnym manekinie; krój: &kroj=kapcie, nadruk: &print=moro
//   cialo=, bok=1
//   kolumny=10&od=0&ile=60       co i ile naraz
import {loneGarment} from '../src/client/render/chars/ubrania.ts'
import {zdjecie} from '../src/client/ui/model.ts'
import {BRAND_LIST, znakMarki} from '../src/shared/catalog/marki.ts'
import {GARMENT_LIST} from '../src/shared/catalog/ubrania.ts'
import {type BodyId, DEFAULT_HUMAN} from '../src/shared/ludzie.ts'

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

async function rzeczy(): Promise<void> {
  const [slot, kroj, print] = ['slot', 'kroj', 'print'].map(k => query.get(k))
  const list = GARMENT_LIST.filter(
    g => (!slot || g.slot === slot) && (!kroj || kroj.split(',').includes(g.cut)) && (!print || g.print?.includes(print))
  )
  const look = {...DEFAULT_HUMAN, body: (query.get('cialo') ?? 'zwykla') as BodyId}
  for (const g of list.slice(number('od', 0), number('od', 0) + number('ile', 60))) {
    const f = document.createElement('figure')
    const obraz = await zdjecie({
      klucz: g.id,
      ksztalt: () => loneGarment(look, g),
      widok: query.has('bok') ? 'bok' : 'skos',
      w: 220,
      h: 220
    })
    if (obraz) f.append(obraz)
    f.append(g.id.slice(2))
    arkusz.append(f)
  }
}

await (query.get('co') === 'rzeczy' ? rzeczy() : znaki())
Object.assign(window, {gotowe: true})
