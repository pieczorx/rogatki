<script setup lang="ts">
import {computed, ref, watch} from 'vue'
import {liniowy, NA_PRZYSTANI, STATEK_LIST, statekType, type StatekType, statkiIn} from '../../../shared/catalog/statki.ts'
import {buildingType} from '../../../shared/catalog/buildings.ts'
import {GOODS, type Goods} from '../../../shared/catalog/types.ts'
import {tr} from '../../../shared/i18n/tlumacz.ts'
import {FUELS, marginFor} from '../../../shared/jazda.ts'
import {cenaPojazdu} from '../../../shared/zajezdnie.ts'
import {breaksIce, glebokoscNa, iceAt, NAME_LENGTH, plywaNa, repairOf} from '../../../shared/zegluga.ts'
import {bezBiletu, zamiastCeny, zBiletem} from '../../bilet.ts'
import {morze} from '../../morze.ts'
import {statekShape} from '../../render/statki/index.ts'
import {act, openPanel, serverNow, toast, ui} from '../../state.ts'
import {world} from '../../world.ts'
import {brakiZ, mam} from '../../wyceny.ts'
import Arkusz from '../Arkusz.vue'
import Bilet from '../Bilet.vue'
import Braki from '../Braki.vue'
import CoWozi from '../CoWozi.vue'
import {mojeStatki, naDnie, wezly} from '../flotylla.ts'
import Ikona from '../Ikona.vue'
import MiaryStatku from '../MiaryStatku.vue'
import Obraz from '../Obraz.vue'
import Pasek from '../Pasek.vue'
import PodMostami from '../PodMostami.vue'
import {glebokoOf, kwota, liczba} from '../slowa.ts'
import {uklad} from '../uklad.ts'
import ZBiletem from '../ZBiletem.vue'
import ZnakBiletu from '../ZnakBiletu.vue'

/** Nabrzeże stoczni: u góry statek w całej okazałości, a pod nim reszta floty. Na przystani są same promy, za to z dowozem w cenie. */
const props = defineProps<{id?: number; station?: number}>()

const budynek = computed(() => world.buildings.get(props.id ?? -1))
const przystan = computed(() => world.stations.get(props.station ?? -1))
const lista = computed(() => (przystan.value ? NA_PRZYSTANI : statkiIn(budynek.value?.type ?? '')))
const poziom = computed(() => ui.me?.level ?? 1)
const prowizja = computed(() => (budynek.value ? marginFor(budynek.value, ui.me?.id ?? -1) : 0))
const cena = (s: StatekType): number =>
  przystan.value ? cenaPojazdu({class: 'statek', price: s.price}, false) : Math.round(s.price * (1 + prowizja.value))

const {statki, odswiez} = mojeStatki(6000)
const wraki = computed(() => statki.value?.filter(naDnie) ?? [])

/** Woda, na którą schodzi się z tej pochylni */
const woda = computed(() => {
  const b = budynek.value ?? przystan.value
  const pola: {x: number; y: number; dno: number}[] = []
  if (!b) return pola
  const r = (budynek.value ? buildingType(budynek.value.type).size : 0) + 4
  for (let y = b.y - r; y <= b.y + r; y++)
    for (let x = b.x - r; x <= b.x + r; x++) {
      const dno = glebokoscNa(morze, x, y)
      if (dno) pola.push({x, y, dno})
    }
  return pola
})
const plywaTu = (s: StatekType): boolean => woda.value.some(p => plywaNa(morze, s, p.x, p.y))
/** Kto kupuje na płyciźnie, ma o tym wiedzieć przed zapłatą */
const plytko = computed(() =>
  statek.value && woda.value.length && !plywaTu(statek.value)
    ? tr('Tu za płytko: woda ma {a}, a ten statek potrzebuje {b}.', {
        a: glebokoOf(Math.max(...woda.value.map(p => p.dno))),
        b: glebokoOf(statek.value.zanurzenie)
      })
    : null
)

const zamkniety = (s: StatekType): boolean => s.level > poziom.value || bezBiletu('statek', s.id)
/** Najlepszy z tych, które da się wziąć od razu: na co brakuje towarów, tego nie ma co podsuwać */
const wybrane = ref(
  lista.value.findLast(s => !zamkniety(s) && cena(s) <= (ui.me?.money ?? 0) && plywaTu(s) && !brakiZ(s.materials).length)?.id ??
    lista.value[0]?.id ??
    ''
)
const statek = computed(() => lista.value.find(s => s.id === wybrane.value) ?? null)
/** Za sterem gracz zabiera garstkę turystów, a pełen pokład dopiero kapitan */
const zaSterem = computed(() =>
  statek.value?.ludzi && !przystan.value ? tr('Bez kapitana: {n} {n|osoba|osoby|osób}', {n: statek.value.seats}) : null
)
const kolor = ref(statek.value?.colors[0] ?? '')
const imie = ref('')
watch(statek, s => (kolor.value = s?.colors[0] ?? ''))

const maks = {
  speed: Math.max(...STATEK_LIST.map(s => s.speed + (s.sail ?? 0))),
  range: Math.max(...STATEK_LIST.map(s => s.range ?? 0)),
  hold: Math.max(...STATEK_LIST.map(s => s.hold ?? 0))
}

const materialy = computed(() =>
  (Object.entries(statek.value?.materials ?? {}) as [Goods, number][]).map(([co, n]) => ({
    co: tr(GOODS[co].name),
    n,
    mam: Math.min(n, mam(co))
  }))
)
const braki = computed(() => brakiZ(statek.value?.materials))

/** Zimą statek utknąłby zaraz po wodowaniu, a kupujący dowiedziałby się o tym dopiero za sterem */
const skute = computed(
  () => !!statek.value && !breaksIce(statek.value) && woda.value.length > 0 && woda.value.every(p => iceAt(morze, p.x, p.y, serverNow()))
)

const czeka = ref(false)
async function kup(): Promise<void> {
  if (!statek.value) return
  czeka.value = true
  const wynik = await act({
    t: 'kup-statek',
    ...(props.station === undefined ? {shop: props.id!} : {station: props.station}),
    type: statek.value.id,
    color: kolor.value,
    name: imie.value.trim() || tr(statek.value.name)
  })
  czeka.value = false
  if (!wynik) return
  toast(tr('Butelka pękła, statek nie. Czeka na wodzie obok.'), 'dobrze')
  openPanel(wynik.id === undefined ? null : {kind: 'statek', id: wynik.id})
}
async function napraw(id: number): Promise<void> {
  if (!(await act({t: 'napraw-statek', statek: id, shop: props.id!}))) return
  toast(tr('Jak nowy. O lodzie nie rozmawiamy.'), 'dobrze')
  void odswiez()
}
</script>

<template>
  <Arkusz
    v-if="budynek || przystan"
    class="nabrzeze"
    :tytul="budynek ? tr(buildingType(budynek.type).name) : tr('Promy z dowozem')"
    :podtytul="przystan ? przystan.name : prowizja ? tr('Z prowizją {n}%', {n: Math.round(prowizja * 100)}) : tr('Bez prowizji')"
  >
    <template #gora>
      <section v-if="statek" class="okaz">
        <div class="woda">
          <Obraz
            :klucz="`statek|${statek.id}|${kolor}`"
            :ksztalt="() => statekShape(statek!.id, kolor)"
            :szer="uklad.ciasno ? 270 : 350"
            :wys="uklad.ciasno ? 120 : 160"
            widok="skos"
            :opis="tr(statek.name)"
          />
          <div class="lakiery" role="group" :aria-label="tr('Kolor kadłuba')">
            <button
              v-for="(k, i) in statek.colors"
              :key="k"
              type="button"
              :aria-pressed="kolor === k"
              :aria-label="tr('Kolor {n}', {n: i + 1})"
              :style="{'--lakier': k}"
              @click="kolor = k"
            />
          </div>
          <MiaryStatku class="miary" :typ="statek" />
        </div>
        <div class="opis">
          <h3>{{ tr(statek.name) }}</h3>
          <p>{{ tr(statek.joke) }}</p>
          <Pasek
            :nazwa="statek.sail ? tr('Pod żaglem') : tr('Prędkość')"
            :ile="statek.speed + (statek.sail ?? 0)"
            :maks="maks.speed"
            :napis="tr('{n} w.', {n: wezly(statek.speed + (statek.sail ?? 0))}, 'węzły')"
          />
          <Pasek
            v-if="statek.range"
            :nazwa="tr('Zasięg')"
            :ile="statek.range"
            :maks="maks.range"
            :napis="`${liczba(statek.range / 100)} km`"
          />
          <Pasek
            v-if="statek.hold"
            :nazwa="tr('Ładownia')"
            :ile="statek.hold"
            :maks="maks.hold"
            :napis="tr('{n} szt.', {n: statek.hold})"
          />
          <span class="drobne">
            <CoWozi :typ="statek" duze />
            <span v-if="zaSterem">{{ zaSterem }}</span>
            <span>{{ statek.fuel ? tr(FUELS[statek.fuel].name) : statek.sail ? tr('Wiatr') : tr('Wiosła') }}</span>
          </span>

          <PodMostami :key="statek.id" :typ="statek" :kolor="kolor" krotko />
          <ul v-if="materialy.length" class="materialy">
            <li v-for="m in materialy" :key="m.co" :class="{brak: m.mam < m.n}">
              <Ikona :znak="m.mam < m.n ? 'towary' : 'gotowe'" /> {{ m.co }} <b class="liczba">{{ m.mam }}/{{ m.n }}</b>
            </li>
          </ul>
          <Braki v-if="braki.length && !zamkniety(statek)" class="skad" :braki="braki" :krotko="uklad.ciasno" />
        </div>
      </section>
    </template>

    <section v-if="budynek && wraki.length" class="sekcja wraki">
      <Bilet
        v-for="w in wraki"
        :key="w.id"
        :opis="tr('Załataj: {co}', {co: w.name})"
        :cena="repairOf(statekType(w.type))"
        @kup="napraw(w.id)"
      >
        <Obraz :klucz="`statek|${w.type}|${w.color}`" :ksztalt="() => statekShape(w.type, w.color)" :szer="84" :wys="46" widok="skos" />
      </Bilet>
    </section>


    <ul v-if="lista.length > 1" class="lista">
      <li v-for="s in lista" :key="s.id">
        <button
          type="button"
          class="karta"
          :class="{zamkniety: zamkniety(s)}"
          :data-rzecz="`statek:${s.id}`"
          :aria-pressed="wybrane === s.id"
          @click="wybrane = s.id"
        >
          <ZnakBiletu v-if="zBiletem('statek', s.id)" polka="statek" :id="s.id" />
          <Obraz
            :klucz="`statek|${s.id}|${s.colors[0]}`"
            :ksztalt="() => statekShape(s.id, s.colors[0]!)"
            :szer="162"
            :wys="86"
            widok="skos"
          />
          <CoWozi class="wozi" :typ="s" />
          <span class="nazwa">{{ tr(s.name) }}</span>
          <span v-if="s.level > poziom" class="poziom"><Ikona znak="klodka" /> {{ tr('poz. {n}', {n: s.level}) }}</span>
          <b v-else class="liczba" :class="{drogi: cena(s) > (ui.me?.money ?? 0)}">{{ kwota(cena(s)) }}</b>
        </button>
      </li>
    </ul>

    <template v-if="statek" #dol>
      <p v-if="plytko" class="skute"><Ikona znak="woda" /> {{ plytko }}</p>
      <p v-else-if="skute" class="skute">
        <Ikona znak="mroz" />
        {{
          liniowy(statek)
            ? tr('Woda zamarzła. Kapitan przebije się od razu, ty popłyniesz po odwilży.')
            : tr('Woda zamarzła. Popłynie dopiero po odwilży.')
        }}
      </p>
      <input
        v-if="!zamkniety(statek)"
        v-model="imie"
        class="pole imie"
        :maxlength="NAME_LENGTH"
        :placeholder="tr('Imię na burcie: {nazwa}', {nazwa: tr(statek.name)})"
        :aria-label="tr('Imię na burcie')"
        enterkeyhint="done"
      />
      <ZBiletem
        v-if="zamiastCeny('statek', statek.id)"
        data-start
        :rzecz="`statek:${statek.id}`"
        :cena="cena(statek)"
        :poziom="statek.level"
      />
      <Bilet
        v-else
        data-start
        :opis="tr('Woduj')"
        :cena="cena(statek)"
        :poziom="statek.level"
        :powod="braki.length ? tr('brakuje materiałów') : undefined"
        :czeka="czeka"
        @kup="kup"
      />
    </template>
  </Arkusz>
</template>

<style scoped>
.okaz {
  flex: none;
}

.woda {
  position: relative;
  display: grid;
  place-items: center;
  overflow: clip;
  padding: 14px 12px 2px;
  background: linear-gradient(#d7eef7 58%, #7cc4e0 58% 62%, #4fa6cb 62%);
}

.miary {
  margin: 2px 0 9px;
}

.lakiery {
  position: absolute;
  top: 8px;
  right: 8px;
  display: grid;
  gap: 2px;
}

/* Kółko ma 26 px, ale trafia się w 40 */
.lakiery button {
  display: grid;
  place-items: center;
  width: 40px;
  height: 34px;
  padding: 0;
  border: 0;
  background: none;
}

.lakiery button::before {
  width: 26px;
  height: 26px;
  border-radius: 7px;
  corner-shape: bevel;
  background: var(--lakier);
  box-shadow:
    inset 0 2px 0 rgb(255 255 255 / 0.45),
    0 2px 0 rgb(9 18 38 / 0.35);
  content: '';
  transition: scale 0.3s var(--sprezyna);
}

.lakiery [aria-pressed='true']::before {
  outline: 3px solid #fff;
  scale: 1.12;
}

/* Na telefonie obrazek jest niski i czwarty kolor wypadałby za burtę */
@media (width < 620px) {
  .lakiery {
    grid-auto-flow: column;
    grid-template-rows: repeat(3, auto);
    direction: rtl;
  }
}

.opis {
  display: grid;
  gap: 2px;
  padding: 12px 16px;
}

.opis h3 {
  font-size: 28px;
}

.opis p {
  margin-bottom: 6px;
  font-size: 16px;
}

.drobne {
  --ikona: 17px;
  display: flex;
  flex-wrap: wrap;
  gap: 6px 16px;
  margin-top: 6px;
  font: 700 19px/1 var(--napis);
}

.drobne span {
  display: flex;
  align-items: center;
  gap: 5px;
}

.drobne .nie {
  color: var(--szary);
  text-decoration: line-through;
  opacity: 0.6;
}

.materialy {
  --ikona: 15px;
  display: flex;
  flex-wrap: wrap;
  gap: 5px 14px;
  margin-top: 8px;
  color: var(--zielen);
  font: 700 18px/1 var(--napis);
}

.materialy li {
  display: flex;
  align-items: center;
  gap: 5px;
}

.materialy .brak {
  color: var(--czerwien);
}

.skad {
  margin-top: 6px;
}

.wraki {
  display: grid;
  gap: 10px;
}


.lista {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 12px 10px;
  padding: 12px 0 14px;
  border-top: 2px solid var(--papier-c);
}

.karta {
  position: relative;
  display: grid;
  grid-template-columns: minmax(0, 1fr) auto;
  align-items: end;
  gap: 6px 8px;
  width: 100%;
  height: 100%;
  padding: 7px 11px 9px;
  border: 0;
  border-radius: 11px;
  corner-shape: bevel;
  background: #fff;
  box-shadow: 0 4px 0 var(--linia);
  text-align: left;
  transition:
    translate 0.35s var(--sprezyna),
    box-shadow 0.12s;
}

.karta .obraz {
  grid-column: 1 / -1;
  justify-self: center;
}

.karta:hover {
  translate: 0 -2px;
  box-shadow: 0 6px 0 var(--linia);
}

.karta[aria-pressed='true'] {
  background: var(--zolty);
  box-shadow: 0 4px 0 var(--zolty-c);
}

.karta:focus-visible {
  outline-offset: -4px;
}

.wozi {
  grid-column: 1 / -1;
}

.nazwa {
  font: 730 20px/0.98 var(--napis);
}

.karta b {
  font: 790 20px/1 var(--napis);
  white-space: nowrap;
}

.drogi,
.poziom {
  color: var(--szary);
}

[aria-pressed='true'] :is(.drogi, .poziom) {
  color: inherit;
}

.poziom {
  --ikona: 13px;
  display: flex;
  align-items: center;
  gap: 4px;
  font: 680 18px/1 var(--napis);
  white-space: nowrap;
}

.zamkniety .obraz {
  opacity: 0.55;
  filter: grayscale(0.75);
}

.skute {
  --ikona: 18px;
  display: flex;
  align-items: center;
  gap: 7px;
  margin-bottom: 10px;
  font: 700 18px/1.1 var(--napis);
}

.imie {
  width: 100%;
  margin-bottom: 10px;
}

/* Na telefonie przypięty statek z opisem zajmował cały arkusz i do reszty floty nie dało się dojść, więc przewija się wszystko naraz */
.ciasno .nabrzeze {
  max-height: 74dvh;
}

.ciasno .nabrzeze :deep(.papier) {
  display: block;
  overflow-y: auto;
  overscroll-behavior: contain;
}

.ciasno .nabrzeze :deep(.tresc) {
  overflow: visible;
}

.ciasno .nabrzeze :deep(footer) {
  position: sticky;
  z-index: 2;
  bottom: 0;
}

.ciasno .opis > p {
  display: none;
}

.ciasno .woda {
  padding-top: 8px;
}

.ciasno .opis {
  padding-block: 8px;
}
</style>
