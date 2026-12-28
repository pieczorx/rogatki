<script setup lang="ts">
import {OZDOBA_LIST} from '../../../shared/catalog/ozdoby.ts'
import {tr} from '../../../shared/i18n/tlumacz.ts'
import {ozdobaModel} from '../../render/models/ozdoby/index.ts'
import {useTool} from '../../state.ts'
import Arkusz from '../Arkusz.vue'
import Obraz from '../Obraz.vue'
import {kwota} from '../slowa.ts'
</script>

<template>
  <Arkusz :tytul="tr('Drobiazgi')" szeroki>
    <section class="sekcja">
      <ul>
        <li v-for="o in OZDOBA_LIST" :key="o.id">
          <button type="button" class="wiersz" data-start @click="useTool({kind: 'ozdoba', type: o.id})">
            <Obraz :klucz="`ozdoba ${o.id}`" :ksztalt="() => ozdobaModel(o.id).shape" :szer="110" :wys="92" />
            <strong>{{ tr(o.name) }}</strong>
            <span class="liczba">{{ kwota(o.price) }}</span>
          </button>
        </li>
      </ul>
    </section>
  </Arkusz>
</template>
