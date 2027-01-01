<script setup lang="ts">
import {computed, onBeforeUnmount, ref, watch} from 'vue'
import type {Sposob, StanKonta} from '../../../shared/konto.ts'
import {locale, tr} from '../../../shared/i18n/tlumacz.ts'
import {mojBilet, mowiOBilecie, oBilecie} from '../../bilet.ts'
import {idziePoBilet} from '../../bilet-zakup.ts'
import {konto, mozna, odepnij, odNowa, przejdz, stanKonta, usunWszystko, wyloguj, wylogujTutaj} from '../../konto.ts'
import {openPanel, serverNow, ui} from '../../state.ts'
import {profile} from '../../profile.ts'
import {uslugi} from '../../uslugi.ts'
import Arkusz from '../Arkusz.vue'
import Ikona from '../Ikona.vue'
import HasloKonta from '../konto/HasloKonta.vue'
import Logowanie from '../konto/Logowanie.vue'
import Miniatura from '../Miniatura.vue'
import Pewne from '../Pewne.vue'
import Znaczek from '../Znaczek.vue'

const moje = computed(() => ui.me?.konto ?? null)
/** Trwa wybór między dwiema postaciami: nic innego nie ma teraz znaczenia */
const wybiera = computed(() => konto.krok === 'wybor')

const NAZWY: Record<Sposob, string> = {mail: tr('Kod na e-mail'), google: 'Google', facebook: 'Facebook'}
/** Adres da się dołożyć zawsze: tak zmienia się stary na nowy */
const podpiete = computed(() => (moje.value?.ways ?? []).filter((w): boolean => w !== 'mail'))
const brakuje = computed(() => (['google', 'facebook', 'mail'] as const).some(w => uslugi[w] && !podpiete.value.includes(w)))
const dodaje = ref(false)
const ustawia = ref(false)
/** W panelu stoi już formularz, więc odmowa jest w nim, a nie na samym dole */
const formularz = computed(() => dodaje.value || ustawia.value || konto.krok === 'kod' || konto.krok === 'reset')

const naPoczatku = computed(() => konto.krok === 'sposoby' || konto.krok === 'zaloz')
// Kto idzie po bilet, zwykle nie ma jeszcze konta
if (idziePoBilet() && konto.krok === 'sposoby') przejdz('zaloz')

const moj = computed(() => {
  const b = mojBilet()
  if (!b) return null
  const data = new Intl.DateTimeFormat(locale(), {day: 'numeric', month: 'long'}).format(b.until)
  return b.abonament?.stan === 'trwa' ? tr('odnowi się: {data}', {data}) : tr('działa do: {data}', {data})
})

const stan = ref<StanKonta>({sposoby: [], urzadzenia: [], haslo: false})
// Serwer przysyła konto od nowa po każdej zmianie, także zrobionej na innym urządzeniu
watch(
  moje,
  async ma => {
    dodaje.value = ustawia.value = false
    if (ma) stan.value = await stanKonta().catch(() => stan.value)
  },
  {immediate: true}
)
async function zmien(run: Promise<StanKonta | null>): Promise<void> {
  stan.value = (await run) ?? stan.value
}
/** Otwarty jest jeden formularz naraz, i to bez odmowy z poprzedniego */
function otworz(co: 'adres' | 'haslo' | null): void {
  konto.blad = ''
  dodaje.value = co === 'adres'
  ustawia.value = co === 'haslo'
}
function poHasle(s: StanKonta): void {
  stan.value = s
  otworz(null)
}

/** Hasło działa tylko z adresem, więc bez ostatniego znika */
const zHaslem = (way: StanKonta['sposoby'][number]): boolean =>
  stan.value.haslo && way.kind === 'mail' && stan.value.sposoby.filter(w => w.kind === 'mail').length === 1

const DZIEN = new Intl.RelativeTimeFormat(locale(), {numeric: 'auto'})
const kiedy = (at: number): string => DZIEN.format(-Math.floor((serverNow() - at) / 86_400_000), 'day')

// Rozpoczęty wybór zostaje: serwer pamięta go przez pół godziny
onBeforeUnmount(() => konto.krok !== 'wybor' && konto.krok !== 'kod' && odNowa())
</script>

<template>
  <Arkusz
    :tytul="wybiera ? tr('Dwie postacie') : tr('Konto')"
    :podtytul="moje || wybiera ? undefined : tr('Teraz gra tylko ta przeglądarka')"
  >
    <section v-if="wybiera" class="sekcja"><Logowanie /></section>

    <!-- Między jedną postacią a drugą -->
    <template v-else-if="!ui.me" />

    <template v-else-if="moje">
      <section class="sekcja kto">
        <span class="obraz"><Miniatura :look="profile.look" glowa /></span>
        <div>
          <b>{{ profile.name }}<Znaczek :bilet="!!mojBilet()" /></b>
          <span v-if="moje.mail" class="cicho">{{ moje.mail }}</span>
          <span class="bezpieczna"><Ikona znak="gotowe" /> {{ tr('Bezpieczna na koncie') }}</span>
        </div>
      </section>

      <section v-if="mowiOBilecie()" class="sekcja">
        <button type="button" class="wiersz" @click="oBilecie">
          <Ikona znak="bilet" />
          <span class="nazwa">{{ tr('Bilet miesięczny') }} <small v-if="moj">{{ moj }}</small></span>
          <Ikona znak="dalej" />
        </button>
      </section>

      <section class="sekcja">
        <h3>{{ tr('Logujesz się przez') }}</h3>
        <ul class="sposoby">
          <li v-for="way in stan.sposoby" :key="way.id" class="wiersz">
            <Ikona znak="gotowe" />
            <span class="nazwa">{{ NAZWY[way.kind] }} <small v-if="way.mail">{{ way.mail }}</small></span>
            <Pewne
              v-if="stan.sposoby.length > 1"
              ikona="kosz"
              :opis="tr('Odepnij')"
              :pytanie="zHaslem(way) ? tr('Tak, razem z hasłem') : tr('Tak, odepnij')"
              :disabled="konto.czeka"
              @tak="zmien(odepnij(way.id))"
            />
          </li>
          <li v-if="stan.haslo && uslugi.mail" class="wiersz">
            <Ikona znak="gotowe" />
            <span class="nazwa">{{ tr('Hasło') }} <small>{{ tr('razem z e-mailem') }}</small></span>
            <button v-if="!formularz" type="button" class="guzik maly" :disabled="konto.czeka" @click="otworz('haslo')">
              {{ tr('Zmień') }}
            </button>
          </li>
        </ul>
        <Logowanie v-if="konto.krok === 'kod' || konto.krok === 'reset'" class="dodaj" :bez="podpiete" />
        <HasloKonta v-else-if="ustawia" class="dodaj" :zmiana="stan.haslo" @gotowe="poHasle" @zostaw="otworz(null)" />
        <Logowanie v-else-if="dodaje" class="dodaj" :bez="podpiete" />
        <div v-else class="rzad dodaj">
          <button v-if="uslugi.mail && moje.mail && !stan.haslo" type="button" class="guzik" @click="otworz('haslo')">
            <Ikona znak="klodka" /> {{ tr('Ustaw hasło') }}
          </button>
          <button v-if="brakuje" type="button" class="guzik" @click="otworz('adres')">
            <Ikona znak="plus" /> {{ tr('Dodaj inny sposób') }}
          </button>
        </div>
        <p v-if="uslugi.mail && !moje.mail && !formularz" class="cicho dodaj">{{ tr('Chcesz wchodzić hasłem? Najpierw dodaj e-mail.') }}</p>
      </section>

      <section class="sekcja">
        <h3>{{ tr('Urządzenia') }}</h3>
        <ul>
          <li v-for="u in stan.urzadzenia" :key="u.id">
            <div class="wiersz">
              <Ikona :znak="u.tu ? 'osoba' : 'telefon'" />
              <span class="nazwa">{{ u.name }} <small>{{ u.tu ? tr('to urządzenie') : kiedy(u.seen) }}</small></span>
              <button v-if="!u.tu" type="button" class="guzik maly" :disabled="konto.czeka" @click="zmien(wyloguj(u.id))">
                {{ tr('Wyloguj') }}
              </button>
            </div>
          </li>
        </ul>
        <div class="wyloguj">
          <Pewne
            v-if="stan.urzadzenia.length > 2"
            ikona="klodka"
            :opis="tr('Wyloguj wszystkie inne')"
            :pytanie="tr('Tak, zostaje tylko to')"
            @tak="zmien(wyloguj('inne'))"
          />
          <Pewne ikona="wysiadz" :opis="tr('Wyloguj się tutaj')" :pytanie="tr('Tak, wychodzę')" @tak="wylogujTutaj" />
        </div>
      </section>
    </template>

    <section v-else-if="mozna()" class="sekcja gosc">
      <p v-if="konto.wylogowano" class="uwaga" role="status">
        <Ikona znak="klodka" /> {{ tr('To urządzenie zostało wylogowane. Zaloguj się, żeby wrócić do swojej postaci.') }}
      </p>
      <p v-else-if="naPoczatku && idziePoBilet()">{{ tr('Najpierw konto, a zaraz po nim kasa z biletem.') }}</p>
      <p v-else-if="naPoczatku">
        {{ tr('Z kontem twoja postać przeżyje czyszczenie ciasteczek, nowy telefon i kota na klawiaturze.') }}
      </p>
      <Logowanie />
    </section>

    <section v-else class="sekcja gosc">
      <p>{{ tr('Na tym serwerze nie ma logowania. Postać mieszka w tej przeglądarce, a przeniesiesz ją kodem.') }}</p>
      <button type="button" class="guzik" @click="openPanel({kind: 'ustawienia'})">
        <Ikona znak="ustawienia" /> {{ tr('Ustawienia') }}
      </button>
    </section>

    <section v-if="!wybiera && konto.krok !== 'kod'" class="sekcja usun">
      <p v-if="konto.blad && moje && !formularz" class="uwaga" role="alert">{{ konto.blad }}</p>
      <Pewne
        ikona="kosz"
        :opis="moje ? tr('Usuń konto i postać') : tr('Usuń postać')"
        :pytanie="tr('Usuń na zawsze')"
        :disabled="konto.czeka"
        @tak="usunWszystko"
      />
      <p class="cicho">{{ tr('Znikają imię, pieniądze, pociągi, znajomi i wiadomości. Domy zostają, a ziemia idzie na sprzedaż.') }}</p>
      <p v-if="uslugi.kasa" class="cicho">
        {{
          tr(
            'Za niewykorzystane dni banerów i biletu pieniądze wracają do ciebie, a za baner bez akceptacji cała kwota. Bilet przestaje się odnawiać. Wyłączone reklamy przepadają.'
          )
        }}
      </p>
    </section>
  </Arkusz>
</template>

<style scoped>
.kto {
  display: flex;
  align-items: center;
  gap: 14px;
}

.obraz {
  flex: none;
  width: 92px;
  height: 92px;
  overflow: hidden;
  border-radius: 12px;
  background: #cfe4ea;
  corner-shape: bevel;
}

.kto div {
  display: grid;
  gap: 3px;
  min-width: 0;
}

.kto b {
  font: 800 30px/0.95 var(--napis);
  overflow-wrap: anywhere;
}

.bezpieczna {
  --ikona: 18px;
  display: flex;
  align-items: center;
  gap: 6px;
  color: var(--zielen-c);
  font: 720 19px/1 var(--napis);
}

.sposoby {
  display: grid;
  gap: 8px;
}

.sposoby .wiersz {
  flex-wrap: wrap;
  margin: 0;
}

/* Na wąskim telefonie pytanie o zgodę schodzi pod nazwę, zamiast ją zasłonić */
.sposoby .nazwa {
  flex-basis: 140px;
}

.sposoby .wiersz > .ikona {
  color: var(--zielen-c);
}

.dodaj {
  margin-top: 13px;
}

li + li .wiersz {
  margin-top: 8px;
}

.nazwa {
  flex: 1;
  min-width: 0;
  font: 720 21px/1.05 var(--napis);
}

small {
  display: block;
  color: var(--szary);
  font: 500 15px/1.2 var(--tekst);
}

.maly {
  min-height: 44px;
  margin: 0;
  font-size: 18px;
}

.wyloguj {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  margin-top: 13px;
}

.gosc {
  display: grid;
  gap: 14px;
}

.gosc .guzik {
  justify-self: start;
}

.usun {
  display: grid;
  gap: 8px;
}

.guzik {
  --ikona: 20px;
}
</style>
