<script setup lang="ts">
import {computed, onBeforeUnmount, onMounted, ref} from 'vue'
import {msg, tr} from '../../shared/i18n/tlumacz.ts'
import {nazwaOchrony, zywiolOf} from '../../shared/zywioly.ts'
import {openPanel, serverNow, ui} from '../state.ts'
import {niebo, srodekZywiolu} from '../zywioly.ts'
import {gdzie} from './garaz.ts'
import Ikona from './Ikona.vue'
import {kwota, odleglosc} from './slowa.ts'
import {uklad} from './uklad.ts'

/**
 * Ostrzeżenie o groźnej pogodzie: co, gdzie, za ile i czy ktoś już coś przeciw temu postawił. Daleko od zjawiska zostaje
 * z niego jeden pasek. Pod spodem przypomnienie o tym, co czeka na naprawę.
 */
const DALEKO = 90
const teraz = ref(serverNow())
let zegar = 0
onMounted(() => (zegar = window.setInterval(() => (teraz.value = serverNow()), 250)))
onBeforeUnmount(() => clearInterval(zegar))

const minuty = (ms: number): string => {
  const s = Math.max(0, Math.ceil(ms / 1000))
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`
}

const zywiol = computed(() => {
  const z = niebo.stan.teraz
  if (!z || teraz.value >= z.koniec) return null
  const trwa = teraz.value >= z.start
  // Przed uderzeniem liczy się zagrożone miejsce, a nie to, skąd tornado przyjdzie
  const tu = gdzie(trwa ? srodekZywiolu(z, teraz.value) : z)
  const typ = zywiolOf(z.co)
  const ochrona = [...new Set(z.oslony.map(o => o.type))]
  return {
    z,
    typ,
    trwa,
    kat: tu.kat,
    daleko: tu.far > DALEKO,
    far: tu.far < 4 ? tr('tutaj') : odleglosc(tu.far),
    zegar: trwa ? minuty(z.koniec - teraz.value) : minuty(z.start - teraz.value),
    czesc: trwa ? (teraz.value - z.start) / (z.koniec - z.start) : (teraz.value - z.od) / (z.start - z.od),
    ochrona: ochrona.length ? tr('Już stoi na miejscu: {co}.', {co: msg(nazwaOchrony(ochrona[0]!))}) : null
  }
})
const naMapie = (): void => {
  const z = zywiol.value?.z
  if (z) openPanel({kind: 'mapa', x: z.x, y: z.y, nazwa: tr(zywiolOf(z.co).nazwa)})
}

const szkody = computed(() => {
  const lista = ui.me?.szkody ?? []
  return lista.length ? {n: lista.length, zl: lista.reduce((sum, one) => sum + one.koszt, 0)} : null
})
</script>

<template>
  <Transition name="zjazd">
    <button
      v-if="zywiol"
      type="button"
      class="zywiol szklo"
      :class="{trwa: zywiol.trwa, pasek: zywiol.daleko}"
      :style="{'--czesc': zywiol.czesc}"
      :title="tr('Pokaż na mapie')"
      @click="naMapie"
    >
      <span class="znak"><Ikona :znak="zywiol.typ.ikona" /></span>
      <span class="slowa">
        <strong>{{ tr(zywiol.typ.nazwa) }}</strong>
        <span class="miejsce liczba">
          <Ikona znak="strzalka" :style="{rotate: `${zywiol.kat}deg`}" /> {{ zywiol.far
          }}<i v-if="!zywiol.daleko">{{ zywiol.z.miejsce }}</i>
        </span>
      </span>
      <span class="czas liczba" role="timer"
        >{{ zywiol.zegar }}<small v-if="!zywiol.daleko">{{ zywiol.trwa ? tr('do końca') : tr('do uderzenia') }}</small></span
      >
      <span v-if="!zywiol.daleko && !uklad.lezy" class="rada" :class="{dobrze: zywiol.ochrona}">{{
        zywiol.ochrona ?? tr(zywiol.typ.rada)
      }}</span>
    </button>
  </Transition>
  <button v-if="szkody" type="button" class="szkody szklo" @click="openPanel({kind: 'szkody'})">
    <Ikona znak="narzedzia" />
    <strong>{{ tr('Do naprawy: {n}', {n: szkody.n}) }}</strong>
    <span class="liczba">{{ kwota(szkody.zl) }}</span>
  </button>
</template>

<style scoped>
.zywiol {
  --faza: 12px;
  position: relative;
  display: grid;
  grid-template-columns: auto minmax(0, 1fr) auto;
  align-items: center;
  gap: 4px 11px;
  width: 100%;
  margin-top: 8px;
  padding: 15px 14px 12px 12px;
  overflow: hidden;
  border: 0;
  text-align: left;
}

/* Taśma ostrzegawcza u góry: żółta przed uderzeniem, czerwona w trakcie */
.zywiol::before {
  position: absolute;
  inset: 0 0 auto;
  height: 7px;
  background: repeating-linear-gradient(-55deg, var(--tasma, #ffc83d) 0 11px, #1b2338 11px 22px);
  content: '';
}

.zywiol.trwa {
  --tasma: #f0593f;
  background: linear-gradient(100deg, rgb(168 52 32 / 0.9), rgb(17 32 62 / 0.78) 75%);
}

.zywiol::after {
  position: absolute;
  bottom: 0;
  left: 0;
  width: calc(var(--czesc) * 100%);
  height: 4px;
  background: var(--tasma, #ffc83d);
  content: '';
  transition: width 0.3s linear;
}

.znak {
  --ikona: 27px;
  display: grid;
  place-items: center;
  width: 42px;
  height: 42px;
  border-radius: 11px;
  corner-shape: bevel;
  background: var(--tasma, #ffc83d);
  color: #1b2338;
}

.trwa .znak {
  color: #fff;
}

.slowa {
  display: grid;
  gap: 4px;
  min-width: 0;
}

strong {
  overflow: hidden;
  font: 800 25px/0.95 var(--napis);
  text-overflow: ellipsis;
  white-space: nowrap;
}

.miejsce {
  --ikona: 14px;
  display: flex;
  align-items: center;
  gap: 5px;
  min-width: 0;
  color: var(--zolty-j);
  font: 680 18px/1 var(--napis);
  text-overflow: ellipsis;
  white-space: nowrap;
}

.miejsce i {
  overflow: hidden;
  color: #fff;
  text-overflow: ellipsis;
  font-style: normal;
}

.czas {
  display: grid;
  justify-items: end;
  font: 840 32px/0.9 var(--napis);
}

.czas small {
  margin-top: 3px;
  font: 620 15px/1 var(--napis);
  opacity: 0.8;
}

.rada {
  grid-column: 1 / -1;
  margin-top: 5px;
  font-size: 15px;
  line-height: 1.25;
}

.rada.dobrze {
  color: #a8efbf;
  font-weight: 600;
}

/* Daleko stąd: jeden rząd, bo to czyjś inny kapelusz */
.zywiol.pasek {
  width: auto;
  padding: 11px 13px 7px 9px;
}

.pasek .znak {
  --ikona: 19px;
  width: 28px;
  height: 28px;
  border-radius: 8px;
}

.pasek .slowa {
  display: flex;
  align-items: center;
  gap: 9px;
}

.pasek strong {
  font-size: 19px;
}

.pasek .czas {
  font-size: 20px;
}

.szkody {
  --faza: 9px;
  --ikona: 20px;
  display: flex;
  align-items: center;
  gap: 9px;
  min-height: 44px;
  margin-top: 8px;
  padding: 5px 14px 6px 11px;
  border: 0;
  font: 660 18px/1 var(--napis);
}

.szkody strong {
  font: 740 19px/1 var(--napis);
}

.szkody .ikona,
.szkody .liczba {
  color: #ffb4a4;
}

.zywiol:hover,
.szkody:hover {
  filter: brightness(1.12);
}

.zjazd-enter-from,
.zjazd-leave-to {
  opacity: 0;
  translate: -40px 0;
}

.zjazd-enter-active,
.zjazd-leave-active {
  transition:
    opacity 0.3s,
    translate 0.45s var(--sprezyna);
}

.ciasno .zywiol {
  padding-block: 13px 10px;
}

.ciasno strong {
  font-size: 22px;
}

.ciasno .rada {
  font-size: 14px;
}
</style>
