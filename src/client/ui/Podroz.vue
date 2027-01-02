<script setup lang="ts">
import {computed, onBeforeUnmount, onMounted, ref, watch} from 'vue'
import {tr} from '../../shared/i18n/tlumacz.ts'
import {autemZostalo, czas, krokTeraz, podroz, skret, strzalka, zakoncz, zawrocic, zostalo} from '../podroz.ts'
import {ui} from '../state.ts'
import {trop} from '../trop.ts'
import Ikona from './Ikona.vue'
import MytaPoDrodze from './MytaPoDrodze.vue'
import {ikonaKroku, naTeraz, wSpisie} from './krokPodrozy.ts'
import {mojeMiejsce} from './pamiec.ts'
import {kat, odleglosc, zl} from './slowa.ts'
import UnikajOplat from './UnikajOplat.vue'

/**
 * Pasek trwającej nawigacji: co zrobić teraz, ile to potrwa i kiedy będzie się na miejscu. Po stuknięciu pokazuje całą drogę.
 * Jest zielony jak tablica drogowa, żeby nikt nie wziął go za kolejne zadanie.
 */
const tyk = ref(0)
let zegar = 0
onMounted(() => (zegar = window.setInterval(() => tyk.value++, 300)))
onBeforeUnmount(() => clearInterval(zegar))

const otwarty = ref(false)
watch(
  () => podroz.plan?.platna !== undefined,
  // Bez opłat bywa dużo wolniej, więc przełącznik ma być od razu pod ręką
  bez => bez && (otwarty.value = true)
)
watch(
  () => trop.nawigacja,
  (_, przedtem) => !przedtem && (otwarty.value = false)
)

const prostoDoCelu = (): string => {
  const {x, y} = mojeMiejsce()
  return trop.znacznik ? odleglosc(Math.hypot(trop.znacznik.x + 0.5 - x, trop.znacznik.y + 0.5 - y)) : ''
}
const teraz = computed(() => {
  void tyk.value
  const cel = trop.nawigacja?.nazwa
  const {stan, plan} = podroz
  if (stan === 'liczy') return {ikona: 'mapa', tekst: tr('Szukam najszybszej drogi'), drobne: prostoDoCelu()}
  if (stan === 'sam') {
    const doKonca = autemZostalo()
    if (doKonca !== null && zawrocic()) return {ikona: 'zawroc', tekst: tr('Zawróć'), drobne: `${cel ?? tr('Do pineski')}, ${odleglosc(doKonca)}`}
    const za = skret()
    const dokad = cel ? tr('Do celu: {co}', {co: cel}) : tr('Do pineski')
    if (doKonca === null || !za) return {ikona: 'cel', tekst: dokad, drobne: doKonca === null ? prostoDoCelu() : odleglosc(doKonca)}
    // Tak jak w prawdziwej nawigacji: duża strzałka i ile do skrętu, a nazwa celu drobno
    const ile = odleglosc(za.za)
    const tekst = za.za < 3 ? (za.w === 'lewo' ? tr('Teraz w lewo') : tr('Teraz w prawo')) : za.w === 'lewo' ? tr('W lewo za {ile}', {ile}) : tr('W prawo za {ile}', {ile})
    return {ikona: za.w, tekst, drobne: `${cel ?? tr('Do pineski')}, ${odleglosc(doKonca)}`}
  }
  const k = krokTeraz()
  return k && plan ? naTeraz(k) : {ikona: 'cel', tekst: tr('Nie ma tam żadnej drogi'), drobne: prostoDoCelu()}
})
/** Ta sama strzałka, która leży w świecie przy nogach */
const obrot = computed(() => {
  void tyk.value
  const na = trop.znacznik && strzalka()
  if (!na) return null
  const {x, y} = mojeMiejsce()
  return kat(na.x - x, na.y - y) + (ui.heading * 180) / Math.PI
})
const razem = computed(() => (void tyk.value, podroz.stan === 'prowadzi' ? czas(zostalo()) : ''))
const cena = computed(() => (podroz.stan === 'prowadzi' && podroz.plan?.cena ? tr('ok. {cena:zl}', {cena: podroz.plan.cena}) : ''))
const dalej = computed(() => podroz.plan?.kroki.slice(podroz.nr + 1).map(k => ({ikona: ikonaKroku(k), ...wSpisie(k)})) ?? [])
const bezOplat = computed(() => {
  const {plan} = podroz
  if (!plan?.platna) return ''
  const co = {czas: czas(plan.platna.s), cena: zl(plan.platna.cena)}
  return plan.kroki.length
    ? tr('Bez opłat zostaje droga pieszo. Cudzym pojazdem: {czas}, bilety ok. {cena}.', co)
    : tr('Bez opłat nie ma tam drogi. Cudzym pojazdem: {czas}, bilety ok. {cena}.', co)
})
</script>

<template>
  <Transition name="nawi" mode="out-in">
    <section v-if="trop.nawigacja" class="podroz" :class="{otwarty}" :aria-label="tr('Nawigacja')">
      <button type="button" class="teraz" :aria-expanded="otwarty" :title="tr('Cała droga')" @click="otwarty = !otwarty">
        <i class="znak"><Ikona :znak="teraz.ikona" /></i>
        <span class="co" role="status">
          <strong>{{ teraz.tekst }}</strong>
          <span class="drobne liczba">
            <Ikona v-if="obrot !== null" znak="strzalka" :style="{rotate: `${obrot}deg`}" /> {{ teraz.drobne }}
          </span>
        </span>
        <span v-if="razem" class="razem liczba" :title="tr('Tyle jeszcze do celu')">
          <b>{{ razem }}</b> <small v-if="cena">{{ cena }}</small>
        </span>
      </button>
      <button type="button" class="koniec" :aria-label="tr('Zakończ nawigację')" :title="tr('Zakończ nawigację')" @click="zakoncz">
        <Ikona znak="zamknij" />
      </button>
      <MytaPoDrodze :tyk />
      <div v-if="otwarty" class="reszta">
        <ol v-if="dalej.length" :aria-label="tr('Co dalej')">
          <li v-for="(k, i) in dalej" :key="i">
            <Ikona :znak="k.ikona" /> <span>{{ k.tekst }} <small class="liczba">{{ k.drobne }}</small></span>
          </li>
        </ol>
        <p v-if="bezOplat">{{ bezOplat }}</p>
        <UnikajOplat />
      </div>
    </section>
    <section v-else-if="podroz.dotarl" class="podroz meta" role="status">
      <i class="znak"><Ikona znak="meta" /></i>
      <span class="co">
        <strong>{{ tr('Jesteś na miejscu') }}</strong>
        <span v-if="podroz.dotarl.nazwa" class="drobne">{{ podroz.dotarl.nazwa }}</span>
      </span>
    </section>
  </Transition>
</template>

<style scoped>
.podroz {
  --faza: 12px;
  display: grid;
  grid-template-columns: minmax(0, 1fr) auto;
  width: 316px;
  margin-top: 8px;
  border-radius: var(--faza);
  corner-shape: bevel;
  background: #1e6644;
  color: #fff;
  box-shadow:
    inset 0 0 0 3px #1e6644,
    inset 0 0 0 4.5px rgb(255 255 255 / 0.62),
    0 4px 0 #103b27,
    var(--cien);
}

.teraz,
.meta {
  display: flex;
  align-items: center;
  gap: 10px;
  min-width: 0;
  padding: 11px 4px 11px 12px;
}

.teraz {
  border: 0;
  background: none;
  color: inherit;
  text-align: left;
}

.znak {
  --ikona: 23px;
  display: grid;
  flex: none;
  place-items: center;
  width: 38px;
  height: 38px;
  border-radius: 9px;
  corner-shape: bevel;
  background: #fff;
  color: #1e6644;
}

.co {
  display: grid;
  flex: 1;
  gap: 4px;
  min-width: 0;
}

strong {
  font: 740 20px/1.05 var(--napis);
  overflow-wrap: anywhere;
}

.drobne {
  --ikona: 15px;
  display: flex;
  align-items: center;
  gap: 6px;
  color: #d3f0e0;
  font: 650 18px/1 var(--napis);
}

.razem {
  display: grid;
  flex: none;
  justify-items: end;
  gap: 4px;
  font: 650 17px/1 var(--napis);
  white-space: nowrap;
}

.razem b {
  color: var(--zolty);
  font-size: 24px;
  font-weight: 800;
}

.razem small {
  color: #d3f0e0;
  font: inherit;
}

.koniec {
  --ikona: 14px;
  display: grid;
  align-self: start;
  place-items: center;
  width: 44px;
  height: 58px;
  border: 0;
  background: none;
  color: inherit;
  opacity: 0.85;
}

.koniec:hover {
  opacity: 1;
}

.reszta {
  display: grid;
  grid-column: 1 / -1;
  gap: 8px;
  max-height: min(46vh, 340px);
  margin: 0 14px;
  padding: 9px 0 11px;
  overflow-y: auto;
  border-top: 1.5px solid rgb(255 255 255 / 0.35);
  font-size: 15px;
  line-height: 1.3;
  pointer-events: auto;
}

ol {
  display: grid;
  gap: 9px;
}

li {
  --ikona: 19px;
  display: grid;
  grid-template-columns: auto minmax(0, 1fr);
  gap: 9px;
  font: 680 18px/1.1 var(--napis);
}

li small {
  display: block;
  margin-top: 2px;
  color: #d3f0e0;
  font: 620 17px/1.1 var(--napis);
}

/* Koniec drogi jest żółty jak zaliczony cel, żeby nie zginął wśród zielonych kroków */
.meta {
  background: var(--zolty);
  color: var(--druk);
  box-shadow:
    inset 0 2px 0 rgb(255 255 255 / 0.5),
    0 4px 0 var(--zolty-c),
    var(--cien);
}

.meta .znak {
  background: var(--druk);
  color: var(--zolty);
}

.meta .drobne {
  color: inherit;
}

.nawi-enter-active,
.nawi-leave-active {
  transition:
    opacity 0.2s,
    translate 0.3s var(--sprezyna);
}

.nawi-enter-from,
.nawi-leave-to {
  translate: -24px 0;
  opacity: 0;
}

.ciasno .podroz {
  width: 100%;
  max-width: 300px;
  margin-top: 6px;
}

.ciasno .teraz {
  gap: 8px;
  padding: 9px 0 9px 9px;
}

.ciasno .znak {
  --ikona: 18px;
  width: 30px;
  height: 30px;
}

.ciasno strong {
  font-size: 18px;
}

.ciasno .razem b {
  font-size: 21px;
}

@media (prefers-reduced-motion: reduce) {
  .nawi-enter-from,
  .nawi-leave-to {
    translate: none;
  }
}
</style>
