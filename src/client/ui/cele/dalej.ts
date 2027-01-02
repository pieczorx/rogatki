import {computed, onBeforeUnmount, onMounted, type Ref, ref} from 'vue'
import {celPory, koniecPory, tydzienZ, WYZWANIA} from '../../../shared/cele/czasowe.ts'
import {KAMIENIE, KAMIENIE_STAT, prog} from '../../../shared/cele/kamienie.ts'
import {celDalej, dokladkaZ} from '../../../shared/cele/lista.ts'
import {nagroda, type RodzajNagrody} from '../../../shared/cele/nagrody.ts'
import type {CelWReku} from '../../../shared/cele/typy.ts'
import {GOALS, type Stat} from '../../../shared/goals.ts'
import {tr} from '../../../shared/i18n/tlumacz.ts'
import {serverNow, ui} from '../../state.ts'
import {liczba, zl} from '../slowa.ts'

/** To, co karta na ekranie i panel mówią o celach po głównej liście */

/** Główna lista skończona, więc gracz ma trzy cele naraz */
export const poLiscie = computed(() => (ui.me?.goal ?? 0) >= GOALS.length)

const mam = (stat: Stat): number => ui.me?.stats[stat] ?? 0
export const zaCo = (rodzaj: RodzajNagrody): {xp: number; money: number} => nagroda(rodzaj, ui.me?.level ?? 1)

export interface Wiersz {
  /** Dokładka wraca pod tym samym numerem, ale z większą liczbą */
  klucz: string
  id: string
  stat: Stat
  tekst: string
  hint: string
  ile: number
  z: number
  duzy: boolean
  xp: number
  money: number
}

export function opisz(c: CelWReku): Wiersz {
  const z = celDalej(c.id) ?? dokladkaZ(c.id)
  const duzy = celDalej(c.id)?.duzy ?? false
  return {
    klucz: `${c.id}:${c.ile}`,
    id: c.id,
    stat: c.stat,
    tekst: z ? tr(z.text, {n: c.ile}) : '',
    hint: z ? tr(z.hint) : '',
    ile: Math.min(c.ile, Math.floor(mam(c.stat))),
    z: c.ile,
    duzy,
    ...zaCo(duzy ? 'duzy' : 'zwykly')
  }
}
export const wReku = computed(() => (ui.me?.cele.teraz ?? []).map(opisz))

/** Cele z zegarem, który już idzie: wyzwanie i zamówienie gminy */
export const naCzas = computed(() => {
  const {wyzwanie, gmina} = ui.me?.cele ?? {}
  const w = wyzwanie && WYZWANIA[wyzwanie.id]
  return [
    ...(w && wyzwanie.do !== undefined
      ? [
          {
            id: 'wyzwanie',
            tekst: tr(w.text, {n: wyzwanie.ile, m: w.minuty}),
            do: wyzwanie.do,
            ile: Math.min(wyzwanie.ile, Math.max(0, mam(w.stat) - (wyzwanie.od ?? 0))),
            z: wyzwanie.ile
          }
        ]
      : []),
    ...(gmina?.do !== undefined ? [{id: 'gmina', tekst: `${gmina.a.name} – ${gmina.b.name}`, do: gmina.do, ile: 0, z: 0}] : [])
  ]
})

export const pora = computed(() => {
  const p = ui.me?.cele.pora
  const cel = p && celPory(p.id)
  if (!p || !cel) return null
  const ile = p.gotowe ? cel.ile : Math.min(cel.ile, Math.max(0, Math.floor(mam(cel.stat) - p.od)))
  return {
    stat: cel.stat,
    tekst: tr(cel.text, {n: cel.ile}),
    hint: tr(cel.hint),
    ile,
    z: cel.ile,
    gotowe: p.gotowe ?? false,
    do: koniecPory(p.nr)
  }
})

export const tydzien = computed(() => {
  const t = ui.me?.tydzien
  const cel = t && tydzienZ(t.stat)
  return t && cel ? {...t, tekst: tr(cel.text, {n: t.cel}), hint: tr(cel.hint), zrobiony: t.suma >= t.cel} : null
})

export const kamienie = computed(() =>
  KAMIENIE_STAT.flatMap(stat => {
    const nr = ui.me?.cele.kamienie[stat]
    if (nr === undefined) return []
    const {nazwa, zl: kwota} = KAMIENIE[stat]!
    const od = nr ? prog(stat, nr - 1) : 0
    const dalej = prog(stat, nr)
    const jest = mam(stat)
    return [
      {
        stat,
        nazwa: tr(nazwa),
        dalej: kwota ? zl(dalej) : liczba(dalej),
        czesc: Math.max(0, Math.min(1, (jest - od) / (dalej - od))),
        jest,
        od,
        nr
      }
    ]
  })
)

/** Zegar, który idzie tylko, gdy ktoś na niego patrzy */
export function useTeraz(): Ref<number> {
  const teraz = ref(serverNow())
  let zegar = 0
  onMounted(() => (zegar = window.setInterval(() => (teraz.value = serverNow()), 500)))
  onBeforeUnmount(() => clearInterval(zegar))
  return teraz
}

/** 7:05, a od godziny w górę „3 godz.” i „4 dni” */
export function zostalo(ms: number): string {
  const s = Math.max(0, Math.ceil(ms / 1000))
  if (s < 3600) return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`
  const h = Math.ceil(s / 3600)
  return h < 48 ? tr('{n} godz.', {n: h}) : tr('{n} {n|dzień|dni|dni}', {n: Math.round(h / 24)})
}

/** Na karcie nie ma miejsca na siedem cyfr */
export const krotko = ({ile, z}: {ile: number; z: number}): string =>
  z <= 999 ? `${liczba(ile)}/${liczba(z)}` : `${Math.floor((ile / z) * 100)}%`
