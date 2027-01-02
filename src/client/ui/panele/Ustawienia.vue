<script setup lang="ts">
import {computed, onBeforeUnmount, onMounted, ref, useTemplateRef} from 'vue'
import {LANGUAGES} from '../../../shared/i18n/jezyki.ts'
import {lang, locale, tr} from '../../../shared/i18n/tlumacz.ts'
import {countryName} from '../../../shared/kraje.ts'
import {WERSJE} from '../../../shared/nowosci/index.ts'
import {mojBilet, oBilecie, saBilety} from '../../bilet.ts'
import {ekran, przelaczEkran} from '../../ekran.ts'
import {pad, type WynikHid} from '../../input/pad.ts'
import {gameIn, rememberLang} from '../../jezyk.ts'
import {sendProfile} from '../../net.ts'
import {profile, secretKey} from '../../profile.ts'
import {mozna} from '../../konto.ts'
import {reklama, wydawca} from '../../reklamy.ts'
import {openPanel, toast, ui} from '../../state.ts'
import {uslugi} from '../../uslugi.ts'
import {kopiujLink, linkZaproszenia} from '../../zaproszenie.ts'
import Arkusz from '../Arkusz.vue'
import Dzwiek from '../Dzwiek.vue'
import Flaga from '../Flaga.vue'
import Ikona from '../Ikona.vue'
import KodPostaci from '../konto/KodPostaci.vue'
import Kraje from '../Kraje.vue'
import {swieze} from '../nowosci.ts'
import Przelacznik from '../Przelacznik.vue'
import {guzik, sony} from '../guzikiPada.ts'
import {STEROWANIE} from '../sterowanie.ts'
import {uklad} from '../uklad.ts'

const JAKOSC = [
  [null, tr('Sama dobierze')],
  ['niska', tr('Niska')],
  ['wysoka', tr('Wysoka')]
] as const

const BRZEG = [
  [1, tr('Powoli')],
  [2, tr('Zwyczajnie')],
  [3, tr('Szybko')]
] as const

// --- Kraj ---

const kraje = useTemplateRef('kraje')
const nazwaKraju = computed(() => countryName(profile.country, locale()) || tr('Nie powiem'))
function wybierzKraj(kod: string): void {
  profile.country = kod
  sendProfile()
}

// --- Pad ---

const info = ref(pad.stan.pad)
const koniec: (() => void)[] = []
onMounted(() => {
  koniec.push(
    pad.on('polaczono', p => (info.value = p)),
    pad.on('rozlaczono', () => (info.value = pad.stan.pad))
  )
})
onBeforeUnmount(() => koniec.forEach(k => k()))

const WYNIK: Record<WynikHid, string> = {
  polaczono: tr('DualSense połączony'),
  anulowano: tr('Nie wybrano pada'),
  'brak-wsparcia': tr('Ta przeglądarka obsłuży tylko przyciski. Pełny tryb działa w Chrome i Edge.'),
  'wymaga-gestu': tr('Kliknij jeszcze raz'),
  blad: tr('Pad nie odpowiada. Odłącz go i podłącz znowu.')
}
async function polacz(): Promise<void> {
  const wynik = await pad.polaczHid()
  toast(WYNIK[wynik], wynik === 'polaczono' ? 'dobrze' : 'info')
}

// --- Przenoszenie postaci ---

const pokazany = ref(false)
async function kopiuj(): Promise<void> {
  try {
    await navigator.clipboard.writeText(secretKey())
    toast(tr('Kod skopiowany'), 'dobrze')
  } catch {
    // Bez zgody na schowek zostaje przepisanie ręczne
    pokazany.value = true
  }
}
const odswiez = (): void => location.reload()

/** Link widać dopiero wtedy, gdy przeglądarka nie dała go skopiować */
const linkem = ref(false)
async function zapros(): Promise<void> {
  linkem.value = !(await kopiujLink())
}

const jak = ref<keyof typeof STEROWANIE>(document.documentElement.dataset.wejscie === 'pad' ? 'pad' : uklad.ciasno ? 'dotyk' : 'klawiatura')
/** Płytkę dotykową ma tylko pad PlayStation */
const sciaga = computed(() =>
  jak.value === 'pad' && !sony.value ? STEROWANIE.pad.filter(([k]) => k[0] !== tr('touchpad')) : STEROWANIE[jak.value]
)
</script>

<template>
  <Arkusz :tytul="tr('Ustawienia')" :podtytul="tr('Osoby w grze: {n}', {n: ui.online})">
    <section class="sekcja">
      <h3>{{ tr('Imię i wygląd') }}</h3>
      <button type="button" class="wiersz kraj" @click="openPanel({kind: 'postac'})">
        <Ikona znak="olowek" />
        <span>{{ profile.name }}</span>
        <Ikona znak="dalej" />
      </button>
    </section>

    <section class="sekcja">
      <h3>{{ tr('Konto') }}</h3>
      <button type="button" class="wiersz kraj" @click="openPanel({kind: 'konto'})">
        <Ikona :znak="ui.me?.konto ? 'gotowe' : 'klodka'" />
        <span>{{
          ui.me?.konto ? (ui.me.konto.mail ?? tr('Bezpieczna na koncie')) : mozna() ? tr('Zapisz postać na koncie') : tr('Usuń postać')
        }}</span>
        <Ikona znak="dalej" />
      </button>
    </section>

    <section v-if="saBilety()" class="sekcja">
      <h3>{{ tr('Bilet miesięczny') }}</h3>
      <button type="button" class="wiersz kraj" @click="oBilecie">
        <Ikona znak="bilet" />
        <span>{{ mojBilet() ? tr('Mój bilet') : tr('Co daje i gdzie wpisać kod') }}</span>
        <Ikona znak="dalej" />
      </button>
    </section>

    <section class="sekcja">
      <h3>{{ tr('Zagraj ze znajomymi') }}</h3>
      <p class="odstep">{{ tr('Kto wejdzie z twojego linku, zacznie niedaleko ciebie, ale na swoich dwóch wsiach.') }}</p>
      <div class="rzad">
        <button type="button" class="guzik" @click="zapros"><Ikona znak="kopiuj" /> {{ tr('Skopiuj link') }}</button>
        <input
          v-if="linkem"
          class="pole"
          readonly
          :value="linkZaproszenia()"
          :aria-label="tr('Link dla znajomych')"
          @focus="($event.target as HTMLInputElement).select()"
        />
      </div>
    </section>

    <section class="sekcja">
      <h3>{{ tr('Co nowego') }}</h3>
      <button type="button" class="wiersz kraj" @click="openPanel({kind: 'nowosci'})">
        <Ikona znak="megafon" />
        <span>{{ tr('Wersja {n}', {n: WERSJE[0]!.id}) }}: {{ tr(WERSJE[0]!.nazwa) }}</span>
        <b v-if="swieze.length" class="znaczek liczba">{{ swieze.length }}</b>
        <Ikona znak="dalej" />
      </button>
    </section>

    <section class="sekcja">
      <h3>{{ tr('Kraj') }}</h3>
      <button type="button" class="wiersz kraj" @click="kraje?.otworz()">
        <Flaga v-if="profile.country" :kraj="profile.country" :wys="30" opis="" />
        <span>{{ nazwaKraju }}</span>
        <Ikona znak="dalej" />
      </button>
      <p class="cicho">{{ tr('Flaga stoi przy twoim imieniu i widzą ją wszyscy.') }}</p>
      <Kraje ref="kraje" :kraj="profile.country" @wybor="wybierzKraj" />
    </section>

    <section class="sekcja">
      <h3>{{ tr('Język') }}</h3>
      <nav class="wybor" :aria-label="tr('Język')">
        <a
          v-for="l in LANGUAGES"
          :key="l.id"
          :href="gameIn(l.id)"
          :hreflang="l.id"
          :lang="l.id"
          :aria-current="l.id === lang() ? 'true' : undefined"
          @click="(rememberLang(l.id), l.id === lang() && $event.preventDefault())"
          ><Flaga :kraj="l.flag" :wys="18" opis="" /> {{ l.name }}</a
        >
      </nav>
    </section>

    <section class="sekcja">
      <h3>{{ tr('Dźwięk') }}</h3>
      <Dzwiek />
    </section>

    <section class="sekcja">
      <h3>{{ tr('Jakość obrazu') }}</h3>
      <div class="wybor" role="group" :aria-label="tr('Jakość obrazu')">
        <button v-for="[q, nazwa] in JAKOSC" :key="nazwa" type="button" :aria-pressed="profile.quality === q" @click="profile.quality = q">
          {{ nazwa }}
        </button>
      </div>
      <Przelacznik v-if="ekran.mozna" :wlaczony="ekran.pelny" @zmien="przelaczEkran">{{ tr('Pełny ekran') }}</Przelacznik>
    </section>

    <section class="sekcja">
      <h3>{{ tr('Krew') }}</h3>
      <div class="wybor" role="group" :aria-label="tr('Krew')">
        <button type="button" :aria-pressed="profile.blood" @click="profile.blood = true">{{ tr('Niech leci') }}</button>
        <button type="button" :aria-pressed="!profile.blood" @click="profile.blood = false">{{ tr('Konfetti i pierze') }}</button>
      </div>
    </section>

    <section class="sekcja">
      <h3>{{ tr('Jazda autem') }}</h3>
      <Przelacznik :wlaczony="profile.prowadzi" :opis="tr('Auto samo trzyma się pasa. Skręcasz, kiedy chcesz.')" @zmien="profile.prowadzi = $event">
        {{ tr('Wspomaganie skręcania') }}
      </Przelacznik>
    </section>

    <section v-if="wydawca() && (uslugi.kasa || reklama.zgoda === 'brak')" class="sekcja">
      <h3>{{ tr('Reklamy') }}</h3>
      <p v-if="reklama.zgoda === 'brak'">
        {{ ui.me?.bezReklam || !mojBilet() ? tr('Wyłączone na zawsze. Dzięki!') : tr('Wyłączone, dopóki działa bilet.') }}
      </p>
      <button v-else type="button" class="guzik" @click="openPanel({kind: 'reklamy'})">{{ tr('Wyłącz reklamy') }}</button>
    </section>

    <section class="sekcja">
      <h3>{{ tr('Prywatność') }}</h3>
      <button type="button" class="wiersz kraj" @click="openPanel({kind: 'prywatnosc'})">
        <Ikona znak="klodka" />
        <span>{{ tr('Zgody i statystyki') }}</span>
        <Ikona znak="dalej" />
      </button>
    </section>

    <section class="sekcja">
      <h3>{{ tr('Sterowanie') }}</h3>
      <div class="wybor" role="group" :aria-label="tr('Czym sterujesz')">
        <button type="button" :aria-pressed="jak === 'klawiatura'" @click="jak = 'klawiatura'">{{ tr('Klawiatura') }}</button>
        <button type="button" :aria-pressed="jak === 'dotyk'" @click="jak = 'dotyk'">{{ tr('Dotyk') }}</button>
        <button type="button" :aria-pressed="jak === 'pad'" @click="jak = 'pad'">{{ tr('Pad') }}</button>
      </div>
      <template v-if="jak === 'klawiatura'">
        <Przelacznik
          :wlaczony="profile.brzeg > 0"
          :opis="tr('Z narzędziem w ręku widok jedzie tam, gdzie mysz dotknie brzegu.')"
          @zmien="on => (profile.brzeg = on ? 2 : 0)"
          >{{ tr('Przesuwanie widoku przy brzegu ekranu') }}</Przelacznik
        >
        <div v-if="profile.brzeg" class="wybor" role="group" :aria-label="tr('Jak szybko')">
          <button v-for="[n, nazwa] in BRZEG" :key="n" type="button" :aria-pressed="profile.brzeg === n" @click="profile.brzeg = n">
            {{ nazwa }}
          </button>
        </div>
      </template>
      <ul class="klawisze">
        <li v-for="[klawisze, co] in sciaga" :key="co">
          <span>{{ tr(co) }}</span> <span class="kaps"
            ><kbd v-for="k in klawisze" :key="k">{{ tr(jak === 'pad' ? guzik(k) : k) }}</kbd></span
          >
        </li>
      </ul>
      <template v-if="jak === 'pad'">
        <p v-if="info?.zrodlo === 'hid'" class="odstep">{{ tr('DualSense działa w pełni: wibracje, spusty i światło.') }}</p>
        <p v-else-if="info && !sony" class="odstep">{{ tr('Przyciski i wibracje już działają.') }}</p>
        <p v-else class="odstep">
          {{
            info ? tr('Przyciski już działają. Wibracje i spusty wymagają jednej zgody.') : tr('Podłącz pada i naciśnij dowolny przycisk.')
          }}
        </p>
        <button v-if="info?.zrodlo !== 'hid' && sony" type="button" class="guzik" @click="polacz">
          <Ikona znak="pad" /> {{ tr('Połącz DualSense') }}
        </button>
      </template>
    </section>

    <section class="sekcja">
      <h3>{{ tr('Gra na innym urządzeniu') }}</h3>
      <p class="odstep">
        {{ tr('Skopiuj kod i wklej go na drugim urządzeniu. Kto ma kod, ten ma twoją postać, więc nikomu go nie wysyłaj.') }}
      </p>
      <div class="rzad">
        <button type="button" class="guzik" @click="kopiuj"><Ikona znak="kopiuj" /> {{ tr('Skopiuj kod') }}</button>
        <input
          v-if="pokazany"
          class="pole"
          readonly
          :value="secretKey()"
          :aria-label="tr('Twój kod')"
          @focus="($event.target as HTMLInputElement).select()"
        />
      </div>
      <KodPostaci class="kod" @gotowe="odswiez" />
    </section>
  </Arkusz>
</template>

<style scoped>
.kraj {
  --ikona: 20px;
  margin-bottom: 9px;
  font: 730 23px/1.05 var(--napis);
}

.kraj span {
  flex: 1;
}

nav.wybor {
  flex-wrap: wrap;
}

nav.wybor a {
  display: flex;
  flex: 1;
  align-items: center;
  justify-content: center;
  gap: 10px;
  min-height: 44px;
  padding: 4px 12px;
  border-radius: 8px;
  corner-shape: bevel;
  color: var(--szary);
  font: 720 20px/1 var(--napis);
  text-decoration: none;
}

nav.wybor a:hover {
  color: var(--druk);
}

nav.wybor a[aria-current] {
  background: #fff;
  color: var(--druk);
  box-shadow: 0 3px 0 var(--linia);
}

.klawisze {
  margin: 10px 0;
}

.klawisze li {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  min-height: 38px;
}

.kaps {
  display: flex;
  flex: none;
  gap: 4px;
}

kbd {
  min-width: 28px;
  padding: 4px 7px 3px;
  border-radius: 6px;
  corner-shape: bevel;
  background: #fff;
  box-shadow:
    inset 0 0 0 1.5px rgb(29 53 96 / 0.2),
    0 3px 0 var(--linia);
  font: 720 18px/1 var(--napis);
  text-align: center;
}

.odstep {
  margin-bottom: 10px;
}

.kod {
  margin-top: 10px;
}

.pole {
  flex: 1;
  min-width: 0;
}

.guzik {
  --ikona: 20px;
}
</style>
