<script setup lang="ts">
import {computed, ref} from 'vue'
import {howLong} from '../../shared/miasta.ts'
import {NAME_LIMIT} from '../../shared/nazwy.ts'
import {msg, tr} from '../../shared/i18n/tlumacz.ts'
import type {TownNeighbour} from '../../shared/protocol.ts'
import {act, actions, openPanel, serverNow, ui} from '../state.ts'
import {world} from '../world.ts'
import Bilet from './Bilet.vue'
import Ikona from './Ikona.vue'
import {kwota, liczba, rangaMiasta} from './slowa.ts'

/** Sąsiad, z którym miejscowość ma wspólną granicę: połączyć, zaproponować albo odpowiedzieć na propozycję */
const props = defineProps<{town: number; nazwa: string; ludnosc: number; moje: boolean; sasiad: TownNeighbour}>()
const emit = defineEmits<{zmiana: []}>()

const s = computed(() => props.sasiad)
const swoj = computed(() => s.value.owner !== null && s.value.owner === ui.me?.id)
const otwarte = ref(false)
const czeka = ref(false)
/** Większa miejscowość daje nazwę, chyba że ktoś woli inaczej */
const nowa = ref(props.ludnosc >= props.sasiad.population ? props.nazwa : props.sasiad.name)
/** Połączone miasto ma jednego burmistrza, więc ktoś właśnie oddaje urząd */
const rzadzi = computed(() => {
  const m = s.value.mayor
  const ryzyko = s.value.exposed ? tr('Urzędu nie będzie już chronić to, że osadę założył jej burmistrz.') : ''
  if (!m) return ryzyko
  const kto =
    m.id === ui.me?.id ? tr('Burmistrzem będziesz ty, bo masz więcej.') : tr('Burmistrzem będzie {kto}, bo ma więcej.', {kto: m.name})
  return ryzyko ? `${kto} ${ryzyko}` : kto
})
const ranga = computed(() => msg(rangaMiasta(props.ludnosc + s.value.population)))

async function zrob(a: Parameters<typeof act>[0]): Promise<void> {
  if (czeka.value) return
  czeka.value = true
  const wynik = await act(a)
  czeka.value = false
  if (!wynik) return
  otwarte.value = false
  emit('zmiana')
}
const polacz = (): Promise<void> => zrob({t: 'polacz-miasta', town: props.town, with: s.value.id, name: nowa.value, cost: s.value.cost})
/** Numer w odpowiedzi to miejscowość, która proponuje */
const odpowiedz = (town: number, ok: boolean): Promise<void> => zrob({t: 'unia', town, ok})
</script>

<template>
  <li class="sasiad" :class="{prosba: s.theirs && moje}">
    <button type="button" class="glowka" :title="tr('Pokaż {nazwa}', {nazwa: s.name})" @click="openPanel({kind: 'miasto', id: s.id})">
      <b>{{ s.name }}</b>
      <span class="cicho">
        <span>{{ swoj ? tr('też twoje') : s.owner === null ? tr('bez burmistrza') : s.ownerName }}</span>
        <span class="liczba">{{ liczba(s.population) }}</span>
        <Ikona znak="osoba" />
      </span>
    </button>

    <template v-if="moje && s.theirs">
      <p>
        {{
          tr('{kto} proponuje jedno miasto: {nazwa}. Zapłaci {cena}, dawne nazwy zostaną dzielnicami.', {
            kto: s.ownerName,
            nazwa: s.theirs.name,
            cena: kwota(s.theirs.cost)
          })
        }}
        <b v-if="rzadzi">{{ rzadzi }}</b>
      </p>
      <div class="rzad">
        <button type="button" class="guzik pelny" :disabled="czeka" @click="odpowiedz(s.id, true)">
          <Ikona znak="gotowe" /> {{ tr('Łączymy') }}
        </button>
        <button type="button" class="guzik" :disabled="czeka" @click="odpowiedz(s.id, false)">{{ tr('Zostajemy osobno') }}</button>
      </div>
    </template>

    <template v-else-if="moje && s.ours">
      <p>
        {{
          tr('Propozycja „{nazwa}” poczeka na odpowiedź jeszcze {czas}.', {nazwa: s.ours.name, czas: howLong(s.ours.until - serverNow())})
        }}
      </p>
      <button type="button" class="guzik" :disabled="czeka" @click="odpowiedz(town, false)">{{ tr('Wycofaj') }}</button>
    </template>

    <template v-else-if="moje && s.owner !== null">
      <button v-if="!otwarte" type="button" class="guzik" @click="otwarte = true">
        <Ikona znak="miasto" /> {{ tr('Połącz w jedno miasto') }}
      </button>
      <form v-else @submit.prevent="polacz">
        <label :for="`unia-${s.id}`">{{ tr('Jak się będzie nazywać?') }}</label>
        <div class="nazwy">
          <button v-for="n in [nazwa, s.name]" :key="n" type="button" :aria-pressed="nowa === n" @click="nowa = n">{{ n }}</button>
        </div>
        <input
          :id="`unia-${s.id}`"
          v-model="nowa"
          class="pole"
          :maxlength="NAME_LIMIT.miasto"
          autocomplete="off"
          spellcheck="false"
          enterkeyhint="done"
        />
        <p class="cicho">
          {{
            tr('Razem {n} {n|mieszkaniec|mieszkańców|mieszkańców}, czyli {ranga}. Domy, pociągi i ludzie zostają na swoich miejscach.', {
              n: ludnosc + s.population,
              ranga
            })
          }}
        </p>
        <Bilet
          :opis="swoj ? tr('Połącz') : tr('Zaproponuj')"
          :cena="s.cost"
          :powod="nowa.trim() ? undefined : tr('wpisz nazwę')"
          :czeka="czeka"
          @kup="polacz"
        />
        <p v-if="!swoj || rzadzi" class="cicho">
          <template v-if="!swoj">{{ tr('Zapłacisz dopiero, gdy {kto} się zgodzi.', {kto: s.ownerName}) }}{{ ' ' }}</template>
          <b v-if="rzadzi">{{ rzadzi }}</b>
        </p>
      </form>
    </template>

    <p v-else-if="moje" class="cicho">{{ tr('Połączysz je, gdy zostaniesz burmistrzem i tam.') }}</p>
    <button v-if="!moje" type="button" class="guzik" @click="actions.lookAt(world.towns.get(s.id)?.x ?? 0, world.towns.get(s.id)?.y ?? 0)">
      <Ikona znak="oko" /> {{ tr('Pokaż') }}
    </button>
  </li>
</template>

<style scoped>
.sasiad {
  --ikona: 18px;
  display: grid;
  gap: 9px;
  padding: 9px 12px 12px;
  border-radius: 10px;
  corner-shape: bevel;
  background: #fff;
  box-shadow: 0 4px 0 var(--linia);
  line-height: 1.3;
}

/* Propozycja czeka na odpowiedź, więc kartka jest żółta */
.prosba {
  background: #fff0bf;
  box-shadow: 0 4px 0 var(--zolty-c);
}

.glowka {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 10px;
  min-height: 34px;
  padding: 0;
  border: 0;
  background: none;
  color: inherit;
  text-align: left;
}

.glowka b {
  font: 780 24px/1 var(--napis);
}

.glowka .cicho {
  --ikona: 13px;
  display: flex;
  flex: none;
  align-items: center;
  gap: 5px;
  max-width: 60%;
  white-space: nowrap;
  margin: 0;
  font: 640 18px/1 var(--napis);
}

form {
  display: grid;
  gap: 9px;
}

label {
  font: 720 20px/1 var(--napis);
}

.nazwy {
  display: flex;
  flex-wrap: wrap;
  gap: 7px;
}

.nazwy button {
  min-height: 44px;
  padding: 5px 14px;
  border: 0;
  border-radius: 8px;
  corner-shape: bevel;
  background: var(--papier-c);
  color: var(--druk);
  font: 740 20px/1 var(--napis);
}

.nazwy [aria-pressed='true'] {
  background: #2b8056;
  color: #fff;
}

.pole {
  width: 100%;
  min-width: 0;
  font-size: 24px;
}

.guzik {
  justify-self: start;
}

.cicho {
  margin: 0;
}
</style>
