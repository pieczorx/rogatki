<script setup lang="ts">
import {computed} from 'vue'
import type {Goods} from '../../../shared/catalog/types.ts'
import {vehicle} from '../../../shared/catalog/vehicles.ts'
import {say, tr} from '../../../shared/i18n/tlumacz.ts'
import type {TrainInfo} from '../../../shared/protocol.ts'
import {przegrodyOf} from '../../../shared/wagony.ts'
import {act, actions} from '../../state.ts'
import Ikona from '../Ikona.vue'
import {nazwaCelu} from '../pamiec.ts'
import Rzecz from '../Rzecz.vue'
import {liczba} from '../slowa.ts'
import {czemuUtknal, dokadTowar, nazwaTowaru, odswiezSurowce, sledzSurowce, surowce, zastoj} from '../surowce.ts'
import Miarka from './Miarka.vue'

/**
 * Co wiozą wagony towarowe: ile czego, skąd i dokąd. Przegrody z tym samym towarem z tej samej stacji są jednym wierszem.
 * `stoi`: pojazd jest na przystanku, więc można go rozładować.
 */
const props = defineProps<{t: TrainInfo; moj: boolean; stoi?: boolean}>()
sledzSurowce()

const wagony = computed(() => props.t.cars.filter(c => vehicle(c.type).cargo).map(przegrodyOf))
const puste = computed(() => wagony.value.filter(w => !w.some(p => p.load)).length)
const ladunki = computed(() => {
  const razem = new Map<string, {g: Goods; n: number; miejsce: number; z: number | undefined}>()
  for (const {load, from, room: miejsce} of wagony.value.flat()) {
    if (!load) continue
    const klucz = `${load.goods} ${from}`
    const mam = razem.get(klucz)
    if (mam) {
      mam.n += load.amount
      mam.miejsce += miejsce
    } else razem.set(klucz, {g: load.goods, n: load.amount, miejsce, z: from})
  }
  void surowce.value
  return [...razem].map(([klucz, l]) => ({
    ...l,
    klucz,
    cel: props.moj ? dokadTowar(props.t, l.g) : null,
    zastoj: props.t.zastoj?.goods === l.g ? props.t.zastoj : zastoj('pojazd', props.t.id, l.g)
  }))
})
const utknal = computed(() => ladunki.value.find(l => l.zastoj)?.zastoj)
/** Maszynista sam wie, gdzie wyładować. Kto prowadzi sam, decyduje na każdym przystanku. */
const mozeWyladowac = computed(() => !!utknal.value || (props.stoi && ladunki.value.length > 0 && props.t.driver?.kind !== 'maszynista'))
/** Pusty skład jedzie obok pełnej rampy, bo nikt na trasie nie bierze tego towaru. Bez tego zdania wygląda to na zepsutą grę. */
const czekaNaRampie = computed(() =>
  props.moj && !ladunki.value.length ? surowce.value?.zastoje?.find(z => z.co === 'przystanek' && props.t.stops.includes(z.id)) : undefined
)
async function wyladuj(): Promise<void> {
  if (await act({t: 'wyladuj', train: props.t.id})) await odswiezSurowce()
}
</script>

<template>
  <section v-if="wagony.length" class="sekcja">
    <h3>
      {{ tr('Co wiezie') }}
      <small v-if="ladunki.length && puste">{{ tr('{n} {n|pusty wagon|puste wagony|pustych wagonów}', {n: puste}) }}</small>
    </h3>
    <ul v-if="ladunki.length">
      <li v-for="l in ladunki" :key="l.klucz">
        <Rzecz :towar="l.g" :wys="42" />
        <span class="srodek">
          <span class="nazwa"
            >{{ nazwaTowaru(l.g) }} <b class="liczba">{{ liczba(l.n) }}<small>/{{ liczba(l.miejsce) }}</small></b></span
          >
          <Miarka :ile="l.n" :miejsce="l.miejsce" wozi />
          <span v-if="l.zastoj" class="droga zle">{{ czemuUtknal(l.zastoj) }}</span>
          <span v-else-if="l.z !== undefined || l.cel !== null" class="droga">
            <template v-if="l.z !== undefined">{{ nazwaCelu(l.z) }}</template>
            <Ikona znak="dalej" />
            <template v-if="l.cel !== null">{{ nazwaCelu(l.cel) }}</template>
            <template v-else>{{ tr('gdzie ktoś to weźmie') }}</template>
          </span>
        </span>
      </li>
    </ul>
    <template v-else-if="czekaNaRampie">
      <p class="droga zle">{{ say(czekaNaRampie.powod) }}</p>
      <div v-if="czekaNaRampie.gdzie" class="rzad">
        <button type="button" class="guzik" @click="actions.lookAt(czekaNaRampie.gdzie.x + 0.5, czekaNaRampie.gdzie.y + 0.5)">
          <Ikona znak="oko" /> {{ tr('Pokaż miejsce') }}
        </button>
      </div>
    </template>
    <p v-else class="cicho">
      {{
        t.layer === 'bus'
          ? tr('Skrzynia jest pusta. Towar ładuje się sam na rampie obok kopalni, fabryki albo magazynu.')
          : tr('Wagony są puste. Towar wsiada sam na przystanku obok kopalni, fabryki albo magazynu.')
      }}
    </p>
    <div v-if="moj && mozeWyladowac" class="rzad">
      <button type="button" class="guzik" :class="{pelny: utknal}" @click="wyladuj">
        <Ikona znak="towary" /> {{ tr('Wyładuj na rampę') }}
      </button>
      <button v-if="utknal?.gdzie" type="button" class="guzik" @click="actions.lookAt(utknal.gdzie.x + 0.5, utknal.gdzie.y + 0.5)">
        <Ikona znak="oko" /> {{ tr('Pokaż miejsce') }}
      </button>
    </div>
  </section>
</template>

<style scoped>
li {
  display: grid;
  grid-template-columns: 42px minmax(0, 1fr);
  align-items: center;
  gap: 12px;
  padding: 7px 0;
}

li + li {
  border-top: 2px solid var(--papier-c);
}

.srodek {
  display: grid;
  gap: 5px;
}

.nazwa {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  font: 720 21px/1 var(--napis);
}

.nazwa b {
  font-size: 23px;
  font-weight: 820;
}

small {
  color: var(--szary);
  font: 620 18px/1 var(--napis);
}

.droga {
  --ikona: 11px;
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 2px 6px;
  color: var(--szary);
  font: 640 18px/1.15 var(--napis);
}

.zle {
  color: var(--czerwien-c);
}

.rzad {
  --ikona: 20px;
  margin-top: 12px;
}
</style>
