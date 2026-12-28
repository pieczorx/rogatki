<script setup lang="ts">
import {computed, onBeforeUnmount, onMounted, ref} from 'vue'
import {MAYOR_VALUE, WALK_TOWN} from '../../../shared/balance.ts'
import {howLong, MAYOR_FEE, OFFICE_MS} from '../../../shared/miasta.ts'
import {GOODS, type Goods} from '../../../shared/catalog/types.ts'
import {msg, tr} from '../../../shared/i18n/tlumacz.ts'
import {NAME_LIMIT} from '../../../shared/nazwy.ts'
import type {TownDetails} from '../../../shared/protocol.ts'
import {ownerColor} from '../../render/town.ts'
import {act, actions, openPanel, serverNow, ui, useTool} from '../../state.ts'
import {world} from '../../world.ts'
import Arkusz from '../Arkusz.vue'
import Flaga from '../Flaga.vue'
import Bryla from '../Bryla.vue'
import type {NazwaBryly} from '../bryly.ts'
import Ikona from '../Ikona.vue'
import Obraz from '../Obraz.vue'
import Scena from '../Scena.vue'
import {panorama, skrzynia} from '../sceny.ts'
import Pewne from '../Pewne.vue'
import {DO_RANGI, kwota, liczba, nastepnaRanga, rangaMiasta} from '../slowa.ts'
import Tor from '../Tor.vue'
import Unia from '../Unia.vue'
import Zdanie from '../Zdanie.ts'

const props = defineProps<{id: number; pisz?: boolean}>()

const info = computed(() => world.towns.get(props.id))
const d = ref<TownDetails>()
let zegar = 0

/** Pierwsze pytanie może powiedzieć, czemu się nie udało, a ciche odświeżanie w tle już nie */
async function odswiez(glosno = false): Promise<void> {
  const wynik = glosno ? await act({t: 'miasto', town: props.id}) : await actions.act({t: 'miasto', town: props.id})
  if (wynik && 'town' in wynik && wynik.town) d.value = wynik.town
}
onMounted(() => {
  void odswiez(true)
  zegar = window.setInterval(() => void odswiez(), 4000)
})
// Po połączeniu zostaje jedna z dwóch miejscowości, a panel idzie za nią, ktokolwiek połączenie kliknął
const znikla = world.on('town-gone', (id, into) => {
  if (id === props.id) openPanel(into === null ? null : {kind: 'miasto', id: into})
})
onBeforeUnmount(() => {
  clearInterval(zegar)
  znikla()
})

const moje = computed(() => info.value != null && info.value.owner === ui.me?.id)
const ludnosc = computed(() => Math.floor(d.value?.population ?? info.value?.population ?? 0))
const ranga = computed(() => nastepnaRanga(ludnosc.value))
const naGodzine = computed(() => Math.round((d.value?.pace ?? 0) * 60))

/** Jedno zdanie o tym, co teraz trzyma miasto za kostki */
const hamulec = computed((): {ikona: NazwaBryly; tekst: string} | null => {
  const m = d.value
  if (!m) return null
  if (m.population >= m.housing * 0.97)
    return {ikona: 'dom', tekst: tr('Brakuje mieszkań. Nikt nie postawi ich sam, więc to robota dla ciebie.')}
  if (m.pace < 1)
    return {
      ikona: 'ludzie',
      tekst:
        m.population > WALK_TOWN
          ? tr('Piechotą już nikt tu nie idzie. Ludzi przywiezie pociąg.')
          : tr('Ludzie schodzą się powoli. Pociąg by przyspieszył.')
    }
  if (m.jobs > 0 && m.staff < m.jobs * 0.6) return {ikona: 'praca', tekst: tr('Fabryki czekają na ludzi. Dowieź pasażerów.')}
  if (m.mood < 0.1) return {ikona: 'nastroj', tekst: tr('Skwer albo park zatrzyma więcej przyjezdnych i podniesie czynsz.')}
  return null
})
const podpis = computed(() => {
  const co = {ranga: msg(rangaMiasta(ludnosc.value))}
  if (moje.value) return tr('{ranga}, twoje', co)
  const kto = info.value?.ownerName
  return kto ? tr('{ranga}, burmistrzuje {kto}', {...co, kto}) : tr('{ranga}, bez burmistrza', co)
})
const doRangi = computed(() => {
  if (!ranga.value) return tr('Większej rangi już nie ma.')
  const co = {ranga: DO_RANGI[ranga.value.nazwa]!, n: ranga.value.prog - ludnosc.value}
  return naGodzine.value
    ? tr('Do {ranga} brakuje {n} {n|osoby|osób|osób}, a przybywa {ile} {ile|osoba|osoby|osób} na godzinę.', {...co, ile: naGodzine.value})
    : tr('Do {ranga} brakuje {n} {n|osoby|osób|osób}.', co)
})
const towary = computed(() =>
  (Object.entries(d.value?.stock ?? {}) as [Goods, number][]).filter(([, n]) => n >= 1).map(([g, n]) => ({g, n, ...GOODS[g]}))
)

/** Burmistrzem zostaje ten, kto ma tu najwięcej: ziemi i budynków razem */
const udzialy = computed(() => (d.value?.shares ?? []).slice(0, 5))
const najwiecej = computed(() => Math.max(MAYOR_VALUE, udzialy.value[0]?.value ?? 0))
const moj = computed(() => d.value?.shares.find(s => s.id === ui.me?.id)?.value ?? 0)
const doWladzy = computed(() => Math.max(MAYOR_VALUE, (udzialy.value.find(s => s.id !== ui.me?.id)?.value ?? 0) + 1) - moj.value)
const czesc = (a: number, b: number): number => (b > 0 ? Math.min(1, a / b) : 0)

/** Tyle jeszcze świeży burmistrz nie rusza nazwy */
const nauka = computed(() => (void d.value, (info.value?.took ?? -Infinity) + OFFICE_MS - serverNow()))
/** Jedno zdanie o urzędzie: czy ktoś go zabiera, czy da się go zabrać i ile do tego brakuje */
const urzad = computed((): string => {
  const [m, t] = [d.value, info.value]
  if (!m || !t) return ''
  const {rival} = t
  const kto = rival?.name ?? t.ownerName ?? ''
  const czas = howLong((rival?.until ?? 0) - serverNow())
  if (moje.value) {
    if (rival && rival.until !== null)
      return tr('{kto} ma tu więcej o {ile}. Nadrób to w {czas}, bo stracisz urząd.', {kto, ile: kwota(rival.gap), czas})
    if (rival) return tr('{kto} ma tu więcej, ale to twoja osada i urząd zostaje przy tobie, dopóki grasz.', {kto})
    if (nauka.value > 0) return tr('Urząd jest twój, a nazwę zmienisz za {czas}.', {czas: howLong(nauka.value)})
    return tr('Z każdego biletu do tej miejscowości masz {n}%. Do tej pory {cena}.', {n: MAYOR_FEE * 100, cena: kwota(m.fees)})
  }
  if (m.safe) return tr('To osada, którą założył jej burmistrz. Dopóki {kto} gra, urzędu nie da się przejąć.', {kto: t.ownerName ?? ''})
  if (rival?.until != null)
    return rival.id === ui.me?.id
      ? tr('Masz tu najwięcej. Utrzymaj to przez {czas}, a urząd będzie twój.', {czas})
      : tr('{kto} ma tu najwięcej i przejmie urząd za {czas}.', {kto, czas})
  const cena = kwota(Math.max(1, doWladzy.value))
  return t.owner === null
    ? tr('Burmistrzem zostaje ten, czyja ziemia i domy są najwięcej warte. Brakuje ci {cena}.', {cena})
    : tr('Urząd przejmuje ten, kto przez całą dobę ma tu najwięcej. Brakuje ci {cena}.', {cena})
})

/** Trzy rzeczy, od których miasto rośnie: figurka, jedno słowo i słupek */
const wskazniki = computed((): {id: NazwaBryly; nazwa: string; ile: string; slowo: string; czesc: number; zle: boolean}[] => {
  const m = d.value
  if (!m) return []
  const wolne = Math.max(0, m.housing - ludnosc.value)
  const wakaty = Math.max(0, Math.round(m.jobs - m.staff))
  return [
    {
      id: 'dom',
      nazwa: tr('Mieszkania'),
      ile: wolne ? liczba(wolne) : tr('pełno'),
      slowo: wolne ? tr('{n|wolne|wolne|wolnych}', {n: wolne}) : tr('mieszkań brak'),
      czesc: czesc(ludnosc.value, m.housing),
      zle: czesc(ludnosc.value, m.housing) >= 0.97
    },
    {
      id: 'praca',
      nazwa: tr('Praca'),
      ile: m.jobs ? (wakaty ? liczba(wakaty) : tr('obsada')) : tr('brak', undefined, 'zakładów'),
      slowo: m.jobs ? (wakaty ? tr('{n|wakat|wakaty|wakatów}', {n: wakaty}) : tr('w komplecie')) : tr('zakładów'),
      czesc: czesc(m.staff, m.jobs),
      zle: m.jobs > 0 && m.staff < m.jobs * 0.6
    },
    {
      id: 'nastroj',
      nazwa: tr('Nastrój'),
      ile: `+${Math.round(m.mood * 100)}%`,
      slowo: tr('parki i usługi'),
      czesc: Math.min(1, m.mood),
      zle: m.mood < 0.1
    }
  ]
})
</script>

<template>
  <Arkusz
    v-if="info"
    rodzaj="miasto"
    :tytul="info.name"
    :podtytul="podpis"
    :zmiana="moje ? NAME_LIMIT.miasto : undefined"
    :nazywane="{co: {co: 'miasto', population: ludnosc}, dzieje: info}"
    :pisz="pisz"
    @nazwij="(name, price, odmowa) => act({t: 'nazwij-miasto', town: id, name, price}, odmowa)"
  >
    <template #gora>
      <Scena :klucz="`miasto:${id}:${rangaMiasta(ludnosc)}`" :ksztalt="kadr => panorama(ludnosc, id, kadr)" :wys="186">
        <p class="ludnosc szklo">
          <Zdanie v-slot="{t}" :t="tr('[{n}] {n|mieszkaniec|mieszkańców|mieszkańców}', {n: ludnosc})"><b class="liczba">{{ t }}</b></Zdanie>
        </p>
        <p v-if="d?.districts.length" class="dzielnice szklo">{{ tr('Dzielnice: {lista}', {lista: d.districts.join(', ')}) }}</p>
      </Scena>
    </template>

    <section class="sekcja">
      <Tor
        v-if="ranga"
        :ile="ludnosc - ranga.od"
        :z="ranga.prog - ranga.od"
        :opis="tr('Droga do rangi {ranga}', {ranga: msg(ranga.nazwa)})"
      />
      <p class="cicho">{{ doRangi }}</p>
    </section>

    <section v-if="d" class="sekcja">
      <ul class="wskazniki">
        <li v-for="w in wskazniki" :key="w.id" :class="{zle: w.zle}" :title="w.nazwa">
          <Bryla :znak="w.id" :wys="56" :opis="w.nazwa" />
          <b class="liczba">{{ w.ile }}</b>
          <span>{{ w.slowo }}</span>
          <i :style="{'--czesc': w.czesc}" />
        </li>
      </ul>
      <p v-if="hamulec" class="rada plakat"><Bryla :znak="hamulec.ikona" :wys="46" /> {{ hamulec.tekst }}</p>
      <ul v-if="towary.length" class="towary">
        <li v-for="t in towary" :key="t.g">
          <Obraz :klucz="`towar:${t.color}`" :ksztalt="() => skrzynia(t.color)" :szer="38" :wys="36" /> {{ tr(t.name) }}
          <b class="liczba">{{ liczba(t.n) }}</b>
        </li>
      </ul>
    </section>

    <section v-if="d?.neighbours.length" class="sekcja">
      <h3>{{ tr('Za miedzą') }}</h3>
      <ul class="sasiedzi">
        <Unia
          v-for="n in d.neighbours"
          :key="n.id"
          :town="id"
          :nazwa="info.name"
          :ludnosc="ludnosc"
          :moje="moje"
          :sasiad="n"
          @zmiana="odswiez()"
        />
      </ul>
    </section>

    <section v-if="d" class="sekcja">
      <h3>{{ tr('Kto tu rządzi') }}</h3>
      <ol v-if="udzialy.length" class="udzialy">
        <li v-for="s in udzialy" :key="s.id" :class="{ja: s.id === ui.me?.id}">
          <i :style="{background: ownerColor(s.id)}" />
          <span
            ><Flaga :kraj="s.country" /> {{ s.id === ui.me?.id ? tr('Ty') : s.name
            }}<small v-if="info.owner === s.id">{{ ` ${tr('burmistrz')}` }}</small></span
          >
          <b class="liczba">{{ kwota(s.value) }}</b>
          <u :style="{'--czesc': s.value / najwiecej, background: ownerColor(s.id)}" />
        </li>
      </ol>
      <p class="cicho">
        {{ urzad }}
        <template v-if="moje && !info.rival && nauka <= 0">{{ tr('Nazwa też zależy od ciebie: ołówek jest na tablicy.') }}</template>
      </p>
      <Pewne
        v-if="moje && info.rival"
        :opis="tr('Oddaj urząd')"
        ikona="osoba"
        :pytanie="tr('Rządzi {kto}?', {kto: info.rival.name})"
        @tak="act({t: 'oddaj-urzad', town: id})"
      />
      <div class="rzad">
        <button type="button" class="guzik pelny" data-start @click="openPanel({kind: 'budynki'})">
          <Ikona znak="budynki" /> {{ tr('Postaw budynek') }}
        </button>
        <button type="button" class="guzik" @click="useTool({kind: 'dzialka'})"><Ikona znak="granica" /> {{ tr('Kup ziemię') }}</button>
      </div>
    </section>
  </Arkusz>
</template>

<style scoped>
.ludnosc {
  --faza: 10px;
  display: flex;
  align-items: baseline;
  gap: 7px;
  padding: 5px 14px 4px 12px;
  font: 680 21px/1 var(--napis);
}

.ludnosc b {
  font-size: 36px;
  font-weight: 840;
}

.cicho {
  margin-top: 6px;
}

.dzielnice {
  --faza: 8px;
  padding: 5px 12px 4px;
  font: 660 18px/1.1 var(--napis);
}

.sasiedzi {
  display: grid;
  gap: 11px;
}

.wskazniki {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 9px;
  padding-top: 14px;
}

.wskazniki li {
  position: relative;
  display: grid;
  justify-items: center;
  gap: 2px;
  padding: 0 6px 16px;
  border-radius: 11px;
  corner-shape: bevel;
  background: #fff;
  box-shadow: 0 4px 0 var(--linia);
  font: 680 18px/1 var(--napis);
  color: var(--szary);
  text-align: center;
}

/* Figurka stoi na kafelku, a nie w nim */
.wskazniki .bryla {
  margin: -18px 0 0;
}

.wskazniki b {
  color: var(--druk);
  font-size: 28px;
  font-weight: 820;
}

.wskazniki i {
  position: absolute;
  right: 12px;
  bottom: 6px;
  left: 12px;
  height: 5px;
  background: linear-gradient(90deg, var(--zielen) calc(var(--czesc) * 100%), var(--papier-c) 0);
}

.wskazniki .zle b {
  color: var(--czerwien-c);
}

.wskazniki .zle i {
  background: linear-gradient(90deg, var(--czerwien) calc(var(--czesc) * 100%), var(--papier-c) 0);
}

.rada {
  --faza: 10px;
  display: flex;
  align-items: center;
  gap: 10px;
  margin-top: 16px;
  padding: 4px 16px 4px 8px;
  box-shadow:
    inset 0 2px 0 rgb(255 255 255 / 0.5),
    0 4px 0 var(--zolty-c);
  font-weight: 560;
  line-height: 1.3;
}

.towary {
  display: flex;
  flex-wrap: wrap;
  gap: 6px 20px;
  margin-top: 16px;
  font: 700 20px/1 var(--napis);
}

.towary li {
  display: flex;
  align-items: center;
  gap: 7px;
}

.towary b {
  font-size: 25px;
}

.guzik {
  --ikona: 20px;
}

.udzialy {
  display: grid;
  gap: 8px;
}

.udzialy li {
  position: relative;
  display: flex;
  align-items: center;
  gap: 9px;
  padding: 7px 11px 10px;
  border-radius: 8px;
  corner-shape: bevel;
  background: #fff;
  box-shadow: 0 3px 0 var(--linia);
  font: 700 21px/1 var(--napis);
}

.udzialy .ja {
  background: #fff3cf;
}

.udzialy span {
  flex: 1;
  min-width: 0;
  overflow-wrap: anywhere;
}

.udzialy small {
  color: var(--szary);
  font: 600 18px/1 var(--napis);
}

.udzialy i {
  flex: none;
  width: 17px;
  height: 21px;
  clip-path: polygon(0 0, 100% 0, 100% 62%, 50% 100%, 0 62%);
}

.udzialy u {
  position: absolute;
  bottom: 0;
  left: 0;
  width: calc(var(--czesc) * 100%);
  height: 4px;
}

.rzad {
  margin-top: 12px;
}
</style>
