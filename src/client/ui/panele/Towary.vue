<script setup lang="ts">
import {computed, onBeforeUnmount, onMounted, ref, shallowRef} from 'vue'
import {autoType} from '../../../shared/catalog/auta.ts'
import {BIOMES} from '../../../shared/biomy.ts'
import {GOODS, type Goods, type RegionGoods} from '../../../shared/catalog/types.ts'
import {bagRoom, farFrom, homeOf, loadOf, nearestLands, tradePrice, TRUNK_REACH} from '../../../shared/handel.ts'
import {msg, tr} from '../../../shared/i18n/tlumacz.ts'
import type {ShopDetails} from '../../../shared/protocol.ts'
import {act, toast, ui} from '../../state.ts'
import {world} from '../../world.ts'
import Ikona from '../Ikona.vue'
import {mojeMiejsce} from '../pamiec.ts'
import Rzecz from '../Rzecz.vue'
import Skad from '../Skad.vue'
import {kat, kwota} from '../slowa.ts'
import Zdanie from '../Zdanie.ts'

/** Targ: tani towar tej krainy, skup wszystkich innych i podpowiedź, dokąd wieźć */
const props = defineProps<{sklep: ShopDetails}>()
const emit = defineEmits<{zmiana: []}>()

const tutejszy = computed(() => props.sklep.goods?.find(g => g.sell !== null) ?? null)
const plecak = computed(() => ui.me?.bag ?? {})
const miejsce = computed(() => {
  const tu = mojeMiejsce()
  let bagaznik = 0
  for (const a of world.autos.values())
    if (a.info.owner === ui.me?.id && Math.hypot(a.x - tu.x, a.y - tu.y) <= TRUNK_REACH)
      bagaznik = Math.max(bagaznik, autoType(a.info.type).trunk)
  return bagRoom(ui.me?.items ?? {}, bagaznik)
})
const wolne = computed(() => Math.max(0, miejsce.value - loadOf(plecak.value)))
const wejdzie = computed(() => {
  const g = tutejszy.value
  return g ? Math.min(wolne.value, g.stock, Math.floor((ui.me?.money ?? 0) / g.sell!)) : 0
})
const skup = computed(() => (props.sklep.goods ?? []).filter(g => g.sell === null).toSorted((a, b) => b.buy - a.buy))
const moje = computed(() => skup.value.filter(g => plecak.value[g.goods]))
const reszta = computed(() => skup.value.filter(g => !plecak.value[g.goods]))
const skad = (g: string): string => BIOMES[homeOf(g as RegionGoods)]
/** O czym opowiada metryczka nad półką */
const pytany = ref<Goods | null>(null)

async function kup(count: number): Promise<void> {
  if (tutejszy.value && (await act({t: 'kup-towar', shop: props.sklep.id, goods: tutejszy.value.goods, count}))) emit('zmiana')
}
async function sprzedaj(g: (typeof skup.value)[number]): Promise<void> {
  const wynik = await act({t: 'sprzedaj-towar', shop: props.sklep.id, goods: g.goods, count: plecak.value[g.goods]!})
  if (!wynik) return
  toast(`${tr(GOODS[g.goods].name)}: +${kwota(wynik.money ?? 0)}`, 'dobrze')
  emit('zmiana')
}

// --- Dokąd wieźć ---

/** Odległości do krain z każdego miasteczka liczą się raz i po jednym, żeby nie zatrzymać gry */
const pamiec = new Map<number, ReturnType<typeof nearestLands>>()
const najlepsze = shallowRef<{id: number; name: string; cena: number; far: number; obrot: number}[]>([])
let koniec = false
async function szukaj(): Promise<void> {
  const g = tutejszy.value?.goods as RegionGoods | undefined
  if (!g) return
  const tu = mojeMiejsce()
  const blisko = [...world.towns.values()]
    .map(t => ({t, far: Math.hypot(t.x - tu.x, t.y - tu.y)}))
    .toSorted((a, b) => a.far - b.far)
    .slice(0, 24)
  const wynik: typeof najlepsze.value = []
  for (const {t, far} of blisko) {
    let kraje = pamiec.get(t.id)
    if (!kraje) {
      pamiec.set(t.id, (kraje = nearestLands((x, y) => world.gen.biome(x, y), t.x, t.y)))
      await new Promise(dalej => setTimeout(dalej))
    }
    if (koniec) return
    const cena = tradePrice(g, farFrom(kraje, g))
    if (cena > tutejszy.value!.sell! * 1.15) wynik.push({id: t.id, name: t.name, cena, far, obrot: kat(t.x - tu.x, t.y - tu.y)})
  }
  najlepsze.value = wynik.toSorted((a, b) => b.cena - a.cena).slice(0, 3)
}

// Ceny same wracają do góry, więc wypada je co chwilę odświeżyć
const zegar = ref(0)
onMounted(() => {
  void szukaj()
  zegar.value = window.setInterval(() => emit('zmiana'), 5000)
})
onBeforeUnmount(() => {
  koniec = true
  clearInterval(zegar.value)
})
</script>

<template>
  <section v-if="tutejszy" class="sekcja">
    <div class="tutejszy">
      <Rzecz :towar="tutejszy.goods" :wys="128" />
      <div class="opis">
        <h3>{{ tr(GOODS[tutejszy.goods].name) }}</h3>
        <p>
          <Zdanie
            v-slot="{t}"
            :t="tr('Tutejszy towar, [{cena:zl}] za sztukę. Na ladzie: {n}.', {cena: tutejszy.sell!, n: Math.round(tutejszy.stock)})"
            ><b class="liczba">{{ t }}</b></Zdanie
          >
        </p>
        <div class="rzad">
          <button type="button" class="guzik" :disabled="wejdzie < 1" @click="kup(1)">{{ tr('Kup {n}', {n: 1}) }}</button>
          <button type="button" class="guzik pelny" data-start data-krok="kup-towar" :disabled="wejdzie < 1" @click="kup(wejdzie)">
            {{
              wejdzie > 1
                ? tr('Kup {n} za {cena}', {n: wejdzie, cena: kwota(wejdzie * tutejszy.sell!)})
                : wolne
                  ? tr('Zaraz dowiozą')
                  : tr('Plecak pełny')
            }}
          </button>
        </div>
      </div>
      <div class="plecak" :title="tr('Plecak: {n} z {z}', {n: loadOf(plecak), z: miejsce})">
        <Rzecz id="stelaz" :wys="54" />
        <b class="liczba">{{ loadOf(plecak) }} / {{ miejsce }}</b>
      </div>
    </div>
    <p v-if="najlepsze.length" class="dokad">
      {{ tr('Najdrożej w okolicy:') }}
      <span v-for="m in najlepsze" :key="m.id">
        <Ikona znak="strzalka" :style="{rotate: `${m.obrot}deg`}" /> {{ m.name }} <b class="liczba">{{ kwota(m.cena) }}</b>
      </span>
    </p>
    <p v-else class="cicho">{{ tr('Im dalej stąd, tym drożej kupią. Najlepiej w innej krainie.') }}</p>
  </section>

  <section v-if="moje.length" class="sekcja">
    <h3>{{ tr('Z twojego plecaka') }}</h3>
    <ul class="moje">
      <li v-for="g in moje" :key="g.goods" class="wiersz">
        <Rzecz :towar="g.goods" :wys="58" />
        <span class="kto"
          ><strong>{{ tr('{nazwa}, {n} szt.', {nazwa: msg(GOODS[g.goods].name), n: plecak[g.goods]!}) }}</strong>
          <span class="cicho">{{ tr('{cena:zl} za pierwszą, każda następna trochę taniej', {cena: g.buy}) }}</span></span
        >
        <button type="button" class="guzik pelny" data-krok="sprzedaj-towar" @click="sprzedaj(g)">{{ tr('Sprzedaj') }}</button>
      </li>
    </ul>
  </section>

  <section class="sekcja">
    <h3>{{ tr('Tu skupują z innych krain') }}</h3>
    <Skad v-if="pytany" :towar="pytany" class="metryczka-targu" />
    <ul class="skup">
      <li v-for="g in reszta" :key="g.goods">
        <button type="button" :aria-pressed="pytany === g.goods" @click="pytany = pytany === g.goods ? null : g.goods">
          <Rzecz :towar="g.goods" :wys="58" />
          <strong>{{ tr(GOODS[g.goods].name) }}</strong>
          <span class="cicho">{{ tr(skad(g.goods)) }}</span>
          <b class="liczba">{{ kwota(g.buy) }}</b>
        </button>
      </li>
    </ul>
  </section>
</template>

<style scoped>
.tutejszy {
  display: flex;
  align-items: center;
  gap: 16px;
}

.opis {
  display: grid;
  flex: 1;
  gap: 8px;
  min-width: 0;
}

.opis h3 {
  font: 800 30px/1 var(--napis);
}

.opis p {
  font-size: 16px;
}

.plecak {
  display: grid;
  justify-items: center;
  gap: 5px;
  padding: 8px 12px;
  border-radius: 10px;
  corner-shape: bevel;
  background: var(--papier-c);
}

.plecak b {
  font: 760 20px/1 var(--napis);
}

.dokad {
  --ikona: 17px;
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 6px 12px;
  margin-top: 12px;
  font: 660 19px/1.1 var(--napis);
}

.dokad span {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 6px 11px;
  border-radius: 7px;
  corner-shape: bevel;
  background: #2b8056;
  color: #fff;
}

.kto {
  display: grid;
  flex: 1;
  gap: 2px;
  min-width: 0;
}

.kto strong {
  font: 730 21px/1.05 var(--napis);
}

.moje .wiersz {
  padding: 4px 12px;
}

.skup {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(116px, 1fr));
  gap: 10px;
}

.metryczka-targu {
  margin-bottom: 12px;
}

.skup li {
  display: grid;
}

.skup button {
  display: grid;
  justify-items: center;
  align-content: start;
  gap: 2px;
  padding: 8px 6px 9px;
  border: 0;
  color: inherit;
  font: inherit;
  border-radius: 9px;
  corner-shape: bevel;
  background: #fff;
  box-shadow: 0 3px 0 var(--linia);
  text-align: center;
}

.skup [aria-pressed='true'] {
  box-shadow:
    0 0 0 3px var(--zolty),
    0 5px 0 var(--zolty-c);
}

.skup strong {
  font: 700 19px/1 var(--napis);
}

.skup b {
  margin-top: auto;
  padding-top: 3px;
  font: 780 21px/1 var(--napis);
}

.ciasno .tutejszy {
  display: grid;
  grid-template-columns: auto 1fr;
}

.ciasno .plecak {
  display: flex;
  grid-column: 1 / -1;
  align-items: center;
  justify-content: center;
  gap: 12px;
  padding: 4px 12px;
}
</style>
