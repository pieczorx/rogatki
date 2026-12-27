import {reactive} from 'vue'

/**
 * Jedno miejsce, które decyduje, czy ekran jest ciasny. Style i szablony patrzą na to samo,
 * więc układ nie może się rozjechać między CSS a Vue.
 */
export const uklad = reactive({
  /** Telefon albo tablet w dłoniach: pasek narzędzi chowa się pod przycisk, a lewy dolny róg zostaje na gałkę ruchu */
  ciasno: false,
  /** Telefon trzymany poziomo: panel z boku zamiast od dołu */
  lezy: false
})

const CIASNO = '(max-width: 900px), (max-height: 540px), (pointer: coarse) and (max-width: 1180px)'
const LEZY = '(max-height: 540px) and (min-aspect-ratio: 1/1)'

for (const [pole, zapytanie] of [
  ['ciasno', CIASNO],
  ['lezy', LEZY]
] as const) {
  const media = matchMedia(zapytanie)
  uklad[pole] = media.matches
  media.addEventListener('change', e => (uklad[pole] = e.matches))
}
