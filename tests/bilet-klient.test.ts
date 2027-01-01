import {readdirSync, readFileSync, statSync} from 'node:fs'
import {join} from 'node:path'
import {afterEach, describe, expect, it} from 'vitest'
import {bezBiletu, mojBilet, mowiOBilecie, saBilety, zamiastCeny, zBiletem} from '../src/client/bilet.ts'
import {ui} from '../src/client/state.ts'
import {uslugi} from '../src/client/uslugi.ts'
import {naBilet, type Polka, Z_BILETEM} from '../src/shared/bilet.ts'
import type {MojBilet} from '../src/shared/moj-bilet.ts'
import type {Me} from '../src/shared/protocol.ts'

const SRC = join(import.meta.dirname, '../src/client')
const pliki = (path: string): string[] => (statSync(path).isDirectory() ? readdirSync(path).flatMap(f => pliki(join(path, f))) : [path])

const gracz = (level: number, bilet: MojBilet | null = null): void => void (ui.me = {level, bilet} as Me)
const WAZNY: MojBilet = {until: Date.now() + 1e9, abonament: null}
const rzeczy = (Object.keys(Z_BILETEM) as Polka[]).flatMap(polka => [...Z_BILETEM[polka]].map(id => [polka, id] as const))

afterEach(() => {
  uslugi.bilet = false
  ui.me = null
})

describe('bilet po stronie gracza', () => {
  it('serwer bez kasy albo bez logowania niczego nie zamyka i o niczym nie mówi', () => {
    gracz(30, WAZNY)
    expect([saBilety(), mojBilet(), mowiOBilecie()]).toEqual([false, null, false])
    gracz(30)
    const zamkniete = rzeczy.filter(([polka, id]) => zBiletem(polka, id) || bezBiletu(polka, id) || zamiastCeny(polka, id))
    expect(zamkniete).toEqual([])
  })

  it('z kasą rzeczy z listy czekają na bilet, a z biletem zostaje sam znaczek', () => {
    uslugi.bilet = true
    gracz(30)
    for (const [polka, id] of rzeczy) expect([zBiletem(polka, id), bezBiletu(polka, id)], id).toEqual([true, true])
    gracz(30, WAZNY)
    for (const [polka, id] of rzeczy) expect([zBiletem(polka, id), bezBiletu(polka, id)], id).toEqual([true, false])
    expect(bezBiletu('budynek', 'dom')).toBe(false)
  })

  it('na niskim poziomie jest tylko znaczek, bez zachęt', () => {
    uslugi.bilet = true
    const [polka, id] = rzeczy[0]!
    gracz(14)
    expect([mowiOBilecie(), zamiastCeny(polka, id), zBiletem(polka, id)]).toEqual([false, false, true])
    gracz(15)
    expect([mowiOBilecie(), zamiastCeny(polka, id)]).toEqual([true, true])
  })

  it('o to, czy coś jest na bilet, pyta tylko jeden plik, więc panel nie ominie wyłącznika', () => {
    const pyta = pliki(SRC)
      .filter(f => /\b(?:naBilet|Z_BILETEM)\b[^;]*?from '[./]*\/shared\/bilet\.ts'/s.test(readFileSync(f, 'utf8')))
      .map(f => f.slice(SRC.length + 1).replaceAll('\\', '/'))
    // Panel biletu sam nic nie zamyka, a bez biletów na serwerze pokazuje tylko jedno zdanie
    expect(pyta.toSorted()).toEqual(['bilet.ts', 'ui/panele/BiletMiesieczny.vue'])
    expect(naBilet('budynek', 'dom')).toBe(false)
  })
})
