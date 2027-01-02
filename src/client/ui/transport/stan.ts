import {computed, type ComputedRef, onBeforeUnmount, onMounted, shallowRef, type ShallowRef, watch} from 'vue'
import type {Goods} from '../../../shared/catalog/types.ts'
import type {Point} from '../../../shared/geo.ts'
import type {Msg} from '../../../shared/i18n/tlumacz.ts'
import type {Action, ActionResult} from '../../../shared/protocol.ts'
import type {BramkaTransportu, MiejsceTransportu, Przeplyw, StanTransportu, TrasaTragarzy} from '../../../shared/transport.ts'
import type {Draft} from '../../render/overlay.ts'
import {act, actions, rzut} from '../../state.ts'
import {nazwaKonca, polaMiejsca, stany} from '../../transport.ts'
import {odswiezSurowce} from '../surowce.ts'

const CO_ILE = 2000

export interface Transport {
  stan: ShallowRef<StanTransportu | null>
  czeka: ShallowRef<boolean>
  /** Wysyła czynność i od razu pokazuje, co z niej wynikło; null, gdy serwer odmówił */
  zrob: (action: Action) => Promise<Extract<ActionResult, {ok: true}> | null>
}

/** Pyta o transport jednego miejsca, dopóki panel jest otwarty. Wołać w `setup`. */
export function sledzTransport(id: () => number): Transport {
  const stan = shallowRef<StanTransportu | null>(null)
  const czeka = shallowRef(false)
  /** Odpowiedź na starsze pytanie nie może cofnąć tego, co panel już wie */
  let numer = 0

  function przyszlo(nowy: StanTransportu | null): void {
    stan.value = nowy
    if (nowy) stany.set(nowy.id, nowy)
    else stany.delete(id())
  }
  async function odswiez(): Promise<void> {
    const [moj, kogo] = [++numer, id()]
    // Cicho: cudze miejsce bez zgody po prostu nie ma tej części panelu
    const wynik = await actions.act({t: 'transport', id: kogo})
    if (moj === numer && kogo === id()) przyszlo((wynik.ok && wynik.transport) || null)
  }

  async function zrob(action: Action): Promise<Extract<ActionResult, {ok: true}> | null> {
    if (czeka.value) return null
    czeka.value = true
    const wynik = await act(action)
    if (wynik) {
      if (wynik.transport?.id === id()) {
        numer++
        przyszlo(wynik.transport)
      } else await odswiez()
      // Kłopoty zakładu w tym samym panelu zależą od tego, czy ktoś już nosi
      void odswiezSurowce()
    }
    czeka.value = false
    return wynik
  }

  let zegar = 0
  onMounted(() => {
    void odswiez()
    zegar = window.setInterval(() => void odswiez(), CO_ILE)
  })
  onBeforeUnmount(() => clearInterval(zegar))
  watch(id, () => {
    stan.value = null
    void odswiez()
  })
  return {stan, czeka, zrob}
}

// --- Na mapie ---

const KOLOR = '#3fc6ff'
const srodek = (pola: readonly Point[]): Point => ({
  x: pola.reduce((sum, p) => sum + p.x, 0) / pola.length + 0.5,
  y: pola.reduce((sum, p) => sum + p.y, 0) / pola.length + 0.5
})

/** Podświetla miejsce na mapie: cztery takie same cegielnie obok siebie rozróżnia dopiero ramka na ziemi */
export function podswietlanie(): {wskaz: (m: MiejsceTransportu | null) => void; pokaz: (m: MiejsceTransportu) => void} {
  let moj: Draft | null = null
  function wskaz(m: MiejsceTransportu | null): void {
    if (!m) {
      if (rzut.value === moj) rzut.value = null
      moj = null
      return
    }
    const pola = polaMiejsca(m.id)
    const at = pola.length ? pola : [{x: m.x, y: m.y}]
    const {x, y} = srodek(at)
    rzut.value = moj = {tiles: {at, color: KOLOR}, tags: [{x: x - 0.5, y: y - 0.5, text: nazwaKonca(m)}]}
  }
  function pokaz(m: MiejsceTransportu): void {
    wskaz(m)
    const {x, y} = srodek(polaMiejsca(m.id).length ? polaMiejsca(m.id) : [m])
    actions.lookAt(x, y)
  }
  onBeforeUnmount(() => wskaz(null))
  return {wskaz, pokaz}
}

// --- Jedna lista na tragarzy i taśmy ---

/** Jeden strumień towaru: trasa tragarzy albo jeden pas bramki */
export interface Strumien {
  klucz: string
  co: 'tragarz' | 'tasma'
  kierunek: 'stad' | 'tu'
  drugie: MiejsceTransportu[]
  ustaw: Przeplyw
  /** Sztuk w ostatniej minucie */
  ruch: [Goods, number][]
  razem: number
  koszt: number
  stoi?: {powod: Msg; zle?: true}
  owner: number
  ownerName: string
  trasa?: TrasaTragarzy
  bramka?: BramkaTransportu
}

export const kluczBramki = (b: Point & {dir: number}): string => `b${b.x},${b.y},${b.dir}`
const ruchOf = (ruch: Partial<Record<Goods, number>>): [Goods, number][] =>
  (Object.entries(ruch) as [Goods, number][]).filter(([, n]) => n > 0).sort((a, b) => b[1] - a[1])
const suma = (ruch: readonly [Goods, number][]): number => ruch.reduce((sum, [, n]) => sum + n, 0)

function pasy(b: BramkaTransportu): Strumien[] {
  const {bramka, owner, ownerName, stoi} = b
  const klucz = kluczBramki({x: b.x, y: b.y, dir: bramka.dir})
  const pas = (kierunek: 'stad' | 'tu', ustaw: Przeplyw, drugie: MiejsceTransportu[], ile: Partial<Record<Goods, number>>): Strumien => {
    const ruch = ruchOf(ile)
    return {
      klucz: `${klucz}${kierunek}`,
      co: 'tasma',
      kierunek,
      drugie,
      ustaw,
      ruch,
      razem: suma(ruch),
      koszt: 0,
      owner,
      ownerName,
      bramka: b
    }
  }
  const out = [
    ...(bramka.wy ? [pas('stad', bramka.wy, b.dokad, b.wyszlo)] : []),
    ...(bramka.we ? [pas('tu', bramka.we, b.skad, b.weszlo)] : [])
  ]
  if (stoi && out[0]) out[0].stoi = stoi
  return out
}

export const strumienie = (stan: ShallowRef<StanTransportu | null>): ComputedRef<Record<'tu' | 'stad', Strumien[]>> =>
  computed(() => {
    const {trasy = [], bramki = []} = stan.value ?? {}
    const lista = [
      ...trasy.map((t): Strumien => {
        const ruch = ruchOf(t.ruch)
        const {towary, zostaw, kierunek, koszt, stoi, owner, ownerName} = t
        return {
          klucz: `t${t.id}`,
          co: 'tragarz',
          kierunek,
          drugie: [t.drugi],
          ustaw: {...(towary && {towary}), ...(zostaw !== undefined && {zostaw})},
          ruch,
          razem: suma(ruch),
          koszt,
          ...(stoi && {stoi}),
          owner,
          ownerName,
          trasa: t
        }
      }),
      ...bramki.flatMap(pasy)
    ]
    return {tu: lista.filter(s => s.kierunek === 'tu'), stad: lista.filter(s => s.kierunek === 'stad')}
  })
