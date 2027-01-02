<script setup lang="ts">
import {computed, onBeforeUnmount, onMounted, ref, shallowRef} from 'vue'
import {autoType} from '../../../shared/catalog/auta.ts'
import {ITEMS} from '../../../shared/catalog/rzeczy.ts'
import {tr} from '../../../shared/i18n/tlumacz.ts'
import {DOOR, FUELS, resale, towPrice} from '../../../shared/jazda.ts'
import type {AutoInfo} from '../../../shared/protocol.ts'
import {theftBan} from '../../../shared/skutki-budynkow.ts'
import {autoModel} from '../../render/auta/index.ts'
import {wBaku} from '../../ladowanie.ts'
import {act, openPanel, ui} from '../../state.ts'
import {world} from '../../world.ts'
import Arkusz from '../Arkusz.vue'
import Bilet from '../Bilet.vue'
import {gdzieAuto, kierowca, oLadowaniu, ukradnij} from '../garaz.ts'
import Ikona from '../Ikona.vue'
import Obraz from '../Obraz.vue'
import Pasek from '../Pasek.vue'
import Pewne from '../Pewne.vue'
import Rejestracja from '../Rejestracja.vue'
import Szkoda from '../Szkoda.vue'
import {kwota, liczba} from '../slowa.ts'

const props = defineProps<{id: number}>()

/** Auta z okolicy zna przeglądarka, a o swoje z drugiego końca kraju trzeba zapytać serwer */
const info = shallowRef<AutoInfo | null>(null)
const tyk = ref(0)
async function odswiez(): Promise<void> {
  const blisko = world.autos.get(props.id)?.info
  info.value = blisko ?? (await act({t: 'auta'}))?.autos?.find(a => a.id === props.id) ?? null
  tyk.value++
}
let zegar = 0
onMounted(() => {
  void odswiez()
  zegar = window.setInterval(odswiez, 1000)
})
onBeforeUnmount(() => clearInterval(zegar))

const typ = computed(() => (info.value ? autoType(info.value.type) : null))
const moje = computed(() => info.value?.owner === ui.me?.id)
const gdzie = computed(() => (void tyk.value, info.value ? gdzieAuto(info.value) : null))
const zajete = computed(() => (info.value ? kierowca(info.value) : null))
const siedze = computed(() => ui.me?.auto === props.id)
const paliwo = computed(() => (typ.value ? FUELS[typ.value.fuel] : null))
/** Na kablu przybywa z każdą sekundą, a wiadomość z serwera przychodzi tylko co jakiś czas */
const bak = computed(() => (void tyk.value, info.value ? wBaku(info.value) : 0))
const kabel = computed(() => (void tyk.value, info.value ? oLadowaniu(info.value) : null))
const zapas = computed(() => (paliwo.value ? (ui.me?.items[paliwo.value.can] ?? 0) : 0))
/** Przy komisariacie nikt nie kradnie, więc przycisk mówi to od razu */
const zakaz = computed(() => {
  const a = world.autos.get(props.id)
  return (void tyk.value, a ? theftBan(a.x, a.y, world.buildings.values()) : null)
})
const przyDrzwiach = computed(() => (gdzie.value?.far ?? 99) <= DOOR)

async function wsiadz(): Promise<void> {
  if (await act({t: 'wsiadz-auto', auto: props.id})) openPanel(null)
}
async function sprzedaj(): Promise<void> {
  if (await act({t: 'sprzedaj-auto', auto: props.id})) openPanel(null)
}
async function kradnij(): Promise<void> {
  if (await ukradnij(props.id)) openPanel(null)
}
const odlacz = async (): Promise<void> => void ((await act({t: 'tankuj', stand: info.value!.lad!.stand, auto: props.id})) && odswiez())
const laweta = async (): Promise<void> => void ((await act({t: 'laweta', auto: props.id})) && odswiez())
const dolej = async (): Promise<void> => void ((await act({t: 'uzyj', item: paliwo.value!.can})) && odswiez())
</script>

<template>
  <Arkusz
    v-if="info && typ && paliwo"
    :tytul="tr(typ.name)"
    :podtytul="moje ? tr(typ.joke) : tr('Właściciel: {kto}', {kto: info.ownerName})"
  >
    <template #gora>
      <div class="niebo">
        <Obraz
          :klucz="`auto|${info.type}|${info.color}`"
          :ksztalt="() => autoModel(info!.type, info!.color)"
          :szer="270"
          :wys="130"
          widok="skos"
          :opis="tr(typ.name)"
        />
        <Rejestracja :numer="info.plate" :fuel="typ.fuel" />
      </div>
    </template>

    <section class="sekcja">
      <Pasek
        :nazwa="tr(paliwo.name)"
        :ile="bak"
        :maks="1"
        :napis="bak ? `${kabel ? `${Math.floor(bak * 100)}%, ` : ''}${liczba((bak * typ.range) / 100)} km` : tr('pusto')"
      />
      <p v-if="kabel" class="gdzie kabel" :class="{zle: kabel.zle}"><Ikona znak="trakcja" /> {{ kabel.napis }}</p>
      <p class="gdzie">
        <Ikona v-if="!siedze && gdzie" znak="strzalka" :style="{rotate: `${gdzie.kat}deg`}" />
        {{ zajete ?? gdzie?.napis }}
      </p>
      <div v-if="moje && !siedze" class="rzad">
        <button v-if="przyDrzwiach && !zajete" type="button" class="guzik pelny" data-start @click="wsiadz">
          <Ikona znak="auto" /> {{ tr('Wsiądź', undefined, 'auto') }}
        </button>
        <button v-if="info.lad && przyDrzwiach" type="button" class="guzik" @click="odlacz">
          <Ikona znak="zamknij" /> {{ tr('Odłącz') }}
        </button>
        <button v-if="zapas && przyDrzwiach && bak < 0.99" type="button" class="guzik" @click="dolej">
          <Ikona znak="plus" /> {{ tr(ITEMS.get(paliwo.can)!.name) }} ({{ zapas }})
        </button>
      </div>
    </section>

    <section v-if="info.plonie" class="sekcja">
      <p class="gdzie kabel zle"><Ikona znak="plomien" /> {{ tr('Pali się. Potrwa to, ale auto wróci.') }}</p>
    </section>
    <Szkoda v-if="info.szkoda" :id="id" co="auto" :szkoda="info.szkoda" :moja="moje" @zmiana="odswiez()" />

    <section v-if="!moje && przyDrzwiach && !zajete && info.owner" class="sekcja">
      <Pewne ikona="klodka" :opis="tr('Ukradnij')" :pytanie="tr('Policja goni od razu. Na pewno?')" :disabled="!!zakaz" @tak="kradnij" />
      <p v-if="zakaz" class="zakaz">{{ tr(zakaz) }}</p>
    </section>

    <section v-if="moje" class="sekcja">
      <Bilet
        :opis="bak > 0.08 ? tr('Laweta pod dom') : tr('Laweta na stację')"
        :cena="towPrice(typ)"
        :powod="ui.me?.wanted ? tr('nie w trakcie pościgu') : zajete && !siedze ? tr('ktoś nim jeździ') : undefined"
        @kup="laweta"
      />
    </section>

    <template v-if="moje" #dol>
      <Pewne
        ikona="kosz"
        :opis="tr('Sprzedaj za {cena}', {cena: kwota(resale(typ))})"
        :pytanie="tr('Na pewno sprzedać?')"
        :disabled="!!zajete && !siedze"
        @tak="sprzedaj"
      />
    </template>
  </Arkusz>
</template>

<style scoped>
.niebo {
  display: grid;
  justify-items: center;
  gap: 2px;
  padding: 14px 12px 12px;
}

.zakaz {
  margin-top: 8px;
}

.gdzie {
  --ikona: 18px;
  display: flex;
  align-items: center;
  gap: 8px;
  margin: 8px 0 10px;
  font: 720 21px/1 var(--napis);
}

.kabel {
  margin-bottom: 0;
  color: #1d7a45;
  line-height: 1.1;
}

.kabel.zle {
  color: var(--czerwien);
}
</style>
