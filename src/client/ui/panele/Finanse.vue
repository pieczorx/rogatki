<script setup lang="ts">
import {computed, onBeforeUnmount, onMounted, ref, shallowRef} from 'vue'
import {vehicle} from '../../../shared/catalog/vehicles.ts'
import {type Kwoty, razem, srednia, zsumuj} from '../../../shared/finanse.ts'
import {tr} from '../../../shared/i18n/tlumacz.ts'
import type {TrainSummary} from '../../../shared/protocol.ts'
import type {Finanse} from '../../../shared/surowce.ts'
import {actions, openPanel, ui} from '../../state.ts'
import Arkusz from '../Arkusz.vue'
import Bryla from '../Bryla.vue'
import {ikonaKategorii, kosze, nazwaKategorii, slupki} from '../finanse.ts'
import Rozliczenia from '../finanse/Rozliczenia.vue'
import Wykres from '../finanse/Wykres.vue'
import Ikona from '../Ikona.vue'
import Model from '../Model.vue'
import {mojePociagi} from '../pamiec.ts'
import {kwota, liczba, stanPojazdu, STATUS} from '../slowa.ts'

/** Na czym się zarabia i na co wydaje. Pieniądze liczy serwer, minuta po minucie gry. */
const f = shallowRef<Finanse | null>(null)
const pojazdy = shallowRef<TrainSummary[]>([])
let zegar = 0
async function odswiez(): Promise<void> {
  const [ksiega, moje] = await Promise.all([actions.act({t: 'finanse'}), mojePociagi()])
  if (ksiega.ok && ksiega.finanse) f.value = ksiega.finanse
  if (moje) pojazdy.value = moje
}
onMounted(() => {
  void odswiez()
  zegar = window.setInterval(() => void odswiez(), 10_000)
})
onBeforeUnmount(() => clearInterval(zegar))

type Zakres = 'chwila' | 'godzina' | 'wszystko'
/** Ile minut obejmuje i po ile minut zbiera jeden słupek */
const ZAKRESY: Record<Zakres, {nazwa: string; minut: number; po: number}> = {
  chwila: {nazwa: tr('10 minut'), minut: 10, po: 1},
  godzina: {nazwa: tr('Godzina'), minut: 60, po: 2},
  wszystko: {nazwa: tr('Wszystko'), minut: Infinity, po: 5}
}
const zakres = ref<Zakres>('godzina')
const minuty = computed(() => (f.value?.minuty ?? []).slice(-Math.min(ZAKRESY[zakres.value].minut, 10_000)))
const slupkiCzasu = computed(() => kosze(minuty.value, ZAKRESY[zakres.value].po))
const kwoty = computed((): {plus: Kwoty; minus: Kwoty} =>
  zakres.value === 'wszystko'
    ? (f.value?.razem ?? {plus: {}, minus: {}})
    : {plus: zsumuj(minuty.value, 'plus'), minus: zsumuj(minuty.value, 'minus')}
)
const naWykresie = computed(() => ({plus: razem(zsumuj(minuty.value, 'plus')), minus: razem(zsumuj(minuty.value, 'minus'))}))
/** Księga pamięta minuty z trzech godzin, a sumy od początku. Bez tego zdania liczby nad wykresem nie zgadzałyby się z tymi pod nim. */
const dawniej = computed(
  () => zakres.value === 'wszystko' && Math.round(razem(kwoty.value.plus)) !== Math.round(naWykresie.value.plus) && !!minuty.value.length
)
const saldo = computed(() => razem(kwoty.value.plus) - razem(kwoty.value.minus))
/** Ta sama liczba co przy pieniądzach, dopóki patrzy się na ostatnie minuty */
const naMinute = computed(() => Math.round(srednia(f.value ?? undefined, Math.min(ZAKRESY[zakres.value].minut, 180))))
const pusto = computed(() => f.value !== null && !razem(f.value.razem.plus) && !razem(f.value.razem.minus))

/** Pięć największych, a reszta na życzenie: ogonek drobiazgów niczego nie mówi */
const WIDAC = 5
const strony = computed(() =>
  (['plus', 'minus'] as const).map(strona => {
    const lista = slupki(kwoty.value[strona])
    const tytul = strona === 'plus' ? tr('Na czym zarabiasz') : tr('Na co wydajesz')
    // Dla jednej ukrytej kategorii przycisk zająłby tyle miejsca, co ona sama
    const wiecej = lista.length - WIDAC
    return {strona, tytul, lista, wiecej: wiecej > 1 ? wiecej : 0}
  })
)
const rozwiniete = ref<Record<'plus' | 'minus', boolean>>({plus: false, minus: false})

/** Przy kilku pojazdach dwie listy pokazywałyby to samo */
const ranking = computed(() => {
  const lista = pojazdy.value.toSorted((a, b) => b.earned - a.earned)
  const n = Math.min(3, Math.floor(lista.length / 2))
  return lista.length < 4
    ? [{tytul: tr('Twoje pojazdy'), lista}]
    : [
        {tytul: tr('Najlepsze pojazdy'), lista: lista.slice(0, n)},
        {tytul: tr('Najsłabsze pojazdy'), lista: lista.slice(-n).reverse()}
      ]
})
</script>

<template>
  <Arkusz :tytul="tr('Zarobki')" :podtytul="tr('W kasie: {ile:zl}', {ile: ui.me?.money ?? 0})">
    <template #gora>
      <div v-if="!pusto" class="wybor zakres" role="group" :aria-label="tr('Z jakiego czasu')">
        <button
          v-for="(z, id) in ZAKRESY"
          :key="id"
          type="button"
          :aria-pressed="zakres === id"
          :data-start="id === zakres || undefined"
          @click="zakres = id"
        >
          {{ z.nazwa }}
        </button>
      </div>
    </template>

    <section v-if="pusto" class="sekcja pusto">
      <Bryla znak="moneta" :wys="96" />
      <p>{{ tr('Jeszcze nic nie wpadło. Pierwsze pieniądze dają cele, a potem bilety z twojej linii.') }}</p>
      <button type="button" class="guzik pelny" data-start @click="openPanel({kind: 'cele'})">
        <Ikona znak="cel" /> {{ tr('Zobacz cele') }}
      </button>
    </section>

    <template v-else-if="f">
      <section class="sekcja">
        <ul class="wynik">
          <li>
            <b class="liczba">{{ saldo < 0 ? '−' : '+' }}{{ kwota(Math.abs(saldo)) }}</b>
            <small>{{ zakres === 'wszystko' ? tr('zostało od początku') : tr('zostało w tym czasie') }}</small>
          </li>
          <li>
            <b class="liczba">+{{ kwota(naMinute) }}</b>
            <small>{{ tr('na minutę, bez misji') }}</small>
          </li>
        </ul>
        <p v-if="dawniej" class="cicho dawniej">{{ tr('Ostatnie trzy godziny gry:') }}</p>
        <Wykres :kosze="slupkiCzasu" :na-kosz="ZAKRESY[zakres].po" :razem="naWykresie" />
      </section>

      <section v-for="s in strony" :key="s.strona" class="sekcja" :class="s.strona">
        <h3>{{ s.tytul }}</h3>
        <ul v-if="s.lista.length" class="kategorie">
          <li v-for="k in s.lista.slice(0, rozwiniete[s.strona] || !s.wiecej ? undefined : WIDAC)" :key="k.co">
            <Ikona :znak="ikonaKategorii(k.co)" />
            <span class="nazwa">{{ nazwaKategorii(k.co, s.strona) }}</span>
            <b class="liczba">{{ s.strona === 'plus' ? '+' : '−' }}{{ kwota(k.ile) }}</b>
            <i :style="{width: `max(4px, ${k.czesc * 100}%)`}" />
          </li>
        </ul>
        <p v-else class="cicho">{{ s.strona === 'plus' ? tr('W tym czasie nic nie wpadło.') : tr('W tym czasie nic nie wydano.') }}</p>
        <button v-if="s.wiecej" type="button" class="guzik wiecej" @click="rozwiniete[s.strona] = !rozwiniete[s.strona]">
          {{ rozwiniete[s.strona] ? tr('Pokaż mniej') : tr('Pokaż jeszcze {n}', {n: s.wiecej}) }}
        </button>
      </section>

      <Rozliczenia v-if="f.zKim" :z-kim="f.zKim" />

      <template v-if="pojazdy.length">
        <section v-for="r in ranking" :key="r.tytul" class="sekcja">
          <h3>{{ r.tytul }} <small>{{ tr('od kupienia') }}</small></h3>
          <button v-for="t in r.lista" :key="t.id" type="button" class="wiersz" @click="openPanel({kind: 'pociag', id: t.id})">
            <Model :pojazd="vehicle(t.type)" :szer="78" :wys="38" przytnij />
            <span class="kto">
              {{ tr(t.name) }}
              <small :class="{zle: STATUS[t.status].ton === 'zle'}">
                {{ t.driver ? stanPojazdu(t.status, t.layer) : tr('Nikt nie prowadzi') }}
              </small>
            </span>
            <b class="liczba">{{ t.earned ? kwota(t.earned) : liczba(0) }}</b>
            <Ikona znak="dalej" />
          </button>
        </section>
      </template>
    </template>
    <p v-else class="sekcja cicho">{{ tr('Księgowa liczy…') }}</p>
  </Arkusz>
</template>

<style scoped>
.zakres {
  flex: none;
  margin: 12px 16px 2px;
}

.wynik {
  display: flex;
  gap: 8px 26px;
  margin-bottom: 12px;
}

.wynik b {
  display: block;
  font: 830 38px/0.95 var(--napis);
  font-variant-numeric: normal;
}

.wynik li + li b {
  font-size: 28px;
  line-height: 36px;
}

small {
  color: var(--szary);
  font: 620 18px/1.05 var(--napis);
}

.dawniej {
  margin-bottom: 7px;
}

.kategorie {
  --ikona: 20px;
  display: grid;
  gap: 11px;
}

/* Słupek leży pod nazwą, więc długa nazwa nie zabiera mu miejsca */
.kategorie li {
  display: grid;
  grid-template-columns: 20px minmax(0, 1fr) auto;
  align-items: baseline;
  gap: 4px 9px;
  font: 700 20px/1 var(--napis);
}

.kategorie .ikona {
  align-self: center;
  color: var(--szary);
}

.kategorie b {
  font-size: 22px;
  font-weight: 820;
}

.kategorie i {
  grid-column: 2 / -1;
  height: 10px;
  border-radius: 0 4px 4px 0;
  background: #2f6fb5;
  transition: width 0.5s cubic-bezier(0.2, 0.8, 0.2, 1);
}

.minus .kategorie i {
  background: #d2561f;
}

.wiecej {
  margin-top: 14px;
}

.wiersz {
  --ikona: 14px;
  font: 720 21px/1 var(--napis);
}

.wiersz .ikona {
  color: var(--szary);
}

.kto {
  flex: 1;
  min-width: 0;
}

.kto small {
  display: block;
  margin-top: 4px;
}

.kto .zle {
  color: var(--czerwien-c);
}

.wiersz b {
  font-size: 23px;
  font-weight: 820;
}

.pusto {
  display: grid;
  justify-items: center;
  gap: 14px;
  text-align: center;
}
</style>
