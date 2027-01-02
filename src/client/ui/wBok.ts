import {onBeforeUnmount, reactive, type Ref, watch} from 'vue'

/**
 * Pasek przewijany w bok, z którego widać tylko kawałek: kółko myszy, przeciąganie i strzałki na brzegach. Palcem przewija sama
 * przeglądarka, a klawiatura i pad chodzą po elementach (`input/menu.ts`) i pasek jedzie za nimi.
 */

/** Tyle ręka może drgnąć przy zwykłym kliknięciu */
const DRGNIECIE = 6
/** Kółko myszy skacze po sto pikseli i wtedy pasek dojeżdża płynnie, a gładzik przesuwa go sam, po trochu */
const SKOK = 40
const LUZ = 2

/** O ile przesunąć pasek kółkiem; 0, gdy w tę stronę już nic nie ma, więc niech przewija się panel */
export function zKolka(e: Pick<WheelEvent, 'deltaX' | 'deltaY' | 'deltaMode' | 'ctrlKey'>, lewo: number, najdalej: number): number {
  if (e.ctrlKey) return 0
  const os = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY
  const ile = e.deltaMode === 1 ? os * 32 : e.deltaMode === 2 ? os * 300 : os
  if (ile > 0 ? lewo >= najdalej - LUZ : lewo <= LUZ) return 0
  return Math.max(0, Math.min(najdalej, lewo + ile)) - lewo
}

export function przewijanyWBok(pasek: Ref<HTMLElement | undefined>) {
  /** Czy po tej stronie jest coś, czego nie widać */
  const jest = reactive({lewo: false, prawo: false, trzyma: false})
  let cel: number | null = null
  let petla = 0
  let chwyt: {x: number; lewo: number; id: number; jedzie: boolean} | null = null
  let koniec: AbortController | null = null

  const najdalej = (el: HTMLElement): number => el.scrollWidth - el.clientWidth
  function zmierz(): void {
    const el = pasek.value
    if (!el) return
    jest.lewo = el.scrollLeft > LUZ
    jest.prawo = el.scrollLeft < najdalej(el) - LUZ
  }
  function jedz(): void {
    const el = pasek.value
    if (!el || cel === null) return
    const zostalo = cel - el.scrollLeft
    const przed = el.scrollLeft
    el.scrollLeft = Math.abs(zostalo) < 1.5 ? cel : przed + zostalo * 0.28
    // Przeglądarka zaokrągla przesunięcie, więc przy brzegu mogłoby już nigdy nie dojechać
    if (Math.abs(zostalo) < 1.5 || el.scrollLeft === przed) cel = null
    else petla = requestAnimationFrame(jedz)
  }
  function doCelu(ile: number): void {
    const el = pasek.value
    if (!el) return
    const nowy = Math.max(0, Math.min(najdalej(el), (cel ?? el.scrollLeft) + ile))
    cancelAnimationFrame(petla)
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) {
      cel = null
      el.scrollLeft = nowy
      return
    }
    cel = nowy
    petla = requestAnimationFrame(jedz)
  }

  function kolko(e: WheelEvent): void {
    const el = pasek.value!
    const ile = zKolka(e, cel ?? el.scrollLeft, najdalej(el))
    if (!ile) return
    e.preventDefault()
    if (Math.abs(ile) >= SKOK) return doCelu(ile)
    cel = null
    el.scrollLeft += ile
  }
  function dol(e: PointerEvent): void {
    const el = pasek.value!
    if (e.pointerType !== 'mouse' || e.button || najdalej(el) <= LUZ) return
    cel = null
    chwyt = {x: e.clientX, lewo: el.scrollLeft, id: e.pointerId, jedzie: false}
  }
  function ruch(e: PointerEvent): void {
    if (!chwyt) return
    if (!(e.buttons & 1)) return gora()
    const ile = e.clientX - chwyt.x
    if (!chwyt.jedzie) {
      if (Math.abs(ile) < DRGNIECIE) return
      chwyt.jedzie = jest.trzyma = true
      pasek.value!.setPointerCapture(chwyt.id)
    }
    pasek.value!.scrollLeft = chwyt.lewo - ile
  }
  function gora(): void {
    const ciagnal = chwyt?.jedzie
    chwyt = null
    jest.trzyma = false
    if (!ciagnal) return
    // Po przeciągnięciu przeglądarka dokłada kliknięcie, a nikt nie chciał niczego wybrać
    const nic = (e: Event): void => e.stopPropagation()
    window.addEventListener('click', nic, {capture: true, once: true})
    setTimeout(() => window.removeEventListener('click', nic, {capture: true}), 50)
  }

  watch(
    pasek,
    el => {
      koniec?.abort()
      if (!el) return
      koniec = new AbortController()
      const {signal} = koniec
      el.addEventListener('scroll', zmierz, {signal, passive: true})
      el.addEventListener('wheel', kolko, {signal, passive: false})
      el.addEventListener('pointerdown', dol, {signal})
      el.addEventListener('pointermove', ruch, {signal})
      for (const kiedy of ['pointerup', 'pointercancel'] as const) el.addEventListener(kiedy, gora, {signal})
      // Obrazek wagonu zaciąga się za kursorem jak plik i przerywa przeciąganie
      el.addEventListener('dragstart', e => e.preventDefault(), {signal})
      const miara = new ResizeObserver(zmierz)
      miara.observe(el)
      const sklad = new MutationObserver(zmierz)
      sklad.observe(el, {childList: true, subtree: true})
      signal.addEventListener('abort', () => (miara.disconnect(), sklad.disconnect()))
      zmierz()
    },
    {flush: 'post', immediate: true}
  )
  onBeforeUnmount(() => {
    koniec?.abort()
    cancelAnimationFrame(petla)
  })

  return {
    jest,
    /** O jedną szerokość paska, ale tak, żeby ostatni widoczny element został w kadrze */
    dalej: (znak: 1 | -1): void => doCelu(znak * (pasek.value?.clientWidth ?? 0) * 0.72),
    /** Wybrany element ma być widać w całości */
    pokaz(el: Element | null | undefined): void {
      const okno = pasek.value?.getBoundingClientRect()
      const r = el?.getBoundingClientRect()
      if (!okno || !r) return
      const brzeg = Math.min(56, Math.max(0, (okno.width - r.width) / 2))
      const ile = r.left < okno.left + brzeg ? r.left - okno.left - brzeg : r.right > okno.right - brzeg ? r.right - okno.right + brzeg : 0
      if (ile) doCelu(ile)
    }
  }
}
