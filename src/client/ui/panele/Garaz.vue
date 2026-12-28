<script setup lang="ts">
import {computed, onBeforeUnmount, onMounted, ref} from 'vue'
import {GEAR_PRICE, SHOP_RANGE} from '../../../shared/balance.ts'
import {type GearId, GEARS} from '../../../shared/characters.ts'
import {tr} from '../../../shared/i18n/tlumacz.ts'
import {snowyIn} from '../../../shared/seasons.ts'
import {bag} from '../../party.ts'
import {act, serverNow, ui} from '../../state.ts'
import {world} from '../../world.ts'
import Arkusz from '../Arkusz.vue'
import Bilet from '../Bilet.vue'
import Skarb from '../Skarb.vue'

/** Osobiste pojazdy: kupuje się raz, a potem wsiada, kiedy się chce */
const OPISY: Record<GearId, string> = {
  hulajnoga: tr('Wolno nią startować w wyścigach.'),
  rower: tr('Najszybszy na drodze. Dzwonek w zestawie.'),
  sanki: tr('Tylko śnieg i lód. Za to jak!'),
  traktorek: tr('Zbiera wszystko z dwa razy większej okolicy.')
}
const LISTA = Object.keys(GEARS) as GearId[]
const NAJ = Math.max(...LISTA.map(g => GEARS[g].speed))

const teraz = ref(serverNow())
let zegar = 0
onMounted(() => (zegar = window.setInterval(() => (teraz.value = serverNow()), 1000)))
onBeforeUnmount(() => clearInterval(zegar))

const snieg = computed(() => snowyIn(ui.land, teraz.value))
const przyStacji = computed(() => {
  const {x, y} = ui.me ?? {x: 1e9, y: 1e9}
  void teraz.value
  return [...world.stations.values()].some(s => Math.hypot(s.x + 0.5 - x, s.y + 0.5 - y) <= SHOP_RANGE)
})
const powod = computed(() => (przyStacji.value ? undefined : tr('tylko przy stacji')))
</script>

<template>
  <Arkusz :tytul="tr('Dwa kółka i inne')" :podtytul="tr('Szybciej niż na piechotę')">
    <ul class="sekcja">
      <li v-for="(id, i) in LISTA" :key="id" class="pojazd sciete" :class="{jade: bag().gear === id}">
        <Skarb :pojazd="id" :szer="116" :wys="88" />
        <div class="co">
          <h3>{{ tr(GEARS[id].name) }}</h3>
          <p>{{ OPISY[id] }}</p>
          <span class="predkosc" role="img" :aria-label="tr('{n}% szybciej', {n: Math.round((GEARS[id].speed - 1) * 100)})">
            <i v-for="n in 8" :key="n" :class="{pelna: n <= Math.round(((GEARS[id].speed - 1) / (NAJ - 1)) * 8)}" />
          </span>
        </div>
        <button
          v-if="bag().gears.includes(id)"
          type="button"
          class="guzik"
          :class="{pelny: bag().gear !== id}"
          :data-start="i === 0 || undefined"
          :disabled="id === 'sanki' && !snieg && bag().gear !== id"
          @click="act({t: 'pojazd', gear: bag().gear === id ? null : id})"
        >
          {{ bag().gear === id ? tr('Zejdź') : id === 'sanki' && !snieg ? tr('Czekają na śnieg') : tr('Wsiądź', undefined, 'hulajnoga') }}
        </button>
        <Bilet
          v-else
          class="kup"
          :opis="tr('Kup')"
          :cena="GEAR_PRICE[id]"
          :powod="powod"
          :data-start="i === 0 || undefined"
          @kup="act({t: 'kup-pojazd', gear: id})"
        />
      </li>
    </ul>
  </Arkusz>
</template>

<style scoped>
.pojazd {
  --faza: 12px;
  display: grid;
  grid-template-columns: 116px 1fr;
  align-items: center;
  gap: 8px 14px;
  padding: 10px 12px 12px;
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

p {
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

.guzik,
.kup {
  grid-column: 1 / -1;
}
</style>
