<script setup lang="ts">
import {computed, onBeforeUnmount, onMounted, ref, watch} from 'vue'
import {tr} from '../../../shared/i18n/tlumacz.ts'
import {audio} from '../../audio/audio.ts'
import {actions, ui} from '../../state.ts'
import {dlugoscPetli, osmiokat, wagonNaPetli} from '../poziom.ts'

/**
 * Numer poziomu na makiecie z pętlą torów: pociąg objeżdża ją przez cały poziom i staje tam, gdzie naprawdę jest postęp.
 * Kto zakręci liczbą dziesięć razy szybko, temu dostanie ona zawrotów głowy.
 */
const props = defineProps<{poziom: number; czesc: number; opis: string}>()

const spokoj = matchMedia('(prefers-reduced-motion: reduce)')

// --- Pociąg na pętli ---

const PODKLADOW = 72
const WAGON = 27
const pokaz = ref(spokoj.matches ? props.czesc : 0)
let bieg = 0
function jedz(cel: number, ms: number): void {
  cancelAnimationFrame(bieg)
  const od = pokaz.value
  if (spokoj.matches || Math.abs(cel - od) < 0.0005) {
    pokaz.value = cel
    return
  }
  const start = performance.now()
  const krok = (teraz: number): void => {
    const t = Math.min(1, (teraz - start) / ms)
    // Długie hamowanie, jak przed peronem
    pokaz.value = od + (cel - od) * (1 - (1 - t) ** 3)
    if (t < 1) bieg = requestAnimationFrame(krok)
  }
  bieg = requestAnimationFrame(krok)
}
onMounted(() => jedz(props.czesc, 1700))
watch(
  () => props.czesc,
  cel => jedz(cel, 900)
)

const podklady = Array.from({length: PODKLADOW}, (_, i) => wagonNaPetli(((i + 0.5) / PODKLADOW) * dlugoscPetli, 3))
const ulozone = computed(() => pokaz.value * PODKLADOW)
/** Przód lokomotywy stoi dokładnie tam, gdzie postęp, a wagony wjeżdżają na pętlę po kolei */
const sklad = computed(() => {
  const przod = Math.max(pokaz.value * dlugoscPetli - 12, 2)
  return [0, 1, 2, 3].filter(i => i === 0 || przod - i * WAGON > 0).map(i => ({i, gdzie: wagonNaPetli(przod - i * WAGON, 15)}))
})

const SZYNY = [osmiokat(95.5), osmiokat(104.5)]
const [NASYP, TRAWA, PLYTKA, KRESKA] = [osmiokat(100), osmiokat(125), osmiokat(66), osmiokat(60)]
/** Drzewka z góry: środek, promień i odcień */
const DRZEWA = [
  [-58, -57, 9, 0],
  [59, 56, 8, 1],
  [73, -38, 6, 0],
  [-76, 28, 6.5, 1],
  [-47, 69, 6, 0],
  [30, -76, 5.5, 1],
  [-108, -64, 7, 1],
  [66, 107, 7.5, 0],
  [111, 58, 6, 1],
  [-62, 109, 6, 1]
] as const

// --- Sekret „zawroty” ---

const ILE_KLIKNIEC = 10
/** Kto klika wolniej, ten tylko ogląda */
const SZYBKO_MS = 450
const KRECI_MS = 3600
const kreci = ref(false)
const stukniete = ref(0)
let razy = 0
let ostatnie = 0
let budzik = 0

function stuknij(): void {
  if (kreci.value) return
  const teraz = performance.now()
  razy = teraz - ostatnie < SZYBKO_MS ? razy + 1 : 1
  ostatnie = teraz
  stukniete.value++
  if (razy < ILE_KLIKNIEC) return
  razy = 0
  kreci.value = true
  audio.play('ui-blad', {volume: 0.5})
  budzik = window.setTimeout(() => (kreci.value = false), KRECI_MS)
  if (!ui.me?.sekrety.includes('zawroty')) void actions.act({t: 'sekret', id: 'zawroty'})
}
onBeforeUnmount(() => {
  cancelAnimationFrame(bieg)
  clearTimeout(budzik)
})
</script>

<template>
  <button type="button" class="medal" :class="{kreci}" :aria-label="opis" @click="stuknij">
    <svg viewBox="-134 -133 268 276" aria-hidden="true">
      <path class="bok" :d="TRAWA" transform="translate(0 11)" />
      <path class="trawa" :d="TRAWA" />
      <path class="jasniej" d="M-51.800-125H51.800L0 0zM-125-51.800L0 0-125 51.800z" />
      <path class="ciemniej" d="M125-51.800V51.800L0 0zM-51.800 125H51.800L0 0z" />

      <path class="nasyp" :d="NASYP" />
      <g class="podklady">
        <path v-for="(t, i) in podklady" :key="i" :transform="t" :class="{lezy: i < ulozone}" d="M-2.300-10.500h4.600v21h-4.600z" />
      </g>
      <g class="szyny">
        <path v-for="d in SZYNY" :key="d" class="blade" :d="d" />
        <path v-for="d in SZYNY" :key="`${d}+`" :d="d" pathLength="100" :stroke-dasharray="`${pokaz * 100} 200`" />
      </g>
      <!-- Semafor na starcie: stąd zaczyna się poziom i tu się kończy -->
      <path class="start" d="M-1.500-119h3v38h-3z" />

      <g v-for="[x, y, r, c] in DRZEWA" :key="`${x}`" :transform="`translate(${x} ${y}) scale(${r})`">
        <path fill="#1b2338" fill-opacity=".18" d="M-.3-.7h1.100l.5.6v.9l-.5.6h-1l-.6-.6z" />
        <path :fill="c ? '#4d8a3d' : '#5a9a45'" d="M-.45-1h.9l.55.55v.9L.45 1h-.9L-1 .45v-.9z" />
        <path :fill="c ? '#62a34b' : '#74b457'" d="M-.45-1h.9L0 0-1 .45v-.9z" />
      </g>

      <g v-for="w in sklad" :key="w.i" :transform="w.gdzie">
        <path fill="#1b2338" fill-opacity=".28" d="M-11.500-5.500h24v14h-24z" />
        <template v-if="w.i === 0">
          <path fill="#b13425" d="M-12-7h19l5.500 4v6L7 7h-19z" />
          <path fill="#e2543c" d="M-12-5H6.500l4 3v4l-4 3H-12z" />
          <path fill="#cfe8f1" d="M4.500-5h2.800l3.200 3v4L7.300 5H4.500z" />
          <path fill="#f6a08f" d="M-9.500-2h10v4h-10z" />
        </template>
        <template v-else>
          <path fill="#1d3560" d="M-12-7h24V7h-24z" />
          <path fill="#3f68b0" d="M-12-5h24V5h-24z" />
          <path fill="#7ea0d8" d="M-9-2h7v4h-7zM2-2h7v4H2z" />
        </template>
      </g>

      <path fill="#1b2338" fill-opacity=".22" :d="PLYTKA" transform="translate(3 14)" />
      <path fill="#cf8d14" :d="PLYTKA" transform="translate(0 7)" />
      <path fill="#ffc83d" :d="PLYTKA" />
      <path fill="#fff" fill-opacity=".38" d="M-27.300-66h54.600L0 0l-66 27.300v-54.600z" />
      <path fill="#8a5206" fill-opacity=".1" d="M66-27.300v54.600L27.300 66h-54.600L0 0z" />
      <path fill="none" stroke="#fffaeb" stroke-width="2.500" stroke-opacity=".9" :d="KRESKA" />
    </svg>
    <b :key="stukniete" class="liczba" :class="{dlugi: poziom > 99, 'bardzo-dlugi': poziom > 999, stuk: stukniete > 0 && !kreci}">{{
      poziom
    }}</b>
    <span v-if="kreci" class="gwiazdki" aria-hidden="true"><i v-for="n in 5" :key="n" :style="{'--nr': n}" /></span>
    <span class="ukryte" role="status">{{ kreci ? tr('Liczbie kręci się w głowie') : '' }}</span>
  </button>
</template>

<style scoped>
.medal {
  position: relative;
  display: grid;
  place-items: center;
  /* Wielkość liczby idzie za szerokością medalu */
  container-type: inline-size;
  width: 100%;
  aspect-ratio: 268 / 276;
  padding: 0;
  border: 0;
  background: none;
  filter: drop-shadow(0 12px 12px rgb(9 18 38 / 0.35));
}

.medal:focus-visible {
  border-radius: 30%;
  corner-shape: bevel;
}

svg {
  width: 100%;
  height: 100%;
}

.bok {
  fill: #59892f;
}

.trawa {
  fill: #8fbf4d;
}

.jasniej {
  fill: #fff;
  fill-opacity: 0.1;
}

.ciemniej {
  fill: #1b4a14;
  fill-opacity: 0.1;
}

.nasyp {
  fill: none;
  stroke: #cdc3a8;
  stroke-width: 26;
}

.podklady path {
  fill: #1b2338;
  fill-opacity: 0.13;
}

.podklady .lezy {
  fill: #8a5f3c;
  fill-opacity: 1;
}

.szyny path {
  fill: none;
  stroke: #5f6b80;
  stroke-width: 2.6;
}

.szyny .blade {
  stroke: #1b2338;
  stroke-opacity: 0.16;
}

.start {
  fill: #fff;
}

b {
  position: absolute;
  top: 47.5%;
  left: 50%;
  color: #5c3603;
  font: 860 clamp(50px, 27cqw, 84px) / 1 var(--napis);
  letter-spacing: -0.01em;
  text-shadow: 0 2px 0 rgb(255 255 255 / 0.55);
  translate: -50% -50%;
}

b.dlugi {
  font-size: clamp(38px, 20cqw, 62px);
}

b.bardzo-dlugi {
  font-size: clamp(28px, 15cqw, 47px);
}

.stuk {
  animation: stuk 0.3s var(--sprezyna);
}

@keyframes stuk {
  from {
    scale: 0.86;
    rotate: -5deg;
  }
}

/* Najpierw się rozkręca, potem nie wie, gdzie góra, i dopiero na końcu trafia z powrotem */
.kreci b {
  animation: zawroty 3.6s cubic-bezier(0.3, 0, 0.3, 1) both;
}

@keyframes zawroty {
  0% {
    rotate: 0deg;
  }

  32% {
    rotate: 1080deg;
    scale: 0.82;
  }

  44% {
    rotate: 1290deg;
    scale: 1.06;
  }

  54% {
    rotate: 1235deg;
  }

  64% {
    rotate: 1268deg;
  }

  78% {
    rotate: 1260deg;
    scale: 1;
  }

  92% {
    rotate: 1454deg;
  }

  100% {
    rotate: 1440deg;
  }
}

.gwiazdki {
  position: absolute;
  top: 47.5%;
  left: 50%;
  width: 0;
  height: 0;
  animation: krazy 1.2s linear infinite;
}

@keyframes krazy {
  to {
    rotate: 1turn;
  }
}

.gwiazdki i {
  position: absolute;
  width: 17px;
  height: 17px;
  margin: -8px;
  background: #fff;
  clip-path: polygon(50% 0, 62% 38%, 100% 50%, 62% 62%, 50% 100%, 38% 62%, 0 50%, 38% 38%);
  rotate: calc(var(--nr) * 72deg);
  transform: translateY(-21cqw);
}

/* Bez ruchu liczba po prostu przez chwilę stoi na głowie */
@media (prefers-reduced-motion: reduce) {
  .kreci b {
    rotate: 180deg;
    animation: none;
  }

  .gwiazdki {
    animation: none;
  }
}
</style>
