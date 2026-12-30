<script setup lang="ts">
import {computed} from 'vue'
import {buildingType} from '../../../shared/catalog/buildings.ts'
import {tr} from '../../../shared/i18n/tlumacz.ts'
import {ciezarowek, type Zamowiona} from '../../../shared/surowce.ts'
import {zegarem} from '../dostawy.ts'
import Rzecz from '../Rzecz.vue'
import {ile, liczba} from '../slowa.ts'
import {nazwaTowaru, postepDostawy, surowce} from '../surowce.ts'

/** Dostawa w drodze: ciężarówka naprawdę przesuwa się po szosie w stronę magazynu */
const props = defineProps<{d: Zamowiona; teraz: number}>()

const nazwaMagazynu = (id: number): string => {
  const m = surowce.value?.magazyny.find(one => one.id === id)
  return m ? tr(buildingType(m.type).name) : tr('Magazyn')
}
const skad = computed(() => {
  const {skad: s} = props.d
  return 'magazyn' in s ? nazwaMagazynu(s.magazyn) : 'hurtownia' in s ? tr('Hurtownia') : tr('Skład podręczny')
})
const postep = computed(() => postepDostawy(props.d, props.teraz))
const zostalo = computed(() => props.d.przyjazd - props.teraz)
</script>

<template>
  <li class="dostawa">
    <Rzecz :towar="d.goods" :wys="46" />
    <div class="opis">
      <p>
        <b>{{ nazwaTowaru(d.goods) }}</b> <span class="liczba">{{ liczba(d.n) }}</span>
        <strong class="liczba">{{ zostalo > 0 ? zegarem(zostalo) : tr('rozładunek') }}</strong>
      </p>
      <div class="szosa" role="img" :aria-label="ile(ciezarowek(d.n), 'ciężarówka', 'ciężarówki', 'ciężarówek')">
        <svg
          :style="{left: `${postep * 100}%`, translate: `${-postep * 100}%`}"
          viewBox="0 0 38 20"
          width="38"
          height="20"
          aria-hidden="true"
        >
          <path fill="var(--karton)" d="M0 1h23v13H0z" />
          <path fill="var(--karton-c)" d="M0 11h23v3H0z" />
          <path fill="var(--czerwien)" d="M24 4h8l5 5v5H24z" />
          <path fill="#cfe8f1" d="M27 6h4l3 3h-7z" />
          <path fill="var(--druk)" d="M4 13h6v5H4zm8 0h6v5h-6zm15 0h6v5h-6z" />
        </svg>
      </div>
      <p class="trasa">
        <span>{{ skad }}</span> <span>{{ nazwaMagazynu(d.do) }}</span>
      </p>
    </div>
  </li>
</template>

<style scoped>
.dostawa {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 12px 14px 11px 10px;
  border-radius: 11px;
  corner-shape: bevel;
  background: #fff;
  box-shadow: 0 4px 0 var(--linia);
}

.dostawa + .dostawa {
  margin-top: 11px;
}

.opis {
  flex: 1;
  min-width: 0;
}

p {
  display: flex;
  align-items: baseline;
  gap: 7px;
  font: 700 21px/1 var(--napis);
}

strong {
  margin-left: auto;
  font-weight: 820;
}

.szosa {
  position: relative;
  height: 24px;
  margin: 3px 0 5px;
  background:
    repeating-linear-gradient(90deg, #e9e4d4 0 11px, transparent 11px 20px) 0 21px / 100% 1.5px no-repeat,
    linear-gradient(transparent 18px, #565c6e 18px);
}

.szosa svg {
  position: absolute;
  top: 0;
  transition: left 1s linear;
}

.trasa {
  justify-content: space-between;
  color: var(--szary);
  font: 640 17px/1.05 var(--napis);
}

.trasa span:last-child {
  text-align: right;
}
</style>