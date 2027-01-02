<script setup lang="ts">
import {computed, onBeforeUnmount, onMounted, ref, watch} from 'vue'
import {chunkAt, type Point} from '../../../shared/geo.ts'
import {tr} from '../../../shared/i18n/tlumacz.ts'
import {refreshPhone} from '../../cechy/telefon.ts'
import {czas} from '../../podroz.ts'
import {openPanel, phone, ui} from '../../state.ts'
import {type CelTaxi, innyCel, kurs, nazwaKursu, odwolaj, taxi, wycenDo, zamow} from '../../taxi.ts'
import {szukajDomu, trop} from '../../trop.ts'
import {world} from '../../world.ts'
import Arkusz from '../Arkusz.vue'
import Bryla from '../Bryla.vue'
import type {NazwaBryly} from '../bryly.ts'
import Ikona from '../Ikona.vue'
import MapkaKursu from '../MapkaKursu.vue'
import {mojeMiejsce} from '../pamiec.ts'
import {odleglosc, zl} from '../slowa.ts'
import type {Wynik} from '../szukaj.ts'
import Szukaj from '../Szukaj.vue'
import Twarz from '../Twarz.vue'
import {kolorZnajomego} from '../znajomi.ts'

/** Zamawianie taksówki: najpierw dokąd, potem licznik z ceną i czasem, a dopiero na końcu przycisk, który kosztuje */
const tu = ref(mojeMiejsce())
let zegar = 0
onMounted(() => {
  void refreshPhone()
  void szukajDomu()
  zegar = window.setInterval(() => (tu.value = mojeMiejsce()), 1000)
  // Kto wraca do okienka po chwili, ten stoi już gdzie indziej, więc cena jest od nowa
  if (taxi.cel && !kurs.value) void wycenDo(taxi.cel)
})
onBeforeUnmount(() => clearInterval(zegar))

/** Bieg bez zatrzymywania się, w polach na sekundę */
const BIEG = 3.6
const far = (p: Point): number => Math.hypot(p.x - tu.value.x, p.y - tu.value.y)
const znam = (p: Point): boolean => world.explored.has(chunkAt(Math.floor(p.x), Math.floor(p.y)))

const miejsca = computed(() => {
  const out: {klucz: string; znak: NazwaBryly; cel: CelTaxi}[] = []
  if (trop.znacznik && znam(trop.znacznik)) out.push({klucz: 'znacznik', znak: 'mapa', cel: {...trop.znacznik, nazwa: trop.nawigacja?.nazwa ?? tr('Mój znacznik')}})
  if (trop.dom) out.push({klucz: 'dom', znak: 'dom', cel: {x: trop.dom.x, y: trop.dom.y, nazwa: tr('Mój dom')}})
  const miasta = [...world.towns.values()]
    .filter(t => znam(t) && far(t) > 30)
    .sort((a, b) => far(a) - far(b))
    .slice(0, 4)
  for (const t of miasta) out.push({klucz: `m${t.id}`, znak: 'miasto', cel: {x: t.x, y: t.y, nazwa: t.name}})
  return out
})
const znajomi = computed(() => (phone.state?.friends ?? []).filter(f => f.online && f.at && znam(f.at)).sort((a, b) => far(a.at!) - far(b.at!)))

const wybrano = (w: Wynik): void => void wycenDo({x: w.x, y: w.y, nazwa: w.nazwa, ...(w.znajomy !== undefined && {znajomy: w.znajomy})})

const w = computed(() => taxi.wycena)
const brak = computed(() => (w.value ? Math.max(0, w.value.cena - (ui.me?.money ?? 0)) : 0))
const pieszo = computed(() => (taxi.cel ? czas((far(taxi.cel) * 1.2) / BIEG) : ''))
const wysyla = ref(false)
async function bierz(): Promise<void> {
  if (wysyla.value || brak.value) return
  wysyla.value = true
  await zamow()
  wysyla.value = false
}
// Kurs przyszedł z serwera, więc okienko zrobiło swoje
watch(kurs, (jest, bylo) => jest && !bylo && openPanel(null))
</script>

<template>
  <Arkusz :tytul="tr('Taksówka')" :podtytul="tr('Szybciej jeździ tylko pociąg. Taniej jeździ wszystko.')" class="taxi">
    <section v-if="kurs" class="sekcja trwa">
      <Bryla znak="taksowka" :wys="96" />
      <strong>{{ nazwaKursu() ?? tr('Kurs już trwa') }}</strong>
      <p class="cicho">{{ tr('Cena: {cena:zl}', {cena: kurs.cena}) }}</p>
    </section>

    <template v-else-if="taxi.cel">
      <section class="sekcja kurs">
        <div class="dokad">
          <Bryla znak="taksowka" :wys="64" />
          <span
            ><small>{{ tr('Dokąd') }}</small> <strong>{{ taxi.cel.nazwa }}</strong></span
          >
          <button type="button" class="guzik" data-start @click="innyCel"><Ikona znak="olowek" /> {{ tr('Zmień') }}</button>
        </div>
        <div class="ekran">
          <MapkaKursu v-if="w" :wycena="w" :cel="taxi.cel" class="mapka" />
          <p v-else class="mapka czeka" role="status">
            <template v-if="taxi.liczy"><i class="kolo" aria-hidden="true" /> {{ tr('Dyspozytorka szuka drogi…') }}</template>
            <template v-else>{{ taxi.powod || tr('Dyspozytorka nie znalazła tam drogi.') }}</template>
          </p>
          <!-- Licznik jak w prawdziwej taksówce: cena jest największa na całym ekranie -->
          <dl class="licznik" :class="{pusty: !w}">
            <div class="cena">
              <dt>{{ tr('Do zapłaty') }}</dt>
              <dd class="liczba">{{ w ? zl(w.cena) : '– – –' }}</dd>
            </div>
            <div>
              <dt>{{ tr('Jazda') }}</dt>
              <dd class="liczba">{{ w ? czas(w.s) : '–' }}</dd>
            </div>
            <div>
              <dt>{{ tr('Droga', undefined, 'długość') }}</dt>
              <dd class="liczba">{{ w ? odleglosc(w.pola) : '–' }}</dd>
            </div>
          </dl>
        </div>
        <ul v-if="w" class="uwagi">
          <li v-if="w.dojscie > 3"><Ikona znak="osoba" /> {{ tr('Podjedzie na drogę. Masz do niej {n} {n|pole|pola|pól}.', {n: w.dojscie}) }}</li>
          <li v-if="w.reszta" class="wazne">
            <Ikona znak="uwaga" /> {{ tr('Dalej nie ma drogi. Zostanie {n} {n|pole|pola|pól} pieszo.', {n: w.reszta}) }}
          </li>
          <li><Ikona znak="zegar" /> {{ tr('Na piechotę: ok. {czas}', {czas: pieszo}) }}</li>
          <li><Ikona znak="ludzie" /> {{ tr('Znajomi obok jadą za darmo') }}</li>
        </ul>
      </section>
    </template>

    <template v-else>
      <section class="sekcja">
        <Szukaj :podpis="tr('Dokąd jedziemy?')" @wybor="wybrano" />
      </section>
      <section v-if="miejsca.length || znajomi.length" class="sekcja">
        <ul class="lista">
          <li v-for="m in miejsca" :key="m.klucz">
            <button type="button" class="cel" @click="wycenDo(m.cel)">
              <Bryla :znak="m.znak" :wys="44" /> <strong>{{ m.cel.nazwa }}</strong> <b class="liczba">{{ odleglosc(far(m.cel)) }}</b>
            </button>
          </li>
          <li v-for="z in znajomi" :key="z.id">
            <button type="button" class="cel" @click="wycenDo({x: z.at!.x, y: z.at!.y, nazwa: z.name, znajomy: z.id})">
              <Twarz :look="z.look" :kolor="kolorZnajomego(z.id)" online :wys="44" /> <strong>{{ z.name }}</strong>
              <b class="liczba">{{ odleglosc(far(z.at!)) }}</b>
            </button>
          </li>
        </ul>
        <button type="button" class="guzik" @click="openPanel({kind: 'mapa'})"><Ikona znak="mapa" /> {{ tr('Wybierz na mapie') }}</button>
      </section>
    </template>

    <template v-if="kurs || w" #dol>
      <button v-if="kurs" type="button" class="guzik" @click="odwolaj"><Ikona znak="zamknij" /> {{ tr('Odwołaj taksówkę') }}</button>
      <button v-else-if="w" type="button" class="guzik pelny zamow" :disabled="!!brak || wysyla" @click="bierz">
        <Ikona znak="taxi" />
        {{ brak ? tr('Brakuje {ile:zl}', {ile: brak}) : tr('Zamów za {cena:zl}', {cena: w.cena}) }}
      </button>
    </template>
  </Arkusz>
</template>

<style scoped>
.sekcja:first-child {
  margin-top: 8px;
}

/* Szachownica z boku taksówki biegnie pod tablicą z nazwą */
.taxi :deep(.papier)::before {
  display: block;
  height: 14px;
  background: repeating-conic-gradient(#1c1d24 0 25%, #ffc21f 0 50%) 0 0 / 14px 14px;
  content: '';
}

.trwa {
  display: grid;
  justify-items: center;
  gap: 6px;
  text-align: center;
}

strong {
  color: var(--druk);
  font: 760 22px/1.05 var(--napis);
  overflow-wrap: anywhere;
}

.kurs {
  display: grid;
  gap: 12px;
}

.dokad {
  display: flex;
  align-items: center;
  gap: 10px;
}

.dokad span {
  display: grid;
  flex: 1;
  gap: 2px;
  min-width: 0;
}

.dokad small {
  color: var(--szary);
  font: 640 17px/1 var(--napis);
}

.dokad strong {
  font-size: 26px;
}

.dokad .guzik {
  --ikona: 18px;
  flex: none;
}

.ekran {
  overflow: hidden;
  border: 4px solid #1c1d24;
  border-radius: 14px;
  corner-shape: bevel;
  background: #1c1d24;
}

.mapka {
  height: 196px;
}

.czeka {
  display: grid;
  place-content: center;
  justify-items: center;
  gap: 12px;
  margin: 0;
  padding: 0 22px;
  background: #2a2c37;
  color: #fff;
  font: 680 21px/1.2 var(--napis);
  text-align: center;
  text-wrap: balance;
}

.kolo {
  width: 34px;
  height: 34px;
  border: 6px dashed #ffc21f;
  border-radius: 50%;
  animation: kreci 2.4s linear infinite;
}

@keyframes kreci {
  to {
    rotate: 1turn;
  }
}

.licznik {
  display: grid;
  grid-template-columns: 1.5fr 1fr 1fr;
  gap: 4px;
  margin: 4px 0 0;
}

.licznik > div {
  display: grid;
  align-content: space-between;
  gap: 5px;
  padding: 9px 11px 8px;
  background: #0d0e12;
}

dt {
  color: #b9a46a;
  font: 640 16px/1 var(--napis);
}

dd {
  margin: 0;
  color: #ffb52e;
  font: 780 24px/1 var(--napis);
  text-shadow: 0 0 12px rgb(255 160 30 / 0.55);
  white-space: nowrap;
}

.cena dd {
  font-size: 38px;
}

.pusty dd {
  opacity: 0.35;
}

.uwagi {
  display: grid;
  gap: 7px;
}

.uwagi li {
  --ikona: 20px;
  display: flex;
  align-items: center;
  gap: 9px;
  color: var(--szary);
  font: 640 19px/1.15 var(--napis);
}

.uwagi .wazne {
  color: #a3301f;
}

/* Ten przycisk kosztuje, więc jest duży i sam w wierszu */
.zamow {
  --ikona: 24px;
  width: 100%;
  min-height: 54px;
  font-size: 24px;
}

.lista {
  display: grid;
  gap: 7px;
  margin-bottom: 12px;
}

.cel {
  display: flex;
  align-items: center;
  gap: 11px;
  width: 100%;
  min-height: 56px;
  padding: 4px 14px 4px 9px;
  border: 0;
  border-radius: 10px;
  corner-shape: bevel;
  background: #fff;
  box-shadow: 0 3px 0 var(--linia);
  text-align: left;
  transition: translate 0.35s var(--sprezyna);
}

.cel:hover {
  translate: 0 -1px;
}

.cel:active {
  translate: 0 2px;
}

.cel strong {
  flex: 1;
  min-width: 0;
}

.cel b {
  color: var(--szary);
  font: 720 19px/1 var(--napis);
}

/* Cena ma być widać bez przewijania */
.ciasno .mapka {
  height: 112px;
}

@media (prefers-reduced-motion: reduce) {
  .kolo {
    animation: none;
  }
}
</style>
