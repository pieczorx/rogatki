<script setup lang="ts">
import {computed, onBeforeUnmount, onMounted, ref} from 'vue'
import {vehicle} from '../../../shared/catalog/vehicles.ts'
import {msg, tr} from '../../../shared/i18n/tlumacz.ts'
import type {TrainSummary} from '../../../shared/protocol.ts'
import {actions, openPanel, ui} from '../../state.ts'
import Arkusz from '../Arkusz.vue'
import Ikona from '../Ikona.vue'
import Model from '../Model.vue'
import {mojePociagi} from '../pamiec.ts'
import {kwota, STATUS} from '../slowa.ts'
import Wjazd from '../Wjazd.vue'
import Zapelnienie from '../Zapelnienie.vue'

const lista = ref<TrainSummary[] | null>(null)
const blad = ref(false)
let zegar = 0

async function odswiez(): Promise<void> {
  const nowa = await mojePociagi()
  blad.value = nowa === null
  if (nowa) lista.value = nowa
}
onMounted(() => {
  void odswiez()
  zegar = window.setInterval(odswiez, 4000)
})
onBeforeUnmount(() => clearInterval(zegar))

/** Kłopoty na górze: to jedyne wiersze, które czegoś chcą od gracza */
const WAGA = {zle: 0, stoi: 1, dobrze: 2} as const
const rzedy = computed(() =>
  (lista.value ?? []).toSorted((a, b) => WAGA[STATUS[a.status].ton] - WAGA[STATUS[b.status].ton] || b.earned - a.earned)
)
const opis = (t: TrainSummary): string => {
  const {tekst} = STATUS[t.status]
  return t.driver ? tr('{stan}, prowadzi {kto}', {stan: msg(tekst), kto: t.driver}) : tr(tekst)
}
const razem = computed(() => rzedy.value.reduce((s, t) => s + t.earned, 0))
const klopoty = computed(() => rzedy.value.filter(t => STATUS[t.status].ton === 'zle').length)
</script>

<template>
  <Arkusz :tytul="tr('Moje pociągi')" :podtytul="lista?.length ? tr('Razem zarobiły {cena}', {cena: kwota(razem)}) : undefined">
    <section class="sekcja">
      <p v-if="klopoty" class="uwaga odstep">
        <Ikona znak="narzedzia" /> {{ tr('{n} {n|pociąg potrzebuje|pociągi potrzebują|pociągów potrzebuje} pomocy', {n: klopoty}) }}
      </p>
      <ul v-if="rzedy.length">
        <li v-for="(t, i) in rzedy" :key="t.id">
          <button
            type="button"
            class="wiersz"
            :data-start="i === 0 || undefined"
            :title="tr('Pokaż: {nazwa}', {nazwa: tr(t.name)})"
            @click="actions.lookAt(t.x, t.y)"
          >
            <Model :pojazd="vehicle(t.type)" :ludzie="t.seats ? t.people / t.seats : 0" :szer="122" :wys="54" przytnij />
            <span class="nazwa">
              {{ tr(t.name) }}
              <small :class="STATUS[t.status].ton">{{ opis(t) }}</small>
              <Zapelnienie v-if="t.cargo && !t.people" class="pelnia" :ile="t.cargo.amount" :miejsc="t.cargo.room" towar maly />
              <Zapelnienie v-else-if="t.seats" class="pelnia" :ile="t.people" :miejsc="t.seats" maly />
            </span>
            <b class="liczba">{{ kwota(t.earned) }}</b>
          </button>
          <button
            type="button"
            class="wejdz"
            :aria-label="tr('Otwórz {nazwa}', {nazwa: tr(t.name)})"
            @click="openPanel({kind: 'pociag', id: t.id})"
          >
            <Ikona znak="dalej" />
          </button>
        </li>
      </ul>
      <p v-else-if="blad">{{ tr('Lista nie przyszła. Spróbujemy znowu za chwilę.') }}</p>
      <p v-else-if="lista">
        {{
          !ui.me?.stats.linia
            ? tr('Połącz torem dwa przystanki, a pierwsza drezyna przyjedzie sama i za darmo.')
            : tr('Żaden pociąg teraz nie jeździ. Następny czeka w kasie na przystanku.')
        }}
      </p>
      <p v-else class="cicho">{{ tr('Szukamy pociągów…') }}</p>
    </section>
    <section v-if="rzedy.length" class="sekcja">
      <Wjazd />
    </section>
  </Arkusz>
</template>

<style scoped>
.odstep {
  margin-bottom: 6px;
}

li {
  display: flex;
  align-items: stretch;
}

li + li {
  margin-top: 10px;
}

.wiersz {
  flex: 1;
  min-width: 0;
  min-height: 72px;
  margin: 0;
  padding: 6px 12px 7px 9px;
}

.nazwa {
  flex: 1;
  min-width: 0;
  font: 720 22px/1 var(--napis);
}

small {
  display: block;
  margin-top: 4px;
  color: var(--szary);
  font: 600 18px/1.05 var(--napis);
}

.pelnia {
  margin-top: 6px;
}

small.dobrze {
  color: var(--zielen-c);
}

small.zle {
  color: var(--czerwien-c);
  font-weight: 750;
}

b {
  font: 760 21px/1 var(--napis);
  white-space: nowrap;
}

.wejdz {
  --ikona: 18px;
  display: grid;
  flex: none;
  place-items: center;
  width: 44px;
  margin-right: -10px;
  border: 0;
  background: none;
  color: var(--granat);
}

.wejdz:hover {
  translate: 3px 0;
}
</style>
