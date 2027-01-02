<script setup lang="ts">
import {computed} from 'vue'
import type {Rada} from '../../../shared/rady.ts'
import Bryla from '../Bryla.vue'
import Ikona from '../Ikona.vue'
import Model from '../Model.vue'
import {cenaRady, slowaRady, zysk} from '../poziom.ts'
import Rzecz from '../Rzecz.vue'

/** Jedna rada: co zrobić, ile to da i przycisk, który prowadzi tam, gdzie się to robi. Pierwsza daje najwięcej, więc jest żółta. */
const props = defineProps<{r: Rada; pierwsza?: boolean}>()
const s = computed(() => slowaRady(props.r))
const ile = computed(() => zysk(props.r))
</script>

<template>
  <li class="rada" :class="pierwsza ? 'plakat' : 'sciete'">
    <span class="obraz">
      <Rzecz v-if="'rzecz' in s.obraz" :id="s.obraz.rzecz" :wys="72" />
      <Model v-else-if="'budynek' in s.obraz" :budynek="s.obraz.budynek" :szer="80" :wys="76" />
      <Bryla v-else :znak="s.obraz.bryla" :wys="72" />
    </span>
    <div class="slowa">
      <h4>{{ s.tytul }}</h4>
      <p>{{ s.opis }}</p>
    </div>
    <div class="dol">
      <b v-if="ile" class="zysk liczba">{{ ile }}</b>
      <span v-if="s.cena" class="cena liczba">{{ cenaRady(s.cena) }}</span>
      <button
        v-if="s.guzik"
        type="button"
        class="guzik"
        :class="{pelny: pierwsza}"
        :data-start="pierwsza || undefined"
        @click="s.guzik.rob"
      >
        <Ikona :znak="s.guzik.ikona" /> {{ s.guzik.tekst }}
      </button>
    </div>
  </li>
</template>

<style scoped>
.rada {
  --faza: 12px;
  --ikona: 18px;
  display: grid;
  grid-template-columns: 80px minmax(0, 1fr);
  gap: 2px 12px;
  padding: 10px 14px 10px 10px;
}

.rada.sciete {
  background: #fff;
  box-shadow: 0 3px 0 var(--linia);
}

.rada.plakat {
  padding-block: 13px 12px;
}

.obraz {
  display: grid;
  place-items: center;
  align-self: start;
  width: 80px;
  height: 76px;
}

h4 {
  margin: 4px 0 0;
  font: 780 23px/1 var(--napis);
  text-wrap: balance;
}

/* Moneta na żółtym zlałaby się z tłem */
.plakat .obraz {
  border-radius: 12px;
  corner-shape: bevel;
  background: rgb(255 255 255 / 0.5);
}

.plakat h4 {
  font-size: 27px;
  font-weight: 820;
}

p {
  margin-top: 4px;
  font-size: 15.5px;
  line-height: 1.3;
  text-wrap: pretty;
}

.dol {
  display: flex;
  grid-column: 1 / -1;
  flex-wrap: wrap;
  align-items: center;
  gap: 6px 8px;
  margin-top: 4px;
}

/* Zielone jest to, co przybywa; karton zostaje dla ceny */
.zysk {
  padding: 7px 11px 6px;
  border-radius: 7px;
  corner-shape: bevel;
  background: var(--nowe);
  color: #fff;
  font: 800 21px/1 var(--napis);
}

.cena {
  padding: 7px 10px 6px;
  border-radius: 7px;
  corner-shape: bevel;
  background: var(--karton);
  box-shadow: 0 2px 0 var(--karton-c);
  font: 760 19px/1 var(--napis);
}

.guzik {
  margin-left: auto;
  padding-inline: 12px;
  font-size: 19px;
}
</style>
