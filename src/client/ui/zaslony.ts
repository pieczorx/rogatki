/**
 * Stałe elementy ekranu jako prostokąty w pikselach. Napisy świata (render/labels.ts) rysuje płótno pod interfejsem,
 * więc same muszą się odsunąć, żeby nie czytać się jako „Wertep…sada”.
 */
export interface Zaslona {
  lewo: number
  gora: number
  prawo: number
  dol: number
}

/** Bez interfejsu (`szer` 0) napisy stoją tam, gdzie zawsze */
export const zaslony = {lista: [] as Zaslona[], szer: 0, wys: 0}

/** To samo z własną postacią: tablica drezyny stawała dokładnie na tym, kto z niej wysiadł */
export const zPostacia = {lista: [] as Zaslona[], szer: 0, wys: 0}
export function omijajPostac(postac: Zaslona | null): void {
  zPostacia.lista = postac ? [...zaslony.lista, postac] : zaslony.lista
  zPostacia.szer = zaslony.szer
  zPostacia.wys = zaslony.wys
}

/** Otwarty panel: zabiera z ekranu cały bok albo cały dół */
let panel: Zaslona | null = null

/** Gdzie na ekranie ma stać postać, w ułamkach: na środku tego, co zostawił panel, a nie pod nim */
export function srodekSwiata(): {x: number; y: number} {
  const {szer, wys} = zaslony
  if (!panel || !szer) return {x: 0.5, y: 0.5}
  // Od góry leżą kartka z celem i mapka, więc nad arkuszem z dołu wolne jest raczej niżej niż wyżej
  if (panel.lewo < szer * 0.1) return {x: 0.5, y: Math.min(0.5, Math.max(0.12, (panel.gora / wys) * 0.72))}
  return {x: Math.min(0.5, Math.max(0.12, panel.lewo / szer / 2)), y: 0.5}
}

/** Dymki i czat przychodzą na chwilę, więc napisy przed nimi nie uciekają */
const STALE = [
  '.ja > :is(.stan, .cel, .plakietka, .zacheta)',
  '.dopalacze > *',
  '.zadania > *',
  '.wieza > *',
  '.skroty',
  '.okolica > .kompas',
  '.podpowiedzi > *',
  '.rece > :is(.guzik, .buduj, .plan)',
  '.narzedzia',
  '.pulpit > :not(.podpowiedzi)',
  '.poscig > *',
  '.czat.otwarty',
  '.arkusz',
  '.telefon',
  // Na telefonie wiki zasłania cały świat, więc nie ma przed czym uciekać
  '.interfejs:not(.ciasno) > .wiki'
].join()

/** Podpowiedzi znikają i wracają co kilka kroków. Ich miejsce czeka chwilę puste, żeby napisy nie biegały tam i z powrotem. */
const PAMIEC_MS = 1500
const pamiec = new Map<Element, {z: Zaslona; do: number}>()

/** Pomiar kilka razy na sekundę: wystarczy, a nie zmusza przeglądarki do liczenia układu w każdej klatce */
export function mierzZaslony(korzen: HTMLElement): void {
  const teraz = performance.now()
  const ekran = korzen.getBoundingClientRect()
  zaslony.szer = ekran.width
  zaslony.wys = ekran.height
  for (const el of korzen.querySelectorAll(STALE)) {
    const {left, top, right, bottom} = el.getBoundingClientRect()
    if (right <= left || bottom <= top || !el.checkVisibility({visibilityProperty: true})) continue
    pamiec.set(el, {
      z: {lewo: left - ekran.left, gora: top - ekran.top, prawo: right - ekran.left, dol: bottom - ekran.top},
      do: teraz + (el.matches('.podpowiedzi > *') ? PAMIEC_MS : 0)
    })
  }
  for (const [el, {do: koniec}] of pamiec) if (koniec < teraz) pamiec.delete(el)
  panel = null
  for (const [el, {z}] of pamiec) if (el.matches('.arkusz, .telefon, .wiki')) panel = z
  zaslony.lista = [...pamiec.values()].map(({z}) => z)
}

export function zapomnijZaslony(): void {
  pamiec.clear()
  panel = null
  zaslony.lista = []
  zaslony.szer = 0
}

/**
 * O ile cofnąć napis wystający za krawędź ekranu, `o` to środek na osi długiej na `dlugosc`, a `pol` to połowa napisu.
 * Gdy samo miejsce wychodzi za ekran, napis wychodzi za nim dwa razy szybciej, więc nie znika nagle.
 */
export function odKrawedzi(o: number, pol: number, dlugosc: number): number {
  if (pol * 2 > dlugosc) return 0
  const przed = pol - o
  const za = o + pol - dlugosc
  if (przed > 0) return Math.max(0, Math.min(przed, 2 * pol - przed))
  return za > 0 ? -Math.max(0, Math.min(za, 2 * pol - za)) : 0
}

/** Kierunki ucieczki: w dół, w górę, w lewo i w prawo */
export const STRONY = [
  [0, 1],
  [0, -1],
  [-1, 0],
  [1, 0]
] as const

/** Mniejsze zachodzenie to błąd zaokrąglenia, a nie zasłonięty napis */
const STYK = 0.5

/**
 * O ile trzeba odsunąć napis o środku `x, y` i połowach boków `w, h`, żeby nic go nie zasłaniało.
 * Zero, gdy już jest wolny, a nieskończoność, gdy w tę stronę nie ma miejsca na ekranie.
 */
export function odsun(
  x: number,
  y: number,
  w: number,
  h: number,
  [ox, oy]: readonly [number, number],
  {lista, szer, wys} = zaslony
): number {
  let ile = 0
  // Każda zasłona może przesunąć napis tylko raz, bo ruch jest w jedną stronę
  for (let i = 0; i <= lista.length; i++) {
    let wolne = true
    for (const z of lista) {
      const cx = x + ox * ile
      const cy = y + oy * ile
      if (cx + w <= z.lewo + STYK || cx - w >= z.prawo - STYK || cy + h <= z.gora + STYK || cy - h >= z.dol - STYK) continue
      ile = ox ? (ox > 0 ? z.prawo + w - x : x + w - z.lewo) : oy > 0 ? z.dol + h - y : y + h - z.gora
      wolne = false
    }
    if (!wolne) continue
    if (!ile) return 0
    const cx = x + ox * ile
    const cy = y + oy * ile
    const naEkranie = ox ? cx - w >= 0 && cx + w <= szer : cy - h >= 0 && cy + h <= wys
    return naEkranie ? ile : Infinity
  }
  return Infinity
}
