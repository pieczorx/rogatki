<script setup lang="ts">
import {computed, onBeforeUnmount, onMounted, ref} from 'vue'
import {ITEMS} from '../../../shared/catalog/rzeczy.ts'
import {type GearId, GEARS} from '../../../shared/characters.ts'
import {tr} from '../../../shared/i18n/tlumacz.ts'
import {snowyIn} from '../../../shared/seasons.ts'
import {bag} from '../../party.ts'
import {act, openPanel, serverNow, ui} from '../../state.ts'
import Arkusz from '../Arkusz.vue'
import Ikona from '../Ikona.vue'
import Najblizszy from '../Najblizszy.vue'
import Skarb from '../Skarb.vue'

/** Wszystko, czym jeździ się samemu. Kupuje się w salonach, a tutaj tylko wsiada. */
const teraz = ref(serverNow())
let zegar = 0
onMounted(() => (zegar = window.setInterval(() => (teraz.value = serverNow()), 1000)))
onBeforeUnmount(() => clearInterval(zegar))

const snieg = computed(() => snowyIn(ui.land, teraz.value))
const moje = computed(() => [...bag().gears].sort((a, b) => GEARS[b].speed - GEARS[a].speed))
const czeka = (id: GearId): boolean => !!GEARS[id].snow && !snieg.value && bag().gear !== id
const NAJ = Math.max(...Object.values(GEARS).map(g => g.speed))
const procent = (id: GearId): number => Math.round((GEARS[id].speed - 1) * 100)
</script>

<template>
  <Arkusz :tytul="tr('Rowery i skutery')" :podtytul="tr('Szybciej niż na piechotę')">
    <p v-if="!moje.length" class="pusto"><Ikona znak="hulajnoga" /> {{ tr('Na razie własne nogi. Przebieg nieznany.') }}</p>
    <ul v-else class="sekcja">
      <li v-for="(id, i) in moje" :key="id" class="pojazd sciete" :class="{jade: bag().gear === id}">
        <Skarb :pojazd="id" :szer="104" :wys="80" />
        <div class="co">
          <h3>{{ tr(GEARS[id].name) }}</h3>
          <p>{{ tr(ITEMS.get(`gear:${id}`)!.joke) }}</p>
          <span class="predkosc" role="img" :aria-label="tr('{n}% szybciej', {n: procent(id)})">
            <i v-for="n in 8" :key="n" :class="{pelna: n <= Math.round(((GEARS[id].speed - 1) / (NAJ - 1)) * 8)}" />
          </span>
        </div>
        <button
          type="button"
          class="guzik"
          :class="{pelny: bag().gear !== id}"
          :data-start="i === 0 || undefined"
          :disabled="czeka(id)"
          @click="act({t: 'pojazd', gear: bag().gear === id ? null : id})"
        >
          {{ bag().gear === id ? tr('Zejdź') : czeka(id) ? tr('Czeka na śnieg') : tr('Wsiądź', undefined, 'hulajnoga') }}
        </button>
      </li>
    </ul>

    <section v-if="ui.me?.stats.auta" class="sekcja">
      <button type="button" class="wiersz" @click="openPanel({kind: 'auta'})">
        <Ikona znak="auto" /> <span class="auta">{{ tr('Moje auta') }}</span> <Ikona znak="dalej" />
      </button>
    </section>

    <Najblizszy v-if="!moje.length" />
    <template v-if="moje.length" #dol><Najblizszy waski /></template>
  </Arkusz>
</template>

<style scoped>
.pusto {
  --ikona: 44px;
  display: grid;
  justify-items: center;
  gap: 10px;
  padding: 26px 20px 28px;
  color: var(--szary);
  font-size: 18px;
  text-align: center;
  text-wrap: balance;
}

.pojazd {
  --faza: 12px;
  display: grid;
  grid-template-columns: 104px minmax(0, 1fr);
  align-items: center;
  gap: 6px 14px;
  padding: 8px 12px 10px;
  background: #fff;
  box-shadow: 0 3px 0 var(--linia);
}

.pojazd + .pojazd {
  margin-top: 11px;
}

.jade {
  background: #fff3c4;
  box-shadow: 0 3px 0 var(--zolty-c);
}

.co {
  display: grid;
  gap: 5px;
}

.co p {
  font-size: 15px;
  line-height: 1.25;
}

.predkosc {
  display: flex;
  gap: 4px;
}

.predkosc i {
  width: 16px;
  height: 11px;
  background: var(--papier-c);
  clip-path: polygon(0 0, 60% 0, 100% 50%, 60% 100%, 0 100%, 40% 50%);
}

.predkosc .pelna {
  background: var(--czerwien);
}

.pojazd .guzik {
  grid-column: 1 / -1;
}

.wiersz {
  --ikona: 24px;
  font: 740 22px/1 var(--napis);
}

.auta {
  flex: 1;
}
</style>
