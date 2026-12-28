<script setup lang="ts">
import {OZDOBA_LIST} from '../../../shared/catalog/ozdoby.ts'
import {CENY, kwotaTekstem} from '../../../shared/ceny.ts'
import {locale, tr} from '../../../shared/i18n/tlumacz.ts'
import {mojaWaluta} from '../../kasa.ts'
import {ozdobaModel} from '../../render/models/ozdoby/index.ts'
import {openPanel, useTool} from '../../state.ts'
import {uslugi} from '../../uslugi.ts'
import Arkusz from '../Arkusz.vue'
import Obraz from '../Obraz.vue'
import {kwota} from '../slowa.ts'

/** Nośniki na własną grafikę kupuje się w kasie, więc mają inną cenę i najpierw pytają o grafikę */
const polka = OZDOBA_LIST.filter(o => !o.image || uslugi.banery)
const cenaBanera = tr('{cena} za miesiąc', {cena: kwotaTekstem(CENY.baner[mojaWaluta()], mojaWaluta(), locale())})
</script>

<template>
  <Arkusz :tytul="tr('Drobiazgi')" szeroki>
    <section class="sekcja">
      <ul>
        <li v-for="o in polka" :key="o.id">
          <button
            type="button"
            class="wiersz"
            data-start
            @click="o.image ? openPanel({kind: 'baner', id: 0, type: o.id}) : useTool({kind: 'ozdoba', type: o.id})"
          >
            <Obraz :klucz="`ozdoba ${o.id}`" :ksztalt="() => ozdobaModel(o.id).shape" :szer="110" :wys="92" />
            <strong>{{ tr(o.name) }}</strong>
            <span class="liczba">{{ o.image ? cenaBanera : kwota(o.price) }}</span>
          </button>
        </li>
      </ul>
    </section>
  </Arkusz>
</template>

<style scoped>
.liczba {
  margin-left: auto;
  white-space: nowrap;
}

/* Obok siebie nazwa i „za miesiąc” nie mieszczą się na telefonie */
@media (width < 560px) {
  .wiersz {
    display: grid;
    grid-template-columns: auto 1fr;
    row-gap: 2px;
  }

  .wiersz > :first-child {
    grid-row: 1 / 3;
  }

  strong {
    align-self: end;
  }

  .liczba {
    align-self: start;
    margin: 0;
  }
}
</style>
