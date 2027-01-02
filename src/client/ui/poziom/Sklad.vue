<script setup lang="ts">
import {computed, ref} from 'vue'
import {tr} from '../../../shared/i18n/tlumacz.ts'
import Ikona from '../Ikona.vue'
import {type Kawalek, procent} from '../poziom.ts'
import {liczba} from '../slowa.ts'

/**
 * Co ile daje: pociąg, w którym każdy wagon to jedno źródło punktów, a długość wagonu to jego udział. Pod spodem lista z liczbami,
 * od największego. Najechanie albo dotknięcie wagonu podświetla jego wiersz i odwrotnie.
 */
const props = defineProps<{kawalki: Kawalek[]}>()

const wskazany = ref<string | null>(null)
const lista = computed(() => props.kawalki.toSorted((a, b) => b.ile - a.ile))
const opis = (k: Kawalek): string => tr('{co}: {n} pkt, {ile}', {co: k.nazwa, n: liczba(k.ile), ile: procent(k.czesc)})
const przelacz = (id: string): void => void (wskazany.value = wskazany.value === id ? null : id)
</script>

<template>
  <div class="wykres" :class="{wybrane: wskazany}" @pointerleave="wskazany = null">
    <div class="sklad" aria-hidden="true">
      <span
        v-for="k in kawalki"
        :key="k.id"
        class="wagon"
        :class="{ten: wskazany === k.id}"
        :style="{'--kolor': k.kolor, flexGrow: k.czesc * 1000}"
        :title="opis(k)"
        @pointerenter="e => e.pointerType === 'mouse' && (wskazany = k.id)"
        @click="przelacz(k.id)"
      >
        <Ikona v-if="k.czesc >= 0.07" :znak="k.ikona" />
        <b v-if="k.czesc >= 0.16" class="liczba">{{ procent(k.czesc) }}</b>
      </span>
      <svg class="lok" viewBox="0 0 58 50">
        <path fill="#2a3040" d="M8 40h10v9H8zM24 40h10v9H24zM40 40h10v9H40z" />
        <path fill="#e2543c" d="M0 6h27v10h20l9 11v15H0z" />
        <path fill="#f17d66" d="M0 6h27v4H0zM27 16h20l3.300 4H27z" />
        <path fill="#b13425" d="M0 33h56v9H0z" />
        <path fill="#d8eef7" d="M5 13h16v13H5z" />
        <path fill="#2a3040" d="M36 5h8v11h-8zM34 3h12v4H34z" />
        <path fill="#ffe08a" d="M51 28h5v5h-5z" />
      </svg>
    </div>
    <ul>
      <li v-for="k in lista" :key="k.id" :class="{ten: wskazany === k.id}" @pointerenter="wskazany = k.id">
        <i :style="{background: k.kolor}"><Ikona :znak="k.ikona" /></i>
        <span class="nazwa">{{ k.nazwa }}</span>
        <b class="liczba">{{ liczba(k.ile) }}</b>
        <span class="udzial liczba">{{ procent(k.czesc) }}</span>
      </li>
    </ul>
  </div>
</template>

<style scoped>
.sklad {
  position: relative;
  display: flex;
  align-items: flex-end;
  gap: 3px;
  padding-bottom: 9px;
}

/* Tor pod całym składem: szyna i podkłady */
.sklad::after {
  position: absolute;
  inset: auto -4px 0;
  height: 9px;
  background:
    linear-gradient(#7d8899, #7d8899) 0 0 / 100% 3px no-repeat,
    repeating-linear-gradient(90deg, #a97a50 0 7px, transparent 7px 15px) 0 3px / 100% 5px no-repeat;
  content: '';
}

.wagon {
  --ikona: 20px;
  position: relative;
  display: flex;
  flex: 1 1 0;
  align-items: center;
  justify-content: center;
  gap: 6px;
  /* Najmniejsze źródło też ma być widać */
  min-width: 5px;
  height: 46px;
  margin-bottom: 7px;
  overflow: clip;
  border-radius: 5px 5px 2px 2px;
  corner-shape: bevel;
  background: linear-gradient(rgb(255 255 255 / 0.28) 0 5px, transparent 5px calc(100% - 8px), rgb(0 0 0 / 0.2) 0), var(--kolor);
  color: #fff;
  font: 820 21px/1 var(--napis);
  transition:
    opacity 0.15s,
    flex-grow 0.5s cubic-bezier(0.2, 0.8, 0.2, 1);
}

.lok {
  flex: none;
  width: 58px;
  height: 50px;
}

.wybrane .wagon:not(.ten) {
  opacity: 0.35;
}

ul {
  margin-top: 8px;
}

li {
  display: grid;
  grid-template-columns: 30px minmax(0, 1fr) auto 44px;
  align-items: center;
  gap: 10px;
  min-height: 38px;
  margin-inline: -8px;
  padding: 2px 8px;
  border-radius: 8px;
  corner-shape: bevel;
  font: 700 20px/1.05 var(--napis);
}

li.ten {
  background: #fff;
}

li i {
  --ikona: 18px;
  display: grid;
  place-items: center;
  width: 30px;
  height: 30px;
  border-radius: 7px;
  corner-shape: bevel;
  color: #fff;
}

li b {
  font-size: 22px;
  font-weight: 820;
}

.udzial {
  color: var(--szary);
  text-align: right;
}
</style>
