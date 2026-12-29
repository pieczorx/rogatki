<script setup lang="ts">
import {computed} from 'vue'
import {OFFLINE_MINUTES} from '../../../shared/balance.ts'
import {say, tr} from '../../../shared/i18n/tlumacz.ts'
import type {Powrot} from '../../../shared/protocol.ts'
import {openPanel} from '../../state.ts'
import Arkusz from '../Arkusz.vue'
import Bryla from '../Bryla.vue'
import type {NazwaBryly} from '../bryly.ts'
import {ile, zl} from '../slowa.ts'

/** Pierwsza rzecz po powrocie: ile przybyło, skąd i co się działo. Zamyka się jednym przyciskiem i nie wraca. */
const {co} = defineProps<{co: Powrot}>()

const GODZINA = 3_600_000
const przerwa = computed(() => {
  const godziny = co.away / GODZINA
  if (godziny < 1.5) return tr('Nie było cię {n} {n|minutę|minuty|minut}', {n: Math.round(godziny * 60)})
  if (godziny < 36) return tr('Nie było cię {n} {n|godzinę|godziny|godzin}', {n: Math.round(godziny)})
  return tr('Nie było cię {n} {n|dzień|dni|dni}', {n: Math.round(godziny / 24)})
})
const razem = computed(() => co.czynsz + co.pociagi + co.reszta)
const znak = (n: number): string => (n > 0 ? `+${zl(n)}` : zl(n))

interface Wiersz {
  bryla: NazwaBryly
  nazwa: string
  opis?: string
  ile: string
  minus?: boolean
}
const wiersze = computed(() => {
  const out: Wiersz[] = []
  if (co.czynsz) out.push({bryla: 'dom', nazwa: tr('Czynsz'), ile: znak(co.czynsz)})
  if (co.pociagi || co.ludzie)
    out.push({
      bryla: 'pociagi',
      nazwa: tr('Pociągi'),
      ...(co.ludzie && {opis: ile(co.ludzie, 'osoba', 'osoby', 'osób')}),
      ile: znak(co.pociagi)
    })
  if (co.reszta)
    out.push({bryla: 'stacja', nazwa: tr('Cała reszta'), opis: tr('nagrody, opłaty, sprzedaż'), ile: znak(co.reszta), minus: co.reszta < 0})
  if (co.cele) out.push({bryla: 'cel', nazwa: tr('Zaliczone cele'), ile: String(co.cele)})
  if (co.poziom) out.push({bryla: 'poziom', nazwa: tr('Nowy poziom'), ile: String(co.poziom)})
  return out
})
</script>

<template>
  <Arkusz :tytul="tr('Dobrze, że jesteś')" :podtytul="przerwa">
    <section v-if="razem > 0" class="kasa plakat">
      <Bryla znak="moneta" :wys="104" wybrana />
      <div>
        <strong class="liczba">{{ znak(razem) }}</strong>
        <p v-if="co.czynsz || co.pociagi">
          {{ tr('Bez ciebie wszystko zwalnia, więc cała przerwa jest warta najwyżej {n} minut gry.', {n: OFFLINE_MINUTES}) }}
        </p>
      </div>
    </section>

    <ul v-if="wiersze.length" class="sekcja">
      <li v-for="w in wiersze" :key="w.nazwa" class="wiersz">
        <Bryla :znak="w.bryla" :wys="46" />
        <span>{{ w.nazwa }}<small v-if="w.opis">{{ w.opis }}</small></span>
        <b class="liczba" :class="{minus: w.minus}">{{ w.ile }}</b>
      </li>
    </ul>

    <section v-if="co.wiesci.length" class="sekcja">
      <h3>{{ tr('W tym czasie') }}</h3>
      <ul class="wiesci">
        <li v-for="(w, i) in co.wiesci" :key="i">{{ say(w) }}</li>
      </ul>
    </section>

    <section class="sekcja">
      <button type="button" class="guzik pelny szeroki" data-start @click="openPanel(null)">{{ tr('Do roboty') }}</button>
    </section>
  </Arkusz>
</template>

<style scoped>
.kasa {
  --faza: 0px;
  display: grid;
  grid-template-columns: auto 1fr;
  align-items: center;
  gap: 14px;
  margin: 0 -16px;
  padding: 14px 18px 15px 14px;
  box-shadow: inset 0 -4px 0 var(--zolty-c);
}

.kasa .bryla {
  filter: drop-shadow(0 5px 4px rgb(120 70 0 / 0.35));
}

.kasa strong {
  display: block;
  margin-bottom: 6px;
  font: 840 38px/0.95 var(--napis);
}

.kasa p {
  line-height: 1.3;
}

.wiersz {
  gap: 12px;
  padding: 5px 12px 5px 7px;
  font: 700 21px/1.05 var(--napis);
}

.wiersz span {
  display: grid;
  flex: 1;
  gap: 3px;
}

.wiersz small {
  color: var(--szary);
  font: 500 16px/1.2 var(--tekst);
}

.wiersz b {
  font: 790 22px/1 var(--napis);
}

.minus {
  color: var(--czerwien);
}

.wiesci {
  display: grid;
  gap: 7px;
  line-height: 1.35;
}
</style>
