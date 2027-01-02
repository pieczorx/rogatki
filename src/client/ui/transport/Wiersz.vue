<script setup lang="ts">
import type {Goods} from '../../../shared/catalog/types.ts'
import {tr} from '../../../shared/i18n/tlumacz.ts'
import type {MiejsceTransportu} from '../../../shared/transport.ts'
import {nazwaKonca} from '../../transport.ts'
import Ikona from '../Ikona.vue'
import Rzecz from '../Rzecz.vue'
import {liczba, zdanie, zl} from '../slowa.ts'
import {nazwaTowaru} from '../surowce.ts'
import type {Strumien} from './stan.ts'

/**
 * Jeden strumień towaru: kto nosi, skąd albo dokąd, co i ile, a gdy nic nie idzie, to dlaczego. `wypraszam`: tragarze są cudzy,
 * ale chodzą do mnie, więc mogę ich tylko odesłać.
 */
const {s, moge, wypraszam} = defineProps<{s: Strumien; moge: boolean; wypraszam: boolean}>()
defineEmits<{zmien: []; zwolnij: []; wskaz: [m: MiejsceTransportu | null]; pokaz: [m: MiejsceTransportu]}>()

/** Najpierw to, co naprawdę idzie, a na postoju to, co wolno nosić */
const MAX_IKON = 5
const towary = (): readonly Goods[] => (s.ruch.length ? s.ruch.map(([g]) => g) : (s.ustaw.towary ?? []))
</script>

<template>
  <div class="strumien">
    <span class="znak" :class="s.kierunek" :title="s.co === 'tasma' ? tr('Taśma') : tr('Tragarze')">
      <Ikona :znak="s.co" /><Ikona znak="strzalka" class="strzalka" />
    </span>
    <div class="srodek">
      <button
        v-for="m in s.drugie"
        :key="m.id"
        type="button"
        class="miejsce"
        :title="tr('Pokaż: {co}', {co: nazwaKonca(m)})"
        @click="$emit('pokaz', m)"
        @pointerenter="$emit('wskaz', m)"
        @pointerleave="$emit('wskaz', null)"
      >
        <b>{{ nazwaKonca(m) }}</b> <small v-if="m.co === 'budynek' && m.nazwa">{{ m.nazwa }}</small> <Ikona znak="oko" />
      </button>
      <b v-if="!s.drugie.length" class="miejsce">{{ tr('Taśma bez drugiego końca') }}</b>
      <p class="co">
        <Rzecz v-for="g in towary().slice(0, MAX_IKON)" :key="g" :towar="g" :wys="24" :opis="nazwaTowaru(g)" />
        <span v-if="towary().length > MAX_IKON">+{{ towary().length - MAX_IKON }}</span>
        <span v-if="!towary().length">{{ tr('nosi, co trzeba') }}</span>
        <span v-if="s.trasa">{{ tr('{n} {n|tragarz|tragarzy|tragarzy}', {n: s.trasa.ile}) }}</span>
        <span v-if="s.ustaw.zostaw">{{ tr('zostaje {n}', {n: s.ustaw.zostaw}) }}</span>
      </p>
      <p v-if="s.stoi" class="stoi" :class="{zle: s.stoi.zle}">
        <Ikona :znak="s.stoi.zle ? 'krzyk' : 'zegar'" /> {{ zdanie(s.stoi.powod) }}
      </p>
      <p v-if="!moge" class="cicho">{{ tr('Ustawia to {kto}', {kto: s.ownerName}) }}</p>
    </div>
    <p class="ile">
      <b class="liczba">{{ liczba(s.razem) }}</b> <small>{{ tr('szt./min') }}</small>
      <small v-if="s.koszt > 0" class="koszt">{{ tr('{cena}/min', {cena: zl(Math.ceil(s.koszt))}) }}</small>
      <small v-else-if="s.co === 'tasma'" class="darmo">{{ tr('za darmo') }}</small>
    </p>
    <button v-if="moge" type="button" class="zmien" :aria-label="tr('Zmień ustawienia')" @click="$emit('zmien')">
      <Ikona znak="ustawienia" />
    </button>
    <button v-else-if="wypraszam" type="button" class="zmien" :aria-label="tr('Zwolnij')" :title="tr('Zwolnij')" @click="$emit('zwolnij')">
      <Ikona znak="zamknij" />
    </button>
  </div>
</template>

<style scoped>
.strumien {
  display: grid;
  grid-template-columns: 46px minmax(0, 1fr) auto auto;
  align-items: start;
  gap: 4px 10px;
  padding: 9px 0 8px;
}

.znak {
  --ikona: 28px;
  display: grid;
  justify-items: center;
  gap: 3px;
  padding: 6px 0 5px;
  border-radius: 8px;
  corner-shape: bevel;
  background: #dbe6f6;
  color: var(--granat);
}

.znak.tu {
  background: #dff1e5;
  color: var(--zielen-c);
}

.strzalka {
  --ikona: 15px;
  rotate: 90deg;
}

.tu .strzalka {
  rotate: -90deg;
}

.srodek {
  display: grid;
  gap: 4px;
  min-width: 0;
}

.miejsce {
  --ikona: 17px;
  display: flex;
  flex-wrap: wrap;
  align-items: baseline;
  gap: 2px 7px;
  min-height: 32px;
  padding: 4px 0 0;
  border: 0;
  background: none;
  font: 740 21px/1 var(--napis);
  text-align: left;
}

button.miejsce:hover b {
  text-decoration: underline;
  text-decoration-thickness: 2px;
  text-underline-offset: 3px;
}

.miejsce .ikona {
  align-self: center;
  color: var(--granat-j);
}

small {
  color: var(--szary);
  font: 620 17px/1 var(--napis);
}

.co {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 4px 8px;
  color: var(--szary);
  font: 640 18px/1.1 var(--napis);
}

.stoi {
  --ikona: 16px;
  display: flex;
  gap: 7px;
  color: var(--szary);
  font: 500 15px/1.3 var(--tekst);
}

.stoi.zle {
  color: var(--czerwien-c);
  font-weight: 620;
}

.ile {
  display: grid;
  justify-items: end;
  gap: 2px;
  padding-top: 5px;
}

.ile b {
  font: 820 25px/1 var(--napis);
}

.ile .koszt {
  color: var(--czerwien-c);
}

.ile .darmo {
  color: var(--zielen-c);
}

.zmien {
  --ikona: 21px;
  display: grid;
  place-items: center;
  width: 44px;
  height: 44px;
  margin-right: -8px;
  border: 0;
  background: none;
  color: var(--granat);
}
</style>
