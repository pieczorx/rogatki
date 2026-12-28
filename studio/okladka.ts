// Obrazek 1200×630 strony głównej, złożony z jej własnych plakatów, więc najpierw scripts/landing-obrazy.mjs, potem scripts/og.ts.
//   ?jezyk=en|pl
import '@fontsource-variable/sofia-sans-extra-condensed'

const SLOWA = {
  en: ['Today', 'Tuesday', 'Free in your browser'],
  pl: ['Dziś', 'Jutro', 'Za darmo w przeglądarce']
}
const slowa = SLOWA[(new URLSearchParams(location.search).get('jezyk') ?? 'pl') as keyof typeof SLOWA]
document.querySelectorAll('.slowa > *, .plakietka').forEach((el, i) => (el.textContent = slowa[i]!))
await document.fonts.load('870 40px "Sofia Sans Extra Condensed Variable"', 'aż')
await Promise.all([...document.images].map(i => i.decode()))
Object.assign(window, {makieta: {ready: true}})
