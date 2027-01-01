<script setup lang="ts">
import {computed, onBeforeUnmount, ref} from 'vue'
import {tr} from '../../../shared/i18n/tlumacz.ts'
import {konto, mozna} from '../../konto.ts'
import {myRace, party} from '../../party.ts'
import {reklama} from '../../reklamy.ts'
import {openPanel, ui, wheel, wOknie} from '../../state.ts'
import Ikona from '../Ikona.vue'
import {uklad} from '../uklad.ts'

/**
 * Gość bez konta: mała plakietka na stałe i od czasu do czasu jedno spokojne przypomnienie. Nigdy za kierownicą,
 * w budowie ani w rozmowie, a po „Nie teraz” coraz rzadziej.
 */
const gosc = computed(() => ui.me !== null && ui.me.konto === null && mozna())

const ZAPIS = 'wykolejka-zacheta'
const DZIEN = 86_400_000
/** Po ilu dniach wolno odezwać się znowu */
const PRZERWY = [0, 1, 3, 7, 14, 30]

function pamiec(): {razy: number; kiedy: number} {
  try {
    const {razy, kiedy} = JSON.parse(localStorage.getItem(ZAPIS) ?? '{}') as Partial<{razy: number; kiedy: number}>
    return {razy: Number(razy) || 0, kiedy: Number(kiedy) || 0}
  } catch {
    return {razy: 0, kiedy: 0}
  }
}

const wszedl = performance.now()
/** Jest już czego szkoda: własny dom, trzeci poziom, zakup za prawdziwe pieniądze albo godzina gry */
const szkoda = (): boolean => {
  const me = ui.me!
  return (me.stats.budynki ?? 0) > 0 || me.level >= 3 || me.bezReklam || me.grane * 1000 + performance.now() - wszedl > 3_600_000
}
/** Nic się właśnie nie dzieje */
const spokoj = (): boolean => {
  const me = ui.me!
  const zajety =
    wOknie() || ui.tool || ui.drive || ui.chatOpen || ui.grabbed || ui.hud || wheel.auto || wheel.verdict || party.rod || reklama.trwa
  const wDrodze = me.riding !== null || me.auto !== null || me.statek !== null || me.wanted || myRace()
  return ui.phase === 'gra' && !zajety && !wDrodze
}

const NAPISY: readonly (() => string)[] = [
  () => tr('Twoje imperium mieszka tylko w tej przeglądarce. Załóż konto, zanim ktoś wyczyści ciasteczka.'),
  () => tr('Kopie zapasowe twojej postaci: zero. Konto zakłada się szybciej, niż otwiera się szlaban.'),
  () => tr('Telefony lubią wpaść do wody, a twoja postać siedzi w środku. Z kontem wyjdzie sucha.'),
  () => tr('Ktoś w domu kiedyś „zrobi porządek w komputerze”. Z kontem twoje miasto to przetrwa.'),
  () => tr('Tory mają szlaban, a twój majątek stoi otworem. Konto to jedna kłódka i po kłopocie.')
]

const napis = ref('')
let cisza = 0
/** Najwyżej raz na jedno wejście do gry */
let bylo = false

const zegar = window.setInterval(() => {
  if (!gosc.value || !ui.me) {
    napis.value = ''
    return
  }
  cisza = spokoj() ? cisza + 1 : 0
  if (napis.value) {
    // Wsiadł do auta albo coś buduje: kartka nie będzie zasłaniać, wróci innym razem
    if (!cisza) napis.value = ''
    return
  }
  if (bylo || cisza < 4 || performance.now() - wszedl < 90_000 || !szkoda()) return
  const {razy, kiedy} = pamiec()
  if (Date.now() - kiedy < PRZERWY[Math.min(razy, PRZERWY.length - 1)]! * DZIEN) return
  bylo = true
  napis.value = NAPISY[razy % NAPISY.length]!()
  try {
    localStorage.setItem(ZAPIS, JSON.stringify({razy: razy + 1, kiedy: Date.now()}))
  } catch {
    // Bez pamięci i tak odezwie się najwyżej raz na wejście
  }
}, 1000)
onBeforeUnmount(() => clearInterval(zegar))

function otworz(): void {
  napis.value = ''
  openPanel({kind: 'konto'})
}
</script>

<template>
  <button
    v-if="gosc && !napis"
    type="button"
    class="plakietka szklo"
    :title="tr('Postać mieszka tylko w tej przeglądarce. Załóż konto, żeby jej nie stracić.')"
    @click="otworz"
  >
    <Ikona znak="klodka" />
    {{ konto.krok === 'wybor' ? tr('Dokończ logowanie') : uklad.ciasno ? tr('Zapisz postać') : tr('Zapisz postać na koncie') }}
  </button>
  <Transition name="kartka">
    <aside v-if="napis" class="zacheta" role="status">
      <p>{{ napis }}</p>
      <div class="rzad">
        <button type="button" class="guzik pelny" @click="otworz">{{ tr('Załóż konto') }}</button>
        <button type="button" class="guzik" @click="napis = ''">{{ tr('Nie teraz') }}</button>
      </div>
    </aside>
  </Transition>
</template>

<style scoped>
.plakietka {
  --faza: 7px;
  --ikona: 15px;
  display: flex;
  align-items: center;
  gap: 6px;
  width: max-content;
  max-width: 100%;
  min-height: 30px;
  margin-top: 7px;
  padding: 4px 11px 4px 8px;
  border: 0;
  font: 680 17px/1 var(--napis);
}

.plakietka:hover {
  background: var(--szklo-j);
}

.plakietka .ikona {
  color: var(--zolty);
}

.zacheta {
  margin: 9px 0 0;
  padding: 14px 16px 12px;
  border-radius: 13px;
  corner-shape: bevel;
  background: var(--biel);
  box-shadow:
    inset 0 5px 0 var(--zolty),
    0 4px 0 var(--linia),
    var(--cien);
  color: var(--druk);
  pointer-events: auto;
}

.zacheta p {
  margin-bottom: 11px;
  font-weight: 550;
  line-height: 1.33;
  text-wrap: pretty;
}

.kartka-enter-active {
  transition:
    translate 0.5s var(--sprezyna),
    opacity 0.2s;
}

.kartka-leave-active {
  transition: opacity 0.2s;
}

.kartka-enter-from {
  translate: -30px 0;
  opacity: 0;
}

.kartka-leave-to {
  opacity: 0;
}

/* Palec potrzebuje więcej miejsca, niż widać */
@media (pointer: coarse) {
  .plakietka {
    position: relative;
  }

  .plakietka::after {
    position: absolute;
    inset: -7px 0;
    content: '';
  }
}
</style>
