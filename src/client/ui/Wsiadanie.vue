<script setup lang="ts">
import {computed, onBeforeUnmount, onMounted, ref} from 'vue'
import {tr} from '../../shared/i18n/tlumacz.ts'
import {kierunek} from '../../shared/kursy.ts'
import {odwolanie, type Pojazd, wsiadanie} from '../wsiadanie.ts'
import Ikona from './Ikona.vue'
import Klawisz from './Klawisz.vue'
import TarczaLinii from './TarczaLinii.vue'
import {nazwaCelu} from './pamiec.ts'

/** Pojazd stoi, a gracz czeka na peronie: za chwilę wsiądzie sam, chyba że się ruszy albo powie, że zostaje */
const teraz = computed(() => wsiadanie.teraz)
const zegar = ref(performance.now())
let miernik = 0
onMounted(() => (miernik = window.setInterval(() => (zegar.value = performance.now()), 80)))
onBeforeUnmount(() => clearInterval(miernik))

const sekund = computed(() => (teraz.value ? Math.max(1, Math.ceil((teraz.value.do - zegar.value) / 1000)) : 0))
const czesc = computed(() => {
  const t = teraz.value
  return t ? Math.min(1, Math.max(0, (zegar.value - t.od) / (t.do - t.od))) : 0
})
/** Ludzie wsiadają po numerze i kierunku, a nazwa składu jest tylko dla kogoś, kto go kupił */
const dokad = ({info}: Pojazd): string => {
  const cel = kierunek(info)
  return cel ? nazwaCelu(cel) : tr(info.name)
}
/** Trzech naraz na jednym peronie i tak nikt nie przeczyta */
const inne = computed(() => teraz.value?.inne.slice(0, 2) ?? [])
</script>

<template>
  <Transition name="wsiada">
    <section v-if="teraz" class="wsiadanie tablica" role="status">
      <div class="ten">
        <TarczaLinii :linia="teraz.pojazd.info.linia" :layer="teraz.pojazd.info.layer" />
        <div class="opis">
          <small>{{ tr('Zaraz wsiądziesz') }}</small>
          <b class="nazwa"><Ikona znak="dalej" /> {{ dokad(teraz.pojazd) }}</b>
        </div>
        <span class="tarcza liczba" :style="{'--czesc': czesc}" aria-hidden="true">{{ sekund }}</span>
        <button type="button" class="guzik" @click="odwolanie.odwolaj()">{{ tr('Zostaję') }} <Klawisz k="X" pad="kolko" /></button>
      </div>
      <div v-if="inne.length" class="inne">
        <span>{{ tr('A może ten?') }}</span>
        <button v-for="p in inne" :key="p.id" type="button" class="drugi" @click="odwolanie.wybierz(p.id)">
          <TarczaLinii :linia="p.info.linia" :layer="p.info.layer" :wys="36" /> <b class="nazwa">{{ dokad(p) }}</b>
        </button>
      </div>
    </section>
  </Transition>
</template>

<style scoped>
.wsiadanie {
  display: grid;
  gap: 9px;
  max-width: 100%;
  padding: 11px 16px 9px 14px;
  pointer-events: auto;
}

.ten,
.inne {
  display: flex;
  align-items: center;
  gap: 14px;
  min-width: 0;
}

.inne {
  flex-wrap: wrap;
  gap: 8px;
  padding-top: 9px;
  border-top: 2px solid rgb(255 255 255 / 0.2);
  color: #d5e0f2;
  font: 650 19px/1 var(--napis);
}

.drugi {
  display: flex;
  align-items: center;
  gap: 9px;
  min-width: 0;
  max-width: 260px;
  min-height: 46px;
  padding: 4px 12px 4px 5px;
  border: 0;
  border-radius: 10px;
  corner-shape: bevel;
  background: rgb(255 255 255 / 0.14);
  color: #fff;
}

.drugi:hover {
  background: rgb(255 255 255 / 0.26);
}

.drugi b {
  font: 720 20px/1.1 var(--napis);
}

/* Kółko dopełnia się razem z czekaniem, więc widać, ile zostało, bez czytania cyfry */
.tarcza {
  display: grid;
  flex: none;
  place-items: center;
  width: 54px;
  height: 54px;
  border-radius: 50%;
  background:
    radial-gradient(closest-side, var(--granat) 74%, transparent 76%),
    conic-gradient(var(--zolty) calc(var(--czesc) * 1turn), rgb(255 255 255 / 0.22) 0);
  color: var(--zolty);
  font: 800 30px/1 var(--napis);
}

.opis {
  --ikona: 17px;
  display: grid;
  flex: 1;
  gap: 4px;
  min-width: 0;
}

.opis b {
  font: 780 27px/1.05 var(--napis);
}

.opis small {
  color: #d5e0f2;
  font: 650 18px/1 var(--napis);
}

.nazwa {
  overflow: hidden;
  min-width: 0;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.nazwa .ikona {
  display: inline-block;
  vertical-align: -1px;
}

.guzik {
  flex: none;
}

.wsiada-enter-active,
.wsiada-leave-active {
  transition:
    translate 0.35s var(--sprezyna),
    opacity 0.2s;
}

.wsiada-enter-from,
.wsiada-leave-to {
  translate: 0 24px;
  opacity: 0;
}

@media (prefers-reduced-motion: reduce) {
  .wsiada-enter-active,
  .wsiada-leave-active {
    transition: opacity 0.2s;
  }

  .wsiada-enter-from,
  .wsiada-leave-to {
    translate: none;
  }
}

.ciasno .wsiadanie {
  max-width: calc(100vw - 24px);
  padding-inline: 10px 11px;
}

.ciasno .ten {
  gap: 9px;
}

/* Na telefonie długa nazwa łamie się na dwie linie, bo urwana nie mówi, dokąd się jedzie */
.ciasno .opis b {
  display: -webkit-box;
  font-size: 22px;
  white-space: normal;
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 2;
}

.ciasno .tarcza {
  width: 42px;
  height: 42px;
  font-size: 23px;
}
</style>
