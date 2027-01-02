import {reactive} from 'vue'
import {tr} from '../shared/i18n/tlumacz.ts'
import type {AutoInfo} from '../shared/protocol.ts'
import type {Sprawca} from '../shared/wypadek.ts'

/** Napis nad własnym wypadkiem: inny pod pociągiem, inny pod autobusem, żeby nikt nie czytał o torach na środku ulicy */
export const ZDANIA: Readonly<Record<Sprawca, readonly string[]>> = {
  pociag: [
    tr('Pociąg był szybszy'),
    tr('Pociąg nie skręca'),
    tr('Rozkład jazdy wygrał'),
    tr('Tory były zajęte'),
    tr('Pociąg miał pierwszeństwo')
  ],
  drezyna: [tr('Drezyna nie ma hamulców'), tr('Najwolniejszy wypadek w historii kolei'), tr('Dwóch ludzi i wajcha to też pociąg')],
  tramwaj: [
    tr('Tramwaj dzwonił. Dwa razy.'),
    tr('Tramwaj też nie skręca'),
    tr('Motorniczy miał zielone'),
    tr('To nie był twój przystanek')
  ],
  autobus: [
    tr('Autobus przyjechał przed czasem'),
    tr('Ta linia jest pospieszna'),
    tr('Kierowca patrzył w rozkład'),
    tr('Wsiada się przednimi drzwiami'),
    tr('Bilet skasowany razem z tobą')
  ],
  ciezarowka: [
    tr('Towar miał pierwszeństwo'),
    tr('Dostawa prosto pod nogi'),
    tr('Kierowca pomyślał, że to próg zwalniający'),
    tr('Dwadzieścia ton się nie kłóci')
  ],
  auto: [
    tr('Auto było szybsze'),
    tr('Pasy były obok'),
    tr('Kierowca patrzył w telefon'),
    tr('Chodnik był po drugiej stronie'),
    tr('Maska miała być bez rys')
  ],
  radiowoz: [tr('Prawo bywa ciężkie'), tr('Policja była na sygnale'), tr('Pościg skręcił przez ciebie')]
}

/** Auto, które zostało na miejscu wypadku; mówi o nim ui/PoWypadku.vue, gdy kierowca się obudzi */
export const zostalo = reactive({auto: null as AutoInfo | null})

/** Własny wypadek na ekranie: podpis, rachunek i ciemność, w której postać wraca do domu */
export const crash = reactive({
  on: false,
  /** Obraz jest czarny: kamera i świat przestawiają się na dom */
  dark: false,
  line: '',
  /** Co jechało: od tego zależy, co jest rozsypane po torach, a co po ulicy */
  czym: 'pociag' as Sprawca,
  bill: 0,
  dropped: 0
})
