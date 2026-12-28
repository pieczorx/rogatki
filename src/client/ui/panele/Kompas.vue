<script setup lang="ts">
import {computed, onBeforeUnmount, onMounted, ref} from 'vue'
import {tr} from '../../../shared/i18n/tlumacz.ts'
import type {Point} from '../../../shared/geo.ts'
import {coords} from '../../../shared/wspolrzedne.ts'
import {refreshPhone} from '../../cechy/telefon.ts'
import {openPanel, phone, ui} from '../../state.ts'
import {celKompasu, celuj, type Miejsce, najblizszaStacja, szukajDomu, trop} from '../../trop.ts'
import Arkusz from '../Arkusz.vue'
import Bryla from '../Bryla.vue'
import type {NazwaBryly} from '../bryly.ts'
import Flaga from '../Flaga.vue'
import {mojeMiejsce} from '../pamiec.ts'
import {stad} from '../slowa.ts'
import Twarz from '../Twarz.vue'
import {kolorZnajomego} from '../znajomi.ts'

/** Wybór celu dla igły: miejsca na górze, bo mają je wszyscy, a pod nimi znajomi */
const tu = ref(mojeMiejsce())
const stacja = ref(najblizszaStacja())
let zegar = 0
onMounted(() => {
  void refreshPhone()
  void szukajDomu()
  zegar = window.setInterval(() => {
    tu.value = mojeMiejsce()
    stacja.value = najblizszaStacja()
  }, 1000)
})
onBeforeUnmount(() => clearInterval(zegar))

const daleko = (p: Point): string => stad(Math.hypot(p.x - tu.value.x, p.y - tu.value.y))

const miejsca = computed((): {id: Miejsce; znak: NazwaBryly; nazwa: string; opis: string; jest: boolean}[] => [
  {
    id: 'dom',
    znak: 'dom',
    nazwa: tr('Mój dom'),
    opis: trop.dom ? daleko(trop.dom) : tr('Jeszcze go nie ma. Kup coś z dachem.'),
    jest: !!trop.dom
  },
  {
    id: 'stacja',
    znak: 'stacja',
    nazwa: tr('Najbliższy przystanek'),
    opis: stacja.value ? `${stacja.value.name}, ${daleko(stacja.value)}` : tr('Żadnego jeszcze nie widać'),
    jest: !!stacja.value
  },
  {
    id: 'znacznik',
    znak: 'mapa',
    nazwa: tr('Znacznik'),
    opis: trop.znacznik ? `${coords(trop.znacznik.x, trop.znacznik.y)}, ${daleko(trop.znacznik)}` : tr('Postaw go na mapie'),
    jest: true
  }
])
const znajomi = computed(() =>
  (phone.state?.friends ?? []).toSorted((a, b) => Number(b.online) - Number(a.online) || a.name.localeCompare(b.name))
)
const kto = computed(() => ui.me?.kompas ?? null)
const cel = computed(() => (void tu.value, celKompasu()))

async function wybierz(co: Miejsce | number): Promise<void> {
  if (co === 'znacznik' && !trop.znacznik) return openPanel({kind: 'mapa'})
  await celuj(co)
  openPanel(null)
}
</script>

<template>
  <Arkusz :tytul="tr('Kompas')" :podtytul="cel ? tr('Prowadzi: {cel}', {cel: cel.nazwa}) : tr('Dokąd ma patrzeć igła?')">
    <section class="sekcja">
      <ul>
        <li v-for="(m, i) in miejsca" :key="m.id">
          <button
            type="button"
            class="cel"
            :data-start="i === 0 || undefined"
            :aria-pressed="kto === null && trop.cel === m.id"
            :disabled="!m.jest"
            @click="wybierz(m.id)"
          >
            <Bryla :znak="m.znak" :wys="50" />
            <span><strong>{{ m.nazwa }}</strong> {{ m.opis }}</span>
          </button>
        </li>
      </ul>
    </section>

    <section class="sekcja">
      <h3>{{ tr('Znajomi') }}</h3>
      <ul v-if="znajomi.length">
        <li v-for="z in znajomi" :key="z.id">
          <button type="button" class="cel" :aria-pressed="kto === z.id" @click="wybierz(z.id)">
            <Twarz :look="z.look" :kolor="kolorZnajomego(z.id)" :online="z.online" :wys="50" />
            <span
              ><strong><Flaga :kraj="z.country" /> {{ z.name }}</strong> {{ z.at ? daleko(z.at) : tr('poza grą') }}</span
            >
          </button>
        </li>
      </ul>
      <p v-else class="cicho">{{ tr('Pusto. Numerami wymieniają się tylko osoby, które stoją obok siebie.') }}</p>
      <p v-if="znajomi.length" class="cicho">{{ tr('Oni też mogą tak znaleźć ciebie. Kto nie chce, usuwa numer.') }}</p>
    </section>

    <template v-if="cel" #dol>
      <button type="button" class="guzik" @click="celuj(null)">{{ tr('Schowaj kompas') }}</button>
    </template>
  </Arkusz>
</template>

<style scoped>
.sekcja:first-child {
  margin-top: 8px;
}

ul {
  display: grid;
  gap: 8px;
}

.cel {
  display: flex;
  align-items: center;
  gap: 12px;
  width: 100%;
  min-height: 64px;
  padding: 6px 14px 6px 10px;
  border: 0;
  border-radius: 10px;
  corner-shape: bevel;
  background: #fff;
  box-shadow: 0 3px 0 var(--linia);
  text-align: left;
  transition: translate 0.35s var(--sprezyna);
}

.cel:hover:not(:disabled) {
  translate: 0 -1px;
}

.cel:active:not(:disabled) {
  translate: 0 2px;
}

.cel:disabled {
  background: var(--papier-c);
  box-shadow: none;
}

.cel[aria-pressed='true'] {
  background: #fff3cf;
  box-shadow:
    inset 0 0 0 3px var(--zolty),
    0 3px 0 var(--zolty-c);
}

.cel > span:last-child {
  display: grid;
  flex: 1;
  gap: 1px;
  min-width: 0;
  color: var(--szary);
  font: 620 18px/1.15 var(--napis);
}

strong {
  overflow: hidden;
  color: var(--druk);
  font: 760 22px/1.05 var(--napis);
  text-overflow: ellipsis;
  white-space: nowrap;
}

.cicho {
  margin-top: 8px;
}
</style>
