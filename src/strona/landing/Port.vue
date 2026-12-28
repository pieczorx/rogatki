<script setup lang="ts">
import {BRANDS} from '../../shared/catalog/marki.ts'
import {GOSC, STATKI} from '../klient/landing/gosc.ts'
import {STROJE} from '../klient/landing/stroje.ts'
import {useHere} from '../strona.ts'
import {TRESC} from '../tresc/landing.ts'
import Plakat from './Plakat.vue'
import ZnakMarki from './ZnakMarki.vue'

/** Statki i ciuchy na jednym slajdzie: dwa rzędy przycisków i jedna postać na dziobie */
const {lang, game} = useHere()
const t = TRESC[lang].port
const stroje = STROJE.map(s => ({
  id: s.id,
  marka: s.marka ? BRANDS.get(s.marka)! : null,
  nazwa: s.marka ? game(BRANDS.get(s.marka)!.name) : t.stroje[s.id]!
}))
const obraz = (nazwa: string): string => `/obrazy/landing/${nazwa}.webp`
</script>

<template>
  <section class="rozdzial port" data-scena="port">
    <div class="ekran">
      <Plakat nazwa="port" :opis="t.obraz" />
      <div class="napis">
        <h2 class="wielki">{{ t.tytul }}</h2>
        <p>{{ t.tekst }}</p>
        <div class="stery">
          <p class="etykieta" aria-hidden="true">{{ t.statek }}</p>
          <div class="wieszaki flota" role="group" :aria-label="t.wybierzStatek">
            <button v-for="s in STATKI" :key="s" type="button" data-gosc="statek" :data-wartosc="s" :aria-pressed="s === GOSC.statek">
              <img :src="obraz(`statek-${s}`)" alt="" width="192" height="96" loading="lazy" />
              <span>{{ t.statki[s] }}</span>
            </button>
          </div>
          <p class="etykieta" aria-hidden="true">{{ t.stroj }}</p>
          <div class="wieszaki" role="group" :aria-label="t.wybierzStroj">
            <button
              v-for="s in stroje"
              :key="s.id"
              type="button"
              data-gosc="stroj"
              :data-wartosc="s.id"
              :aria-pressed="s.id === GOSC.stroj"
            >
              <ZnakMarki v-if="s.marka" :marka="s.marka" />
              <img v-else :src="obraz(`stroj-${s.id}`)" alt="" width="112" height="112" loading="lazy" />
              <span>{{ s.nazwa }}</span>
            </button>
            <button type="button" data-gosc="stroj" data-wartosc="los" aria-pressed="false" class="losuj">
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <path d="M3 6h4l10 12h4M3 18h4l3-3.6M14 9.6 17 6h4M18 3l3 3-3 3M18 15l3 3-3 3" />
              </svg>
              <span>{{ t.los }}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  </section>
</template>
