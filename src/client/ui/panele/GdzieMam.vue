<script setup lang="ts">
import {computed, onBeforeUnmount, onMounted, ref, shallowRef} from 'vue'
import {buildingType} from '../../../shared/catalog/buildings.ts'
import {STOPS} from '../../../shared/catalog/przystanki.ts'
import {tr} from '../../../shared/i18n/tlumacz.ts'
import type {CoMam, IleMam, MojaSztuka} from '../../../shared/protocol.ts'
import {nawiguj} from '../../podroz.ts'
import {act, openPanel} from '../../state.ts'
import Arkusz from '../Arkusz.vue'
import {gdzie} from '../garaz.ts'
import Ikona from '../Ikona.vue'
import {odleglosc} from '../slowa.ts'

/** Gdzie stoją moje sztuki jednego rodzaju, od najbliższej. Otwiera to tabliczka „masz” ze sklepu. */
const props = defineProps<{co: CoMam; type: string}>()
const mam = shallowRef<IleMam | null>(null)
const budynek = computed(() => (props.co === 'budynki' ? buildingType(props.type) : null))
const nazwa = computed(() => tr(budynek.value?.name ?? STOPS.get(props.type)?.name ?? ''))
const rozmiar = computed(() => budynek.value?.size ?? 2)

/** Imperium ma setki domów, a na ekranie mieści się kilka, więc reszta dochodzi po trochu */
const PORCJA = 40
const ile = ref(PORCJA)

/** Gracz może w tym czasie jechać, więc odległości idą za nim */
const tyk = ref(0)
let zegar = 0
onMounted(async () => {
  zegar = window.setInterval(() => tyk.value++, 1000)
  const wynik = await act({t: 'ile-mam', co: props.co, type: props.type})
  if (wynik) mam.value = wynik.mam ?? null
})
onBeforeUnmount(() => clearInterval(zegar))

const lista = computed(() => {
  void tyk.value
  return (mam.value?.lista ?? []).slice(0, ile.value).map(s => ({...s, ...gdzie(s)}))
})
const razem = computed(() => mam.value?.ile[props.type] ?? [0, 0])
const reszta = computed(() => (mam.value?.lista?.length ?? 0) - lista.value.length)
const podtytul = computed(() => {
  if (!mam.value) return ''
  const [stoi, budowa] = razem.value
  return budowa ? tr('Masz {n}, w budowie {b}', {n: stoi, b: budowa}) : tr('Masz {n}', {n: stoi})
})

/** Przystanek ma własną nazwę, a budynek nazywa się tak jak jego miejscowość */
const tytul = (s: MojaSztuka): string => s.name ?? s.miasto ?? tr('Za miastem')
const opis = (s: MojaSztuka): string => s.name ?? (s.miasto ? `${nazwa.value}, ${s.miasto}` : nazwa.value)
const naMapie = (s: MojaSztuka): void => openPanel({kind: 'mapa', x: s.x, y: s.y, nazwa: opis(s), rozmiar: rozmiar.value})
</script>

<template>
  <Arkusz :tytul="nazwa" :podtytul="podtytul">
    <ul v-if="mam" class="sekcja" :aria-label="tr('Gdzie to mam')">
      <li v-for="s in lista" :key="s.id" class="sztuka sciete">
        <div class="co">
          <b>{{ tytul(s) }}</b>
          <span class="droga liczba">
            <Ikona znak="strzalka" :style="{rotate: `${s.kat}deg`}" /> {{ s.far < 2 ? s.napis : odleglosc(s.far) }}
            <em v-if="s.budowa"><Ikona znak="buduj" /> {{ tr('w budowie') }}</em>
          </span>
        </div>
        <button type="button" class="guzik" :aria-label="tr('Pokaż na mapie')" :title="tr('Pokaż na mapie')" @click="naMapie(s)">
          <Ikona znak="mapa" />
        </button>
        <button type="button" class="guzik" @click="nawiguj(s.x, s.y, opis(s), rozmiar)">
          <Ikona znak="strzalka" /> {{ tr('Nawiguj') }}
        </button>
      </li>
      <li v-if="!lista.length" class="cicho">{{ tr('Nic takiego już tu nie stoi.') }}</li>
      <li v-if="reszta > 0">
        <button type="button" class="guzik wiecej" @click="ile += PORCJA">
          {{ tr('Pokaż dalsze, zostało {n}', {n: reszta + (mam.dalej ?? 0)}) }}
        </button>
      </li>
      <li v-else-if="mam.dalej" class="cicho">{{ tr('Jeszcze {n} stoi dalej stąd.', {n: mam.dalej}) }}</li>
    </ul>
    <template #dol>
      <button type="button" class="guzik" @click="openPanel(co === 'budynki' ? {kind: 'budynki'} : {kind: 'przystanki'})">
        <Ikona znak="wstecz" /> {{ tr('Wróć do sklepu') }}
      </button>
    </template>
  </Arkusz>
</template>

<style scoped>
.sekcja {
  display: grid;
  gap: 8px;
}

.sztuka {
  --faza: 10px;
  display: grid;
  grid-template-columns: minmax(0, 1fr) auto auto;
  align-items: center;
  gap: 8px;
  padding: 8px 10px 6px 14px;
  background: #fff;
  box-shadow: 0 3px 0 var(--linia);
}

.co {
  display: grid;
  gap: 5px;
}

b {
  overflow: hidden;
  font: 760 22px/1.05 var(--napis);
  text-overflow: ellipsis;
}

.droga {
  --ikona: 15px;
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 4px 7px;
  font: 680 19px/1 var(--napis);
}

em {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  margin-left: 5px;
  color: var(--granat-j);
  font-style: normal;
}

.sztuka .guzik {
  --ikona: 19px;
  padding-inline: 12px;
}

.wiecej {
  width: 100%;
}
</style>
