<script setup lang="ts">
import {computed, nextTick, onBeforeUnmount, onMounted, ref, watch} from 'vue'
import {KOD_CYFR, type Sposob} from '../../../shared/konto.ts'
import {addressOf} from '../../../shared/i18n/adresy.ts'
import {lang, tr} from '../../../shared/i18n/tlumacz.ts'
import {konto, odNowa, przezDostawce, wpiszKod, wyslijKod, zalozPoWejsciu} from '../../konto.ts'
import {uslugi} from '../../uslugi.ts'
import {ui} from '../../state.ts'
import Ikona from '../Ikona.vue'
import DwiePostacie from './DwiePostacie.vue'

/** Wszystkie kroki logowania w jednym miejscu; stoi w panelu w grze i w oknie na ekranie startowym */
const props = defineProps<{
  /** Sposoby, które to konto już ma */
  bez?: readonly Sposob[]
}>()

const jest = (who: Sposob): boolean => uslugi[who] && !props.bez?.includes(who)
const dostawcy = computed(() => (['google', 'facebook'] as const).filter(jest))
const NAZWY = {google: 'Google', facebook: 'Facebook'} as const

const kod = ref('')
const pole = ref<HTMLInputElement>()
/** Do kiedy nie ma sensu prosić o następny list */
const przerwa = ref(0)
let zegar = 0
onBeforeUnmount(() => clearInterval(zegar))

function odlicz(): void {
  clearInterval(zegar)
  przerwa.value = 30
  zegar = window.setInterval(() => {
    if (--przerwa.value <= 0) clearInterval(zegar)
  }, 1000)
}

async function wyslij(): Promise<void> {
  await wyslijKod()
  if (konto.krok !== 'kod' || konto.blad) return
  kod.value = ''
  odlicz()
  await nextTick()
  pole.value?.focus()
}

function wpisz(): void {
  if (kod.value.length === KOD_CYFR && !konto.czeka) void wpiszKod(kod.value)
}
watch(kod, text => {
  const cyfry = text.replaceAll(/\D/g, '').slice(0, KOD_CYFR)
  if (cyfry !== text) kod.value = cyfry
  // Szósta cyfra to już cała odpowiedź
  else if (cyfry.length === KOD_CYFR) wpisz()
})
// Pudło: od nowa, bez kasowania po jednej cyfrze
watch(
  () => konto.blad,
  blad => blad && konto.krok === 'kod' && (kod.value = '')
)
onMounted(() => konto.krok === 'kod' && pole.value?.focus())
</script>

<template>
  <div class="logowanie" :aria-busy="konto.czeka">
    <DwiePostacie v-if="konto.krok === 'wybor' && konto.wybor" :wybor="konto.wybor" />

    <form v-else-if="konto.krok === 'kod'" @submit.prevent="wpisz">
      <p>{{ tr('Kod poszedł na adres') }} <b class="adres">{{ konto.mail }}</b>. {{ tr('Jeśli go nie widać, zajrzyj do spamu.') }}</p>
      <input
        ref="pole"
        v-model="kod"
        class="pole kod liczba"
        inputmode="numeric"
        autocomplete="one-time-code"
        :maxlength="KOD_CYFR + 3"
        :placeholder="'0'.repeat(KOD_CYFR)"
        :aria-label="tr('Kod z listu')"
        :readonly="konto.czeka"
        data-start
      />
      <div class="rzad">
        <button type="button" class="guzik" :disabled="przerwa > 0 || konto.czeka" @click="wyslij">
          {{ przerwa > 0 ? tr('Nowy list za {n} s', {n: przerwa}) : tr('Wyślij jeszcze raz') }}
        </button>
        <button type="button" class="guzik" @click="odNowa">{{ tr('Inny adres') }}</button>
      </div>
    </form>

    <template v-else-if="konto.krok === 'link'">
      <p>{{ tr('To ty prosisz o wejście? Jedno kliknięcie i jesteś u siebie.') }}</p>
      <button type="button" class="guzik pelny caly" data-start :disabled="konto.czeka" @click="wpiszKod(konto.kod)">
        {{ tr('Zaloguj na tym urządzeniu') }}
      </button>
    </template>

    <template v-else-if="konto.krok === 'cudzy'">
      <p>{{ tr('Ten kod wpisz tam, gdzie ktoś o niego poprosił:') }}</p>
      <output class="pole kod liczba">{{ konto.kod }}</output>
      <p class="uwaga"><Ikona znak="klodka" /> {{ tr('To nie twoja prośba? Zamknij to i nikomu nie podawaj kodu.') }}</p>
    </template>

    <template v-else-if="konto.krok === 'nieznane'">
      <p>{{ tr('Nikogo takiego jeszcze nie znamy. Wejdź do gry, a konto założy się samo.') }}</p>
      <button type="button" class="guzik pelny caly" data-start @click="zalozPoWejsciu">{{ tr('Wejdź i załóż konto') }}</button>
      <button type="button" class="guzik caly" @click="odNowa">{{ tr('Spróbuję inaczej') }}</button>
    </template>

    <template v-else>
      <button
        v-for="(who, i) in dostawcy"
        :key="who"
        type="button"
        class="dostawca"
        :class="who"
        :data-start="i === 0 || undefined"
        :disabled="konto.czeka"
        @click="przezDostawce(who)"
      >
        <svg v-if="who === 'google'" viewBox="0 0 48 48" aria-hidden="true">
          <path
            fill="#EA4335"
            d="M24 9.500c3.540 0 6.710 1.220 9.210 3.600l6.850-6.850C35.900 2.380 30.470 0 24 0 14.620 0 6.510 5.380 2.560 13.220l7.980 6.190C12.430 13.720 17.740 9.500 24 9.500z"
          />
          <path
            fill="#4285F4"
            d="M46.980 24.550c0-1.570-.150-3.090-.380-4.550H24v9.020h12.940c-.580 2.960-2.260 5.480-4.780 7.180l7.730 6c4.510-4.180 7.090-10.360 7.090-17.650z"
          />
          <path
            fill="#FBBC05"
            d="M10.530 28.590c-.480-1.450-.760-2.990-.760-4.590s.270-3.140.760-4.590l-7.980-6.190C.920 16.460 0 20.120 0 24c0 3.880.920 7.540 2.560 10.780l7.970-6.190z"
          />
          <path
            fill="#34A853"
            d="M24 48c6.480 0 11.930-2.130 15.890-5.810l-7.730-6c-2.150 1.450-4.920 2.300-8.160 2.300-6.260 0-11.570-4.220-13.470-9.910l-7.980 6.190C6.510 42.620 14.620 48 24 48z"
          />
        </svg>
        <svg v-else viewBox="0 0 24 24" aria-hidden="true">
          <path
            fill="#fff"
            d="M24 12.070C24 5.410 18.630 0 12 0S0 5.410 0 12.070C0 18.100 4.390 23.090 10.130 24v-8.440H7.080v-3.490h3.050V9.410c0-3.020 1.790-4.690 4.530-4.690 1.310 0 2.690.240 2.690.240v2.970h-1.510c-1.490 0-1.960.930-1.960 1.890v2.250h3.330l-.530 3.490h-2.800V24C19.610 23.090 24 18.100 24 12.070z"
          />
        </svg>
        {{ tr('Kontynuuj z {kto}', {kto: NAZWY[who]}) }}
      </button>

      <p v-if="dostawcy.length && jest('mail')" class="albo">
        <span>{{ tr('albo kodem na e-mail') }}</span>
      </p>

      <form v-if="jest('mail')" class="mail" @submit.prevent="wyslij">
        <input
          v-model="konto.mail"
          class="pole"
          type="email"
          name="email"
          autocomplete="email"
          autocapitalize="none"
          spellcheck="false"
          enterkeyhint="send"
          maxlength="190"
          required
          :placeholder="tr('Twój e-mail')"
          :aria-label="tr('Twój e-mail')"
          :data-start="!dostawcy.length || undefined"
        />
        <button type="submit" class="guzik pelny" :disabled="konto.czeka">{{ tr('Wyślij kod') }}</button>
      </form>

      <p class="cicho">
        {{ tr('Bez hasła i bez listów z reklamami. Adres widzi tylko serwer.') }}
        <a :href="addressOf('prywatnosc', lang())" target="_blank">{{ tr('Polityka prywatności') }}</a>
      </p>
    </template>

    <p v-if="konto.blad" class="uwaga blad" role="alert">{{ konto.blad }}</p>
    <p v-else-if="konto.czeka && ui.phase === 'start'" class="cicho" role="status">{{ tr('Dróżnik sprawdza papiery…') }}</p>
  </div>
</template>

<style scoped>
.logowanie,
form {
  display: grid;
  gap: 12px;
}

.adres {
  overflow-wrap: anywhere;
}

/* Kolory i znaki wymagają regulaminy Google i Facebooka, kształt jest nasz */
.dostawca {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 12px;
  width: 100%;
  min-height: 50px;
  padding: 6px 16px;
  border: 0;
  border-radius: 10px;
  corner-shape: bevel;
  background: #fff;
  box-shadow:
    inset 0 0 0 1.5px rgb(29 53 96 / 0.2),
    0 4px 0 #c8bca2;
  color: #1f1f1f;
  font: 720 22px/1 var(--napis);
  transition:
    translate 0.35s var(--sprezyna),
    box-shadow 0.12s;
}

.dostawca svg {
  width: 23px;
  height: 23px;
}

.dostawca.facebook {
  background: #1877f2;
  box-shadow: 0 4px 0 #0f4fa6;
  color: #fff;
}

.dostawca:hover:not(:disabled) {
  translate: 0 -1px;
}

.dostawca:active:not(:disabled) {
  translate: 0 3px;
  transition-duration: 0.05s;
}

.dostawca:disabled {
  opacity: 0.6;
}

.albo {
  display: flex;
  align-items: center;
  gap: 12px;
  color: var(--szary);
  font: 650 18px/1 var(--napis);
}

.albo::before,
.albo::after {
  flex: 1;
  height: 2px;
  background: var(--linia);
  content: '';
}

.mail {
  grid-template-columns: 1fr auto;
  gap: 8px;
}

.kod {
  display: block;
  min-height: 66px;
  padding-left: 0.42em;
  font: 800 44px/54px var(--napis);
  letter-spacing: 0.24em;
  text-align: center;
}

.kod::placeholder {
  opacity: 0.25;
}

.caly {
  width: 100%;
}

.guzik.pelny.caly {
  min-height: 52px;
  font-size: 23px;
}

a {
  color: inherit;
}

.blad {
  font-size: 17px;
}
</style>
