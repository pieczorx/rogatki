import {reactive, watch} from 'vue'
import {tr} from '../shared/i18n/tlumacz.ts'
import {type Licznik, pora, type Przerwa, REKLAMY, WAZNA, type Zajecie, zajety, ZAPAS_CZASU} from '../shared/reklamy.ts'
import {gpc} from '../strona/klient/analityka.ts'
import {pilnujZgody, wczytajGoogle, wykupione, zapomnij, zapytajJeszczeRaz} from '../strona/klient/google.ts'
import {pozwala, zapiszZgode, zgodaZ} from '../strona/reklamy.ts'
import {audio} from './audio/audio.ts'
import {pad} from './input/pad.ts'
import {myRace, party} from './party.ts'
import {glosnosc, secretKey} from './profile.ts'
import {actions, openPanel, serverNow, toast, ui, wheel, wOknie} from './state.ts'
import {uslugi} from './uslugi.ts'
import {crash} from './wypadek.ts'

/**
 * Reklamy Google w grze: przerwy na cały ekran w chwilach, w których i tak się czeka, i pasek obok świata.
 * Bez zgody, bez numeru wydawcy albo po wykupieniu nie wczytuje się stąd nic cudzego.
 */
const zapisana = zgodaZ(document.cookie)
export const reklama = reactive({
  /** Zasłania teraz cały ekran: gra słucha tylko jej */
  trwa: false,
  /** Skrypt Google działa, a gracz się zgodził */
  gotowe: false,
  /** Sygnał „nie śledź mnie” z przeglądarki znaczy odmowę, choćby leżała tu starsza zgoda */
  zgoda: gpc() && zapisana !== 'brak' ? 'nie' : zapisana,
  /** Do kiedy (performance.now) wisi propozycja, żeby je wyłączyć */
  propozycja: 0,
  /** Do kiedy (performance.now) wisi prośba o konto, w którym zakup nie przepadnie */
  konto: 0
})
/** Po wejściu do gry tyle ms widać prośbę o konto */
const PROSBA = 60_000

const GRANE = 'wykolejka-grane'
const zapisane = (): number => {
  try {
    return Number(localStorage.getItem(GRANE)) || 0
  } catch {
    return 0
  }
}
const licznik: Licznik = {grane: zapisane(), wejscie: Infinity, ostatnia: null, pusto: null, ile: 0, dotyk: 0}

const KROK = 15_000
setInterval(() => {
  if (ui.phase !== 'gra' || document.hidden || licznik.grane >= REKLAMY.nowy) return
  licznik.grane += KROK
  try {
    localStorage.setItem(GRANE, String(licznik.grane))
  } catch {
    // Tryb prywatny: po każdym wejściu znowu jest się nową osobą i nie ma przerw
  }
}, KROK)

/** Kto gra bez konta, traci zakup razem z pamięcią przeglądarki; pyta o to każdy, kto ma co stracić */
export const bezKonta = (): boolean => !ui.me?.konto && (uslugi.google || uslugi.facebook || uslugi.mail)

/** Numer wydawcy, gdy w samej grze jest co pokazać */
export const wydawca = (): string | null => (uslugi.adsenseGra || uslugi.adsensePrzerwy ? uslugi.adsense : null)

// --- Skrypt Google ---

const zamow = (o: object): void => void (window.adsbygoogle ??= []).push(o)
/** Google wpuściło nas do przerw i ma już co pokazać */
let przerwy = false

/** Od tej chwili reklam nie ma; to, co już się wczytało, zniknie z pamięci razem z tą kartą */
function wylacz(z: 'nie' | 'brak'): void {
  zapiszZgode(z)
  reklama.zgoda = z
  reklama.gotowe = przerwy = false
  reklama.propozycja = 0
}

async function zacznij(client: string): Promise<void> {
  if (await wykupione(secretKey())) return wylacz('brak')
  if (reklama.zgoda === 'brak') {
    // Inna postać na tym samym komputerze, która za nic nie płaciła
    zapomnij()
    reklama.zgoda = null
  }
  if (!pozwala(reklama.zgoda)) return
  pilnujZgody(reklama.zgoda === 'ponow', () => wylacz('nie'))
  const {adsensePrzerwy, adsenseProba: proba = false} = uslugi
  await wczytajGoogle({client, ...(adsensePrzerwy && {przerwy: {co: REKLAMY.odstep / 1000, proba}})})
  if (!pozwala(reklama.zgoda)) return
  reklama.gotowe = true
  if (!adsensePrzerwy) return
  zamow({preloadAdBreaks: 'on', onReady: () => (przerwy = pozwala(reklama.zgoda))})
  // Kto wyciszył grę, temu nie odezwie się i reklama
  watch(
    () => glosnosc().some(ile => ile > 0),
    glosno => zamow({sound: glosno ? 'on' : 'off'}),
    {immediate: true}
  )
}

watch(
  wydawca,
  client => {
    // Bloker, brak sieci, błąd serwera: gra się bez reklam
    if (client) zacznij(client).catch(() => undefined)
  },
  {immediate: true}
)
watch(
  // Z biletem reklam nie ma, dopóki działa; po nim serwer przy następnym wejściu powie, że znowu są
  () => ui.me?.bezReklam || !!ui.me?.bilet,
  bez => {
    if (bez && reklama.zgoda !== 'brak') wylacz('brak')
  }
)
watch(
  () => ui.phase,
  phase => {
    // Zerwane połączenie to nie nowe wejście
    if (phase !== 'gra' || licznik.wejscie !== Infinity) return
    licznik.wejscie = performance.now()
    reklama.konto = licznik.wejscie + PROSBA
  }
)

/** Gdy Google już działa, o szczegóły pyta jego okno, a gdy nie, wystarczą nasze przełączniki */
export function zmienZgode(): void {
  if (!reklama.gotowe || !zapytajJeszczeRaz()) openPanel({kind: 'prywatnosc'})
}

/** Skrypty Google wpuszcza dopiero serwer, przy wczytaniu strony, więc po zgodzie gra otwiera się od nowa */
export function odpowiedz(tak: boolean): void {
  if (!tak) return wylacz('nie')
  zapiszZgode(reklama.zgoda === null ? 'tak' : 'ponow')
  location.reload()
}

// --- Spokój: nikt nie może kliknąć w reklamę, bo akurat w coś stukał ---

const palce = new Set<number>()
const dotyk = (): void => void (licznik.dotyk = performance.now())
addEventListener('keydown', dotyk, {capture: true, passive: true})
addEventListener('wheel', dotyk, {capture: true, passive: true})
addEventListener('pointerdown', e => (palce.add(e.pointerId), dotyk()), {capture: true, passive: true})
for (const koniec of ['pointerup', 'pointercancel'] as const)
  addEventListener(koniec, e => (palce.delete(e.pointerId), dotyk()), {capture: true, passive: true})
pad.on('przycisk', dotyk)

// --- Przerwy ---

let chwila: {co: Przerwa; do: number} | null = null
let czeka = false

/** Zgłasza dogodną chwilę; reklamy same decydują, czy z niej skorzystać */
export const przerwa = (co: Przerwa): void => void (chwila = {co, do: performance.now() + WAZNA[co]})

function zajecie(): Zajecie {
  const {me, drive} = ui
  const {auto} = wheel
  const naCzas = [...(me?.orders ?? []), ...(me?.misje ?? [])].some(o => o.until && o.until - serverNow() < ZAPAS_CZASU)
  return {
    prowadzi: (drive !== null && (drive.speed > 0 || drive.throttle > 0)) || (auto?.driver === true && Math.abs(auto.speed) > 0.1),
    buduje: ui.tool !== null,
    rozmawia: wOknie() || ui.chatOpen || ui.hud || party.wheel,
    wyscig: myRace() !== null,
    scigany: !!me?.wanted || wheel.verdict !== null || wheel.pick !== null,
    wypadek: crash.on || crash.dark,
    lowi: party.rod !== null,
    plynie: me?.statek != null,
    naCzas
  }
}

const PO: Record<Przerwa, string> = {
  szlaban: tr('Reklama przejechała. Pociąg też, choć nie zawsze w tej kolejności.'),
  podroz: tr('To była reklama. Za oknem dalej to samo pole.'),
  tankowanie: tr('Reklama skończona, bak pełniejszy, portfel jak zwykle.'),
  postoj: tr('Reklama wysiadła na tym przystanku.'),
  szpital: tr('Reklama minęła szybciej niż kolejka do lekarza.'),
  laweta: tr('Reklama dojechała przed lawetą. Jak zawsze.')
}

function zaslon(): void {
  reklama.trwa = true
  audio.volumes(0, 0)
  // Odmowa nic nie zmienia: reklama i tak się pokaże, tylko bez osłony
  void actions.act({t: 'reklama', on: true})
}
function odslon(): void {
  if (!reklama.trwa) return
  reklama.trwa = false
  audio.volumes(...glosnosc())
  void actions.act({t: 'reklama', on: false})
}

/** Pokazuje reklamę, jeśli jest teraz dobra chwila. Bez reklamy od Google nie dzieje się nic, czego gracz by nie zauważył. */
export function sprobuj(): void {
  const teraz = performance.now()
  if (!przerwy || czeka || !chwila || teraz > chwila.do || ui.phase !== 'gra' || document.hidden) return
  if (palce.size || !pora(licznik, teraz) || zajety(zajecie())) return
  const {co} = chwila
  chwila = null
  czeka = true
  zamow({
    type: 'next',
    name: co,
    beforeAd: zaslon,
    afterAd: odslon,
    adBreakDone: (info?: {breakStatus?: string}) => {
      odslon()
      czeka = false
      if (info?.breakStatus !== 'viewed' && info?.breakStatus !== 'dismissed') {
        licznik.pusto = performance.now()
        return
      }
      licznik.ostatnia = performance.now()
      licznik.ile++
      toast(PO[co])
      if (uslugi.kasa) reklama.propozycja = licznik.ostatnia + 14_000
    }
  })
}
