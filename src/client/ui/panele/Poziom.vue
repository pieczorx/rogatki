<script setup lang="ts">
import {computed, onBeforeUnmount, onMounted, ref, shallowRef} from 'vue'
import {OFFLINE_MS, xpForLevel} from '../../../shared/balance.ts'
import {ITEMS} from '../../../shared/catalog/rzeczy.ts'
import {EVENTS} from '../../../shared/events.ts'
import {addressOf} from '../../../shared/i18n/adresy.ts'
import {lang, tr} from '../../../shared/i18n/tlumacz.ts'
import {MINUTY_NA_TEMPO, type Mnoznik, POCZATEK_DO, type PoziomInfo, sumaPunktow} from '../../../shared/rady.ts'
import {actions, serverNow, ui} from '../../state.ts'
import {otworzWiki} from '../../wiki/okno.ts'
import Arkusz from '../Arkusz.vue'
import Bryla from '../Bryla.vue'
import Ikona from '../Ikona.vue'
import Model from '../Model.vue'
import {kawalki, mnozy, okolo, przystanki, zaIle} from '../poziom.ts'
import Medal from '../poziom/Medal.vue'
import RadaKarta from '../poziom/RadaKarta.vue'
import Sklad from '../poziom/Sklad.vue'
import Rzecz from '../Rzecz.vue'
import {ile, liczba} from '../slowa.ts'
import {uklad} from '../uklad.ts'

/** Ile brakuje do następnego poziomu, co daje punkty i jak mieć ich więcej. Otwiera się z licznika poziomu. */
const info = shallowRef<PoziomInfo | null>(null)
const teraz = ref(serverNow())
let pytanie = 0
let zegar = 0
async function odswiez(): Promise<void> {
  const w = await actions.act({t: 'poziom'})
  if (w.ok && w.poziom) info.value = w.poziom
}
onMounted(() => {
  void odswiez()
  pytanie = window.setInterval(() => void odswiez(), 10_000)
  zegar = window.setInterval(() => (teraz.value = serverNow()), 1000)
})
onBeforeUnmount(() => {
  clearInterval(pytanie)
  clearInterval(zegar)
})

// --- Ile brakuje ---

const poziom = computed(() => ui.me?.level ?? 1)
const droga = computed(() => {
  const xp = ui.me?.xp ?? 0
  const od = xpForLevel(poziom.value)
  const trzeba = xpForLevel(poziom.value + 1) - od
  const jest = Math.min(trzeba, Math.max(0, xp - od))
  return {jest: Math.floor(jest), trzeba, brakuje: Math.max(0, Math.ceil(trzeba - jest)), czesc: jest / trzeba}
})
const tempo = computed(() => info.value?.tempo ?? null)
const czas = computed(() => zaIle(droga.value.brakuje, tempo.value))
const opis = computed(() => tr('Poziom {n}. Do następnego brakuje {ile} pkt', {n: poziom.value, ile: droga.value.brakuje}))

// --- Co daje punkty ---

const zakres = ref<'godzina' | 'razem'>('godzina')
const sklad = computed(() => kawalki(info.value?.[zakres.value] ?? {}))
const minuty = computed(() => info.value?.minuty ?? 0)
const cokolwiek = computed(() => info.value !== null && sumaPunktow(info.value.razem) >= 0.5)
/** Postać sprzed wersji, która zaczęła to zapisywać: suma nie zgadza się z licznikiem i trzeba powiedzieć czemu */
const dawniej = computed(
  () => zakres.value === 'razem' && info.value !== null && sumaPunktow(info.value.razem) < (ui.me?.xp ?? 0) * 0.98 - 5
)

// --- Co je mnoży ---

const zostalo = (ms: number): string => {
  const s = Math.max(0, Math.ceil(ms / 1000))
  const h = Math.floor(s / 3600)
  const reszta = `${String(Math.floor((s % 3600) / 60)).padStart(h ? 2 : 1, '0')}:${String(s % 60).padStart(2, '0')}`
  return h ? `${h}:${reszta}` : reszta
}
const SLOWA: Record<Mnoznik['co'], string> = {
  jedzenie: tr('Jedzenie'),
  rzecz: '',
  szkola: tr('Szkoły, sam czynsz'),
  kometa: tr(EVENTS.kometa.name)
}
const mnozniki = computed(() =>
  (info.value?.mnozniki ?? [])
    .filter(m => !('until' in m) || m.until > teraz.value)
    .map(m => ({
      co: m.co,
      k: m.k,
      nazwa: m.co === 'rzecz' ? tr(ITEMS.get(m.id)!.name) : SLOWA[m.co],
      rzecz: m.co === 'rzecz' ? m.id : null,
      czas: 'until' in m ? zostalo(m.until - teraz.value) : tr('zawsze')
    }))
)
/** Szkoła podnosi sam czynsz, więc do iloczynu wszystkiego nie wchodzi */
const razem = computed(() => mnozniki.value.filter(m => m.co !== 'szkola').reduce((k, m) => k * m.k, 1))

// --- Co dalej ---

const dalej = computed(() => przystanki(poziom.value, ui.me?.xp ?? 0, 4))
const poczatek = computed(() => poziom.value <= POCZATEK_DO)
/** Na telefonie pod radami jest jeszcze wykres, więc na początku stoją tylko trzy najlepsze */
const wszystkie = ref(false)
const widac = computed(() => {
  const rady = info.value?.rady ?? []
  return uklad.ciasno && !wszystkie.value && rady.length > 4 ? rady.slice(0, 3) : rady
})
const poradnik = computed(() => addressOf('wiki/jak-zbierac-punkty', lang()))
</script>

<template>
  <Arkusz :tytul="tr('Poziom {n}', {n: poziom})" :podtytul="tr('{n} pkt od początku gry', {n: Math.floor(ui.me?.xp ?? 0)})" szeroki>
    <div class="ekran">
      <section class="gora niebo">
        <svg class="wzgorza" viewBox="0 0 800 120" preserveAspectRatio="none" aria-hidden="true">
          <path fill="#7fb0a8" d="M0 72 120 30l96 34 130-50 150 56 118-40 186 54v66H0z" />
          <path fill="#6aa35a" d="M0 92l150-34 140 30 170-40 150 36 190-30v66H0z" />
          <path fill="#8fbf4d" d="M0 104l210-18 190 16 180-20 220 20v20H0z" />
        </svg>
        <div class="gniazdo"><Medal :poziom="poziom" :czesc="droga.czesc" :opis="opis" /></div>
        <div class="ile">
          <p class="do">{{ tr('Do poziomu {n} brakuje', {n: poziom + 1}) }}</p>
          <p class="brakuje"><b class="liczba">{{ liczba(droga.brakuje) }}</b> {{ tr('pkt') }}</p>
          <div
            class="pasek"
            role="progressbar"
            aria-valuemin="0"
            :aria-valuemax="Math.round(droga.trzeba)"
            :aria-valuenow="droga.jest"
            :aria-label="tr('Droga do poziomu {n}', {n: poziom + 1})"
          >
            <i :style="{width: `${droga.czesc * 100}%`}" />
          </div>
          <p class="mam liczba">{{ tr('{jest} z {trzeba} pkt', {jest: droga.jest, trzeba: Math.round(droga.trzeba)}) }}</p>
        </div>
        <ul class="tempo">
          <li v-if="tempo !== null">
            <Ikona znak="jedz" /> <b class="liczba">{{ liczba(okolo(tempo)) }}</b>
            {{ uklad.ciasno ? tr('/ h', undefined, 'na godzinę') : tr('na godzinę gry') }}
          </li>
          <li v-if="czas"><Ikona znak="zegar" /> <b class="liczba">{{ czas }}</b> {{ tr('do awansu') }}</li>
          <li v-if="info && tempo === null">
            <Ikona znak="zegar" /> {{ tr('Tempo zmierzymy po {n} {n|minucie|minutach|minutach} gry', {n: MINUTY_NA_TEMPO}) }}
          </li>
          <li v-else-if="tempo !== null && !czas"><Ikona znak="zegar" /> {{ tr('Na razie nic nie przybywa') }}</li>
        </ul>
      </section>

      <p v-if="!info" class="sekcja cicho">{{ tr('Zawiadowca liczy punkty…') }}</p>
      <template v-else>
        <div class="kolumny">
          <section class="rady">
            <h3>{{ poczatek ? tr('Od czego zacząć') : tr('Jak przyspieszyć') }}</h3>
            <ul v-if="info.rady.length">
              <RadaKarta v-for="(r, i) in widac" :key="r.co" :r="r" :pierwsza="i === 0" />
            </ul>
            <button v-if="widac.length < info.rady.length" type="button" class="guzik wiecej" @click="wszystkie = true">
              {{ tr('Pokaż jeszcze {n}', {n: info.rady.length - widac.length}) }}
            </button>
            <p v-if="!info.rady.length" class="cicho">{{ tr('Nie ma czego poprawić. Zawiadowca chowa ołówek.') }}</p>
            <p v-if="info.rady.some(r => r.ile >= 1) && !poczatek" class="cicho drobne">
              {{ tr('Zyski są szacowane z tego, jak grasz teraz.') }}
            </p>
          </section>

          <div class="liczby">
            <section>
              <h3>{{ tr('Co ile daje') }}</h3>
              <div v-if="cokolwiek" class="wybor" role="group" :aria-label="tr('Z jakiego czasu')">
                <button type="button" :aria-pressed="zakres === 'godzina'" @click="zakres = 'godzina'">
                  {{ minuty < 60 && minuty >= MINUTY_NA_TEMPO ? tr('Ostatnie {n} min', {n: minuty}) : tr('Ostatnia godzina') }}
                </button>
                <button type="button" :aria-pressed="zakres === 'razem'" @click="zakres = 'razem'">{{ tr('Od początku') }}</button>
              </div>
              <Sklad v-if="sklad.length" :key="zakres" :kawalki="sklad" />
              <p v-else class="cicho puste">{{ tr('Tu jeszcze nic nie wpadło. Wystarczy jeden pasażer i wykres rusza.') }}</p>
              <p v-if="dawniej" class="cicho drobne">
                {{ tr('Gra zapisuje źródła dopiero od wersji 0.12, więc to nie wszystkie twoje punkty.') }}
              </p>
            </section>

            <section v-if="mnozniki.length || !poczatek">
              <h3>
                {{ tr('Co je teraz mnoży') }}
                <span v-if="razem > 1" class="razem liczba">{{ tr('razem {k}', {k: mnozy(razem)}) }}</span>
              </h3>
              <ul v-if="mnozniki.length" class="mnozniki">
                <li v-for="m in mnozniki" :key="m.co" class="sciete">
                  <Rzecz v-if="m.rzecz" :id="m.rzecz" :wys="52" />
                  <Model v-else-if="m.co === 'szkola'" budynek="szkola" :szer="56" :wys="52" />
                  <Ikona v-else-if="m.co === 'kometa'" class="duza" znak="kometa" />
                  <Rzecz v-else id="kremowka" :wys="52" />
                  <b class="liczba">{{ mnozy(m.k) }}</b>
                  <span>{{ m.nazwa }}</span>
                  <small class="liczba"><Ikona v-if="m.czas.includes(':')" znak="zegar" /> {{ m.czas }}</small>
                </li>
              </ul>
              <p v-else class="cicho">{{ tr('Nic. Pomaga dobre jedzenie, książka w plecaku i szkoła przy twoich domach.') }}</p>
            </section>

            <section>
              <h3>{{ tr('Następne poziomy') }}</h3>
              <ol class="dalej">
                <li v-for="p in dalej" :key="p.poziom">
                  <b class="numer liczba" :class="{dlugi: p.poziom > 99}">{{ p.poziom }}</b>
                  <span class="za liczba">{{ tr('za {n} pkt', {n: p.za}) }}</span>
                  <ul>
                    <li v-for="r in p.rzeczy.slice(0, 4)" :key="r.klucz">
                      <span
                        ><Model v-if="r.pojazd" :pojazd="r.pojazd" :szer="46" :wys="30" przytnij />
                        <Model v-else-if="r.budynek" :budynek="r.budynek" :szer="44" :wys="38" />
                        <Bryla v-else-if="r.bryla" :znak="r.bryla" :wys="36"
                      /></span>
                      {{ r.nazwa }}
                    </li>
                  </ul>
                </li>
              </ol>
            </section>
          </div>
        </div>

        <section class="koniec">
          <p>
            <Ikona znak="ksiezyc" />
            {{
              tr('Po wyjściu z gry pojazdy z maszynistą zbierają punkty jeszcze przez {ile}.', {
                ile: ile(OFFLINE_MS / 3_600_000, 'godzinę', 'godziny', 'godzin')
              })
            }}
          </p>
          <a class="guzik" :href="poradnik" target="_blank" rel="noopener" @click.exact.prevent="otworzWiki(poradnik)">
            <Ikona znak="gwiazda" /> {{ tr('Poradnik: jak zbierać punkty') }}
          </a>
        </section>
      </template>
    </div>
  </Arkusz>
</template>

<style scoped>
.ekran {
  container: ekran / inline-size;
  margin: 0 -16px;
}

h3 {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 12px;
  margin-bottom: 10px;
  font-size: 27px;
  font-weight: 800;
}

section,
.kolumny {
  padding-inline: 16px;
}

.drobne {
  margin-top: 9px;
}

/* --- Góra: liczba na makiecie i ile brakuje --- */

.gora {
  position: relative;
  display: grid;
  grid-template-columns: 138px minmax(0, 1fr);
  align-items: center;
  gap: 4px 14px;
  overflow: clip;
  padding-block: 14px 18px;
}

.wzgorza {
  position: absolute;
  inset: auto 0 0;
  width: 100%;
  height: 46%;
}

.gniazdo,
.ile {
  position: relative;
}

.do {
  font: 760 21px/1 var(--napis);
}

.brakuje {
  margin-top: 2px;
  font: 760 24px/1 var(--napis);
  white-space: nowrap;
}

.brakuje b {
  font-size: clamp(44px, 15cqw, 84px);
  font-weight: 860;
  line-height: 0.92;
  letter-spacing: -0.01em;
}

/* Szyba z wypełnieniem w kolorze pierścienia przy liczniku poziomu */
.pasek {
  height: 14px;
  margin-top: 7px;
  padding: 3px;
  border-radius: 7px;
  corner-shape: bevel;
  background: var(--granat);
}

.pasek i {
  display: block;
  min-width: 4px;
  height: 100%;
  border-radius: 4px;
  corner-shape: bevel;
  background: #7be08f;
  transition: width 0.7s cubic-bezier(0.2, 0.8, 0.2, 1);
}

.mam {
  margin-top: 5px;
  font: 680 18px/1 var(--napis);
}

.tempo {
  --ikona: 16px;
  position: relative;
  display: flex;
  flex-wrap: wrap;
  grid-column: 1 / -1;
  gap: 6px;
  margin-top: 6px;
}

.tempo li {
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 7px 11px 6px 9px;
  border-radius: 8px;
  corner-shape: bevel;
  background: var(--granat);
  color: #fff;
  font: 680 18px/1 var(--napis);
  white-space: nowrap;
}

.tempo b {
  color: var(--zolty-j);
  font-size: 21px;
  font-weight: 820;
}

/* --- Rady i liczby --- */

.kolumny {
  display: grid;
  gap: 24px;
  padding-top: 18px;
}

.kolumny section {
  padding-inline: 0;
}

.rady ul {
  display: grid;
  gap: 11px;
}

.liczby {
  display: grid;
  align-content: start;
  gap: 24px;
}

.wybor {
  margin-bottom: 14px;
}

.puste {
  padding: 8px 0;
}

.razem {
  padding: 5px 9px 4px;
  border-radius: 7px;
  corner-shape: bevel;
  background: var(--nowe);
  color: #fff;
  font: 800 19px/1 var(--napis);
}

.mnozniki {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(112px, 1fr));
  gap: 9px;
}

.mnozniki li {
  --faza: 10px;
  display: grid;
  justify-items: center;
  align-content: start;
  gap: 3px;
  padding: 8px 8px 9px;
  background: #fff;
  box-shadow: 0 3px 0 var(--linia);
  font: 700 18px/1.05 var(--napis);
  text-align: center;
}

.mnozniki .duza {
  --ikona: 40px;
  margin: 6px;
  color: var(--granat-j);
}

.mnozniki b {
  font-size: 29px;
  font-weight: 850;
  line-height: 0.95;
}

.mnozniki small {
  --ikona: 14px;
  display: flex;
  align-items: center;
  gap: 5px;
  color: var(--szary);
  font: 680 17px/1 var(--napis);
}

/* --- Następne poziomy: linia z przystankami --- */

.dalej > li {
  position: relative;
  display: grid;
  grid-template-columns: 46px minmax(0, 1fr);
  align-items: center;
  gap: 0 13px;
  padding-bottom: 13px;
}

/* Linia biegnie od medalu do medalu, a za ostatnim ginie w oddali */
.dalej > li::before {
  position: absolute;
  top: 20px;
  bottom: -20px;
  left: 20px;
  width: 6px;
  background: var(--granat-j);
  content: '';
}

.dalej > li:last-child {
  padding-bottom: 0;
}

.dalej > li:last-child::before {
  bottom: 0;
  background: linear-gradient(var(--granat-j) 30%, transparent);
}

.numer {
  position: relative;
  display: grid;
  place-items: center;
  width: 46px;
  height: 46px;
  border-radius: 30%;
  corner-shape: bevel;
  background: #fff;
  box-shadow:
    inset 0 0 0 5px var(--granat-j),
    0 3px 0 var(--granat-c);
  font: 850 23px/1 var(--napis);
}

.numer.dlugi {
  font-size: 18px;
}

.dalej > li:first-child .numer {
  background: var(--zolty);
}

.za {
  font: 780 22px/1 var(--napis);
}

.dalej ul {
  display: flex;
  flex-wrap: wrap;
  grid-column: 2;
  gap: 0 14px;
}

.dalej ul li {
  display: flex;
  align-items: center;
  gap: 6px;
  min-height: 40px;
  color: #3b425a;
  font: 680 18px/1.05 var(--napis);
}

.wiecej {
  margin-top: 12px;
}
/* --- Dół --- */

.koniec {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 12px 20px;
  padding-block: 16px 18px;
}

.koniec p {
  --ikona: 20px;
  display: flex;
  flex: 1 1 260px;
  align-items: center;
  gap: 10px;
  font-size: 15.5px;
  line-height: 1.3;
}

.koniec a {
  --ikona: 18px;
  text-decoration: none;
}

@container ekran (min-width: 620px) {
  section,
  .kolumny {
    padding-inline: 24px;
  }

  .gora {
    grid-template-columns: 236px minmax(0, 1fr);
    gap: 0 30px;
    padding-block: 18px 22px;
  }

  .gniazdo {
    grid-row: 1 / 3;
  }

  .ile {
    align-self: end;
  }

  .do {
    font-size: 28px;
  }

  .brakuje {
    font-size: 34px;
  }

  .mam {
    font-size: 21px;
  }

  .pasek {
    height: 18px;
    margin-top: 9px;
    padding: 4px;
  }

  .tempo {
    --ikona: 19px;
    grid-column: 2;
    align-self: start;
    gap: 9px;
    margin-top: 15px;
  }

  .tempo li {
    gap: 8px;
    padding: 10px 15px 9px 12px;
    font-size: 21px;
  }

  .tempo b {
    font-size: 27px;
  }

  .kolumny {
    grid-template-columns: minmax(0, 1.12fr) minmax(0, 1fr);
    gap: 28px;
    padding-top: 22px;
  }

  .kolumny section {
    padding-inline: 0;
  }
}
</style>
