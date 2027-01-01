<script setup lang="ts">
import {ILE_NA_BILET} from '../../shared/bilet.ts'
import {W_KATALOGU, ZA_DARMO} from '../baza/bilet.ts'
import {useHere} from '../strona.ts'
import {TRESC_BILETU} from '../tresc/bilet.ts'

/** Uczciwe porównanie: tory, na których każdy podkład to jedna rzecz z katalogu, i dwa perony */
const {lang} = useHere()
const t = TRESC_BILETU[lang].perony

const W_RZEDZIE = 91
const [ODSTEP, RZAD, PODKLAD] = [14, 46, 8]
const rzedy = Array.from({length: Math.ceil(W_KATALOGU / W_RZEDZIE)}, (_, r) => {
  const ile = Math.min(W_RZEDZIE, W_KATALOGU - r * W_RZEDZIE)
  const wolne = Math.max(0, Math.min(ile, ZA_DARMO - r * W_RZEDZIE))
  return {y: r * RZAD + RZAD / 2, ile, wolne, bilet: ile - wolne}
})
/** Podkłady to kreski jednej przerywanej linii, więc tysiąc sztuk waży tyle co kilkanaście */
const linia = (od: number, ile: number): {x1: number; x2: number} => ({
  x1: od * ODSTEP + (ODSTEP - PODKLAD) / 2,
  x2: (od + ile) * ODSTEP - (ODSTEP - PODKLAD) / 2
})
const perony = [
  {numer: 1, ...t.wolne},
  {numer: 2, ...t.bilet}
]
</script>

<template>
  <section class="perony">
    <div class="srodek">
      <h2>{{ t.tytul }}</h2>
      <p class="wstep">{{ t.tekst }}</p>
      <svg
        class="tor"
        :viewBox="`0 0 ${W_RZEDZIE * ODSTEP} ${rzedy.length * RZAD}`"
        preserveAspectRatio="none"
        role="img"
        :aria-label="t.tor"
        :data-podkladow="W_KATALOGU"
        :data-na-bilet="ILE_NA_BILET"
      >
        <g v-for="r in rzedy" :key="r.y" :stroke-dasharray="`${PODKLAD} ${ODSTEP - PODKLAD}`">
          <path class="tluczen" stroke-dasharray="none" :d="`M0 ${r.y}H${r.ile * ODSTEP}`" />
          <line v-if="r.wolne" class="wolne" v-bind="linia(0, r.wolne)" :y1="r.y" :y2="r.y" />
          <line v-if="r.bilet" class="na-bilet" v-bind="linia(r.wolne, r.bilet)" :y1="r.y" :y2="r.y" />
          <path class="szyny" stroke-dasharray="none" :d="`M0 ${r.y - 7}H${r.ile * ODSTEP}M0 ${r.y + 7}H${r.ile * ODSTEP}`" />
        </g>
      </svg>
      <div class="dwa">
        <section v-for="p in perony" :key="p.numer" class="peron">
          <h3>
            <span>{{ t.peron }} <b>{{ p.numer }}</b></span> {{ p.nazwa }}
          </h3>
          <ul>
            <li v-for="punkt in p.punkty" :key="punkt">{{ punkt }}</li>
          </ul>
        </section>
      </div>
    </div>
  </section>
</template>
