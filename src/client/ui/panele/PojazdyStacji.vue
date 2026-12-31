<script setup lang="ts">
import {computed, onBeforeUnmount, ref, useId, watch} from 'vue'
import {statekType} from '../../../shared/catalog/statki.ts'
import {vehicle} from '../../../shared/catalog/vehicles.ts'
import {say, tr} from '../../../shared/i18n/tlumacz.ts'
import type {Dojazd, StationInfo} from '../../../shared/protocol.ts'
import {statekShape} from '../../render/statki/index.ts'
import {actions, openPanel, ui} from '../../state.ts'
import {grupy, type Karta, KROK, listaDojazdow} from '../dojada.ts'
import Ikona from '../Ikona.vue'
import Linia from '../Linia.vue'
import Model from '../Model.vue'
import Obraz from '../Obraz.vue'
import PowodPostoju from '../Powod.vue'
import Przelacznik from '../Przelacznik.vue'
import {liczba, odleglosc, stanPojazdu} from '../slowa.ts'

/**
 * Pojazdy przystanku w dwóch zakładkach. Pierwsza to te, które przy nim stoją, i jej wiersze daje panel. Druga to wszystkie,
 * które mogą tu dojechać. Panel daje `key` z numerem przystanku, więc każdy przystanek zaczyna od pierwszej.
 */
const {s, stoi} = defineProps<{s: StationInfo; stoi: number}>()

/** Tyle wierszy widać naraz bez przewijania, więc krótszej listy nie ma po co przeszukiwać */
const DLUGA = 8

const lista = listaDojazdow(s.id, actions.act)
const {karta, wynik, laduje, blad, moje, wiecej, zaDuzo} = lista
onBeforeUnmount(lista.zamknij)

const wpis = ref('')
watch(wpis, lista.szukaj)

const id = useId()
const karty = computed((): [Karta, string, number | null][] => [
  ['stoja', tr('Stoją tutaj'), stoi],
  ['dojada', s.layer === 'woda' ? tr('Mogą dopłynąć') : tr('Mogą dojechać'), wynik.value?.razem ?? null]
])
const grupyListy = computed(() => grupy(wynik.value?.lista ?? [], ui.me?.id))
const dluga = computed(() => !!wynik.value && wynik.value.razem > DLUGA)
const saCudze = computed(() => !!wynik.value && wynik.value.razem > wynik.value.moich)

const rodzaj = (w: Dojazd): string => (w.statek === undefined ? vehicle(w.type) : statekType(w.type)).name
/** Co to jest, czyje i co teraz robi; rodzaju nie powtarza się, gdy pojazd nie ma własnej nazwy */
function opis(w: Dojazd): string {
  const robi = w.stoi
    ? tr('Stoi tutaj')
    : w.jedzie
      ? s.layer === 'woda'
        ? tr('Płynie tutaj')
        : tr('Jedzie tutaj')
      : w.status
        ? stanPojazdu(w.status, s.layer)
        : s.layer === 'woda'
          ? tr('Bez kapitana')
          : tr('Bez maszynisty')
  return [w.name === rodzaj(w) ? '' : tr(rodzaj(w)), w.owner === ui.me?.id ? '' : w.ownerName, robi].filter(Boolean).join(' · ')
}
const otworz = (w: Dojazd): void => openPanel({kind: w.statek === undefined ? 'pociag' : 'statek', id: w.id})
</script>

<template>
  <section class="sekcja">
    <h3>{{ tr('Pojazdy') }}</h3>
    <nav class="zakladki" data-zakladki role="tablist" :aria-label="tr('Pojazdy')">
      <button
        v-for="[k, nazwa, ile] in karty"
        :id="`${id}-${k}`"
        :key="k"
        type="button"
        role="tab"
        :data-karta="k"
        :aria-selected="karta === k"
        :aria-controls="`${id}-lista`"
        @click="lista.otworz(k)"
      >
        {{ nazwa }} <span v-if="ile !== null" class="liczba">{{ liczba(ile) }}</span>
      </button>
    </nav>

    <div :id="`${id}-lista`" class="lista" role="tabpanel" :aria-labelledby="`${id}-${karta}`" :aria-busy="karta === 'dojada' && laduje">
      <template v-if="karta === 'stoja'">
        <slot />
        <p v-if="!stoi" class="cicho">{{ s.layer === 'woda' ? tr('Teraz nic tu nie cumuje.') : tr('Teraz nic tu nie stoi.') }}</p>
      </template>

      <template v-else>
        <p v-if="!wynik && !blad" class="cicho" role="status">{{ tr('Szukamy pojazdów w całej sieci…') }}</p>
        <div v-if="blad" class="blad" role="status">
          <p>{{ tr('Lista nie przyszła. Sprawdź połączenie.') }}</p>
          <button type="button" class="guzik" @click="lista.ponow">{{ tr('Spróbuj jeszcze raz') }}</button>
        </div>
        <template v-if="wynik">
          <template v-if="dluga">
            <input
              v-model="wpis"
              class="pole"
              type="search"
              maxlength="40"
              autocomplete="off"
              spellcheck="false"
              enterkeyhint="search"
              :placeholder="tr('Szukaj po nazwie')"
              :aria-label="tr('Szukaj po nazwie')"
              @keydown.stop
            />
            <Przelacznik v-if="wynik.moich && saCudze" :wlaczony="moje" @zmien="lista.tylkoMoje">{{ tr('Tylko moje') }}</Przelacznik>
          </template>

          <template v-if="wynik.brak">
            <template v-if="wynik.brak.kto">
              <p>
                {{
                  s.layer === 'woda'
                    ? tr('Żaden twój statek tu nie dopłynie. Najbliżej jest {pojazd}:', {pojazd: tr(wynik.brak.kto)})
                    : tr('Żaden twój pojazd tu nie dojedzie. Najbliżej jest {pojazd}:', {pojazd: tr(wynik.brak.kto)})
                }}
              </p>
              <PowodPostoju :powod="wynik.brak" :layer="s.layer" />
            </template>
            <p v-else>{{ say(wynik.brak.text) }}</p>
          </template>

          <template v-for="g in grupyListy" :key="g.czyje">
            <h4>{{ g.czyje === 'moje' ? tr('Moje pojazdy') : tr('Innych graczy') }}</h4>
            <ul>
              <li v-for="w in g.lista" :key="w.id">
                <button type="button" class="wiersz" @click="otworz(w)">
                  <Obraz
                    v-if="w.statek !== undefined"
                    :klucz="`statek|${w.type}|${w.statek}`"
                    :ksztalt="() => statekShape(w.type, w.statek!)"
                    :szer="84"
                    :wys="46"
                    widok="skos"
                  />
                  <Model v-else :pojazd="vehicle(w.type)" :malowanie="w.paint" :szer="84" :wys="38" przytnij />
                  <span class="co">
                    <span class="nazwa"><Linia v-if="w.linia" :numer="w.linia" /> {{ tr(w.name) }}</span>
                    <small>{{ opis(w) }}</small>
                    <small v-if="w.kurs" class="kurs"><Ikona znak="stacja" /> {{ tr('Staje tu w kursie') }}</small>
                  </span>
                  <span v-if="!w.stoi" class="daleko">{{ odleglosc(w.far) }}</span>
                  <Ikona znak="dalej" class="maly" />
                </button>
              </li>
            </ul>
          </template>
          <p v-if="wynik.razem && !wynik.pasuje" class="cicho">{{ tr('Nic tu nie pasuje do tej nazwy.') }}</p>
          <button v-if="wiecej" type="button" class="guzik" :disabled="laduje" @click="lista.pokazWiecej">
            {{ tr('Pokaż jeszcze {n}', {n: Math.min(wiecej, KROK)}) }}
          </button>
          <p v-if="zaDuzo" class="cicho">{{ tr('To pierwsze {n}. Resztę znajdziesz po nazwie.', {n: wynik.lista.length}) }}</p>
          <p class="cicho">{{ tr('Cudze pojazdy widać tylko w odkrytych okolicach.') }}</p>
        </template>
      </template>
    </div>
  </section>
</template>

<style scoped>
.lista {
  display: grid;
  gap: 12px;
  margin-top: 12px;
}

.zakladki .liczba {
  margin-left: 3px;
  font-weight: 560;
}

h4 {
  margin: 6px 0 -3px;
  color: var(--granat);
  font: 760 21px/1 var(--napis);
}

li + li {
  margin-top: 8px;
}

.wiersz {
  --ikona: 20px;
  font: 720 22px/1 var(--napis);
}

.wiersz > .ikona {
  color: var(--granat);
}

.co {
  display: grid;
  flex: 1;
  gap: 4px;
  min-width: 0;
}

.nazwa {
  overflow-wrap: anywhere;
}

.co small {
  --ikona: 16px;
  color: var(--szary);
  font: 640 18px/1.08 var(--napis);
}

.co .kurs {
  display: flex;
  align-items: center;
  gap: 5px;
  color: var(--granat);
}

.daleko {
  flex: none;
  font: 700 19px/1 var(--napis);
}

.maly {
  --ikona: 14px;
  flex: none;
}

.blad {
  display: grid;
  gap: 10px;
  justify-items: start;
}
</style>
