/**
 * Chodzenie po menu padem i strzałkami. Działa na zwykłym HTML:
 * - `data-nawigacja` na kontenerze (liczy się najwyższy widoczny, okna dialogowe przed resztą),
 * - `data-start` na elemencie, który ma dostać fokus jako pierwszy,
 * - `data-zakladki` na pasku zakładek przełączanym L1/R1.
 *
 * Kontener, który sam wie, co zrobić z padem (wiki ma w środku osobny dokument), zatrzymuje zdarzenie `pad`.
 */
import type {Przycisk} from './dualsense.ts'
import type {Kierunek} from './logika.ts'
import type {PadManager} from './pad.ts'

export interface Prostokat {
  left: number
  top: number
  right: number
  bottom: number
}

/**
 * Kara za zejście z linii ruchu. W bok zostajemy w rzędzie, choćby następny element był daleko.
 * W pionie jest łagodniejsza, żeby nie przeskakiwać bliższego rzędu tylko dlatego, że jest przesunięty.
 */
const KARA_POZIOMO = {stala: 1000, zaPunkt: 3}
const KARA_PIONOWO = {stala: 20, zaPunkt: 1}

/** Indeks najlepszego celu w danym kierunku albo -1 */
export function najblizszy(skad: Prostokat, cele: readonly Prostokat[], kierunek: Kierunek): number {
  const poziomo = kierunek === 'lewo' || kierunek === 'prawo'
  const znak = kierunek === 'prawo' || kierunek === 'dol' ? 1 : -1
  /** [bliższa, dalsza krawędź] wzdłuż ruchu, a potem [początek, koniec] w poprzek */
  const osie = (p: Prostokat): readonly [number, number, number, number] => {
    const [a, b, c, d] = poziomo ? [p.left, p.right, p.top, p.bottom] : [p.top, p.bottom, p.left, p.right]
    return znak > 0 ? [a, b, c, d] : [-b, -a, c, d]
  }
  const [od, doKonca, s0, s1] = osie(skad)
  const kara = poziomo ? KARA_POZIOMO : KARA_PIONOWO
  let najlepszy = -1
  let wynik = Infinity
  cele.forEach((cel, i) => {
    const [c0, c1, p0, p1] = osie(cel)
    // Cel musi naprawdę leżeć dalej, a nie tylko wystawać: jego środek i obie krawędzie są za naszymi
    if (!(c0 + c1 > od + doKonca + 1 && c0 >= od && c1 >= doKonca)) return
    const wzdluz = Math.max(0, c0 - doKonca)
    const przerwa = Math.max(0, p0 - s1, s0 - p1)
    const srodki = Math.abs(p0 + p1 - s0 - s1) / 2
    const ocena = wzdluz + (przerwa > 0 ? kara.stala + kara.zaPunkt * przerwa : 0) + 0.2 * srodki
    if (ocena >= wynik) return
    wynik = ocena
    najlepszy = i
  })
  return najlepszy
}

/** Następna wartość suwaka. Przytrzymanie przechodzi cały zakres w mniej więcej 20 krokach. */
export function krokSuwaka(wartosc: number, min: number, max: number, krok: number, znak: number, repeat: boolean): number {
  const k = krok > 0 ? krok : (max - min) / 100
  const ile = repeat ? Math.max(1, Math.round((max - min) / k / 20)) : 1
  const nowa = Math.min(max, Math.max(min, wartosc + znak * k * ile))
  // Zaokrąglenie od początku skali, bo 0.1 + 0.2 to nie 0.3
  return Number(Math.min(max, min + Math.round((nowa - min) / k) * k).toFixed(6))
}

const FOKUSOWALNE =
  'button, a[href], input:not([type="hidden"]), select, textarea, summary, [contenteditable="true"], [tabindex]:not([tabindex="-1"])'
const OKNO = 'dialog[open], [role="dialog"], [role="alertdialog"], [aria-modal="true"]'
const STRZALKI: Readonly<Record<string, Kierunek>> = {ArrowUp: 'gora', ArrowDown: 'dol', ArrowLeft: 'lewo', ArrowRight: 'prawo'}
export const KIERUNKOWE: Partial<Record<Przycisk, Kierunek>> = {gora: 'gora', dol: 'dol', lewo: 'lewo', prawo: 'prawo'}
const BEZ_PISANIA = new Set(['button', 'checkbox', 'color', 'file', 'image', 'radio', 'range', 'reset', 'submit'])

const widoczny = (el: Element): boolean =>
  !el.closest('[inert]') && (el.checkVisibility?.({visibilityProperty: true}) ?? el.getClientRects().length > 0)

const poleTekstowe = (el: Element): boolean =>
  el instanceof HTMLTextAreaElement ||
  (el instanceof HTMLInputElement && !BEZ_PISANIA.has(el.type)) ||
  (el instanceof HTMLElement && el.isContentEditable)

const zglosZmiane = (el: HTMLElement): void => {
  el.dispatchEvent(new Event('input', {bubbles: true}))
  el.dispatchEvent(new Event('change', {bubbles: true}))
}

/** Przycisk pada, zanim menu coś z nim zrobi; `preventDefault()` znaczy „zajmę się tym” */
export interface ZPada {
  przycisk: Przycisk
  repeat: boolean
}

export interface OpcjeNawigacji {
  /** Kółko na padzie */
  cofnij?: () => void
}

export class Nawigacja {
  readonly #pad: PadManager
  readonly #opcje: OpcjeNawigacji
  readonly #pamiec = new WeakMap<Element, {element: HTMLElement; numer: number}>()
  readonly #odwiedzone = new WeakSet<Element>()
  #koniec: AbortController | null = null
  #obserwator: MutationObserver | null = null
  #odlozone = false

  constructor(pad: PadManager, opcje: OpcjeNawigacji = {}) {
    this.#pad = pad
    this.#opcje = opcje
  }

  get wlaczona(): boolean {
    return this.#koniec !== null
  }

  /** false, gdy plansza przejmuje pada i strzałki */
  set wlaczona(tak: boolean) {
    if (tak === this.wlaczona) return
    if (!tak) {
      this.#koniec?.abort()
      this.#koniec = null
      this.#obserwator?.disconnect()
      return
    }
    this.#koniec = new AbortController()
    const {signal} = this.#koniec
    signal.addEventListener(
      'abort',
      this.#pad.on('przycisk', (przycisk, {repeat}) => this.#przycisk(przycisk, repeat))
    )
    window.addEventListener('keydown', e => this.#klawisz(e), {signal})
    document.addEventListener('focusin', e => this.#zapamietaj(e.target), {signal})
    this.#obserwator = new MutationObserver(this.#zmianaStrony)
    this.#obserwator.observe(document.body, {
      childList: true,
      subtree: true,
      attributes: true,
      attributeFilter: ['open', 'hidden', 'inert', 'disabled', 'data-nawigacja']
    })
    this.#zmianaStrony()
  }

  kontener(): HTMLElement | null {
    const lista = [...document.querySelectorAll<HTMLElement>('[data-nawigacja]')].filter(widoczny)
    return lista.findLast(el => el.closest(OKNO)) ?? lista.at(-1) ?? null
  }

  elementy(kontener: HTMLElement): HTMLElement[] {
    return [...kontener.querySelectorAll<HTMLElement>(FOKUSOWALNE)].filter(
      el => !el.matches(':disabled, [aria-disabled="true"], [tabindex="-1"]') && widoczny(el)
    )
  }

  /** Stawia fokus tam, gdzie był ostatnio w tym kontenerze, a za pierwszym razem na `data-start` */
  ustawPoczatek(kontener = this.kontener()): void {
    if (!kontener) return
    const elementy = this.elementy(kontener)
    const bylo = this.#pamiec.get(kontener)
    const cel =
      (bylo && elementy.includes(bylo.element) ? bylo.element : undefined) ??
      // Lista mogła się przerysować: bierzemy sąsiada z tego samego miejsca
      (bylo ? elementy[Math.min(bylo.numer, elementy.length - 1)] : undefined) ??
      elementy.find(el => el.closest('[data-start]')) ??
      elementy[0]
    if (cel) this.#fokus(cel, false)
  }

  #aktywny(kontener: HTMLElement): HTMLElement | null {
    const el = document.activeElement
    return el instanceof HTMLElement && el !== kontener && kontener.contains(el) ? el : null
  }

  #zapamietaj(cel: EventTarget | null): void {
    const kontener = this.kontener()
    if (!kontener || !(cel instanceof HTMLElement) || !kontener.contains(cel)) return
    // Okno samo stawia sobie fokus, ale na zwykłym ekranie to zawsze ruch gracza: po zamknięciu okna wraca tam, gdzie był
    if (!kontener.matches(OKNO)) this.#odwiedzone.add(kontener)
    this.#pamiec.set(kontener, {element: cel, numer: Math.max(0, this.elementy(kontener).indexOf(cel))})
  }

  /** Nowe okno albo zniknięcie wybranego przycisku. Myszy i palcowi nie zabieramy fokusu, bo to otwiera klawiaturę w telefonie. */
  readonly #zmianaStrony = (): void => {
    if (this.#odlozone) return
    this.#odlozone = true
    requestAnimationFrame(() => {
      this.#odlozone = false
      if (!this.wlaczona) return
      const kontener = this.kontener()
      const wejscie = this.#pad.ostatnieWejscie.wartosc
      if (!kontener || (wejscie !== 'pad' && wejscie !== 'klawiatura')) return
      const aktywny = this.#aktywny(kontener)
      const pierwszyRaz = !this.#odwiedzone.has(kontener)
      this.#odwiedzone.add(kontener)
      if (pierwszyRaz && kontener.querySelector('[data-start]') && !aktywny?.closest('[data-start]')) {
        // showModal() sam stawia fokus na pierwszym elemencie, a to nie jest jeszcze wybór gracza
        this.#pamiec.delete(kontener)
        this.ustawPoczatek(kontener)
      } else if (!aktywny) {
        this.ustawPoczatek(kontener)
      }
    })
  }

  #fokus(el: HTMLElement, repeat: boolean): void {
    el.focus({preventScroll: true, focusVisible: true})
    // Przy trzymanym kierunku płynne przewijanie nie nadąża za fokusem
    const plynnie = !repeat && !matchMedia('(prefers-reduced-motion: reduce)').matches
    el.scrollIntoView({block: 'nearest', inline: 'nearest', behavior: plynnie ? 'smooth' : 'instant'})
  }

  #przycisk(przycisk: Przycisk, repeat: boolean): void {
    const kontener = this.kontener()
    if (!kontener) return
    if (!kontener.dispatchEvent(new CustomEvent<ZPada>('pad', {detail: {przycisk, repeat}, cancelable: true}))) return
    const kierunek = KIERUNKOWE[przycisk]
    const aktywny = this.#aktywny(kontener)
    if (kierunek) {
      if (!aktywny) this.ustawPoczatek(kontener)
      else if (!this.#zmienWartosc(aktywny, kierunek, repeat, true)) this.#idz(kontener, aktywny, kierunek, repeat)
    } else if (przycisk === 'krzyzyk') {
      if (aktywny) this.#kliknij(aktywny)
      else this.ustawPoczatek(kontener)
    } else if (przycisk === 'kolko') {
      // Okno przeglądarki samo zamyka się na Esc, ale o kółku nic nie wie
      const okno = kontener.closest('dialog')
      if (okno) okno.close()
      else this.#opcje.cofnij?.()
    } else if (przycisk === 'l1' || przycisk === 'r1') {
      this.#zakladka(kontener, przycisk === 'r1' ? 1 : -1)
    }
  }

  #klawisz(e: KeyboardEvent): void {
    const kierunek = STRZALKI[e.key]
    if (!kierunek || e.defaultPrevented || e.ctrlKey || e.altKey || e.metaKey || e.shiftKey || e.isComposing) return
    const kontener = this.kontener()
    if (!kontener) return
    const aktywny = this.#aktywny(kontener)
    const poziomo = kierunek === 'lewo' || kierunek === 'prawo'
    if (aktywny && poleTekstowe(aktywny)) {
      // W polu tekstowym strzałki należą do kursora, a w liczbowym zmieniają też wartość
      const jednaLinia = aktywny instanceof HTMLInputElement && aktywny.type !== 'number'
      if (poziomo || !jednaLinia) return
    }
    e.preventDefault()
    if (!aktywny) this.ustawPoczatek(kontener)
    else if (!this.#zmienWartosc(aktywny, kierunek, e.repeat, false)) this.#idz(kontener, aktywny, kierunek, e.repeat)
  }

  #idz(kontener: HTMLElement, skad: HTMLElement, kierunek: Kierunek, repeat: boolean): void {
    const cele = this.elementy(kontener).filter(el => el !== skad && !el.contains(skad) && !skad.contains(el))
    const numer = najblizszy(
      skad.getBoundingClientRect(),
      cele.map(el => el.getBoundingClientRect()),
      kierunek
    )
    const cel = cele[numer]
    if (cel) this.#fokus(cel, repeat)
    else if (kierunek === 'gora' || kierunek === 'dol') this.#przewin(kontener, skad, kierunek === 'dol' ? 1 : -1)
  }

  /** Dalej nie ma już przycisków, ale może być tekst do przeczytania (zasady gry) */
  #przewin(kontener: HTMLElement, od: HTMLElement, znak: number): void {
    for (let el: HTMLElement | null = od; el; el = el.parentElement) {
      if (el.scrollHeight > el.clientHeight + 1 && /auto|scroll/.test(getComputedStyle(el).overflowY)) {
        el.scrollBy({top: znak * Math.min(160, el.clientHeight * 0.5), behavior: 'instant'})
        return
      }
      if (el === kontener) return
    }
  }

  /** Lewo i prawo zmieniają suwak, listę i liczbę. Zwraca false, gdy to zwykły ruch po menu. */
  #zmienWartosc(el: HTMLElement, kierunek: Kierunek, repeat: boolean, zPada: boolean): boolean {
    if (kierunek === 'gora' || kierunek === 'dol') return false
    const znak = kierunek === 'prawo' ? 1 : -1
    if (el instanceof HTMLSelectElement) {
      this.#opcja(el, znak, false)
      return true
    }
    if (!(el instanceof HTMLInputElement) || el.readOnly) return false
    if (el.type !== 'range' && !(el.type === 'number' && zPada)) return false
    const suwak = el.type === 'range'
    const min = el.min === '' ? (suwak ? 0 : -Infinity) : Number(el.min)
    const max = el.max === '' ? (suwak ? 100 : Infinity) : Number(el.max)
    const krok = el.step === 'any' ? 0 : Number(el.step) || 1
    const teraz = Number(el.value) || 0
    const nowa =
      Number.isFinite(min) && Number.isFinite(max)
        ? krokSuwaka(teraz, min, max, krok, znak, repeat)
        : Math.min(max, Math.max(min, teraz + znak * (krok || 1)))
    if (nowa === teraz) return true
    el.value = String(nowa)
    zglosZmiane(el)
    return true
  }

  #opcja(el: HTMLSelectElement, znak: number, wKolko: boolean): void {
    const opcje = [...el.options].filter(o => !o.disabled)
    const teraz = opcje.findIndex(o => o.selected)
    const nastepna = wKolko ? opcje[(teraz + znak + opcje.length) % opcje.length] : opcje[teraz + znak]
    if (!nastepna || nastepna.selected) return
    nastepna.selected = true
    zglosZmiane(el)
  }

  #kliknij(el: HTMLElement): void {
    // Rozwiniętej listy systemowej nie da się obsłużyć padem, więc krzyżyk bierze następną opcję
    if (el instanceof HTMLSelectElement) this.#opcja(el, 1, true)
    else el.click()
  }

  #zakladka(kontener: HTMLElement, znak: number): void {
    const pasek = [...kontener.querySelectorAll<HTMLElement>('[data-zakladki]')].find(widoczny)
    if (!pasek) return
    // Zakładki mają często tabindex="-1", więc zwykła lista elementów by je pominęła
    const zakladki = [...pasek.querySelectorAll<HTMLElement>('button, a[href], [role="tab"], input[type="radio"]')].filter(
      el => !el.matches(':disabled, [aria-disabled="true"]') && widoczny(el)
    )
    if (!zakladki.length) return
    const wybrana = zakladki.findIndex(el => el.matches('[aria-selected="true"], [aria-current]:not([aria-current="false"]), :checked'))
    const cel = zakladki[(Math.max(0, wybrana) + znak + zakladki.length) % zakladki.length]!
    this.#fokus(cel, false)
    cel.click()
  }
}
