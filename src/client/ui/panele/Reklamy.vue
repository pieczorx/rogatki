<script setup lang="ts">
import {computed} from 'vue'
import {CENY, kwotaTekstem} from '../../../shared/ceny.ts'
import {lang, locale, tr} from '../../../shared/i18n/tlumacz.ts'
import {PYTANIE} from '../../../strona/reklamy.ts'
import {mojBilet, oBilecie} from '../../bilet.ts'
import {kup, mojaWaluta} from '../../kasa.ts'
import {bezKonta, reklama, zmienZgode} from '../../reklamy.ts'
import {openPanel, ui} from '../../state.ts'
import {uslugi} from '../../uslugi.ts'
import Arkusz from '../Arkusz.vue'
import Ikona from '../Ikona.vue'
import ZaPieniadze from '../ZaPieniadze.vue'
import Zgoda from '../Zgoda.vue'

/** Wyłączenie reklam na zawsze i zgoda na nie; do tego panelu prowadzą ustawienia i podpowiedź po reklamie */
const kupione = computed(() => ui.me?.bezReklam === true)
/** Reklam nie ma, dopóki działa bilet */
const zBiletem = computed(() => !kupione.value && mojBilet() !== null)
const bez = computed(() => kupione.value || zBiletem.value)
const podtytul = computed(() =>
  kupione.value ? tr('Wyłączone na zawsze') : zBiletem.value ? tr('Wyłączone z biletem') : tr('Płacą za serwer')
)
const waluta = mojaWaluta()
const cena = kwotaTekstem(CENY['bez-reklam'][waluta], waluta, locale())
</script>

<template>
  <Arkusz :tytul="tr('Reklamy')" :podtytul="podtytul">
    <div class="obraz niebo" aria-hidden="true">
      <!-- Billboard przy torze: z reklamą albo, po zakupie, pusty i z gniazdem -->
      <svg viewBox="0 0 400 150">
        <path d="M0 118h400v32H0z" fill="#6fae52" />
        <path d="M0 118h400v5H0z" fill="#8cc868" />
        <path d="M112 70h12v56h-12zM276 70h12v56h-12z" fill="#6b4a30" />
        <path d="M112 70h4v56h-4zM276 70h4v56h-4z" fill="#8d6740" />
        <path d="M84 14l10-6h212l10 6v74l-10 6H94l-10-6z" fill="#1d3560" />
        <path d="M94 18h212v66H94z" :fill="bez ? '#f7f5ee' : '#f6c915'" />
        <template v-if="bez">
          <path d="M172 60c4 16 52 16 56 0z" fill="#a9794a" />
          <path d="M168 60h64l-5 6h-54z" fill="#c99a63" />
          <path d="M188 60a12 13 0 0 1 24 0z" fill="#5d6878" />
          <circle cx="212" cy="44" r="8" fill="#5d6878" />
          <path d="M219 42l10 3-10 3z" fill="#f0954a" />
          <circle cx="214" cy="42" r="1.6" fill="#fff" />
        </template>
        <template v-else>
          <text x="200" y="47" class="duzy">{{ tr('TU KRZYCZY') }}</text>
          <text x="200" y="73" class="duzy">{{ tr('REKLAMA') }}</text>
        </template>
      </svg>
    </div>

    <template v-if="kupione">
      <section class="sekcja">
        <h3>{{ tr('Cisza, spokój i gniazdo') }}</h3>
        <p>{{ tr('Google już tu nie zagląda. Tablice przy drogach zostały, bo to żarty, a nie reklamy.') }}</p>
      </section>
      <section v-if="bezKonta()" class="sekcja konto">
        <p>{{ tr('Zakup pamięta tylko ta przeglądarka. Z kontem nie przepadnie.') }}</p>
        <button type="button" class="guzik pelny" data-start @click="openPanel({kind: 'konto'})">{{ tr('Załóż konto') }}</button>
      </section>
    </template>

    <template v-else>
      <section v-if="zBiletem" class="sekcja">
        <h3>{{ tr('Cisza z biletem miesięcznym') }}</h3>
        <p>{{ tr('Dopóki bilet działa, reklam nie ma ani w grze, ani na stronie.') }}</p>
        <button type="button" class="guzik" @click="oBilecie"><Ikona znak="bilet" /> {{ tr('Mój bilet') }}</button>
      </section>
      <section v-if="uslugi.kasa" class="sekcja">
        <h3>{{ tr('Wyłącz raz, na zawsze') }}</h3>
        <ul>
          <li><Ikona znak="gotowe" /> {{ tr('Żadnych przerw i żadnych reklam obok gry') }}</li>
          <li><Ikona znak="gotowe" /> {{ tr('Skrypty Google w ogóle się nie wczytują') }}</li>
          <li><Ikona znak="gotowe" /> {{ tr('Działa wszędzie, gdzie grasz tą postacią') }}</li>
        </ul>
        <ZaPieniadze class="kup" data-start :opis="tr('Wyłącz reklamy')" :cena="cena" @click="kup('bez-reklam')" />
      </section>
      <section v-if="!zBiletem" class="sekcja">
        <template v-if="reklama.gotowe">
          <h3>{{ tr('Zgoda na reklamy') }}</h3>
          <p>{{ tr('Jest zgoda. Szczegóły zmienisz w oknie Google.') }}</p>
          <button type="button" class="guzik" @click="zmienZgode">{{ PYTANIE[lang()].zmien }}</button>
        </template>
        <Zgoda v-else class="pytanie" />
      </section>
    </template>
  </Arkusz>
</template>

<style scoped>
.obraz {
  margin: 0 -16px;
}

svg {
  display: block;
  width: 100%;
}

.duzy {
  fill: #b3261c;
  font: 800 28px/1 var(--napis);
  text-anchor: middle;
}

ul {
  --ikona: 20px;
  display: grid;
  gap: 8px;
}

li {
  display: flex;
  align-items: center;
  gap: 10px;
  line-height: 1.25;
}

li .ikona {
  flex: none;
  color: var(--zielen);
}

section > .guzik {
  margin-top: 10px;
}

.konto {
  display: grid;
  justify-items: start;
}

.pytanie {
  padding: 0;
  background: none;
  box-shadow: none;
}

.kup {
  margin-top: 14px;
}
</style>
