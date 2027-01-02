<script setup lang="ts">
import {computed, onBeforeUnmount, onMounted, ref} from 'vue'
import {say, tr} from '../../../shared/i18n/tlumacz.ts'
import {taskLimit} from '../../../shared/limity.ts'
import {krokTeraz, type Misja, RODZINY} from '../../../shared/misje.ts'
import {biore, celMisji, kluczMisji, postepKroku, propozycje, sprawy, trescKroku, trwajace} from '../../misje.ts'
import {prowadz} from '../../prowadzenie.ts'
import {act, actions, openPanel, serverNow, ui} from '../../state.ts'
import Arkusz from '../Arkusz.vue'
import Ikona from '../Ikona.vue'
import {WYGLAD} from '../misje.ts'
import {mojeMiejsce} from '../pamiec.ts'
import Pewne from '../Pewne.vue'
import {liczba, odleglosc} from '../slowa.ts'
import Tor from '../Tor.vue'
import Twarz from '../Twarz.vue'
import {uklad} from '../uklad.ts'

/** Kto w okolicy ma sprawę i co już się dzieje */
const teraz = ref(serverNow())
const ja = ref(mojeMiejsce())
let zegar = 0
onMounted(() => {
  zegar = window.setInterval(() => {
    teraz.value = serverNow()
    ja.value = mojeMiejsce()
  }, 500)
})
onBeforeUnmount(() => clearInterval(zegar))

const moje = computed(() => trwajace())
const limit = computed(() => taskLimit(ui.me?.level ?? 1))
const pelno = computed(() => moje.value.length >= limit.value)
const daleko = (m: Misja): number => celMisji(m, ja.value.x, ja.value.y)?.far ?? 0
const wolne = computed(() =>
  propozycje()
    .map(m => ({m, far: daleko(m)}))
    .sort((a, b) => a.far - b.far)
)
const zrobione = computed(() => ui.me?.stats.misje ?? 0)

const czas = (ms: number): string => {
  const s = Math.max(0, Math.round(ms / 1000))
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`
}

function pokaz(m: Misja): void {
  prowadz(kluczMisji(m.id))
  const cel = celMisji(m, ja.value.x, ja.value.y)
  if (cel) actions.lookAt(cel.x, cel.y)
  if (uklad.ciasno) openPanel(null)
}
</script>

<template>
  <Arkusz
    :tytul="tr('Misje')"
    :podtytul="zrobione ? tr('{n} {n|załatwiona|załatwione|załatwionych}', {n: zrobione}) : tr('Ktoś zawsze ma sprawę')"
  >
    <section v-if="moje.length" class="sekcja">
      <h3>{{ tr('Robię') }} <span class="cicho liczba">{{ tr('{n} z {z}', {n: moje.length, z: limit}) }}</span></h3>
      <ul>
        <li
          v-for="m in moje"
          :key="m.id"
          class="moja sciete"
          :class="{wybrana: kluczMisji(m.id) === sprawy.cel}"
          :style="{'--kolor': WYGLAD[m.rodzina].kolor}"
        >
          <Twarz v-if="m.giver" :look="m.giver.look" :kolor="WYGLAD[m.rodzina].kolor" :wys="58" />
          <div class="co">
            <strong>{{ say(m.title) }}</strong>
            <span>{{ trescKroku(m) }}</span>
            <Tor :ile="m.step + postepKroku(krokTeraz(m)!, teraz)" :z="m.steps.length" :opis="say(m.title)" />
            <span class="stan liczba">
              <span v-if="m.until" class="czas" :class="{malo: m.until - teraz < 30_000}"
                ><Ikona znak="zegar" /> {{ czas(m.until - teraz) }}</span
              >
              <span v-if="daleko(m) > 2">{{ odleglosc(daleko(m)) }}</span>
              <span>{{ liczba(m.money) }} zł</span>
            </span>
            <div class="guziki">
              <button type="button" class="guzik" @click="pokaz(m)"><Ikona znak="strzalka" /> {{ tr('Prowadź') }}</button>
              <Pewne :opis="tr('Porzuć')" ikona="kosz" :pytanie="tr('Na pewno?')" @tak="act({t: 'porzuc-misje', id: m.id})" />
            </div>
          </div>
        </li>
      </ul>
    </section>

    <section class="sekcja">
      <h3>{{ tr('W okolicy') }}</h3>
      <p v-if="!wolne.length" class="cicho">{{ tr('Cisza. Zaraz ktoś coś zgubi.') }}</p>
      <TransitionGroup tag="ul" name="kartka">
        <li v-for="({m, far}, i) in wolne" :key="m.id" class="kartka sciete" :style="{'--kolor': WYGLAD[m.rodzina].kolor}">
          <span class="rodzina"><Ikona :znak="WYGLAD[m.rodzina].znak" /> {{ tr(RODZINY[m.rodzina]) }}</span>
          <span v-if="m.watek" class="czesc liczba">{{ tr('część {n} z {z}', {n: m.watek.czesc, z: m.watek.z}) }}</span>
          <Twarz :look="m.giver!.look" :kolor="WYGLAD[m.rodzina].kolor" :wys="70" />
          <div class="co">
            <strong>{{ say(m.title) }}</strong>
            <span class="kto">{{ m.giver!.name }}, {{ say(m.giver!.rola) }}</span>
            <span>{{ say(m.prosba) }}</span>
          </div>
          <footer class="liczba">
            <button type="button" class="gdzie" :title="tr('Pokaż')" @click="actions.lookAt(m.giver!.x, m.giver!.y)">
              <Ikona znak="mapa" /> {{ odleglosc(far) }}
            </button>
            <b>{{ liczba(m.money) }} zł</b>
            <button type="button" class="guzik pelny" :disabled="pelno" :data-start="i === 0 || undefined" @click="biore(m.id)">
              {{ pelno ? tr('Ręce zajęte') : tr('Biorę') }}
            </button>
          </footer>
        </li>
      </TransitionGroup>
    </section>
  </Arkusz>
</template>

<style scoped>
.moja,
.kartka {
  --faza: 11px;
  display: grid;
  grid-template-columns: auto 1fr;
  gap: 6px 13px;
  padding: 11px 13px 12px;
  background: linear-gradient(90deg, var(--kolor) 6px, #fff 0);
  box-shadow: 0 3px 0 var(--linia);
}

.moja + .moja,
.kartka + .kartka {
  margin-top: 10px;
}

.wybrana {
  box-shadow:
    inset 0 0 0 2.5px var(--zolty),
    0 3px 0 var(--zolty-c);
}

.co {
  display: grid;
  align-content: start;
  gap: 3px;
  min-width: 0;
  line-height: 1.25;
}

.co strong {
  font: 760 23px/1 var(--napis);
}

.kto {
  color: var(--szary);
  font: 640 17px/1.1 var(--napis);
}

.stan {
  --ikona: 15px;
  display: flex;
  flex-wrap: wrap;
  gap: 2px 14px;
  font: 680 18px/1.1 var(--napis);
}

.czas {
  display: inline-flex;
  align-items: center;
  gap: 4px;
}

.malo {
  color: var(--czerwien-c);
}

.guziki {
  --ikona: 18px;
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  margin-top: 5px;
}

.rodzina,
.czesc {
  --ikona: 17px;
  display: flex;
  align-items: center;
  gap: 6px;
  color: color-mix(in oklab, var(--kolor), #101728 48%);
  font: 720 17px/1 var(--napis);
}

.rodzina {
  grid-column: 1 / -1;
}

.czesc {
  position: absolute;
  top: 11px;
  right: 14px;
}

.kartka {
  position: relative;
}

footer {
  --ikona: 18px;
  display: flex;
  grid-column: 1 / -1;
  align-items: center;
  gap: 14px;
  font: 700 19px/1 var(--napis);
}

footer b {
  margin-left: auto;
  font-size: 27px;
  font-weight: 820;
}

.gdzie {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  min-height: 44px;
  padding: 0 6px 0 0;
  border: 0;
  background: none;
  color: inherit;
  font: inherit;
}

.gdzie:hover {
  color: var(--granat-j);
}

.kartka-leave-active {
  position: absolute;
  transition: opacity 0.25s;
}

.kartka-enter-from,
.kartka-leave-to {
  opacity: 0;
}

.kartka-enter-active,
.kartka-move {
  transition:
    opacity 0.3s,
    transform 0.3s;
}
</style>
