<script setup lang="ts">
import {computed, onBeforeUnmount, ref, useTemplateRef} from 'vue'
import {BILET_OD, ILE_NA_BILET, naBilet, STRONA_BILETU, Z_BILETEM} from '../../../shared/bilet.ts'
import {autoType} from '../../../shared/catalog/auta.ts'
import {buildingType} from '../../../shared/catalog/buildings.ts'
import {statekType} from '../../../shared/catalog/statki.ts'
import type {VehicleClass} from '../../../shared/catalog/types.ts'
import {vehicle} from '../../../shared/catalog/vehicles.ts'
import {CENY, kwotaTekstem, type Waluta} from '../../../shared/ceny.ts'
import {language} from '../../../shared/i18n/jezyki.ts'
import {lang, locale, msg, tr} from '../../../shared/i18n/tlumacz.ts'
import {ZWLOKA_DNI} from '../../../shared/moj-bilet.ts'
import {mojBilet, saBilety} from '../../bilet.ts'
import {kupBilet, odstap, robi, uzyjKodu, wznow, zrezygnuj} from '../../bilet-zakup.ts'
import {mojaWaluta} from '../../kasa.ts'
import {zalozKonto} from '../../konto.ts'
import {autoModel} from '../../render/auta/index.ts'
import {toast, ui} from '../../state.ts'
import {uslugi} from '../../uslugi.ts'
import Arkusz from '../Arkusz.vue'
import Ikona from '../Ikona.vue'
import {sypnijZ} from '../konfetti.ts'
import Model from '../Model.vue'
import Obraz from '../Obraz.vue'
import Pewne from '../Pewne.vue'
import {uklad} from '../uklad.ts'
import ZaPieniadze from '../ZaPieniadze.vue'

/** Bilet miesięczny: co daje, dwa sposoby zapłaty obok siebie, pole na kod, a dla kogoś z biletem wszystko, co da się z nim zrobić */
const bilet = computed(mojBilet)
const umowa = computed(() => bilet.value?.abonament ?? null)

const DZIEN = 86_400_000
const PELNA = new Intl.DateTimeFormat(locale(), {day: 'numeric', month: 'long', year: 'numeric'})
const dzien = (at: number): string => PELNA.format(at)
const kwota = (grosze: number, w: Waluta): string => kwotaTekstem(grosze, w, locale())
const waluta = mojaWaluta()
const cena = kwota(CENY.bilet[waluta], waluta)

/** Największe z listy, po jednym na okienko; zdjęta z listy rzecz sama stąd znika */
const OKAZY = (
  [
    ['budynek', 'kosmodrom'],
    ['statek', 'lotniskowiec'],
    ['budynek', 'empir'],
    ['auto', 'bugatka'],
    ['budynek', 'wersal'],
    ['pojazd', 'ed250'],
    ['pojazd', 'mallard'],
    ['statek', 'galeon']
  ] as const
).filter(([polka, id]) => naBilet(polka, id))
const nazwa = (polka: (typeof OKAZY)[number][0], id: string): string =>
  tr({budynek: buildingType, auto: autoType, statek: statekType, pojazd: vehicle}[polka](id).name)
const rozmiar = computed(() => (uklad.ciasno ? {szer: 132, wys: 84} : {szer: 150, wys: 104}))

const tabor = [...Z_BILETEM.pojazd].map(id => vehicle(id).class)
const ileKlas = (...klasy: VehicleClass[]): number => tabor.filter(k => klasy.includes(k)).length
/** Wszystko razem: „34 budowle, 6 pociągów…”, prosto z listy, więc zgadza się po każdej zmianie */
const ile = computed(() =>
  tr('{budowle}, {auta}, {statki}, {pociagi}, {wagony} i {tramwaje}.', {
    budowle: msg('{n} {n|budowla|budowle|budowli}', {n: Z_BILETEM.budynek.size + Z_BILETEM.most.size}),
    auta: msg('{n} {n|auto|auta|aut}', {n: Z_BILETEM.auto.size}),
    statki: msg('{n} {n|statek|statki|statków}', {n: Z_BILETEM.statek.size}),
    pociagi: msg('{n} {n|pociąg|pociągi|pociągów}', {n: ileKlas('lokomotywa', 'zespol')}),
    wagony: msg('{n} {n|wagon|wagony|wagonów}', {n: ileKlas('wagon', 'towarowy')}),
    tramwaje: msg('{n} {n|tramwaj|tramwaje|tramwajów}', {n: ileKlas('tramwaj')})
  })
)
const poziom = computed(() => ui.me?.level ?? 1)

// --- Mój bilet ---

const stan = computed((): {tytul: string; opis: string} => {
  const b = bilet.value!
  const u = umowa.value
  if (!u) return {tytul: tr('Działa do: {data}', {data: dzien(b.until)}), opis: tr('Potem kończy się sam i nic się nie pobierze.')}
  const data = dzien(u.next)
  if (u.stan === 'trwa')
    return {
      tytul: tr('Działa do: {data}', {data}),
      opis: tr('Tego dnia pobierze się {cena} i zacznie się następny miesiąc.', {cena: kwota(u.amount, u.currency)})
    }
  if (u.stan === 'konczy')
    return {tytul: tr('Działa do: {data}', {data: dzien(b.until)}), opis: tr('Odnawianie jest wyłączone. Nic więcej się nie pobierze.')}
  return {
    tytul: tr('Bank nie przepuścił opłaty'),
    opis: tr('Bilet działa jeszcze do: {data}. Dopłać {cena} albo podaj inną kartę, a wszystko zostanie po staremu.', {
      data: dzien(u.next + ZWLOKA_DNI * DZIEN),
      cena: kwota(u.amount, u.currency)
    })
  }
})
const potem = computed(() => Math.round((bilet.value?.potem ?? 0) / DZIEN))

async function rezygnuje(): Promise<void> {
  if ((await zrezygnuj()) !== null) toast(tr('Gotowe. Nic więcej się nie pobierze.'), 'dobrze')
}
async function wraca(): Promise<void> {
  if ((await wznow()) !== null) toast(tr('Bilet znowu odnawia się sam.'), 'dobrze')
}
async function oddaje(): Promise<void> {
  if ((await odstap()) !== null) toast(tr('Umowa rozwiązana. Zwrot dociera zwykle w 5 do 10 dni roboczych.'), 'dobrze')
}

// --- Kod ---

const kod = ref('')
const przycisk = useTemplateRef('przycisk')
/** Odmowa stoi przy tym, co ktoś właśnie zrobił: przy kodzie albo przy bilecie */
const przyKodzie = ref(false)
async function zKodu(): Promise<void> {
  if (!kod.value.trim()) return
  przyKodzie.value = true
  const miesiecy = await uzyjKodu(kod.value)
  if (miesiecy === null) return
  kod.value = ''
  sypnijZ(przycisk.value, {ile: 60, sila: 700, rozrzut: 2.6})
  toast(tr('Kod działa. Dostajesz {n} {n|miesiąc|miesiące|miesięcy} biletu.', {n: miesiecy}), 'dobrze')
}
async function przyBilecie(run: () => Promise<void>): Promise<void> {
  przyKodzie.value = false
  await run()
}
onBeforeUnmount(() => (robi.blad = ''))

const strona = `${language(lang()).path}${STRONA_BILETU[lang()]}`
</script>

<template>
  <Arkusz :tytul="tr('Bilet miesięczny')" :podtytul="bilet ? undefined : tr('Dla tych, którzy grają długo')" szeroki>
    <section v-if="!saBilety()" class="sekcja">
      <p>{{ tr('Na tym serwerze biletów nie ma i wszystko jest otwarte dla wszystkich.') }}</p>
    </section>

    <template v-else>
      <section v-if="bilet" class="moj" :class="umowa?.stan" role="status">
        <Ikona znak="bilet" />
        <div>
          <h3>{{ stan.tytul }}</h3>
          <p>{{ stan.opis }}</p>
          <p v-if="potem">
            {{
              tr('W zapasie masz jeszcze {n} {n|dzień|dni|dni} z kodów i pojedynczych miesięcy. Ruszą, gdy abonament się skończy.', {
                n: potem
              })
            }}
          </p>
        </div>
      </section>
      <section v-if="bilet && umowa" class="sekcja rzad">
        <a v-if="umowa.stan === 'zalega' && umowa.pay" class="guzik pelny" data-start :href="umowa.pay">{{ tr('Dokończ płatność') }}</a>
        <button v-if="umowa.stan === 'konczy'" type="button" class="guzik" data-start :disabled="robi.czeka" @click="przyBilecie(wraca)">
          {{ tr('Włącz odnawianie z powrotem') }}
        </button>
        <button v-else type="button" class="guzik" :disabled="robi.czeka" @click="przyBilecie(rezygnuje)">
          {{ tr('Zrezygnuj z odnawiania') }}
        </button>
      </section>
      <p v-if="robi.blad && !przyKodzie" class="uwaga" role="alert">{{ robi.blad }}</p>
      <section v-if="bilet && !ui.me?.konto" class="sekcja gosc">
        <p>{{ tr('Ten bilet pamięta tylko ta przeglądarka. Z kontem nie przepadnie.') }}</p>
        <button type="button" class="guzik pelny" data-start @click="zalozKonto">{{ tr('Załóż konto') }}</button>
      </section>

      <section class="okazy niebo" :aria-label="tr('Co jest na bilet')">
        <ul>
          <li v-for="[polka, id] in OKAZY" :key="id">
            <Obraz
              v-if="polka === 'auto'"
              :klucz="`bilet|${id}`"
              :ksztalt="() => autoModel(id, autoType(id).colors[0]!)"
              widok="skos"
              v-bind="rozmiar"
            />
            <Model v-else-if="polka === 'budynek'" :budynek="id" v-bind="rozmiar" />
            <Model v-else :pojazd="vehicle(polka === 'statek' ? `statek:${id}` : id)" v-bind="rozmiar" />
            <span>{{ nazwa(polka, id) }}</span>
          </li>
        </ul>
      </section>

      <section class="sekcja">
        <h3>{{ tr('{n} {n|rzecz|rzeczy|rzeczy} więcej do zbudowania', {n: ILE_NA_BILET}) }}</h3>
        <p>{{ ile }} {{ tr('Płacisz za nie jak zwykle, złotówkami z gry.') }}</p>
        <ul class="daje">
          <li v-if="uslugi.adsense"><Ikona znak="gotowe" /> {{ tr('Bez reklam, w grze i na stronie') }}</li>
          <li><Ikona znak="gotowe" /> {{ tr('Półtora raza więcej drobiazgów na działkach') }}</li>
          <li><Ikona znak="gotowe" /> {{ tr('Mały bilet przy twoim imieniu') }}</li>
          <li><Ikona znak="gotowe" /> {{ tr('Co postawisz, zostaje twoje także po końcu biletu') }}</li>
        </ul>
        <p class="cicho">
          {{ tr('Tory, drogi, stacje, cele i misje są dla wszystkich i żaden cel nie wymaga biletu.') }}
          <template v-if="poziom < BILET_OD">
            {{ tr('Rzeczy na bilet zaczynają się od poziomu {od}, więc na razie niczego ci nie brakuje.', {od: BILET_OD}) }}
          </template>
        </p>
      </section>

      <section v-if="!umowa" class="sekcja">
        <h3>{{ bilet ? tr('Na dłużej') : tr('Dwa sposoby, ta sama cena') }}</h3>
        <div class="sposoby">
          <div class="sposob sciete">
            <h4>{{ tr('Co miesiąc') }}</h4>
            <p>{{ tr('Odnawia się sam, aż zrezygnujesz. Rezygnujesz tutaj, jednym przyciskiem. Płacisz kartą.') }}</p>
            <ZaPieniadze
              :data-start="!bilet || undefined"
              :opis="tr('Kup bilet')"
              :cena="cena"
              :za="tr('co miesiąc')"
              @click="kupBilet('bilet')"
            />
          </div>
          <div class="sposob sciete">
            <h4>{{ tr('Jeden miesiąc') }}</h4>
            <p>
              {{
                waluta === 'pln'
                  ? tr('Płacisz raz i nic się nie odnawia. BLIK, Przelewy24 albo karta.')
                  : tr('Płacisz raz i nic się nie odnawia.')
              }}
            </p>
            <ZaPieniadze :opis="tr('Kup bilet')" :cena="cena" :za="tr('jeden raz')" @click="kupBilet('bilet-raz')" />
          </div>
        </div>
        <p v-if="!ui.me?.konto" class="cicho">{{ tr('Najpierw poprosimy o konto: bilet działa wtedy na każdym twoim urządzeniu.') }}</p>
      </section>

      <section class="sekcja">
        <h3>{{ tr('Masz kod?') }}</h3>
        <form class="kod" @submit.prevent="zKodu">
          <input
            v-model="kod"
            class="pole"
            placeholder="WYKOLEJKA-XXXX-XXXX"
            :aria-label="tr('Kod na bilet')"
            maxlength="40"
            autocomplete="off"
            autocapitalize="characters"
            spellcheck="false"
            enterkeyhint="done"
            @input="robi.blad = ''"
          />
          <button ref="przycisk" type="submit" class="guzik" :disabled="robi.czeka || !kod.trim()">{{ tr('Użyj kodu') }}</button>
        </form>
        <p v-if="robi.blad && przyKodzie" class="uwaga" role="alert">{{ robi.blad }}</p>
      </section>

      <section v-if="bilet?.undo" class="sekcja odstap">
        <h3>{{ tr('Odstąpienie od umowy') }}</h3>
        <p>
          {{
            tr('Masz na to czas do: {data}. Wróci {cena} za niewykorzystane dni, a opłacony miesiąc skończy się od razu.', {
              data: dzien(bilet.undo.until),
              cena: kwota(bilet.undo.back, bilet.undo.currency)
            })
          }}
        </p>
        <Pewne
          ikona="zamknij"
          :opis="tr('Odstępuję od umowy')"
          :pytanie="tr('Tak, oddajcie {cena}', {cena: kwota(bilet.undo.back, bilet.undo.currency)})"
          :disabled="robi.czeka"
          @tak="przyBilecie(oddaje)"
        />
      </section>

      <p class="wiecej">
        <a :href="strona" target="_blank" rel="noopener">{{ tr('Cała lista i zasady') }} <Ikona znak="dalej" /></a>
      </p>
    </template>
  </Arkusz>
</template>

<style scoped>
/* Bilet w ręku: ten sam granat i żółty znak, co przy rzeczach na półkach */
.moj {
  --ikona: 54px;
  display: flex;
  align-items: center;
  gap: 16px;
  margin-top: 14px;
  padding: 15px 18px 16px;
  border-radius: 12px;
  corner-shape: bevel;
  background: var(--granat);
  color: #fff;
  box-shadow: 0 4px 0 var(--granat-c);
}

.moj > .ikona {
  color: var(--zolty);
  rotate: -9deg;
}

.moj h3 {
  margin-bottom: 4px;
  font-size: 29px;
}

.moj.zalega {
  background: var(--czerwien-c);
  box-shadow: 0 4px 0 #7d2217;
}

.ciasno .moj {
  --ikona: 34px;
  align-items: flex-start;
  gap: 12px;
  padding: 13px 14px 14px;
}

.ciasno .moj h3 {
  font-size: 26px;
}

.rzad {
  border: 0;
}

a.guzik {
  text-decoration: none;
}

.uwaga {
  margin: 10px 0;
}

.gosc {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 14px;
}

.gosc .guzik {
  flex: none;
}

/* Półka pod niebem: na telefonie przesuwa się palcem, a na komputerze widać wszystko naraz */
.okazy {
  margin: 14px -16px 0;
  padding: 12px 16px 14px;
}

/* Komuś bez biletu nie ma co stać nad niebem */
.okazy:first-child {
  margin-top: 0;
}

.okazy ul {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 12px 8px;
}

.okazy li {
  display: grid;
  justify-items: center;
  align-content: end;
  gap: 5px;
  font: 720 19px/1 var(--napis);
  text-align: center;
}

.ciasno .okazy ul {
  display: flex;
  gap: 14px;
  overflow-x: auto;
  margin-inline: -16px;
  padding-inline: 16px;
  scrollbar-width: none;
}

.ciasno .okazy li {
  flex: none;
}

.okazy + .sekcja {
  border: 0;
}

.daje {
  --ikona: 18px;
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(min(100%, 280px), 1fr));
  gap: 8px 18px;
  margin: 11px 0;
}

.daje li {
  display: flex;
  align-items: center;
  gap: 9px;
  line-height: 1.25;
}

.daje .ikona {
  color: var(--zielen);
}

.sposoby {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(min(100%, 270px), 1fr));
  gap: 12px;
  margin-bottom: 10px;
}

.sposob {
  display: grid;
  grid-template-rows: auto 1fr auto;
  gap: 7px;
  padding: 14px 15px 13px;
  background: #fff;
  box-shadow: 0 4px 0 var(--linia);
}

h4 {
  margin: 0;
  font: 780 24px/1 var(--napis);
}

.sposob .za-pieniadze {
  margin-top: 6px;
}

.kod {
  display: flex;
  flex-wrap: wrap;
  gap: 9px;
}

.kod .pole {
  flex: 1 1 200px;
  min-width: 0;
  text-transform: uppercase;
}

.odstap p {
  margin-bottom: 10px;
}

.wiecej a {
  --ikona: 15px;
  display: inline-flex;
  align-items: center;
  gap: 6px;
  min-height: 44px;
  color: var(--granat-j);
  font-weight: 650;
}
</style>
