<script setup lang="ts">
import {computed, onBeforeUnmount, onMounted, ref} from 'vue'
import {tr} from '../../../shared/i18n/tlumacz.ts'
import {trwa} from '../../../shared/ladowanie.ts'
import {chroniPrzed, type MojaSzkoda, nazwaOchrony, type Przyczyna, type ZywiolId, zywiolOf} from '../../../shared/zywioly.ts'
import {nazwaSzkody} from '../../cechy/zywioly.ts'
import {act, openPanel, serverNow, ui} from '../../state.ts'
import Arkusz from '../Arkusz.vue'
import Bilet from '../Bilet.vue'
import {gdzie} from '../garaz.ts'
import Ikona from '../Ikona.vue'
import {kwota, odleglosc} from '../slowa.ts'

/** Wszystko, co zepsuła groźna pogoda: jeden przycisk na całość, osobny na każdą rzecz i rada na następny raz */
const teraz = ref(serverNow())
let zegar = 0
onMounted(() => (zegar = window.setInterval(() => (teraz.value = serverNow()), 1000)))
onBeforeUnmount(() => clearInterval(zegar))

const lista = computed(() => (void teraz.value, (ui.me?.szkody ?? []).map(s => ({...s, ...gdzie(s)}))))
const razem = computed(() => lista.value.reduce((sum, s) => sum + s.koszt, 0))
const rady = computed(() => [...new Set(lista.value.map(s => s.przez))].filter((p): p is ZywiolId => p !== 'teslunia'))
const ikona = (przez: Przyczyna): string => (przez === 'teslunia' ? 'plomien' : zywiolOf(przez).ikona)
const nazwa = (przez: Przyczyna): string => (przez === 'teslunia' ? tr('Pociąg i bateria') : tr(zywiolOf(przez).nazwa))
/** Rzeczy na półce drobiazgów można wziąć do ręki prosto stąd */
const ochrona = (co: ZywiolId): string =>
  chroniPrzed(co)
    .map(id => tr(nazwaOchrony(id)))
    .join(', ')

const napraw = (s: MojaSzkoda): void => void act({t: 'napraw-szkode', co: s.co, id: s.id})
const wszystko = async (): Promise<void> => void ((await act({t: 'napraw-wszystko'})) && openPanel(null))
const naMapie = (s: MojaSzkoda): void => openPanel({kind: 'mapa', x: s.x, y: s.y, nazwa: nazwaSzkody(s)})
</script>

<template>
  <Arkusz :tytul="tr('Do naprawy')" :podtytul="tr('Pogoda przeprasza i nie oddaje pieniędzy')">
    <section class="sekcja">
      <p v-if="!lista.length" class="cicho">{{ tr('Wszystko całe. Można oddychać.') }}</p>
      <ul v-else>
        <li v-for="s in lista" :key="`${s.co} ${s.id}`" class="rzecz sciete">
          <span class="znak"><Ikona :znak="ikona(s.przez)" /></span>
          <div class="co">
            <b>{{ nazwaSzkody(s) }}</b>
            <span class="droga liczba">
              <Ikona znak="strzalka" :style="{rotate: `${s.kat}deg`}" /> {{ s.far < 2 ? s.napis : odleglosc(s.far) }} · {{ nazwa(s.przez) }}
            </span>
            <small>{{ tr('samo za {czas}', {czas: trwa(s.do - teraz)}) }}</small>
          </div>
          <button type="button" class="guzik" :aria-label="tr('Pokaż na mapie')" :title="tr('Pokaż na mapie')" @click="naMapie(s)">
            <Ikona znak="mapa" />
          </button>
          <button type="button" class="guzik" @click="napraw(s)"><Ikona znak="narzedzia" /> {{ kwota(s.koszt) }}</button>
        </li>
      </ul>
    </section>
    <section v-if="rady.length" class="sekcja">
      <h3>{{ tr('Na następny raz') }}</h3>
      <dl>
        <div v-for="co in rady" :key="co">
          <dt><Ikona :znak="zywiolOf(co).ikona" /> {{ tr(zywiolOf(co).nazwa) }}: {{ ochrona(co) }}</dt>
          <dd>{{ tr(zywiolOf(co).rada) }}</dd>
        </div>
      </dl>
      <button type="button" class="guzik" @click="openPanel({kind: 'ozdoby', polka: 'ochrona'})">
        <Ikona znak="sklep" /> {{ tr('Półka na złą pogodę') }}
      </button>
    </section>
    <template v-if="lista.length > 1" #dol>
      <Bilet :opis="tr('Napraw wszystko: {n}', {n: lista.length})" :cena="razem" @kup="wszystko" />
    </template>
  </Arkusz>
</template>

<style scoped>
ul {
  display: grid;
  gap: 8px;
}

.rzecz {
  --faza: 10px;
  display: grid;
  grid-template-columns: auto minmax(0, 1fr) auto auto;
  align-items: center;
  gap: 9px;
  padding: 9px 10px 7px 11px;
  background: #fff;
  box-shadow: 0 3px 0 var(--linia);
}

.znak {
  --ikona: 22px;
  display: grid;
  place-items: center;
  width: 36px;
  height: 36px;
  border-radius: 9px;
  corner-shape: bevel;
  background: #c43f2d;
  color: #fff;
}

.co {
  display: grid;
  gap: 4px;
}

b {
  overflow: hidden;
  font: 760 21px/1.05 var(--napis);
  text-overflow: ellipsis;
}

.droga {
  --ikona: 14px;
  display: flex;
  align-items: center;
  gap: 5px;
  font: 680 18px/1 var(--napis);
}

small {
  color: var(--szary);
  font: 620 16px/1 var(--napis);
}

.rzecz .guzik {
  --ikona: 18px;
  padding-inline: 11px;
}

dl {
  display: grid;
  gap: 11px;
  margin-bottom: 14px;
}

dt {
  --ikona: 20px;
  display: flex;
  align-items: center;
  gap: 8px;
  font: 740 20px/1.1 var(--napis);
}

dd {
  margin: 4px 0 0;
  color: var(--szary);
  font-size: 15px;
}
</style>
