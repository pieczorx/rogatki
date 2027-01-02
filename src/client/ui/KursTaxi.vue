<script setup lang="ts">
import {computed, onBeforeUnmount, onMounted, ref} from 'vue'
import {say, tr} from '../../shared/i18n/tlumacz.ts'
import {ZARTY} from '../../shared/taksowka.ts'
import {czas} from '../podroz.ts'
import {serverNow, ui} from '../state.ts'
import {kurs, nazwaKursu, odwolaj, ruszamy, wTaxi, wysiadam} from '../taxi.ts'
import {world} from '../world.ts'
import Ikona from './Ikona.vue'
import {mojeMiejsce} from './pamiec.ts'
import {kat, odleglosc} from './slowa.ts'
import {naTrasie} from './trasa.ts'

/** Pasek zamówionej taksówki: gdzie jest i ile to potrwa, a w środku droga, kierowca i przycisk, żeby wysiąść wcześniej */
const tyk = ref(0)
let zegar = 0
onMounted(() => (zegar = window.setInterval(() => tyk.value++, 250)))
onBeforeUnmount(() => clearInterval(zegar))

/** Tyle sekund po ruszeniu kierowca jeszcze mówi */
const MOWI_S = 9
const zostalo = computed(() => (void tyk.value, Math.max(0, ((kurs.value?.do ?? 0) - serverNow()) / 1000)))
const moja = computed(() => kurs.value?.dla === ui.me?.id)

/** Strzałka do auta, a zanim ono podjedzie, do miejsca, w którym stanie */
const doAuta = computed(() => {
  void tyk.value
  const k = kurs.value
  if (!k || wTaxi.value) return null
  const a = k.stan === 'czeka' ? world.autos.get(k.auto) : undefined
  const na = a ?? {x: k.skad.x + 0.5, y: k.skad.y + 0.5}
  const {x, y} = mojeMiejsce()
  const far = Math.hypot(na.x - x, na.y - y)
  return far < 2 ? null : {obrot: kat(na.x - x, na.y - y) + (ui.heading * 180) / Math.PI, far: odleglosc(far)}
})
const czesc = computed(() => {
  void tyk.value
  const k = kurs.value
  return !k || !wTaxi.value || k.stan === 'pasy' ? 0 : Math.min(1, naTrasie(k.trasa, mojeMiejsce()).ile / Math.max(1, k.pola))
})
const tytul = computed(() => {
  switch (kurs.value?.stan) {
    case 'podjezdza':
      return tr('Taksówka już jedzie')
    case 'czeka':
      return tr('Taksówka czeka')
    case 'pasy':
      return tr('Zapinamy pasy')
    case 'staje':
      return tr('Już staję')
    default:
      return nazwaKursu() ?? tr('Jedziemy')
  }
})
const mowi = computed(() => {
  const k = kurs.value
  return k && wTaxi.value && (k.stan === 'pasy' || (k.stan === 'wiezie' && k.s - zostalo.value < MOWI_S)) ? say(ZARTY[k.zart] ?? ZARTY[0]!) : ''
})
</script>

<template>
  <section v-if="kurs" class="kurs" :aria-label="tr('Taksówka')">
    <div class="szachy" aria-hidden="true" />
    <div class="gora">
      <!-- Kierowca: kaszkiet, wąs i mina kogoś, kto zna skrót -->
      <svg class="kierowca" viewBox="0 0 40 40" aria-hidden="true">
        <rect width="40" height="40" fill="#3b6ea5" />
        <path fill="#8d3b2e" d="M4 40c1-8 7-11 16-11s15 3 16 11z" />
        <path fill="#eab98f" d="M11 14h18v11c0 5-4 8-9 8s-9-3-9-8z" />
        <path fill="#d99f74" d="M18.500 20h4v5.500h-5z" />
        <path fill="#5a4a3a" d="M8 15c0-7 5-10 12-10s12 3 12 10zM7 14h27l3 4H7z" />
        <path fill="#23242b" d="M14.500 19h3v2.500h-3zm8.500 0h3v2.500h-3z" />
        <path fill="#4a3424" d="M12.500 27c2-2 5-2 7.500-.800 2.500-1.200 5.500-1.200 7.500.800-1.500 2-5 2-7.500.600-2.500 1.400-6 1.400-7.500-.600z" />
      </svg>
      <span class="co">
        <strong role="status">{{ tytul }}</strong>
        <span class="drobne liczba">
          <template v-if="kurs.stan === 'podjezdza'">{{ tr('za {czas}', {czas: czas(zostalo)}) }}</template>
          <template v-else-if="kurs.stan === 'czeka'">{{ tr('jeszcze {n} s', {n: Math.ceil(zostalo)}) }}</template>
          <template v-else-if="kurs.stan === 'wiezie'">{{ tr('na miejscu za {czas}', {czas: czas(zostalo)}) }}</template>
          <span v-if="doAuta" class="igla"><Ikona znak="strzalka" :style="{rotate: `${doAuta.obrot}deg`}" /> {{ doAuta.far }}</span>
        </span>
      </span>
      <button
        v-if="!wTaxi"
        type="button"
        class="koniec"
        :aria-label="tr('Odwołaj taksówkę')"
        :title="tr('Odwołaj taksówkę')"
        @click="odwolaj"
      >
        <Ikona znak="zamknij" />
      </button>
    </div>
    <p v-if="mowi" class="mowi">{{ mowi }}</p>
    <div v-if="wTaxi" class="dol">
      <div class="droga" role="progressbar" :aria-valuenow="Math.round(czesc * 100)" aria-valuemin="0" aria-valuemax="100">
        <i :style="{width: `${czesc * 100}%`}" />
      </div>
      <button v-if="kurs.stan === 'pasy' && moja && zostalo > 3" type="button" class="guzik" @click="ruszamy">{{ tr('Ruszamy') }}</button>
      <button v-else-if="kurs.stan === 'wiezie' || kurs.stan === 'pasy'" type="button" class="guzik" @click="wysiadam">
        <Ikona znak="wysiadz" /> {{ tr('Wysiadam tutaj') }}
      </button>
    </div>
  </section>
</template>

<style scoped>
.kurs {
  --faza: 12px;
  overflow: hidden;
  width: 316px;
  margin-top: 8px;
  border-radius: var(--faza);
  corner-shape: bevel;
  background: #ffc21f;
  color: #1c1d24;
  box-shadow:
    0 4px 0 #a87508,
    var(--cien);
}

.szachy {
  height: 12px;
  background: repeating-conic-gradient(#1c1d24 0 25%, #fff3cf 0 50%) 0 0 / 12px 12px;
}

.gora {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 8px 2px 8px 10px;
}

.kierowca {
  flex: none;
  width: 48px;
  height: 48px;
  border: 2.5px solid #1c1d24;
  border-radius: 10px;
  corner-shape: bevel;
}

.co {
  display: grid;
  flex: 1;
  gap: 4px;
  min-width: 0;
}

strong {
  font: 780 21px/1.05 var(--napis);
  overflow-wrap: anywhere;
}

.drobne,
.igla {
  --ikona: 16px;
  display: flex;
  align-items: center;
  gap: 5px 10px;
  font: 680 18px/1 var(--napis);
}

.drobne {
  flex-wrap: wrap;
}

.igla {
  gap: 4px;
}

.koniec {
  --ikona: 15px;
  display: grid;
  flex: none;
  place-items: center;
  width: 44px;
  height: 52px;
  border: 0;
  background: none;
  color: inherit;
}

/* Dymek wychodzi od kierowcy, a nie z sufitu */
.mowi {
  position: relative;
  margin: 2px 10px 10px;
  padding: 8px 12px;
  border-radius: 8px;
  corner-shape: bevel;
  background: #fff;
  font: 660 18px/1.15 var(--napis);
}

.mowi::before {
  position: absolute;
  bottom: 100%;
  left: 18px;
  border: 7px solid transparent;
  border-bottom-color: #fff;
  content: '';
}

.dol {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 0 10px 11px;
}

.droga {
  flex: 1;
  height: 12px;
  border-radius: 6px;
  background: #1c1d24;
}

.droga i {
  display: block;
  min-width: 12px;
  height: 100%;
  border: 3px solid #1c1d24;
  border-radius: 6px;
  background: #fff3cf;
  transition: width 0.25s linear;
}

.dol .guzik {
  --ikona: 18px;
  flex: none;
  min-height: 44px;
}

.ciasno .kurs {
  width: 100%;
  max-width: 300px;
  margin-top: 6px;
}

.ciasno .kierowca {
  width: 40px;
  height: 40px;
}

.ciasno strong {
  font-size: 19px;
}
</style>
