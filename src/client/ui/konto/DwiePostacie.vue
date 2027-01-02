<script setup lang="ts">
import {computed, ref} from 'vue'
import type {Karta, Wybor} from '../../../shared/konto.ts'
import {say, tr} from '../../../shared/i18n/tlumacz.ts'
import {decyduj, konto, odNowa} from '../../konto.ts'
import Flaga from '../Flaga.vue'
import Ikona from '../Ikona.vue'
import Miniatura from '../Miniatura.vue'
import Pewne from '../Pewne.vue'
import {ile, kwota} from '../slowa.ts'

/** Na koncie jest już ktoś inny niż tutaj: obie postacie obok siebie i trzy wyjścia */
const props = defineProps<{wybor: Wybor}>()

/** Czyje imię i wygląd zostają po połączeniu */
const twarz = ref<'konto' | 'tu'>('konto')

/** Tylko to, co naprawdę jest: zera nikomu nie pomogą wybrać */
const majatek = (k: Karta): string[] => [
  ...(k.budynki ? [ile(k.budynki, 'budynek', 'budynki', 'budynków')] : []),
  ...(k.dzialki ? [ile(k.dzialki, 'działka', 'działki', 'działek')] : []),
  ...(k.stacje ? [ile(k.stacje, 'przystanek', 'przystanki', 'przystanków')] : []),
  ...(k.pociagi ? [ile(k.pociagi, 'pociąg', 'pociągi', 'pociągów')] : []),
  ...(k.auta ? [ile(k.auta, 'auto', 'auta', 'aut')] : []),
  ...(k.statki ? [ile(k.statki, 'statek', 'statki', 'statków')] : []),
  ...(k.stemple ? [ile(k.stemple, 'stempel', 'stemple', 'stempli')] : [])
]

const karty = computed(() => [
  {id: 'konto' as const, podpis: props.wybor.dwaKonta ? tr('Na tamtym koncie') : tr('Na koncie'), k: props.wybor.konto},
  {id: 'tu' as const, podpis: tr('Na tym urządzeniu'), k: props.wybor.tu}
])
const razem = computed(() => [
  tr('Poziom {n}', {n: props.wybor.razem.level}),
  kwota(props.wybor.razem.money),
  ...majatek(props.wybor.razem)
])
</script>

<template>
  <div class="dwie">
    <p>
      {{
        wybor.dwaKonta
          ? tr('Tamto konto ma już swoją postać. Można je połączyć.')
          : tr('Na tym koncie ktoś już mieszka. Można was połączyć.')
      }}
    </p>

    <div class="karty" role="radiogroup" :aria-label="tr('Czyje imię i wygląd zostaje')">
      <button
        v-for="{id, podpis, k} in karty"
        :key="id"
        type="button"
        class="karta"
        role="radio"
        :aria-checked="twarz === id"
        :disabled="!!wybor.czemu"
        @click="twarz = id"
      >
        <span class="podpis">{{ podpis }}</span>
        <span class="obraz"><Miniatura :look="k.look" /></span>
        <b class="imie"><Flaga :kraj="k.country" /> {{ k.name }}</b>
        <span class="liczba poziom">{{ tr('Poziom {n}', {n: k.level}) }}</span>
        <span class="liczba kasa">{{ kwota(k.money) }}</span>
        <span v-for="co in majatek(k)" :key="co" class="liczba co">{{ co }}</span>
        <span v-if="!majatek(k).length" class="co">{{ tr('Majątek: sama postać') }}</span>
        <Ikona v-if="twarz === id && !wybor.czemu" class="ptaszek" znak="gotowe" />
      </button>
    </div>

    <template v-if="!wybor.czemu">
      <button type="button" class="plakat polacz" data-start :disabled="konto.czeka" @click="decyduj('polacz', twarz)">
        <strong>{{ tr('Połącz obie') }}</strong>
        <span class="liczba">{{ razem.join(', ') }}</span>
      </button>
      <p class="cicho">
        {{ tr('Cały majątek trafia do jednej postaci, a poziom zostaje wyższy. Imię i wygląd bierze z zaznaczonej karty.') }}
      </p>
    </template>
    <p v-else class="uwaga"><Ikona znak="klodka" /> {{ say(wybor.czemu) }}</p>

    <div class="reszta">
      <Pewne
        ikona="osoba"
        :opis="wybor.dwaKonta ? tr('Przejdź na tamto konto') : tr('Zostaw tylko tę z konta')"
        :pytanie="wybor.dwaKonta ? tr('Tak, przesiadam się') : tr('Tak, żegnam tę stąd')"
        :disabled="konto.czeka"
        @tak="decyduj('konto', 'konto')"
      />
      <Pewne
        v-if="!wybor.dwaKonta"
        ikona="telefon"
        :opis="tr('Zostaw tylko tę stąd')"
        :pytanie="tr('Tak, żegnam tę z konta')"
        :disabled="konto.czeka"
        @tak="decyduj('tu', 'tu')"
      />
      <button type="button" class="guzik" :disabled="konto.czeka" @click="odNowa">{{ tr('Nie teraz') }}</button>
    </div>
  </div>
</template>

<style scoped>
.dwie {
  display: grid;
  gap: 13px;
}

.karty {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 10px;
}

.karta {
  position: relative;
  display: flex;
  flex-direction: column;
  align-items: center;
  min-width: 0;
  padding: 9px 8px 12px;
  border: 0;
  border-radius: 14px;
  corner-shape: bevel;
  background: #fff;
  box-shadow: 0 4px 0 var(--linia);
  font: 640 18px/1.18 var(--napis);
  text-align: center;
}

.karta[aria-checked='true']:not(:disabled) {
  background: var(--zolty);
  box-shadow: 0 4px 0 var(--zolty-c);
}

.karta:disabled {
  cursor: var(--mysz);
}

.podpis {
  margin-bottom: 7px;
  font: 700 17px/1 var(--napis);
}

.obraz {
  width: 100%;
  height: 148px;
  overflow: hidden;
  border-radius: 9px;
  background: #cfe4ea;
  corner-shape: bevel;
}

.imie {
  max-width: 100%;
  margin-top: 8px;
  font: 780 24px/1 var(--napis);
  overflow-wrap: anywhere;
}

.poziom,
.kasa {
  font-weight: 740;
  font-size: 20px;
}

.ptaszek {
  --ikona: 20px;
  position: absolute;
  top: 5px;
  right: 7px;
}

.polacz {
  display: grid;
  gap: 5px;
  width: 100%;
  padding: 13px 16px 14px;
  border: 0;
  text-align: center;
  transition: translate 0.3s var(--sprezyna);
}

.polacz:hover:not(:disabled) {
  translate: 0 -1px;
}

.polacz:active:not(:disabled) {
  translate: 0 3px;
  transition-duration: 0.05s;
}

.polacz:disabled {
  opacity: 0.6;
}

.polacz strong {
  font: 820 29px/0.95 var(--napis);
}

.polacz span {
  font: 640 18px/1.15 var(--napis);
  text-wrap: balance;
}

.reszta {
  display: grid;
  gap: 6px;
}

.reszta :deep(.guzik) {
  flex: 1;
  justify-content: center;
  color: var(--granat);
}

.reszta :deep(.guzik.grozny.pelny) {
  color: #fff;
}
</style>
