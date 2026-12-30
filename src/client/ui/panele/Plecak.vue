<script setup lang="ts">
import {computed} from 'vue'
import {type ItemType, ITEMS, usable, whatFor} from '../../../shared/catalog/rzeczy.ts'
import {GOODS, type Goods} from '../../../shared/catalog/types.ts'
import {bagRoom, loadOf} from '../../../shared/handel.ts'
import {msg, say, tr} from '../../../shared/i18n/tlumacz.ts'
import {act, openPanel, ui} from '../../state.ts'
import Arkusz from '../Arkusz.vue'
import Ikona from '../Ikona.vue'
import Rzecz from '../Rzecz.vue'

/** Wszystko, co się przy sobie nosi: rzeczy do użycia, do chwalenia się, sprzęt i towar na handel */
const rzeczy = computed(() =>
  Object.entries(ui.me?.items ?? {}).flatMap(([id, ile]): (ItemType & {ile: number})[] =>
    ile > 0 && ITEMS.has(id) ? [{...ITEMS.get(id)!, ile}] : []
  )
)
const doUzycia = computed(() => rzeczy.value.filter(usable))
const naPokaz = computed(() => rzeczy.value.filter(i => i.show).toSorted((a, b) => b.price - a.price))
const sprzet = computed(() => rzeczy.value.filter(i => !usable(i) && !i.show))
const towar = (z: Partial<Record<Goods, number>> | undefined): [Goods, number][] =>
  (Object.entries(z ?? {}) as [Goods, number][]).filter(([, n]) => n >= 1)
const wPlecaku = computed(() => towar(ui.me?.bag))
const wSkladzie = computed(() => towar(ui.me?.depot))
const pusto = computed(() => !rzeczy.value.length && !wPlecaku.value.length && !wSkladzie.value.length)

const PICIE = new Set(
  (
    'kawa kompot energetyk oranzada woda-ogorki lemoniada-szklanka mleko kefir herbata nalewka kakao izotonik ' +
    'piwo yerba bubbletea matcha koktajl wino szampan-butelka'
  ).split(' ')
)
const uzyj = (id: string): void => void act({t: 'uzyj', item: id})
</script>

<template>
  <Arkusz :tytul="tr('Plecak')" :podtytul="tr('Towar: {n} z {z} sztuk', {n: loadOf(ui.me?.bag ?? {}), z: bagRoom(ui.me?.items ?? {})})">
    <p v-if="pusto" class="pusto">{{ tr('Same okruszki. Sklepy stoją w miasteczkach, wystarczy podejść do drzwi.') }}</p>

    <section v-if="doUzycia.length" class="sekcja">
      <h3>{{ tr('Do użycia') }}</h3>
      <ul>
        <li v-for="i in doUzycia" :key="i.id" class="wiersz">
          <Rzecz :id="i.id" :wys="56" />
          <span class="co"
            ><strong>{{ i.ile > 1 ? tr('{nazwa}, {n} szt.', {nazwa: msg(i.name), n: i.ile}) : tr(i.name) }}</strong>
            <span class="cicho">{{ say(whatFor(i) ?? '') }}</span></span
          >
          <button v-if="usable(i)" type="button" class="guzik" :data-start="i === doUzycia[0] || undefined" @click="uzyj(i.id)">
            {{ PICIE.has(i.id) ? tr('Wypij') : i.kind === 'jedzenie' ? tr('Zjedz') : tr('Użyj') }}
          </button>
        </li>
      </ul>
    </section>

    <section v-if="naPokaz.length" class="sekcja">
      <h3>{{ tr('Na pokaz') }}</h3>
      <ul class="gablota">
        <li v-for="i in naPokaz" :key="i.id">
          <button type="button" :aria-pressed="ui.me?.show === i.id" @click="uzyj(i.id)">
            <Rzecz :id="i.id" :wys="78" />
            <strong>{{ tr(i.name) }}</strong>
            <span>{{ ui.me?.show === i.id ? tr('Schowaj') : tr('Pokaż', undefined, 'innym') }}</span>
          </button>
        </li>
      </ul>
    </section>

    <section v-if="sprzet.length" class="sekcja">
      <h3>{{ tr('Sprzęt, działa sam') }}</h3>
      <ul>
        <li v-for="i in sprzet" :key="i.id" class="wiersz">
          <Rzecz :id="i.id" :wys="50" />
          <span class="co"
            ><strong>{{ i.ile > 1 ? tr('{nazwa}, {n} szt.', {nazwa: msg(i.name), n: i.ile}) : tr(i.name) }}</strong>
            <span class="cicho">{{ say(whatFor(i) ?? '') }}</span></span
          >
          <button v-if="i.id === 'kompas'" type="button" class="guzik" @click="openPanel({kind: 'kompas'})">{{ tr('Ustaw') }}</button>
        </li>
      </ul>
    </section>

    <template
      v-for="[tytul, lista, opis] in [
        [tr('Towar na sprzedaż'), wPlecaku, tr('Sprzedaj na targu w innej krainie')],
        [tr('Skład podręczny'), wSkladzie, tr('Materiały do budowy')]
      ] as const"
      :key="tytul"
    >
      <section v-if="lista.length" class="sekcja">
        <h3>{{ tytul }} <small class="cicho">{{ opis }}</small></h3>
        <ul class="towary">
          <li v-for="[g, n] in lista" :key="g">
            <Rzecz :towar="g" :wys="56" />
            <strong>{{ tr(GOODS[g].name) }}</strong>
            <b class="liczba">{{ Math.floor(n) }}</b>
          </li>
        </ul>
      </section>
    </template>
    <p v-if="ui.me && !ui.me.phone && !pusto" class="cicho dol">
      <Ikona znak="telefon" /> {{ tr('Z telefonem zakupy przyjeżdżają same.') }}
    </p>
  </Arkusz>
</template>

<style scoped>
.pusto {
  padding: 26px 8px;
  text-align: center;
}

.co {
  display: grid;
  flex: 1;
  gap: 2px;
  min-width: 0;
}

.co strong {
  font: 730 21px/1.05 var(--napis);
}

.wiersz {
  padding: 5px 12px 5px 8px;
}

.gablota,
.towary {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(112px, 1fr));
  gap: 10px;
}

.gablota button,
.towary li {
  position: relative;
  display: grid;
  justify-items: center;
  align-content: start;
  gap: 4px;
  width: 100%;
  height: 100%;
  padding: 8px 6px 9px;
  border: 0;
  border-radius: 10px;
  corner-shape: bevel;
  background: linear-gradient(#e6f1f4 62%, #fff 0);
  box-shadow: 0 3px 0 var(--linia);
  font: 700 18px/1 var(--napis);
  text-align: center;
  text-wrap: balance;
}

.gablota span {
  align-self: end;
  color: var(--granat-j);
  font: 720 18px/1 var(--napis);
}

.gablota [aria-pressed='true'] {
  background: linear-gradient(#ffe9a8 62%, #fff6da 0);
  box-shadow:
    inset 0 0 0 3px var(--zolty),
    0 3px 0 var(--zolty-c);
}

.towary b {
  position: absolute;
  top: 5px;
  right: 6px;
  min-width: 26px;
  padding: 5px 6px 3px;
  border-radius: 6px;
  corner-shape: bevel;
  background: var(--granat);
  color: #fff;
  font: 760 17px/1 var(--napis);
}

.dol {
  --ikona: 18px;
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 4px 0 14px;
}
</style>
