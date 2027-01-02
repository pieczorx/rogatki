import {xpForLevel} from '../src/shared/balance.ts'
import {msg} from '../src/shared/i18n/tlumacz.ts'
import type {Me} from '../src/shared/protocol.ts'
import type {PoziomInfo} from '../src/shared/rady.ts'

/** Zmyślona odpowiedź serwera na ekran poziomu: nowy gracz, środek gry i ktoś, kto zbiera osiemdziesiąt tysięcy punktów na godzinę */
export function udawanyPoziom(dane: string, me: Me): PoziomInfo {
  if (dane !== 'duzo') {
    const zero = dane === 'zero'
    me.xp = Math.max(me.xp, xpForLevel(me.level))
    return {
      godzina: zero ? {} : {pasazerowie: 48, cele: 300, budowa: 41, czynsz: 26, przygody: 19},
      minuty: zero ? 1 : 24,
      razem: zero ? {} : {pasazerowie: 96, cele: 910, budowa: 120, czynsz: 44, przygody: 52, sekrety: 50},
      tempo: zero ? null : 573,
      mnozniki: [],
      rady: [
        {co: 'cel', cel: msg('Pozbieraj, co leży'), brakuje: 3, ile: (me.goal + 1) * 100, na: 'raz'},
        zero ? {co: 'linia', ile: 0, na: 'raz'} : {co: 'maszynista', ile: 0, na: 'raz'},
        {co: 'dom', ile: 0, na: 'raz'}
      ]
    }
  }
  const sklep = {id: 9001, type: 'ksiegarnia', x: me.x + 44, y: me.y - 21}
  const until = Date.now() + 223_000
  const wszystko = new URLSearchParams(location.search).has('mnozniki')
  return {
    godzina: {czynsz: 40_212, pasazerowie: 28_940, towary: 7350, budowa: 2980, misje: 640, przygody: 210, inne: 12},
    minuty: 60,
    razem: {czynsz: 212_400, pasazerowie: 171_300, towary: 61_200, budowa: 38_100, ziemia: 2100, misje: 9200, cele: 8100, przygody: 940},
    tempo: 80_344,
    mnozniki: wszystko
      ? [
          {co: 'jedzenie', k: 2, until},
          {co: 'rzecz', id: 'dyplom', k: 1.2},
          {co: 'szkola', k: 1.34},
          {co: 'kometa', k: 2, until: until + 3_900_000}
        ]
      : [],
    rady: [
      {co: 'kasa', kwota: 7_340_000, zaraz: 48_933, ile: 31_200, na: 'godzina'},
      {co: 'szkola', typ: 'politechnika', cena: 56_000, domy: 62, x: me.x + 30, y: me.y + 12, ile: 21_700, na: 'godzina'},
      {co: 'rzecz', id: 'dyplom', cena: 16_000, sklep, ile: 16_068, na: 'godzina'},
      {co: 'jedzenie', id: 'trufle', k: 2, minut: 4, cena: 780, sklep: null, ile: 5356, na: 'raz'},
      {co: 'pojazdy', garaz: 1, bezMaszynisty: 1, bezPunktow: 3, ile: 4900, na: 'godzina'}
    ]
  }
}
