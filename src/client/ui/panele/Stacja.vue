<script setup lang="ts">
import {computed, ref} from 'vue'
import {MAX_STATION_LEVEL, REFUND, STATION_TOWN_REACH, stationCost, stationRoom} from '../../../shared/balance.ts'
import {GOODS, type Goods} from '../../../shared/catalog/types.ts'
import {act, actions, openPanel, ui} from '../../state.ts'
import {world} from '../../world.ts'
import Arkusz from '../Arkusz.vue'
import Bilet from '../Bilet.vue'
import Ikona from '../Ikona.vue'
import Pewne from '../Pewne.vue'
import {stacjaPociagu} from '../pamiec.ts'
import {ile, kat, kwota, liczba, STATUS} from '../slowa.ts'

const props = defineProps<{id: number}>()

const s = computed(() => world.stations.get(props.id))
const moja = computed(() => s.value?.owner === ui.me?.id)
const miasto = computed(() => (s.value?.town == null ? undefined : world.towns.get(s.value.town)))
const miejsce = computed(() => stationRoom(s.value?.level ?? 1))

/** Kto czeka i dokąd chce: najpierw najwięksi, bo o nich się zarabia */
const czekaja = computed(() => {
  const st = s.value
  if (!st) return []
  return st.waiting
    .map(([id, n]) => {
      const t = world.towns.get(id)
      return {
        id,
        n,
        t,
        nazwa: t?.name ?? 'Nieznane miejsce',
        kat: t ? kat(t.x - st.x, t.y - st.y) : 0,
        daleko: t ? Math.round(Math.hypot(t.x - st.x, t.y - st.y)) : 0
      }
    })
    .filter(w => w.n > 0)
    .sort((a, b) => b.n - a.n)
})
const razem = computed(() => czekaja.value.reduce((sum, w) => sum + w.n, 0))
const wszystkie = ref(false)
const widoczne = computed(() => (wszystkie.value ? czekaja.value : czekaja.value.slice(0, 6)))

const towary = computed(() =>
  (Object.entries(s.value?.cargo ?? {}) as [Goods, number][]).filter(([, n]) => n >= 1).map(([g, n]) => ({g, n, ...GOODS[g]}))
)
const pociagi = computed(() => [...world.trains.values()].filter(t => stacjaPociagu(t)?.id === props.id))

const zwrot = computed(() => {
  let worth = 0
  for (let l = 1; l <= (s.value?.level ?? 0); l++) worth += stationCost(l)
  return worth * REFUND
})

async function zburz(): Promise<void> {
  if (await act({t: 'zburz-stacje', id: props.id})) openPanel(null)
}

/** Pierwszy pojazd daje serwer, więc przed drugą stacją nikogo nie wysyłamy do kasy */
const czekaNaDrezyne = computed(() => moja.value && s.value?.layer === 'rail' && (ui.me?.stats.stacje ?? 0) < 2)
</script>

<template>
  <Arkusz
    v-if="s"
    :tytul="s.name"
    :podtytul="`${s.layer === 'tram' ? 'Przystanek tramwajowy' : 'Stacja'} poziomu ${s.level}`"
    :zmiana="moja ? 28 : undefined"
    @nazwij="name => act({t: 'nazwij-stacje', id, name})"
  >
    <section class="sekcja">
      <h3>
        Czekają na pociąg
        <span class="liczba"><b>{{ liczba(razem) }}</b> z {{ liczba(miejsce) }} miejsc</span>
      </h3>
      <ul v-if="czekaja.length">
        <li v-for="w in widoczne" :key="w.id">
          <button type="button" class="wiersz" :disabled="!w.t" :title="`Pokaż ${w.nazwa}`" @click="w.t && actions.lookAt(w.t.x, w.t.y)">
            <Ikona znak="strzalka" :style="{rotate: `${w.kat}deg`}" />
            <span class="dokad">{{ w.nazwa }}</span>
            <i :style="{'--czesc': w.n / czekaja[0]!.n}" />
            <b class="liczba">{{ liczba(w.n) }}</b>
          </button>
        </li>
      </ul>
      <p v-else-if="miasto">Peron jest pusty. Ludzie z miejscowości {{ miasto.name }} przyjdą, gdy tory połączą ją z inną.</p>
      <p v-else class="uwaga">
        <Ikona znak="dom" /> Za daleko od domów. Stacja działa najdalej {{ STATION_TOWN_REACH }} pól od miejscowości.
      </p>
      <button v-if="czekaja.length > 6" type="button" class="guzik wiecej" @click="wszystkie = !wszystkie">
        {{ wszystkie ? 'Pokaż mniej' : `Pokaż jeszcze ${czekaja.length - 6}` }}
      </button>
    </section>

    <section v-if="towary.length" class="sekcja">
      <h3>Na rampie</h3>
      <ul class="towary">
        <li v-for="t in towary" :key="t.g"><i :style="{background: t.color}" /> {{ t.name }} <b class="liczba">{{ liczba(t.n) }}</b></li>
      </ul>
    </section>

    <section v-if="pociagi.length" class="sekcja">
      <h3>Przy peronie</h3>
      <button v-for="t in pociagi" :key="t.id" type="button" class="wiersz" @click="openPanel({kind: 'pociag', id: t.id})">
        <Ikona :znak="t.layer === 'tram' ? 'tramwaj' : 'pociagi'" />
        <span class="dokad">{{ t.name }}</span>
        <span class="cicho">{{ t.owner === ui.me?.id ? STATUS[t.status].tekst : t.ownerName }}</span>
        <Ikona znak="dalej" class="maly" />
      </button>
    </section>

    <section v-if="moja" class="sekcja">
      <h3>Rozbudowa</h3>
      <template v-if="s.level < MAX_STATION_LEVEL">
        <p class="zysk">
          Zmieści {{ ile(stationRoom(s.level + 1), 'osobę', 'osoby', 'osób') }} zamiast {{ liczba(miejsce) }}, a pociąg może stanąć dalej od
          peronu.
        </p>
        <Bilet :opis="`Poziom ${s.level + 1}`" :cena="stationCost(s.level + 1)" @kup="act({t: 'ulepsz-stacje', id})" />
      </template>
      <p v-else>Większej stacji w tym świecie nie ma.</p>
      <Pewne class="zburz" opis="Zburz stację" :pytanie="`Zburz, wróci ${kwota(zwrot)}`" ikona="burz" @tak="zburz" />
    </section>

    <template #dol>
      <p v-if="czekaNaDrezyne" class="gratis">Postaw drugą stację, a pierwsza drezyna przyjedzie sama i za darmo.</p>
      <button
        type="button"
        class="guzik sklep"
        :class="{pelny: !czekaNaDrezyne}"
        data-start
        @click="openPanel({kind: 'sklep', station: id})"
      >
        <Ikona znak="sklep" /> {{ s.layer === 'tram' ? 'Kup tramwaj' : 'Kup pociąg albo wagony' }}
      </button>
    </template>
  </Arkusz>
</template>

<style scoped>
h3 span {
  font-size: 19px;
  font-weight: 600;
}

h3 b {
  font-size: 26px;
  font-weight: 800;
}

.wiersz {
  --ikona: 18px;
  font: 700 23px/1 var(--napis);
}

.wiersz .ikona {
  color: var(--granat);
}

.dokad {
  flex: 1;
  min-width: 0;
}

.wiersz i {
  flex: none;
  width: 84px;
  height: 12px;
  background: linear-gradient(90deg, var(--granat) calc(var(--czesc) * 100%), var(--papier-c) 0);
}

.wiersz b {
  min-width: 44px;
  font-size: 26px;
  font-weight: 800;
  text-align: right;
}

.maly {
  --ikona: 14px;
}

.wiecej {
  margin-top: 10px;
}

.towary {
  display: flex;
  flex-wrap: wrap;
  gap: 8px 20px;
  font: 680 21px/1 var(--napis);
}

.towary li {
  display: flex;
  align-items: center;
  gap: 8px;
}

.towary i {
  width: 18px;
  height: 18px;
  border: 2px solid var(--druk);
}

.towary b {
  font-size: 25px;
}

.zysk {
  margin-bottom: 10px;
}

.zburz {
  margin-top: 12px;
}

.sklep {
  width: 100%;
  min-height: 54px;
  font-size: 24px;
}

.gratis {
  margin-bottom: 10px;
  font-weight: 550;
}
</style>
