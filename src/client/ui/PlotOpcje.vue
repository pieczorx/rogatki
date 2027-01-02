<script setup lang="ts">
import {tr} from '../../shared/i18n/tlumacz.ts'
import {plot} from '../plany/ciag.ts'

/** Cztery kształty płotu narysowane tak, jak staną: kropka to początek */
const KSZTALTY = [
  {id: 'sam', nazwa: tr('Sam'), opis: tr('Trzyma się toru albo drogi, a na wolnym polu idzie za ręką'), d: 'M3 13C9 13 9 4 15 4H23'},
  {id: 'rog', nazwa: tr('Róg'), opis: tr('Skręca pod kątem prostym. Drugie kliknięcie odwraca róg'), d: 'M3 13V4H23'},
  {id: 'skos', nazwa: tr('Skos'), opis: tr('Najpierw na skos, potem prosto'), d: 'M3 13L12 4H23'},
  {id: 'dookola', nazwa: tr('Dookoła'), opis: tr('Zamyka prostokąt i sam wstawia furtkę'), d: 'M3 13V4H23V13H16M10 13H3'}
] as const

const wybrany = (id: (typeof KSZTALTY)[number]['id']): boolean => plot.ksztalt === id || (id === 'rog' && plot.ksztalt === 'odwrotnie')
function wybierz(id: (typeof KSZTALTY)[number]['id']): void {
  plot.ksztalt = id === 'rog' && plot.ksztalt === 'rog' ? 'odwrotnie' : id
}
</script>

<template>
  <div class="opcje">
    <div role="group" :aria-label="tr('Jak ma biec płot')">
      <button
        v-for="k in KSZTALTY"
        :key="k.id"
        type="button"
        :data-start="k.id === 'sam' || undefined"
        :aria-pressed="wybrany(k.id)"
        :title="k.opis"
        @click="wybierz(k.id)"
      >
        <svg viewBox="0 0 26 17" aria-hidden="true">
          <path :d="k.id === 'rog' && plot.ksztalt === 'odwrotnie' ? 'M3 13H23V4' : k.d" />
          <circle cx="3.4" cy="13" r="2.9" />
        </svg>
        {{ k.nazwa }}
      </button>
    </div>
  </div>
</template>

<style scoped src="./opcje.css"></style>
<style scoped>
svg {
  flex: none;
  width: 27px;
  overflow: visible;
  fill: none;
  stroke: currentcolor;
  stroke-width: 2.6;
  stroke-linejoin: round;
}

circle {
  fill: currentcolor;
  stroke: none;
}

/* Karta na telefonie ma trzy czwarte ekranu, więc cztery przyciski mieszczą się w wierszu tylko z podpisem pod spodem */
.ciasno .opcje [role='group'] {
  flex: 1;
  flex-wrap: nowrap;
}

.ciasno .opcje button {
  flex: 1 1 0;
  flex-direction: column;
  justify-content: center;
  gap: 3px;
  min-width: 0;
  min-height: 48px;
  padding: 5px 2px;
  font-size: 15px;
}
</style>
