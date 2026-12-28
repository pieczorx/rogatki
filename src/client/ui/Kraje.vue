<script setup lang="ts">
import {computed, nextTick, ref, useTemplateRef} from 'vue'
import {locale, tr} from '../../shared/i18n/tlumacz.ts'
import {guessCountry} from '../../shared/kraje.ts'
import Flaga from './Flaga.vue'
import Ikona from './Ikona.vue'
import {type Kraj, spisKrajow, szukajKraju} from './kraje.ts'

/** Okno z flagami całego świata. Otwiera je `otworz()`, a wybór zamyka. */
const props = defineProps<{kraj: string}>()
const emit = defineEmits<{wybor: [string]}>()

const okno = useTemplateRef('okno')
const pole = useTemplateRef('pole')
const otwarte = ref(false)
const fraza = ref('')
/** Pad nie pisze, więc zaczyna od flag, a klawiatura od szukania */
const zPada = ref(false)

const spis = computed(() => (otwarte.value ? spisKrajow(locale()) : []))
/** Bez szukania na początku stoi to, po co się tu najczęściej wchodzi */
const widoczne = computed((): Kraj[] => {
  if (fraza.value.trim()) return szukajKraju(spis.value, fraza.value)
  const kody = new Set([props.kraj, guessCountry(navigator.languages)])
  const naGorze = spis.value.filter(k => kody.has(k.kod))
  return [{kod: '', nazwa: tr('Nie powiem'), slowa: []}, ...naGorze, ...spis.value.filter(k => !kody.has(k.kod))]
})

async function otworz(): Promise<void> {
  zPada.value = document.documentElement.dataset.wejscie === 'pad'
  fraza.value = ''
  otwarte.value = true
  await nextTick()
  okno.value?.showModal()
  if (zPada.value) okno.value?.querySelector<HTMLElement>('button[data-start]')?.focus({focusVisible: true})
  // Palcem najpierw się przewija, a klawiatura zasłoniłaby pół świata
  else if (!matchMedia('(pointer: coarse)').matches) pole.value?.focus()
}

function wybierz(kod: string): void {
  emit('wybor', kod)
  okno.value?.close()
}

function pierwszy(): void {
  const k = fraza.value.trim() ? widoczne.value[0] : undefined
  if (k) wybierz(k.kod)
}

defineExpose({otworz})
</script>

<template>
  <dialog
    ref="okno"
    class="kraje"
    data-nawigacja
    :aria-label="tr('Skąd jesteś?')"
    @close="otwarte = false"
    @click.self="okno?.close()"
    @keydown.esc.stop
  >
    <template v-if="otwarte">
      <header class="tablica">
        <h2>{{ tr('Skąd jesteś?') }}</h2>
        <button type="button" class="zamknij" :aria-label="tr('Zamknij')" @click="okno?.close()"><Ikona znak="zamknij" /></button>
      </header>
      <div class="papier">
        <label class="szukaj" :data-start="!zPada || undefined">
          <Ikona znak="lupa" />
          <input
            ref="pole"
            v-model="fraza"
            class="pole"
            inputmode="search"
            :placeholder="tr('Szukaj kraju')"
            :aria-label="tr('Szukaj kraju')"
            autocomplete="off"
            spellcheck="false"
            enterkeyhint="done"
            @keydown.enter.prevent="pierwszy"
          />
        </label>
        <div class="przewijane">
          <ul class="flagi">
            <li v-for="k in widoczne" :key="k.kod">
              <button
                type="button"
                :aria-pressed="kraj === k.kod"
                :data-start="(zPada && kraj === k.kod) || undefined"
                @click="wybierz(k.kod)"
              >
                <Flaga v-if="k.kod" :kraj="k.kod" opis="" />
                <span v-else class="nikt" aria-hidden="true">?</span>
                <span class="nazwa">{{ k.nazwa }}</span>
              </button>
            </li>
          </ul>
          <p v-if="!widoczne.length" class="pusto" role="status">{{ tr('Takiego kraju nie ma nawet na naszej mapie.') }}</p>
        </div>
      </div>
    </template>
  </dialog>
</template>

<style scoped>
.kraje {
  width: min(660px, 100vw - 32px);
  height: min(760px, 100dvh - 40px);
  max-width: none;
  max-height: none;
  padding: 0 0 8px;
  overflow: visible;
  border: 0;
  background: none;
  color: var(--druk);
}

.kraje[open] {
  display: flex;
  flex-direction: column;
  animation: wskocz 0.4s var(--sprezyna);
}

.kraje::backdrop {
  background: rgb(9 18 38 / 0.55);
}

@keyframes wskocz {
  from {
    translate: 0 40px;
    opacity: 0;
  }
}

header {
  position: relative;
  z-index: 1;
  display: flex;
  flex: none;
  align-items: center;
  justify-content: space-between;
  min-height: 68px;
  padding: 10px 10px 10px 22px;
}

h2 {
  font-size: 34px;
  line-height: 0.95;
}

.zamknij {
  display: grid;
  flex: none;
  place-items: center;
  width: 44px;
  height: 44px;
  border: 0;
  border-radius: 8px;
  corner-shape: bevel;
  background: transparent;
  color: inherit;
}

.zamknij:hover {
  background: rgb(255 255 255 / 0.18);
}

.papier {
  display: flex;
  flex: 1;
  flex-direction: column;
  min-height: 0;
  margin: -5px 9px 0;
  padding: 19px 14px 0;
  border-radius: 0 0 16px 16px;
  corner-shape: bevel;
  background: var(--biel);
  box-shadow:
    0 5px 0 var(--linia),
    var(--cien);
}

.szukaj {
  --ikona: 22px;
  position: relative;
  flex: none;
  color: var(--szary);
}

.szukaj .ikona {
  position: absolute;
  z-index: 1;
  top: 13px;
  left: 14px;
  pointer-events: none;
}

.szukaj .pole {
  min-height: 48px;
  padding-left: 46px;
  color: var(--druk);
  font-size: 23px;
}

.przewijane {
  flex: 1;
  min-height: 0;
  margin: 12px -6px 0;
  padding: 2px 6px 16px;
}

.flagi {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(108px, 1fr));
  gap: 11px 9px;
}

li button {
  display: flex;
  flex-direction: column;
  width: 100%;
  height: 100%;
  padding: 9px 9px 0;
  border: 0;
  border-radius: 10px;
  corner-shape: bevel;
  background: #fff;
  box-shadow: 0 4px 0 var(--linia);
  font: 680 18px/1 var(--napis);
  text-align: center;
  text-wrap: balance;
  transition:
    translate 0.35s var(--sprezyna),
    box-shadow 0.12s;
}

li button:hover {
  translate: 0 -2px;
}

li button:active {
  translate: 0 2px;
  box-shadow: 0 1px 0 var(--linia);
  transition-duration: 0.05s;
}

li button[aria-pressed='true'] {
  background: var(--zolty);
  box-shadow: 0 4px 0 var(--zolty-c);
}

li button:focus-visible {
  outline: 4px solid var(--granat);
  outline-offset: -4px;
}

li .flaga,
.nikt {
  width: 100%;
  height: auto;
  margin: 0;
}

.nikt {
  display: grid;
  aspect-ratio: 3 / 2;
  place-items: center;
  border: 2px dashed var(--szary);
  color: var(--szary);
  font: 800 36px/1 var(--napis);
}

[aria-pressed='true'] .nikt {
  border-color: var(--druk);
  color: var(--druk);
}

.nazwa {
  display: grid;
  flex: 1;
  place-items: center;
  min-height: 38px;
  padding: 5px 0 6px;
  overflow-wrap: anywhere;
}

.pusto {
  padding: 26px 10px;
  color: var(--szary);
  font: 680 24px/1.1 var(--napis);
  text-align: center;
}

/* Telefon: arkusz od dołu, nad nim zostaje kawałek świata, w który można stuknąć, żeby zamknąć */
@media (max-width: 700px) {
  .kraje {
    inset: auto 0 0;
    width: 100%;
    height: 88dvh;
    margin: 0;
    padding: 0;
  }

  header {
    min-height: 58px;
    margin: 0 4px;
    padding: 6px 6px 6px 18px;
  }

  h2 {
    font-size: 29px;
  }

  .papier {
    margin: -5px 0 0;
    padding: 17px 12px 0;
    border-radius: 0;
  }

  .przewijane {
    padding-bottom: calc(var(--dol) + 8px);
  }

  .flagi {
    grid-template-columns: repeat(auto-fill, minmax(84px, 1fr));
    gap: 10px 8px;
  }

  li button {
    padding: 7px 7px 0;
    font-size: 17px;
  }
}

/* Telefon poziomo: szukanie wchodzi na tablicę obok tytułu, bo każdy piksel wysokości to flaga mniej */
@media (max-height: 540px) {
  .kraje {
    width: min(760px, 100vw - 16px);
    height: 100dvh;
    padding-top: 4px;
  }

  header {
    min-height: 52px;
    padding-block: 4px;
  }

  h2 {
    font-size: 27px;
  }

  .szukaj {
    position: absolute;
    z-index: 2;
    top: 8px;
    right: 68px;
    width: 46%;
  }

  .szukaj .ikona {
    top: 11px;
  }

  .szukaj .pole {
    min-height: 44px;
  }

  .papier {
    padding-top: 5px;
  }
}
</style>
