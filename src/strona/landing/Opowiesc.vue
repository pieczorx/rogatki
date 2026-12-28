<script setup lang="ts">
import {BRANDS} from '../../shared/catalog/marki.ts'
import {statekType} from '../../shared/catalog/statki.ts'
import {naLinii} from '../../shared/pasy.ts'
import {szkicWezla, typWezla} from '../../shared/wezly.ts'
import {GOSC, KROKI, POGODY, STATKI, SWIATLA, WEZLY} from '../klient/landing/opowiesc.ts'
import {cenaStroju, STROJE} from '../klient/landing/stroje.ts'
import {useHere} from '../strona.ts'
import {cenaNaMapie, KONTO, TRESC} from '../tresc/landing.ts'
import Wstawka from '../Wstawka.vue'
import Plakat from './Plakat.vue'
import ZnakMarki from './ZnakMarki.vue'

/**
 * Od jaskini do metropolii w jednym przypiętym rozdziale. Bez skryptów to obrazy z podpisami, jeden pod drugim,
 * a przyciski pojawiają się dopiero z żywą sceną, bo bez niej nie miałyby czego zmieniać.
 */
const {lang, href, game} = useHere()
const t = TRESC[lang]
const o = t.opowiesc
const kwota = new Intl.NumberFormat(lang === 'pl' ? 'pl-PL' : 'en-GB', {useGrouping: 'always'})
const stroje = STROJE.map(s => ({
  ...s,
  brand: s.marka ? BRANDS.get(s.marka)! : null,
  nazwa: s.marka ? game(BRANDS.get(s.marka)!.name) : o.stroj.nazwy[s.id]!,
  cena: cenaStroju(s.id)
}))
const statki = STATKI.map(id => {
  const s = statekType(id)
  return {id, nazwa: game(s.name), cena: s.price, zart: game(s.joke), krotko: o.port.krotko[id]!}
})
/** Plan węzła z lotu ptaka: te same pasy, po których w grze jeżdżą auta */
function plan(id: string): string {
  const {w, h, pasy} = szkicWezla(typWezla(id)!, 0, 0, 0)
  const at = {x: 0, y: 0, z: 0, angle: 0}
  return pasy
    .map(({linia}) => {
      const n = Math.max(1, Math.round((linia.long * 11) / w))
      const punkty = Array.from({length: n + 1}, (_, i) => {
        naLinii(linia, (i / n) * linia.long, at)
        return `${Math.round((at.x * 480) / w) / 10} ${Math.round((at.y * 480) / h) / 10}`
      })
      return `M${punkty.join(' ')}`
    })
    .join('')
}
const wezly = WEZLY.map(id => {
  const w = typWezla(id)!
  return {id, nazwa: game(w.name), cena: cenaNaMapie(id), zart: game(w.joke), krotko: o.wezel.krotko[id]!, plan: plan(id)}
})
const obraz = (nazwa: string): string => `/obrazy/landing/${nazwa}.webp`
// Tablica z nazwą wsi jest częścią obrazu, więc ten jeden kadr ma dwie wersje
const plakat = (id: string): string => (id === 'wies' ? `opowiesc-wies-${lang}` : `opowiesc-${id}`)
const jasne = new Set(['wezel', 'noc'])
</script>

<template>
  <section class="rozdzial opowiesc" data-scena="opowiesc" :data-wies="o.wies.nazwa">
    <div class="ekran">
      <div
        v-for="(k, i) in KROKI"
        :key="k.id"
        class="krok"
        :class="[`krok-${k.id}`, {jest: i === 0, jasny: jasne.has(k.id)}]"
        :data-konto="KONTO[k.id]"
      >
        <Plakat :nazwa="plakat(k.id)" :opis="o.obrazy[k.id]" :pilny="i === 0" />

        <div v-if="k.id === 'laka'" class="napis">
          <h1><span>{{ t.hero.tytul[0] }}</span>{{ ' ' }}<span>{{ t.hero.tytul[1] }}</span></h1>
          <p class="zdanie">{{ t.hero.tekst }}</p>
          <div class="start">
            <a class="guzik wielki-guzik" :href="href('gra')">{{ t.hero.przycisk }} <Wstawka nazwa="online" /></a>
            <p class="dopisek">{{ t.hero.dopisek }}</p>
          </div>
          <p class="przewin">{{ t.hero.przewin }}</p>
        </div>

        <div v-else class="napis">
          <h2 class="wielki">{{ o.kroki[k.id].tytul }}</h2>
          <p v-if="o.kroki[k.id].tekst">{{ o.kroki[k.id].tekst }}</p>

          <template v-if="k.id === 'przymierzalnia'">
            <div class="stery">
              <p class="metka">
                <span>{{ o.stroj.cena }}</span> <b><i data-cena>0</i> zł</b> <small>{{ o.stroj.masz }}</small>
              </p>
              <div class="wieszaki" role="group" :aria-label="o.stroj.wybierz">
                <button
                  v-for="s in stroje"
                  :key="s.id"
                  type="button"
                  data-gosc="stroj"
                  :data-wartosc="s.id"
                  :data-kosztuje="s.cena"
                  :aria-pressed="s.id === GOSC.stroj"
                >
                  <ZnakMarki v-if="s.brand" :marka="s.brand" />
                  <img v-else :src="obraz(`stroj-${s.id}`)" alt="" width="112" height="112" loading="lazy" />
                  <span>{{ s.nazwa }}</span>
                </button>
                <button type="button" data-gosc="stroj" data-wartosc="los" aria-pressed="false" class="losuj">
                  <svg viewBox="0 0 24 24" aria-hidden="true">
                    <path d="M3 6h4l10 12h4M3 18h4l3-3.6M14 9.6 17 6h4M18 3l3 3-3 3M18 15l3 3-3 3" />
                  </svg>
                  <span>{{ o.stroj.los }}</span>
                </button>
              </div>
            </div>
          </template>

          <div v-else-if="k.id === 'rogatki'" class="stery">
            <button type="button" class="guzik szlabanowy" data-szlaban>
              <i class="ramie" aria-hidden="true"></i>{{ o.szlaban.przycisk }}
            </button>
            <p class="wynik">
              <span class="ile">{{ o.szlaban.ile }} <b data-wylamane>0</b></span>
              <span class="protokol" role="status">
                <span v-for="(z, n) in o.szlaban.zdania" :key="n" :data-protokol="n" hidden>{{ z }}</span>
              </span>
            </p>
          </div>

          <div v-else-if="k.id === 'wies'" class="stery">
            <label class="tabliczka">
              <span>{{ o.wies.pole }}</span>
              <input
                type="text"
                name="nazwa-wsi"
                maxlength="18"
                autocomplete="off"
                autocapitalize="words"
                spellcheck="false"
                enterkeyhint="done"
                :placeholder="o.wies.nazwa"
                data-nazwa
              />
            </label>
          </div>

          <template v-else-if="k.id === 'wezel'">
            <div class="podpisy" aria-live="polite">
              <p v-for="w in wezly" :key="w.id" :class="{jest: w.id === GOSC.wezel}" :data-dla="`wezel:${w.id}`">
                <b>{{ w.nazwa }}: {{ kwota.format(w.cena) }} zł.</b> {{ w.zart }}
              </p>
            </div>
            <div class="stery przelacznik wezly" role="group" :aria-label="o.wezel.wybierz">
              <button
                v-for="w in wezly"
                :key="w.id"
                type="button"
                data-gosc="wezel"
                :data-wartosc="w.id"
                :aria-pressed="w.id === GOSC.wezel"
              >
                <svg viewBox="-1 -1 50 50" aria-hidden="true"><path :d="w.plan" /></svg>
                <span>{{ w.krotko }}</span>
              </button>
            </div>
          </template>

          <template v-else-if="k.id === 'pogoda'">
            <p class="podpisy" aria-live="polite">
              <span v-for="p in POGODY" :key="p" :class="{jest: p === GOSC.pogoda}" :data-dla="`pogoda:${p}`">{{
                o.pogoda.zdania[p]
              }}</span>
            </p>
            <div class="stery przelacznik" role="group" :aria-label="o.pogoda.wybierz">
              <button v-for="p in POGODY" :key="p" type="button" data-gosc="pogoda" :data-wartosc="p" :aria-pressed="p === GOSC.pogoda">
                <svg viewBox="0 0 24 24" aria-hidden="true">
                  <path
                    v-if="p === 'slonce'"
                    d="M12 7.5 15 9l1.500 3-1.500 3-3 1.500L9 15l-1.500-3L9 9zM12 2v3M12 19v3M2 12h3M19 12h3M5 5l2 2M17 17l2 2M19 5l-2 2M7 17l-2 2"
                  />
                  <path
                    v-else-if="p === 'snieg'"
                    d="M12 2v20M3.300 7l17.400 10M20.700 7 3.300 17M9.500 3.500 12 6l2.500-2.500M9.500 20.500 12 18l2.500 2.500"
                  />
                  <path v-else-if="p === 'piasek'" d="M2 8h12l2-2-1-2.500M2 12h17l2.500 2-1.500 2.500M4 16h9l2 2-1.500 2.500" />
                  <path v-else d="M13 2 5 13.500h6L10 22l9-12.500h-6.500zM3 3l18 18" />
                </svg>
                <span>{{ o.pogoda.nazwy[p] }}</span>
              </button>
            </div>
          </template>

          <template v-else-if="k.id === 'port'">
            <div class="podpisy" aria-live="polite">
              <p v-for="s in statki" :key="s.id" :class="{jest: s.id === GOSC.statek}" :data-dla="`statek:${s.id}`">
                <b>{{ s.nazwa }}: {{ kwota.format(s.cena) }} zł.</b> {{ s.zart }}
              </p>
            </div>
            <div class="stery przelacznik statki" role="group" :aria-label="o.port.wybierz">
              <button
                v-for="s in statki"
                :key="s.id"
                type="button"
                data-gosc="statek"
                :data-wartosc="s.id"
                :data-kosztuje="s.cena"
                :aria-pressed="s.id === GOSC.statek"
              >
                <img :src="obraz(`statek-${s.id}`)" alt="" width="192" height="96" loading="lazy" />
                <span>{{ s.krotko }}</span>
              </button>
            </div>
          </template>

          <div v-else-if="k.id === 'noc'" class="stery przelacznik barwy" role="group" :aria-label="o.swiatlo.wybierz">
            <button v-for="s in SWIATLA" :key="s" type="button" data-gosc="swiatlo" :data-wartosc="s" :aria-pressed="s === GOSC.swiatlo">
              <i :class="`barwa-${s}`" aria-hidden="true"></i>
              <span>{{ o.swiatlo.nazwy[s] }}</span>
            </button>
          </div>
        </div>
      </div>

      <p class="kwota licznik" aria-hidden="true"><small>{{ o.konto }}</small> <span data-kwota>0 zł</span></p>
    </div>
  </section>
</template>
