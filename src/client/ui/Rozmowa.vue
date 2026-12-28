<script setup lang="ts">
import {computed, nextTick, useTemplateRef, watch} from 'vue'
import {say, tr} from '../../shared/i18n/tlumacz.ts'
import {krokTeraz} from '../../shared/misje.ts'
import {audio} from '../audio/audio.ts'
import {propozycje, sprawy, trescKroku, zamknij} from '../misje.ts'
import {MODELE} from '../render/models/misje.ts'
import Ikona from './Ikona.vue'
import {sypnijZ} from './konfetti.ts'
import {WYGLAD} from './misje.ts'
import Obraz from './Obraz.vue'
import {liczba} from './slowa.ts'
import Twarz from './Twarz.vue'
import {uklad} from './uklad.ts'

/** Dymek zwierzaka: twarz, imię i jedno, dwa zdania. Nie zatrzymuje gry, a guziki odpowiedzi są tam, gdzie zawsze: pod klawiszem E. */
const p = computed(() => sprawy.plansza)
const oferta = computed(() => propozycje().find(m => m.id === p.value?.oferta))
const kolor = computed(() => (oferta.value ? WYGLAD[oferta.value.rodzina].kolor : p.value?.koniec?.ok === false ? '#8a8f9c' : '#ffc83d'))
const plansza = useTemplateRef('plansza')

watch(
  () => p.value?.nr,
  nr => {
    if (nr === undefined) return
    const {koniec, kto} = p.value!
    if (koniec) {
      if (koniec.ok) void nextTick(() => setTimeout(() => sypnijZ(plansza.value, {ile: 60, sila: 760, rozrzut: 2.6}), 160))
      else audio.play('ui-blad')
    }
    if (kto) audio.play('mamrot', {volume: 0.55})
  }
)
</script>

<template>
  <Transition name="dymek">
    <section
      v-if="p"
      :key="p.nr"
      ref="plansza"
      class="rozmowa sciete"
      :class="{wygrana: p.koniec?.ok, porazka: p.koniec?.ok === false}"
      role="status"
      @click="p.oferta === undefined && zamknij()"
    >
      <Twarz v-if="p.kto" :look="p.kto.look" :kolor="kolor" :wys="uklad.ciasno ? 68 : 92" />
      <span v-else-if="p.rzecz" class="rzecz">
        <Obraz :klucz="`misja:${p.rzecz}`" :ksztalt="MODELE[p.rzecz]" :wys="uklad.ciasno ? 60 : 80" :szer="uklad.ciasno ? 60 : 80" />
      </span>
      <div class="tekst">
        <header v-if="p.koniec">
          <strong>{{ p.koniec.ok ? tr('Załatwione!') : tr('Nie wyszło') }}</strong>
          <span class="cicho">{{ say(p.koniec.title) }}</span>
        </header>
        <header v-else-if="p.kto"><strong>{{ p.kto.name }}</strong> <span class="cicho">{{ say(p.kto.rola) }}</span></header>
        <p v-if="p.koniec?.mowi">{{ say(p.koniec.mowi) }}</p>
        <p :class="{puenta: p.koniec?.mowi}">{{ say(p.text) }}</p>
        <footer v-if="oferta" class="liczba">
          <span class="zadanie"><Ikona :znak="WYGLAD[oferta.rodzina].znak" /> {{ trescKroku(krokTeraz(oferta)!) }}</span>
          <b>{{ liczba(oferta.money) }} zł</b>
        </footer>
        <footer v-else-if="p.koniec?.ok" class="liczba">
          <b>+{{ liczba(p.koniec.money) }} zł</b> <span>{{ tr('+{n} pkt', {n: p.koniec.xp}) }}</span>
        </footer>
      </div>
      <button v-if="p.oferta === undefined" type="button" class="zamknij" :aria-label="tr('Zamknij')" @click.stop="zamknij">
        <Ikona znak="zamknij" />
      </button>
    </section>
  </Transition>
</template>

<style scoped>
.rozmowa {
  --faza: 16px;
  position: absolute;
  z-index: 3;
  bottom: calc(var(--dol) + 192px);
  left: calc(var(--wolne) / 2);
  display: flex;
  align-items: center;
  gap: 16px;
  box-sizing: border-box;
  width: max-content;
  max-width: min(560px, var(--wolne) - 24px);
  min-width: 330px;
  padding: 13px 16px 14px 14px;
  background:
    var(--scianki) center / 100% 100%,
    var(--biel);
  color: var(--druk);
  box-shadow:
    inset 0 2px 0 rgb(255 255 255 / 0.8),
    0 6px 0 var(--papier-c),
    var(--cien);
  pointer-events: auto;
  translate: -50%;
}

.wygrana {
  background:
    var(--scianki) center / 100% 100%,
    #ffe9a8;
  box-shadow:
    inset 0 2px 0 rgb(255 255 255 / 0.8),
    0 6px 0 var(--zolty-c),
    var(--cien);
}

.rzecz {
  flex: none;
  padding: 6px;
  border-radius: 13px;
  corner-shape: bevel;
  background: #dcecf6;
}

.tekst {
  display: grid;
  gap: 4px;
  flex: 1;
  min-width: 0;
}

header {
  display: flex;
  flex-wrap: wrap;
  align-items: baseline;
  gap: 0 9px;
  padding-right: 34px;
}

header strong {
  font: 800 25px/1 var(--napis);
}

header .cicho {
  color: var(--szary);
  font: 640 18px/1 var(--napis);
}

p {
  font-size: 18px;
  font-weight: 560;
  line-height: 1.28;
}

.puenta {
  color: color-mix(in oklab, var(--druk), transparent 22%);
  font-size: 16px;
  font-style: italic;
}

footer {
  --ikona: 19px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 6px 14px;
  margin-top: 4px;
  font: 680 19px/1.1 var(--napis);
}

.zadanie {
  display: flex;
  align-items: center;
  gap: 7px;
}

footer b {
  flex: none;
  font-size: 27px;
  font-weight: 840;
}

.wygrana footer {
  justify-content: flex-start;
}

.zamknij {
  --ikona: 14px;
  position: absolute;
  top: 0;
  right: 0;
  display: grid;
  place-items: center;
  width: 44px;
  height: 44px;
  border: 0;
  background: none;
  color: var(--szary);
}

.dymek-enter-active {
  transition:
    translate 0.5s var(--sprezyna),
    scale 0.5s var(--sprezyna),
    opacity 0.15s;
}

.dymek-enter-from {
  opacity: 0;
  translate: -50% 40px;
  scale: 0.8;
}

.dymek-leave-active {
  position: absolute;
  transition: opacity 0.15s;
}

.dymek-leave-to {
  opacity: 0;
}

.ciasno .rozmowa {
  right: var(--prawo);
  bottom: calc(var(--dol) + 212px);
  left: var(--lewo);
  width: auto;
  max-width: none;
  min-width: 0;
  gap: 12px;
  padding: 11px 12px 12px 11px;
  translate: none;
}

.ciasno .dymek-enter-from {
  translate: 0 40px;
}

.ciasno p {
  font-size: 17px;
}

.ciasno header strong {
  font-size: 22px;
}

.lezy .rozmowa {
  bottom: calc(var(--dol) + 84px);
  left: calc(var(--lewo) + 312px);
}

/* Na telefonie dymek stoi tam, gdzie trzecia podpowiedź */
:global(.ciasno:has(.rozmowa) .podpowiedzi button:nth-of-type(n + 3)) {
  display: none;
}

.ciasno.panel .rozmowa {
  visibility: hidden;
}
</style>
