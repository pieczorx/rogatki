<script setup lang="ts">
import {computed, onBeforeUnmount, ref, shallowRef} from 'vue'
import {REFUND} from '../../../shared/balance.ts'
import {colorOf, ozdobaType} from '../../../shared/catalog/ozdoby.ts'
import {tr} from '../../../shared/i18n/tlumacz.ts'
import {SCENE_REACH} from '../../../shared/ozdoby.ts'
import type {OzdobaInfo} from '../../../shared/protocol.ts'
import {vulgar} from '../../../shared/slownictwo.ts'
import {EFEKTY, type EfektId, SCENY, type ScenaId} from '../../../shared/swiatlo.ts'
import {act, openPanel, ui, useTool} from '../../state.ts'
import {uslugi} from '../../uslugi.ts'
import {world} from '../../world.ts'
import Arkusz from '../Arkusz.vue'
import {drobiazgi} from '../drobiazgi.ts'
import Ikona from '../Ikona.vue'
import Kolory from '../Kolory.vue'
import {kwota} from '../slowa.ts'

const props = defineProps<{id: number}>()

type Zmiana = Partial<Pick<OzdobaInfo, 'color' | 'text' | 'effect' | 'off'>>

const o = shallowRef(world.ozdoby.get(props.id))
const typ = computed(() => (o.value ? ozdobaType(o.value.type) : null))
const moja = computed(() => o.value?.owner === ui.me?.id)
const kolor = computed(() => o.value?.color ?? (typ.value ? colorOf(typ.value) : '#ffffff'))
const efekt = computed((): EfektId => o.value?.effect ?? typ.value?.light?.effect ?? 'brak')
const napis = ref(o.value?.text ?? '')
const brzydki = computed(() => vulgar(napis.value))

// --- Zmiany widać od razu, a serwer dostaje je dopiero, gdy palec się zatrzyma ---

let czeka: Zmiana = {}
let przed: OzdobaInfo | null = null
let zegar = 0
let sam = false

function pokaz(n: OzdobaInfo): void {
  sam = true
  world.putOzdoby([n])
  sam = false
}
async function wyslij(): Promise<void> {
  clearTimeout(zegar)
  zegar = 0
  const [zmiana, bylo] = [czeka, przed]
  czeka = {}
  przed = null
  if (!bylo) return
  if (!(await act({t: 'zmien-ozdobe', id: props.id, ...zmiana})) && !zegar) pokaz(bylo)
}
function zmien(z: Zmiana): void {
  if (!o.value) return
  przed ??= o.value
  czeka = {...czeka, ...z}
  pokaz({...o.value, ...z})
  clearTimeout(zegar)
  zegar = window.setTimeout(() => void wyslij(), 260)
}
/** Serwer i tak by odmówił, więc brzydkie słowo zostaje w polu, a na tabliczkę nie trafia nawet na chwilę */
const pisz = (): void => void (brzydki.value || zmien({text: napis.value.replaceAll('\n', ' ')}))
const maluj = (color: string): void => {
  zmien({color, ...(o.value?.off && {off: false})})
  // Następna taka sama lampka będzie już w tym kolorze
  if (o.value) drobiazgi.kolory[o.value.type] = color
}

const stop = [
  world.on('ozdoba', n => {
    if (n.id !== props.id) return
    // Echo z serwera nie może cofnąć suwaka, który właśnie jest pod palcem
    if (sam || !zegar) o.value = n
    else {
      przed = n
      pokaz({...n, ...czeka})
    }
  }),
  world.on('ozdoba-gone', n => void (n.id === props.id && openPanel(null)))
]
onBeforeUnmount(() => {
  stop.forEach(s => s())
  if (zegar) void wyslij()
})

// --- Cała okolica naraz ---

const obok = computed(() => {
  const srodek = o.value
  if (!srodek || !typ.value?.light) return 0
  let n = 0
  for (const x of world.ozdoby.values())
    if (x.owner === srodek.owner && ozdobaType(x.type).light && Math.hypot(x.x - srodek.x, x.y - srodek.y) <= SCENE_REACH) n++
  return n
})
const wszystkie = (z: {scene?: ScenaId; color?: string; effect?: EfektId; off?: boolean}): void => {
  if (zegar) void wyslij()
  void act({t: 'zmien-ozdoby', id: props.id, ...z})
}
const teczaZ = (kolory: readonly string[]): string =>
  kolory.length > 1 ? `linear-gradient(105deg, ${kolory.join(', ')})` : `linear-gradient(105deg, ${kolory[0]}, #fff)`

function jeszczeJedna(): void {
  const x = o.value
  if (!x) return
  if (typ.value?.image) {
    openPanel({kind: 'baner', id: 0, type: x.type})
    return
  }
  useTool({
    kind: 'ozdoba',
    type: x.type,
    ...(x.color && {color: x.color}),
    ...(x.text && {text: x.text}),
    ...(x.effect && {effect: x.effect})
  })
}
</script>

<template>
  <Arkusz v-if="o && typ" :tytul="tr(typ.name)">
    <section class="sekcja">
      <p class="cicho zart">{{ moja ? tr(typ.joke) : tr('Stoi na twojej ziemi, choć postawił to ktoś inny. Wolno posprzątać.') }}</p>
    </section>

    <template v-if="moja">
      <section v-if="typ.light" class="sekcja">
        <div class="wybor" role="group" :aria-label="tr('Światło')">
          <button type="button" data-start :aria-pressed="!o.off" @click="zmien({off: false})">{{ tr('Świeci') }}</button>
          <button type="button" :aria-pressed="!!o.off" @click="zmien({off: true})">{{ tr('Śpi') }}</button>
        </div>
      </section>

      <section v-if="typ.text" class="sekcja">
        <h3>{{ tr('Napis') }}</h3>
        <form @submit.prevent="wyslij()">
          <textarea
            v-model="napis"
            class="pole"
            rows="2"
            :maxlength="typ.text"
            :placeholder="tr('Co ma być napisane')"
            :aria-label="tr('Napis')"
            enterkeyhint="done"
            :aria-invalid="brzydki"
            @input="pisz"
            @keydown.stop
            @keydown.enter.prevent="wyslij()"
          />
          <p v-if="brzydki" class="uwaga" role="alert">{{ tr('Tego na tablicy nie napiszemy. Dzieci czytają.') }}</p>
          <p v-else class="cicho liczba">{{ napis.length }}/{{ typ.text }}</p>
        </form>
      </section>

      <section v-if="typ.tint" class="sekcja">
        <h3>{{ tr('Kolor') }}</h3>
        <Kolory :kolor="kolor" :swiatlo="!!typ.light" tecza @zmien="maluj" />
      </section>

      <section v-if="typ.light" class="sekcja">
        <h3>{{ tr('Jak świeci') }}</h3>
        <div class="efekty">
          <button
            v-for="(nazwa, id) in EFEKTY"
            :key="id"
            type="button"
            class="efekt"
            :class="`e-${id}`"
            :style="{'--k': kolor}"
            :aria-pressed="efekt === id"
            @click="zmien({effect: id})"
          >
            <i />{{ tr(nazwa) }}
          </button>
        </div>
      </section>

      <section v-if="obok > 1" class="sekcja">
        <h3>{{ tr('Cała okolica naraz') }} <small>{{ tr('{n} {n|lampka|lampki|lampek}', {n: obok}) }}</small></h3>
        <div class="sceny">
          <button
            v-for="(s, id) in SCENY"
            :key="id"
            type="button"
            class="scena"
            :style="{'--t': teczaZ(s.colors)}"
            @click="wszystkie({scene: id})"
          >
            <span>{{ tr(s.name) }}</span>
          </button>
        </div>
        <div class="rzad">
          <button v-if="typ.tint" type="button" class="guzik" @click="wszystkie({color: kolor, effect: efekt, off: false})">
            {{ tr('Wszystkie jak ta') }}
          </button>
          <button type="button" class="guzik" @click="wszystkie({off: !o.off})">
            {{ o.off ? tr('Zapal wszystkie') : tr('Zgaś wszystkie') }}
          </button>
        </div>
      </section>

      <section v-if="typ.image" class="sekcja">
        <button type="button" class="guzik pelny szeroko" @click="openPanel({kind: 'baner', id: o.id})">{{ tr('Własna grafika') }}</button>
      </section>
    </template>

    <template #dol>
      <div class="rzad koniec">
        <button v-if="moja && (!typ.image || uslugi.banery)" type="button" class="guzik" @click="jeszczeJedna">
          <Ikona znak="kopiuj" /> {{ tr('Jeszcze jedna taka') }}
        </button>
        <button type="button" class="guzik grozny" @click="act({t: 'zabierz-ozdobe', id: o.id})">
          <Ikona znak="kosz" /> {{ tr('Zabierz') }} <span v-if="moja && typ.price" class="liczba">+{{ kwota(typ.price * REFUND) }}</span>
        </button>
      </div>
    </template>
  </Arkusz>
</template>

<style scoped>
.zart {
  font-size: 16px;
  font-style: italic;
}

textarea.pole {
  display: block;
  padding-top: 11px;
  resize: none;
}

form .uwaga {
  margin-top: 6px;
}

form .cicho {
  margin-top: 3px;
  text-align: right;
}

.efekty,
.sceny {
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: 8px;
}

.efekt,
.scena {
  display: flex;
  align-items: center;
  gap: 10px;
  min-height: 48px;
  padding: 6px 12px;
  border: 0;
  border-radius: 10px;
  corner-shape: bevel;
  background: #fff;
  color: var(--druk);
  box-shadow: 0 3px 0 var(--linia);
  font: 720 20px/1 var(--napis);
  text-align: left;
  transition: translate 0.3s var(--sprezyna);
}

.efekt:hover,
.scena:hover {
  translate: 0 -1px;
}

.efekt[aria-pressed='true'] {
  background: var(--granat);
  color: #fff;
  box-shadow: 0 3px 0 var(--granat-c);
}

/* Żaróweczka pokazuje efekt, zanim ktoś go włączy */
.efekt i {
  flex: none;
  width: 20px;
  height: 20px;
  border-radius: 50%;
  background: radial-gradient(circle at 42% 38%, #fff 8%, var(--k) 58%);
  box-shadow:
    0 0 0 1.5px rgb(27 35 56 / 0.35),
    0 0 11px 2px var(--k);
}

.e-tecza i {
  animation: tecza 4s linear infinite;
  background: radial-gradient(circle at 42% 38%, #fff 8%, #ff4f6d 58%);
}

.e-puls i {
  animation: puls 3s ease-in-out infinite;
}

.e-swieca i {
  animation: puls 0.7s ease-in-out infinite alternate;
}

.e-iskry i {
  animation: iskry 1.8s linear infinite;
}

.e-blysk i {
  animation: puls 1.1s ease-in-out infinite;
}

.e-obrot i {
  animation: obrot 3s linear infinite;
  background: conic-gradient(#fff 0 14%, var(--k) 24%, rgb(27 35 56 / 0.35) 36% 88%, #fff);
}

@keyframes tecza {
  to {
    filter: hue-rotate(360deg);
  }
}

@keyframes puls {
  50% {
    opacity: 0.5;
    scale: 0.86;
  }
}

@keyframes iskry {
  0%,
  40%,
  100% {
    opacity: 0.5;
  }

  20% {
    opacity: 1;
    scale: 1.12;
  }
}

@keyframes obrot {
  to {
    rotate: 360deg;
  }
}

.scena {
  position: relative;
  overflow: hidden;
  padding-left: 30px;
}

.scena::before {
  position: absolute;
  inset: 0 auto 0 0;
  width: 18px;
  background: var(--t);
  content: '';
}

h3 small {
  color: var(--szary);
  font: 600 18px/1 var(--napis);
}

.sceny + .rzad {
  margin-top: 12px;
}

.szeroko {
  width: 100%;
}

.koniec {
  --ikona: 18px;
  justify-content: space-between;
}
</style>
