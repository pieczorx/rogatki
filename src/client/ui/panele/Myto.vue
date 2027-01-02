<script setup lang="ts">
import {computed, onBeforeUnmount, onMounted, ref, watch} from 'vue'
import {tr} from '../../../shared/i18n/tlumacz.ts'
import {srodekPlacu, toMyto} from '../../../shared/myto.ts'
import {type KasaMyta, MYTO_MAX, MYTO_NA_DZIEN, MYTO_NA_START, ZMIANA_MS} from '../../../shared/oplaty.ts'
import {placNa} from '../../../shared/wezly.ts'
import {plotAt} from '../../../shared/ziemia.ts'
import {ileDlaMnie} from '../../myto.ts'
import {act, actions, serverNow, ui} from '../../state.ts'
import {world} from '../../world.ts'
import Arkusz from '../Arkusz.vue'
import Ikona from '../Ikona.vue'
import Przelacznik from '../Przelacznik.vue'
import {liczba, zl} from '../slowa.ts'
import TablicaMyta from '../TablicaMyta.vue'

const props = defineProps<{id: number}>()

// Bramki zmienia serwer, a spis węzłów nie jest reaktywny, więc panel zagląda do niego sam
const tyk = ref(0)
const kasa = ref<KasaMyta | null>(null)
const bramki = computed(() => {
  void tyk.value
  const w = world.spis.all.get(props.id)
  return w && toMyto(w) ? {...w} : null
})
const moje = computed(() => bramki.value !== null && bramki.value.owner === ui.me?.id)
async function policz(): Promise<void> {
  if (!moje.value) return
  const wynik = await actions.act({t: 'myto-kasa', id: props.id})
  if (wynik.ok && wynik.kasa) kasa.value = wynik.kasa
}
let zegar = 0
let licz = 0
onMounted(() => {
  void policz()
  zegar = window.setInterval(() => tyk.value++, 1000)
  licz = window.setInterval(() => void policz(), 5000)
})
onBeforeUnmount(() => {
  clearInterval(zegar)
  clearInterval(licz)
})
watch(moje, ja => ja && void policz())

const wlasciciel = computed(() => {
  const w = bramki.value
  if (!w?.owner) return tr('Przejazd za darmo')
  const {x, y} = srodekPlacu(placNa(w), w)
  return world.parcel(plotAt(Math.floor(x), Math.floor(y)))?.ownerName ?? ''
})

// --- Cena ---

const cennik = computed(() => ({zl: bramki.value?.myto?.zl ?? MYTO_NA_START, znajomi: bramki.value?.myto?.znajomi === true}))
const szkic = ref<{zl: number; znajomi: boolean} | null>(null)
const teraz = computed(() => szkic.value ?? cennik.value)
const zmieniona = computed(() => teraz.value.zl !== cennik.value.zl || teraz.value.znajomi !== cennik.value.znajomi)
const ustaw = (ile: number): void => void (szkic.value = {...teraz.value, zl: Math.max(0, Math.min(MYTO_MAX, ile))})
const zaIle = computed(() => {
  void tyk.value
  if (teraz.value.zl === cennik.value.zl) return 0
  return Math.max(0, Math.ceil(((bramki.value?.myto?.od ?? 0) + ZMIANA_MS - serverNow()) / 60_000))
})
const czeka = ref(false)
async function zapisz(): Promise<void> {
  czeka.value = true
  if (await act({t: 'myto-cena', id: props.id, ...teraz.value})) szkic.value = null
  tyk.value++
  czeka.value = false
}

// --- Dla kierowcy ---

const dlaMnie = computed(() => {
  void tyk.value
  return bramki.value ? ileDlaMnie(bramki.value) : null
})
const zdanie = computed(() => {
  const d = dlaMnie.value
  if (!d) return ''
  if (d.jak === 'znajomy') return tr('Dla znajomych za darmo')
  if (d.jak === 'bilet') return tr('Twój bilet jest jeszcze ważny')
  if (d.jak === 'dosc') return tr('Na dziś już zapłacone, dalej gratis')
  if (d.jak === 'reka') return tr('Bez pieniędzy? Kasa machnie ręką i puści')
  if (d.jak === 'pyta') return d.bylo === undefined ? '' : tr('Podrożało, było {ile}', {ile: zl(d.bylo)})
  return d.jak === 'zgoda' ? tr('Zgoda na {ile} już jest, szlaban otworzy się sam', {ile: zl(d.zl)}) : ''
})
const zgoda = (ile: number): void => void act({t: 'myto-zgoda', id: props.id, zl: ile}).then(() => tyk.value++)
</script>

<template>
  <Arkusz :tytul="tr('Bramki')" :podtytul="bramki ? (moje ? tr('Tę tablicę widzą kierowcy') : wlasciciel) : tr('Już ich tu nie ma')">
    <section v-if="bramki && moje" class="sekcja">
      <div class="cena">
        <button type="button" class="krok" :disabled="teraz.zl <= 0" :aria-label="tr('Taniej')" @click="ustaw(teraz.zl - 1)">−</button>
        <TablicaMyta :zl="teraz.zl" duza />
        <button type="button" class="krok" :disabled="teraz.zl >= MYTO_MAX" :aria-label="tr('Drożej')" @click="ustaw(teraz.zl + 1)">
          +
        </button>
      </div>
      <input
        type="range"
        min="0"
        :max="MYTO_MAX"
        step="1"
        :value="teraz.zl"
        :aria-label="tr('Cena przejazdu')"
        :aria-valuetext="zl(teraz.zl)"
        @input="ustaw(Number(($event.target as HTMLInputElement).value))"
      />
      <div class="skala liczba" aria-hidden="true">
        <span>{{ tr('za darmo') }}</span>
        <span>{{ tr('najwyżej {ile}', {ile: zl(MYTO_MAX)}) }}</span>
      </div>
      <Przelacznik :wlaczony="!teraz.znajomi" @zmien="szkic = {...teraz, znajomi: !$event}">
        {{ tr('Znajomi jadą za darmo') }}
      </Przelacznik>
      <template v-if="zmieniona">
        <p v-if="teraz.zl > cennik.zl" class="nota">
          <Ikona znak="osoba" /> {{ tr('Kto już tędy jeździ, najpierw zobaczy nową cenę i sam się na nią zgodzi.') }}
        </p>
        <div class="rzad">
          <button type="button" class="guzik pelny" :disabled="czeka || zaIle > 0" @click="zapisz">
            <Ikona znak="gotowe" /> {{ zaIle > 0 ? tr('Następna zmiana za {n} min', {n: zaIle}) : tr('Powieś tę cenę') }}
          </button>
          <button type="button" class="guzik" @click="szkic = null">{{ tr('Cofnij zmiany') }}</button>
        </div>
      </template>

      <dl v-if="kasa" class="kasa">
        <div class="dzis">
          <dt>{{ tr('Dziś') }}</dt>
          <dd class="liczba">{{ zl(kasa.dzis) }}</dd>
        </div>
        <div>
          <dt>{{ tr('Od otwarcia') }}</dt>
          <dd class="liczba">{{ zl(kasa.razem) }}</dd>
        </div>
        <div>
          <dt>{{ tr('Aut') }}</dt>
          <dd class="liczba">
            {{ liczba(kasa.aut) }} <small v-if="kasa.gratis">{{ tr('+ {n} gratis', {n: liczba(kasa.gratis)}) }}</small>
          </dd>
        </div>
      </dl>
    </section>

    <section v-else-if="bramki && dlaMnie" class="sekcja">
      <div class="cena"><TablicaMyta :zl="bramki.myto?.zl ?? MYTO_NA_START" duza /></div>
      <p v-if="zdanie" class="nota"><Ikona :znak="dlaMnie.jak === 'pyta' ? 'krzyk' : 'gotowe'" /> {{ zdanie }}</p>
      <button v-if="dlaMnie.jak === 'pyta'" type="button" class="guzik pelny zgoda" @click="zgoda(dlaMnie.zl)">
        <Ikona znak="gotowe" /> {{ tr('Mogę płacić {ile} za przejazd', {ile: zl(dlaMnie.zl)}) }}
      </button>
      <ul v-if="bramki.myto?.zl" class="zasady">
        <li><Ikona znak="wstecz" /> {{ tr('Powrót w ciągu 5 minut na tym samym bilecie') }}</li>
        <li><Ikona znak="kalendarz" /> {{ tr('Najwyżej {ile} na dobę gry', {ile: zl(MYTO_NA_DZIEN)}) }}</li>
        <li><Ikona znak="krzyk" /> {{ tr('Gdy podrożeje, szlaban zapyta jeszcze raz') }}</li>
      </ul>
    </section>
  </Arkusz>
</template>

<style scoped>
.cena {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 12px;
  padding-top: 8px;
}

.krok {
  flex: none;
  width: 52px;
  height: 52px;
  margin-bottom: 12px;
  border: 0;
  border-radius: 8px;
  corner-shape: bevel;
  background: var(--karton);
  box-shadow: 0 3px 0 var(--karton-c);
  color: var(--granat);
  font: 800 34px/1 var(--napis);
  cursor: var(--mysz-dlon);
}

.krok:hover:not(:disabled) {
  background: var(--zolty);
}

.krok:disabled {
  cursor: var(--mysz);
  opacity: 0.4;
}

.krok:focus-visible {
  outline: 3px solid var(--granat);
  outline-offset: 2px;
}

.skala {
  display: flex;
  justify-content: space-between;
  margin: -6px 0 8px;
  color: var(--szary);
  font: 640 17px/1 var(--napis);
}

.nota,
.zasady li {
  --ikona: 20px;
  display: flex;
  align-items: center;
  gap: 10px;
  font-size: 15px;
  line-height: 1.3;
}

.nota {
  margin: 10px 0;
}

.nota .ikona,
.zasady .ikona {
  flex: none;
  color: var(--granat-j);
}

.zasady {
  display: grid;
  gap: 10px;
  margin-top: 16px;
}

.guzik {
  --ikona: 20px;
}

.zgoda {
  margin-top: 12px;
}

.rzad {
  margin-top: 10px;
}

/* Trzy liczby na paragonie */
.kasa {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 8px;
  margin-top: 18px;
}

.kasa div {
  min-width: 0;
  padding: 9px 10px 8px;
  border-radius: 4px;
  background: var(--papier-c);
}

.kasa .dzis {
  background: var(--karton);
  box-shadow: 0 3px 0 var(--karton-c);
}

.kasa dt {
  font: 640 17px/1 var(--napis);
  opacity: 0.8;
}

.kasa dd {
  margin: 5px 0 0;
  font: 820 27px/1 var(--napis);
  overflow-wrap: anywhere;
}

.kasa small {
  display: block;
  margin-top: 3px;
  color: var(--szary);
  font: 620 16px/1 var(--napis);
}
</style>
