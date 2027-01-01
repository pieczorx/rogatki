<script setup lang="ts">
import Kasa from './bilet/Kasa.vue'
import Perony from './bilet/Perony.vue'
import Pytania from './bilet/Pytania.vue'
import Rozklad from './bilet/Rozklad.vue'
import Sklad from './bilet/Sklad.vue'
import Zostaje from './bilet/Zostaje.vue'
import {useHere} from './strona.ts'
import {TRESC_BILETU} from './tresc/bilet.ts'
import {TRESC} from './tresc/landing.ts'
import Wstawka from './Wstawka.vue'

/** Najpierw przejeżdża to, co jest na bilet, a dopiero potem mówi się o pieniądzach. Na końcu i tak jest zaproszenie do gry za darmo. */
const {lang, href} = useHere()
const t = TRESC_BILETU[lang].final
/** Ta sama krowa, co na stronie głównej */
const krowa = {adres: '/obrazy/landing/karta-krowa.webp', opis: TRESC[lang].ludzie.karty.find(k => k.id === 'krowa')!.obraz}
</script>

<template>
  <Sklad />
  <Rozklad />
  <Perony />
  <Kasa />
  <Zostaje />
  <Pytania />
  <section class="najpierw">
    <div class="srodek">
      <div>
        <h2>{{ t.tytul }}</h2>
        <p>{{ t.tekst }}</p>
        <a class="guzik wielki-guzik" :href="href('gra')">{{ t.przycisk }} <Wstawka nazwa="online" /></a>
      </div>
      <img :src="krowa.adres" :alt="krowa.opis" width="960" height="720" loading="lazy" decoding="async" />
    </div>
  </section>
</template>
