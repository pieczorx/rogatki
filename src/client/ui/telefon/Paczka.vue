<script setup lang="ts">
import {computed, ref, watch} from 'vue'
import type {StampId} from '../../../shared/album.ts'
import {STAMPS} from '../../../shared/album.ts'
import {GIFTS} from '../../../shared/balance.ts'
import {ITEMS} from '../../../shared/catalog/rzeczy.ts'
import type {Goods} from '../../../shared/catalog/types.ts'
import {type Dar, LIMIT_DNIA, naPrezent, opisDaru, SZTUK} from '../../../shared/dary.ts'
import type {FindId} from '../../../shared/finds.ts'
import {say, tr} from '../../../shared/i18n/tlumacz.ts'
import type {NowyDar} from '../../../shared/protocol.ts'
import {audio} from '../../audio/audio.ts'
import {naWyslanie} from '../../fotki.ts'
import {bag, pictureOf, play} from '../../party.ts'
import {act, toast, ui} from '../../state.ts'
import Ikona from '../Ikona.vue'
import {kwota} from '../slowa.ts'
import Obrazek from './Obrazek.vue'

/** Co wysłać: zdjęcie, pieniądze albo rzecz. Zawsze najpierw wybór, a potem osobny przycisk, który mówi, co i komu idzie. */
const props = defineProps<{komu: number; kto: string}>()
const emit = defineEmits<{gotowe: []}>()

const DZIALY = [
  {id: 'zdjecie', nazwa: tr('Zdjęcie')},
  {id: 'kasa', nazwa: tr('Pieniądze')},
  {id: 'rzecz', nazwa: tr('Rzecz')}
] as const
const dzial = ref<(typeof DZIALY)[number]['id']>('zdjecie')

// --- Zdjęcie ---

const swieze = ref(play.widok())
const wybrane = ref<StampId | null>(null)
const album = computed(() => bag().album.filter(id => pictureOf(id)))
const obraz = computed(() => (wybrane.value === null ? swieze.value : (pictureOf(wybrane.value) ?? swieze.value)))

function pstryk(): void {
  audio.play('aparat')
  wybrane.value = null
  swieze.value = play.widok()
}

// --- Rzeczy ---

/** To, czego jest choć jedna cała sztuka */
const wpisy = <K extends string>(o: Partial<Record<K, number>>): [K, number][] =>
  (Object.entries(o) as [K, number][]).filter(([, n]) => n >= 1)

const suma = ref<number | null>(null)
const rzeczy = computed((): {klucz: string; dar: Dar; ile: number}[] => {
  const {me} = ui
  if (!me) return []
  return [
    ...wpisy<FindId>(bag().pocket).map(([co, ile]) => ({klucz: `z:${co}`, dar: {t: 'znalezisko', co} as const, ile})),
    ...wpisy(me.items)
      .filter(([id]) => naPrezent(ITEMS.get(id)))
      .map(([co, ile]) => ({klucz: `r:${co}`, dar: {t: 'rzecz', co} as const, ile})),
    ...wpisy<Goods>(me.bag).map(([co, ile]) => ({klucz: `t:${co}`, dar: {t: 'towar', co, ile: 1} as const, ile}))
  ]
})
const klucz = ref<string | null>(null)
const wpis = computed(() => rzeczy.value.find(r => r.klucz === klucz.value) ?? null)
const sztuk = ref(1)
const najwiecej = computed(() => Math.min(SZTUK, Math.floor(wpis.value?.ile ?? 1)))
watch(klucz, () => (sztuk.value = 1))
const dar = computed((): Dar | null => {
  const d = wpis.value?.dar
  return d?.t === 'towar' ? {...d, ile: Math.min(sztuk.value, najwiecej.value)} : (d ?? null)
})

// --- Wysyłanie ---

const wTrakcie = ref(false)
async function wyslij(co: NowyDar | null): Promise<void> {
  if (!co || wTrakcie.value) return
  wTrakcie.value = true
  const poszlo = await act({t: 'podaruj', to: props.komu, dar: co})
  wTrakcie.value = false
  if (!poszlo) return
  audio.play('prezent')
  emit('gotowe')
}
async function wyslijZdjecie(): Promise<void> {
  const photo = await naWyslanie(obraz.value)
  if (photo) await wyslij({photo})
  else toast(tr('To zdjęcie się nie udało. Zrób jeszcze jedno.'), 'zle')
}
const wyslijRzecz = (): Promise<void> => {
  const d = dar.value
  if (d?.t === 'znalezisko') return wyslij({find: d.co})
  if (d?.t === 'rzecz') return wyslij({item: d.co})
  return wyslij(d?.t === 'towar' ? {goods: d.co, n: d.ile} : null)
}
</script>

<template>
  <section class="podaruj" :aria-label="tr('Wyślij do: {kto}', {kto})">
    <div class="zakladki" role="tablist" data-zakladki>
      <button v-for="d in DZIALY" :key="d.id" type="button" role="tab" :aria-selected="dzial === d.id" @click="dzial = d.id">
        {{ d.nazwa }}
      </button>
    </div>

    <template v-if="dzial === 'zdjecie'">
      <div class="kadr">
        <img :src="obraz" :alt="wybrane ? tr(STAMPS[wybrane].name) : tr('To, co teraz widzisz')" width="360" height="270" />
        <button type="button" class="guzik" @click="pstryk"><Ikona znak="aparat" /> {{ tr('Zrób jeszcze raz') }}</button>
      </div>
      <ul v-if="album.length" class="klisza przewijane" :aria-label="tr('Zdjęcia z albumu')">
        <li v-for="id in album" :key="id">
          <button
            type="button"
            :aria-pressed="wybrane === id"
            :title="tr(STAMPS[id].name)"
            :aria-label="tr(STAMPS[id].name)"
            @click="wybrane = wybrane === id ? null : id"
          >
            <img :src="pictureOf(id)" alt="" width="72" height="54" />
          </button>
        </li>
      </ul>
      <button type="button" class="guzik pelny" :disabled="wTrakcie" @click="wyslijZdjecie">
        <Ikona znak="wyslij" /> {{ tr('Wyślij zdjęcie do: {kto}', {kto}) }}
      </button>
    </template>

    <template v-else-if="dzial === 'kasa'">
      <div class="kwoty" role="group" :aria-label="tr('Ile wysłać?')">
        <button
          v-for="n in GIFTS"
          :key="n"
          type="button"
          class="kwota sciete liczba"
          :aria-pressed="suma === n"
          :disabled="(ui.me?.money ?? 0) < n"
          @click="suma = suma === n ? null : n"
        >
          {{ kwota(n) }}
        </button>
      </div>
      <p class="cicho">{{ tr('Dziennie daje się najwyżej {ile:zl}, razem z wartością towarów i znalezisk.', {ile: LIMIT_DNIA}) }}</p>
      <button type="button" class="guzik pelny" :disabled="suma === null || wTrakcie" @click="suma && wyslij({money: suma})">
        <Ikona znak="wyslij" />
        {{ suma === null ? tr('Wybierz kwotę') : tr('Wyślij {ile:zl} do: {kto}', {ile: suma, kto}) }}
      </button>
    </template>

    <template v-else>
      <ul v-if="rzeczy.length" class="rzeczy przewijane">
        <li v-for="r in rzeczy" :key="r.klucz">
          <button type="button" class="sciete" :aria-pressed="klucz === r.klucz" @click="klucz = klucz === r.klucz ? null : r.klucz">
            <Obrazek :dar="r.dar" :wys="50" />
            <span>{{ say(opisDaru(r.dar)) }}</span>
            <b v-if="r.ile > 1" class="liczba">{{ Math.floor(r.ile) }}</b>
          </button>
        </li>
      </ul>
      <p v-else class="cicho">{{ tr('W kieszeni i w plecaku nie ma nic, co zmieściłoby się w paczce.') }}</p>
      <div v-if="dar?.t === 'towar' && najwiecej > 1" class="ile" role="group" :aria-label="tr('Ile sztuk?')">
        <button type="button" class="guzik" :aria-label="tr('Mniej')" :disabled="sztuk <= 1" @click="sztuk--">
          <Ikona znak="minus" />
        </button>
        <b class="liczba">{{ dar.ile }}</b>
        <button type="button" class="guzik" :aria-label="tr('Więcej')" :disabled="sztuk >= najwiecej" @click="sztuk++">
          <Ikona znak="plus" />
        </button>
      </div>
      <button v-if="rzeczy.length" type="button" class="guzik pelny" :disabled="!dar || wTrakcie" @click="wyslijRzecz">
        <Ikona znak="wyslij" /> {{ dar ? tr('Wyślij: {co}', {co: opisDaru(dar)}) : tr('Wybierz, co wysłać') }}
      </button>
    </template>
  </section>
</template>

<style scoped>
/* Nazwa inna niż `paczka`, bo tak nazywają się w telefonie przesyłki kuriera */
.podaruj {
  --ikona: 19px;
  display: grid;
  flex: none;
  gap: 9px;
  max-height: 62%;
  padding: 0 11px 6px;
  background: var(--papier-c);
}

.zakladki {
  margin-inline: -11px;
  padding: 7px 11px 0;
}

.zakladki button {
  flex: 1;
}

.kadr {
  position: relative;
  justify-self: center;
  max-width: 236px;
  padding: 6px;
  background: #fff;
  box-shadow: 0 2.5px 0 var(--linia);
}

.kadr img {
  display: block;
  width: 100%;
  height: auto;
}

.kadr .guzik {
  position: absolute;
  right: 12px;
  bottom: 10px;
  min-height: 40px;
  font-size: 17px;
}

.klisza {
  display: flex;
  gap: 6px;
  overflow: auto hidden;
  padding-bottom: 4px;
}

.klisza button {
  display: block;
  padding: 3px;
  border: 0;
  background: #fff;
}

.klisza img {
  display: block;
}

.klisza [aria-pressed='true'] {
  box-shadow: inset 0 0 0 3px var(--granat-j);
}

.kwoty {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 8px;
}

.kwota {
  --faza: 9px;
  min-height: 56px;
  border: 0;
  background: #fff;
  box-shadow: 0 3px 0 var(--linia);
  font: 780 24px/1 var(--napis);
}

.kwota:disabled {
  opacity: 0.45;
}

.rzeczy {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 7px;
  overflow-y: auto;
  max-height: 210px;
  padding-bottom: 4px;
}

.rzeczy button {
  --faza: 8px;
  position: relative;
  display: grid;
  justify-items: center;
  align-content: start;
  gap: 2px;
  width: 100%;
  height: 100%;
  padding: 5px 3px 7px;
  border: 0;
  background: #fff;
  box-shadow: 0 3px 0 var(--linia);
  font: 670 15.5px/1.02 var(--napis);
}

.rzeczy b {
  position: absolute;
  top: 4px;
  right: 4px;
  min-width: 21px;
  padding: 3px 4px 2px;
  border-radius: 5px;
  corner-shape: bevel;
  background: var(--granat);
  color: #fff;
  font: 760 15px/1 var(--napis);
}

:is(.rzeczy button, .kwota)[aria-pressed='true'] {
  background: #cfe4ea;
  box-shadow:
    inset 0 0 0 3px var(--granat-j),
    0 3px 0 var(--linia);
}

.ile {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 16px;
  font: 780 24px/1 var(--napis);
}

.cicho {
  color: #55513f;
  font-size: 15.5px;
}
</style>
