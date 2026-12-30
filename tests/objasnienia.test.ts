import {describe, expect, it} from 'vitest'
import {TOOL_LEVEL} from '../src/shared/balance.ts'
import {TRACK_ERRORS} from '../src/shared/rail.ts'
import {WEZLY} from '../src/shared/wezly.ts'
import {MAKIETKI} from '../src/client/ui/makietki.ts'
import {NARZEDZIA} from '../src/client/ui/narzedzia.ts'
import {OBJASNIENIA} from '../src/client/ui/objasnienia.ts'

describe('Jak to działa?', () => {
  it('jeden obrazek i najwyżej dwa krótkie zdania', () => {
    for (const o of OBJASNIENIA) {
      expect(o.tytul.length, o.tytul).toBeLessThanOrEqual(40)
      expect(o.opis.length, o.opis).toBeLessThanOrEqual(170)
      expect(o.opis.match(/[.!?](?= |$)/g)!.length, o.opis).toBeLessThanOrEqual(2)
      expect(o.tytul, 'tytuł bez kropki').not.toMatch(/\.$/)
    }
  })

  it('numery i miejsca się nie powtarzają, a miejsca istnieją', () => {
    for (const lista of [OBJASNIENIA.map(o => o.id), OBJASNIENIA.flatMap(o => o.gdzie)])
      expect(lista.filter((x, i) => lista.indexOf(x) !== i)).toEqual([])
    const narzedzia = [
      ...NARZEDZIA.map(n => n.id),
      ...WEZLY.map(w => w.grupa),
      'zajezdnia',
      'petla',
      'siec',
      'zloze',
      'materialy',
      'wiadukt',
      'dwa-tory'
    ]
    for (const gdzie of OBJASNIENIA.flatMap(o => o.gdzie))
      if (gdzie.startsWith('narzedzie:') && !gdzie.startsWith('narzedzie:budynek:')) expect(narzedzia).toContain(gdzie.slice(10))
  })

  it('każda makietka składa się w każdej chwili pętli i stoi w tym samym kadrze', () => {
    for (const [nazwa, makietka] of Object.entries(MAKIETKI)) {
      const wysokosci = [0, 0.2, 0.45, 0.7, 0.95].map(t => {
        const g = makietka(t).build()
        g.computeBoundingBox()
        return g.boundingBox!.max.y
      })
      // Kadr liczy się z bryły, więc coś wystającego ponad nią na chwilę szarpałoby całym obrazkiem
      expect(Math.max(...wysokosci) - Math.min(...wysokosci), nazwa).toBeLessThan(0.35)
    }
  })

  it('odmowa tunelu podaje prawdziwy poziom', () => {
    expect(TRACK_ERRORS['brak-tuneli']).toContain(`od poziomu ${TOOL_LEVEL.tunel},`)
  })
})
