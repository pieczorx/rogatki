<script setup lang="ts">
import {computed, nextTick, onMounted, useTemplateRef, watch} from 'vue'
import {addressOf} from '../../../shared/i18n/adresy.ts'
import {lang, tr} from '../../../shared/i18n/tlumacz.ts'
import {STARY_ADRES} from '../../../shared/przenosiny.ts'
import {dawna, konto, mozna, przejdz, zalogowane, zapomnijDawna} from '../../konto.ts'
import {maPostac} from '../../profile.ts'
import Ikona from '../Ikona.vue'
import KodPostaci from './KodPostaci.vue'
import Logowanie from './Logowanie.vue'

/** „Mam już postać” pod przyciskiem wejścia: kontem albo kodem. Okno otwiera się też samo, gdy ktoś wraca od Google albo z listu. */
const okno = useTemplateRef('okno')
const znany = zalogowane()
/** Przyjechała ze starego adresu i czeka na decyzję */
const przywieziona = dawna()
if (przywieziona) konto.okno = true
const staraGra = STARY_ADRES + addressOf('gra', lang())

const tytul = computed(() =>
  konto.krok === 'wybor'
    ? tr('Dwie postacie')
    : konto.krok === 'cudzy'
      ? tr('Kod z listu')
      : konto.krok === 'nieznane'
        ? konto.skad === 'zaloz'
          ? tr('Prawie gotowe')
          : tr('Pierwszy raz?')
        : konto.krok === 'zaloz'
          ? tr('Załóż konto')
          : konto.krok === 'reset'
            ? tr('Nowe hasło')
            : przywieziona
              ? tr('Druga postać')
              : tr('Wróć do swojej postaci')
)

function otworz(): void {
  // Porzucony formularz zaczyna się od początku, ale wysłany list i wybór postaci dalej czekają
  if (konto.krok === 'zaloz' || konto.krok === 'reset') przejdz('sposoby')
  konto.okno = true
}

async function pokaz(): Promise<void> {
  await nextTick()
  if (konto.okno && !okno.value?.open) {
    okno.value?.showModal()
    // Przeglądarka stawia fokus na pierwszym przycisku, czyli na krzyżyku. W polu tylko przy myszy, bo telefon otwiera wtedy klawiaturę.
    const cel = matchMedia('(pointer: fine)').matches ? '[data-start]' : 'button[data-start]'
    okno.value?.querySelector<HTMLElement>(cel)?.focus()
  }
  if (!konto.okno) okno.value?.close()
}
watch(() => konto.okno, pokaz)
function zamknij(): void {
  konto.okno = false
  if (przywieziona) zapomnijDawna()
}
/** Stary adres poznaje po kluczu, że to ta sama osoba, i oddaje resztę: album, znacznik i znane stacje */
function gotowe(): void {
  zamknij()
  if (przywieziona) location.assign(staraGra)
}
onMounted(pokaz)
</script>

<template>
  <button v-if="!znany" type="button" class="mam" @click="otworz"><Ikona znak="klodka" /> {{ tr('Mam już postać') }}</button>
  <dialog ref="okno" class="okno" data-nawigacja :aria-label="tytul" @close="zamknij" @click.self="konto.okno = false" @keydown.esc.stop>
    <template v-if="konto.okno">
      <header class="tablica">
        <h2>{{ tytul }}</h2>
        <button type="button" class="zamknij" :aria-label="tr('Zamknij')" @click="konto.okno = false"><Ikona znak="zamknij" /></button>
      </header>
      <div class="papier przewijane">
        <p v-if="przywieziona">{{ tr('Przyjechała ze starego adresu gry. Możesz ją wziąć albo zamknąć to okno i grać dalej swoją.') }}</p>
        <Logowanie v-if="mozna() && !przywieziona" />
        <template v-if="konto.krok === 'sposoby'">
          <p v-if="mozna() && !przywieziona" class="albo">
            <span>{{ tr('albo kodem postaci') }}</span>
          </p>
          <KodPostaci :przywieziony="przywieziona ?? ''" @gotowe="gotowe" />
          <template v-if="!przywieziona">
            <p class="cicho">{{ tr('Kod skopiujesz w Ustawieniach gry, na urządzeniu, na którym jest twoja postać.') }}</p>
            <p v-if="!maPostac()" class="cicho">
              <a :href="staraGra">{{
                tr('Postać została na {adres}? Zabierz ją stamtąd.', {adres: STARY_ADRES.replace('https://', '')})
              }}</a>
            </p>
          </template>
        </template>
      </div>
    </template>
  </dialog>
</template>

<style scoped>
.mam {
  --ikona: 18px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  justify-self: center;
  align-self: center;
  min-height: 44px;
  padding: 4px 16px;
  border: 0;
  background: none;
  color: var(--granat);
  font: 720 20px/1 var(--napis);
  text-decoration: underline;
  text-decoration-thickness: 1.5px;
  text-underline-offset: 4px;
}

/* Na dole telefonu stoją „Losuj” i „Graj”, więc odnośnik idzie nad szafę */
.ciasno .mam {
  order: -1;
  margin: -3px 0 -9px;
}

.mam:hover {
  color: var(--granat-j);
}

.okno {
  width: min(440px, 100vw - 24px);
  max-width: none;
  max-height: calc(100dvh - 24px);
  padding: 0 0 8px;
  overflow: visible;
  border: 0;
  background: none;
  color: var(--druk);
}

.okno[open] {
  display: flex;
  flex-direction: column;
  animation: wskocz 0.4s var(--sprezyna);
}

.okno::backdrop {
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
  min-height: 64px;
  padding: 9px 9px 9px 20px;
}

h2 {
  font-size: 30px;
  line-height: 0.95;
}

.papier a {
  color: inherit;
  text-underline-offset: 3px;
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
  display: grid;
  gap: 12px;
  min-height: 0;
  margin: -5px 9px 0;
  padding: 22px 17px 18px;
  border-radius: 0 0 16px 16px;
  corner-shape: bevel;
  background: var(--biel);
  box-shadow:
    0 5px 0 var(--linia),
    var(--cien);
}
</style>
