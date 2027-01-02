<script setup lang="ts">
import {computed, onBeforeUnmount, onMounted, ref, watch} from 'vue'
import {BUILD_RANGE, MAX_MARGIN} from '../../../shared/balance.ts'
import {gotowy, zwrotZa} from '../../../shared/budowy.ts'
import {buildingType} from '../../../shared/catalog/buildings.ts'
import {fullIncome, tradeOf} from '../../../shared/czynsz.ts'
import {locale, say, tr} from '../../../shared/i18n/tlumacz.ts'
import type {BuildingDetails} from '../../../shared/protocol.ts'
import {czemuPusto} from '../../../shared/lokatorzy.ts'
import {budynekPogoda, nadWoda, powody, wagiOf, zjawisko} from '../../../shared/skutki.ts'
import {isOpen} from '../../../shared/skutki-budynkow.ts'
import {postepBudowy, type WycenaBudowy} from '../../../shared/surowce.ts'
import {windAt, zWiatru} from '../../../shared/wiatr.ts'
import {isWater} from '../../../shared/worldgen.ts'
import {maTransport} from '../../../shared/transport.ts'
import {plotAt} from '../../../shared/ziemia.ts'
import {zamiastCeny} from '../../bilet.ts'
import {ownerColor} from '../../render/town.ts'
import {zasiegBudynku} from '../../plany/zasieg.ts'
import {act, actions, type Brama, openPanel, rzut, serverNow, ui, useTool} from '../../state.ts'
import {world} from '../../world.ts'
import {zapomnijWyceny} from '../../wyceny.ts'
import Arkusz from '../Arkusz.vue'
import Flaga from '../Flaga.vue'
import Bilet from '../Bilet.vue'
import Bryla from '../Bryla.vue'
import type {NazwaBryly} from '../bryly.ts'
import {zarobekZl} from '../budynki.ts'
import CoDaje from '../CoDaje.vue'
import Dostawy from '../Dostawy.vue'
import {nazwaBudynku, stanDostawy, zegarem} from '../dostawy.ts'
import Ikona from '../Ikona.vue'
import Model from '../Model.vue'
import Plakietka from '../Plakietka.vue'
import Szkoda from '../Szkoda.vue'
import {znaneStacje} from '../pamiec.ts'
import {kwota} from '../slowa.ts'
import {maTowar, nazwaTowaru} from '../surowce.ts'
import WBudynku from '../surowce/WBudynku.vue'
import Zbiornik from '../surowce/Zbiornik.vue'
import Transport from '../transport/Transport.vue'
import {uklad} from '../uklad.ts'
import ZBiletem from '../ZBiletem.vue'
import Zdanie from '../Zdanie.ts'

const props = defineProps<{id: number; bramka?: Brama}>()

const d = ref<BuildingDetails>()
let zegar = 0
async function odswiez(glosno = false): Promise<void> {
  const {id} = props
  const co = {t: 'budynek-info', id} as const
  const wynik = glosno ? await act(co) : await actions.act(co)
  if (id === props.id && wynik && 'building' in wynik && wynik.building) d.value = wynik.building
}
onMounted(() => {
  void odswiez(true)
  zegar = window.setInterval(() => void odswiez(), 4000)
})
onBeforeUnmount(() => clearInterval(zegar))
watch(
  () => props.id,
  () => {
    d.value = undefined
    void odswiez(true)
  }
)
const zburzony = world.on('building-gone', b => b.id === props.id && openPanel(null))
onBeforeUnmount(zburzony)

/** Zegar budowy tyka co pół sekundy, a sama budowa przychodzi z serwera raz */
const teraz = ref(serverNow())
const tyk = window.setInterval(() => (teraz.value = serverNow()), 500)
onBeforeUnmount(() => clearInterval(tyk))
const zmiana = ref(0)
const zmieniony = world.on('building', o => {
  if (o.id !== props.id) return
  zmiana.value++
  void odswiez()
})
onBeforeUnmount(zmieniony)
const budowa = computed(() => (void zmiana.value, d.value, world.buildings.get(props.id)?.budowa))
/** Sam plac: nikt tu jeszcze nie mieszka i nie pracuje, więc nie ma o czym mówić poza budową */
const plac = computed(() => budowa.value !== undefined && budowa.value.z === undefined)
const zostalo = computed(() => (budowa.value ? zegarem(budowa.value.do - teraz.value) : ''))
const zwrot = computed(() => (void zmiana.value, b.value ? zwrotZa(b.value) : 0))

const moj = computed(() => d.value !== undefined && d.value.owner === ui.me?.id)
const typ = computed(() => (d.value ? buildingType(d.value.type) : null))
const b = computed(() => (void zmiana.value, d.value, world.buildings.get(props.id)))
/** Znajomy ze zgodą stawia domy na cudzej ziemi, więc dom i działka mogą mieć różnych właścicieli */
const ziemia = computed(() => (b.value ? world.parcel(plotAt(b.value.x, b.value.y)) : undefined))
const gosc = computed(() => d.value?.owner != null && ziemia.value !== undefined && ziemia.value.owner !== d.value.owner)
const miejscowosc = computed(() => (b.value ? world.townAt(b.value.x, b.value.y) : undefined))
const daleko = computed(() => {
  const {x, y} = ui.me ?? {x: 0, y: 0}
  return b.value !== undefined && Math.hypot(b.value.x - x, b.value.y - y) > BUILD_RANGE - 6
})
const brzeg = computed(() => {
  const o = b.value
  return !!o && !!typ.value && nadWoda((x, y) => isWater(world.kind(x, y)), o.x, o.y, typ.value.size)
})
/** Co pogoda robi z tym budynkiem; przelicza się razem z resztą panelu, co cztery sekundy */
const pogoda = computed(() => {
  const o = b.value
  if (!o || !typ.value || !tradeOf(typ.value)) return {mnoznik: 1, wiersze: []}
  const land = world.biome(o.x, o.y)
  return {
    mnoznik: budynekPogoda(typ.value, land, serverNow(), brzeg.value),
    wiersze: powody(wagiOf(typ.value, brzeg.value), land, serverNow())
      .slice(0, 3)
      .map(({id, ile}) => ({id, ...zjawisko(id), procent: Math.round((ile - 1) * 100)}))
  }
})
/** Ile procent zwykłego zarobku wywiewa teraz wiatr; null, gdy budynek nie żyje z wiatru */
const wiatr = computed(() => (void teraz.value, typ.value?.wiatr ? Math.round(zWiatru(windAt(serverNow()).force) * 100) : null))
const pelny = computed(() =>
  typ.value
    ? fullIncome(typ.value) *
      (wiatr.value === null ? (typ.value.housing ? (d.value?.appeal ?? 1) : 1) : wiatr.value / 100) *
      pogoda.value.mnoznik *
      (swieze.value ? 1 + typ.value.premia! : 1)
    : 0
)
/** Smażalnia i hala działają bez dowozu, ale ze świeżą rybą zarabiają więcej */
const swieze = computed(() => !!typ.value?.premia && !!typ.value.needs?.every(g => (b.value?.stock?.[g] ?? 0) >= 1))
const ryby = computed(() => {
  const t = typ.value
  if (!t?.premia || !t.needs) return null
  const co = {co: t.needs.map(nazwaTowaru).join(', ').toLowerCase(), n: Math.round(t.premia * 100)}
  return swieze.value
    ? tr('Świeża dostawa ({co}): zarobek większy o {n}%.', co)
    : moj.value
      ? tr('Dowieź tu {co}, a zarobek wzrośnie o {n}%.', co)
      : null
})

/** Co w okolicy podnosi czynsz: to, co jest, świeci, a to, czego nie ma, podpowiada następny ruch */
const okolica = computed((): {id: NazwaBryly; nazwa: string; jest: boolean}[] => {
  const o = d.value?.around
  if (!o) return []
  return [
    {id: 'nastroj', nazwa: tr('park'), jest: o.park},
    {id: 'sklep', nazwa: tr('sklep'), jest: o.sklep},
    {id: 'stacja', nazwa: tr('przystanek'), jest: o.stacja},
    {id: 'kurort', nazwa: tr('cud'), jest: o.cud}
  ]
})
/** Ludzie wysiadają w miejscowości, a nie przy samym domu, więc liczy się każdy jej przystanek, także daleki */
const przystanek = computed(() => [...znaneStacje().values()].some(s => s.town !== null && s.town === miejscowosc.value?.id))
const pusto = computed(() => moj.value && !!typ.value?.housing && !!d.value && d.value.people < d.value.room * 0.5 && !przystanek.value)
const rada = computed(() => {
  const i = d.value
  if (!i || !typ.value || !moj.value || plac.value || !tradeOf(typ.value)) return null
  if (typ.value.housing && i.people < i.room * 0.5) return say(czemuPusto(miejscowosc.value?.population ?? 0, przystanek.value))
  if (wiatr.value !== null) return null
  if (!typ.value.housing)
    return i.income < pelny.value * 0.5 ? tr('Za mało klientów w okolicy. Postaw obok domy albo przystanek.') : null
  const brak = okolica.value.find(o => !o.jest)?.id
  if (brak === 'nastroj') return tr('Park w pobliżu podniósłby czynsz.')
  if (brak === 'sklep') return tr('Sklep w pobliżu podniósłby czynsz.')
  return brak === 'stacja' ? tr('Przystanek w pobliżu podniósłby czynsz.') : null
})

/** Przez ten budynek przechodzi towar, więc jest co w nim oglądać */
const towarowy = computed(() => !!typ.value && maTowar(typ.value))

const zamkniete = computed(() => !!typ.value?.effect && !!b.value && gotowy(b.value) && !isOpen(b.value))

/** Dokąd sięga, widać na ziemi, dopóki panel jest otwarty; policzone raz na otwarcie, bo to przegląd całej okolicy */
const kolo = computed(() => {
  const o = world.buildings.get(props.id)
  return o && typ.value && !plac.value ? zasiegBudynku(typ.value, {id: o.id, x: o.x, y: o.y, turn: o.turn ?? 0}, true) : null
})
let moje: typeof rzut.value = null
const pokazKolo = (): void => {
  if (kolo.value && !rzut.value) rzut.value = moje = {reach: kolo.value.reach}
}
const schowajKolo = (): void => {
  if (rzut.value === moje) rzut.value = null
}
watch(
  () => [props.id, d.value?.type] as const,
  () => {
    schowajKolo()
    pokazKolo()
  }
)
onBeforeUnmount(schowajKolo)

const marza = ref<number | null>(null)
const pokazana = computed(() => marza.value ?? d.value?.margin ?? 0)
async function ustalMarze(): Promise<void> {
  if (marza.value === null) return
  await act({t: 'marza', id: props.id, margin: marza.value})
  await odswiez()
  marza.value = null
}

const czeka = ref(false)
/** Kałuża z szambiarki zmienia się poza panelem, więc zagląda się do niej przy każdym odświeżeniu */
const szambo = computed(() => (d.value ? world.buildings.get(props.id)?.szambo : undefined))
async function sprzatnij(): Promise<void> {
  if (await act({t: 'sprzataj-szambo', dom: props.id})) await odswiez()
}
async function przebuduj(to: string, wycena: WycenaBudowy | undefined): Promise<void> {
  if (czeka.value) return
  czeka.value = true
  await act({t: 'ulepsz-budynek', id: props.id, to, ...(wycena && {dostawa: wycena.koszt})})
  // Także po odmowie: materiały mogły podrożeć, a następne kliknięcie ma iść z nową ceną
  zapomnijWyceny()
  await odswiez()
  czeka.value = false
}
const pewnie = ref(false)
async function zburz(): Promise<void> {
  if (!pewnie.value) {
    pewnie.value = true
    setTimeout(() => (pewnie.value = false), 3500)
    return
  }
  pewnie.value = false
  if (await act({t: 'zburz-budynek', id: props.id})) zapomnijWyceny()
}
const napisBurzenia = computed(() => {
  if (pewnie.value) return tr('Na pewno?')
  const cena = {cena: kwota(zwrot.value)}
  if (!budowa.value) return tr('Zburz, zwrot {cena}', cena)
  return budowa.value.z ? tr('Przerwij przebudowę, zwrot {cena}', cena) : tr('Przerwij budowę, zwrot {cena}', cena)
})
</script>

<template>
  <Arkusz v-if="d && typ" :tytul="tr(typ.name)" :podtytul="miejscowosc?.name">
    <template #gora>
      <div class="scena niebo">
        <Model :budynek="d.type" :szer="uklad.ciasno ? 220 : 300" :wys="uklad.ciasno ? 116 : 184" />
        <span class="wlasciciel szklo"
          ><i :style="{background: ownerColor(d.owner)}" /><Flaga v-if="!moj" :kraj="d.ownerCountry" />{{
            moj ? tr('twój budynek') : d.ownerName || tr('stoi od zawsze')
          }}</span
        >
      </div>
    </template>

    <section v-if="budowa" class="sekcja budowa">
      <h3>{{ budowa.z ? tr('Przebudowa: {co}', {co: nazwaBudynku(b!.type)}) : tr('Budowa trwa') }}</h3>
      <div
        class="postep"
        role="progressbar"
        :aria-valuenow="Math.round(postepBudowy(budowa, teraz) * 100)"
        aria-valuemin="0"
        aria-valuemax="100"
      >
        <i :style="{width: `${postepBudowy(budowa, teraz) * 100}%`}" />
      </div>
      <p class="zostalo">{{ tr('Gotowe za {czas}', {czas: zostalo}) }}</p>
      <ul v-if="budowa.dostawy.length" class="dojezdza">
        <li v-for="(q, i) in budowa.dostawy" :key="i">{{ stanDostawy(q, teraz) }}</li>
      </ul>
      <p v-if="budowa.z" class="cicho">{{ tr('Do tego czasu nikt się nie wyprowadza, a czynsz płynie jak dotąd.') }}</p>
      <CoDaje v-else :typ="typ.id" class="skutek" />
      <p v-if="plac" class="zart">{{ tr(typ.joke) }}</p>
    </section>

    <Szkoda v-if="b?.szkoda" :id="id" co="budynek" :szkoda="b.szkoda" :moja="moj" @zmiana="odswiez()" />

    <section v-if="!plac" class="sekcja">
      <ul class="fakty">
        <li v-if="tradeOf(typ)">
          <Bryla znak="moneta" :wys="44" />
          <p>
            <Zdanie v-slot="{t}" :t="tr('[{ile}] na minutę', {ile: zarobekZl(d.income)})"><b class="liczba">{{ t }}</b></Zdanie>
            <small v-if="pelny > d.income * 1.05">{{ tr('pełny da {ile}', {ile: zarobekZl(pelny)}) }}</small>
          </p>
        </li>
        <li v-if="d.room">
          <Bryla :znak="typ.housing ? 'ludzie' : 'praca'" :wys="44" />
          <p>
            <Zdanie v-slot="{t}" :t="tr('[{n}] z {z}', {n: Math.round(d.people), z: d.room})"><b class="liczba">{{ t }}</b></Zdanie>
            <small>{{
              typ.housing ? tr('{n|lokatora|lokatorów|lokatorów}', {n: d.room}) : tr('{n|pracownika|pracowników|pracowników}', {n: d.room})
            }}</small>
          </p>
        </li>
      </ul>
      <p v-if="wiatr !== null" class="cicho">{{ tr('Wieje na {n}% zarobku.', {n: wiatr}) }}</p>
      <template v-else-if="typ.housing">
        <ul class="okolica" :aria-label="tr('Okolica')">
          <li v-for="o in okolica" :key="o.id" :class="{brak: !o.jest}"><Bryla :znak="o.id" :wys="34" /> {{ o.nazwa }}</li>
        </ul>
        <p class="cicho">
          {{ tr('Okolica mnoży zarobek razy {ile}.', {ile: d.appeal.toLocaleString(locale(), {maximumFractionDigits: 2})}) }}
        </p>
      </template>
      <ul v-if="pogoda.wiersze.length" class="pogoda" :aria-label="tr('Pogoda')">
        <li v-for="z in pogoda.wiersze" :key="z.id" :class="{zle: z.procent < 0}" :title="tr(z.zdanie)">
          <Ikona :znak="z.ikona" /> {{ tr(z.nazwa) }} <b class="liczba">{{ z.procent > 0 ? '+' : '−' }}{{ Math.abs(z.procent) }}%</b>
        </li>
      </ul>
      <div v-if="szambo && moj" class="szambo">
        <p class="rada plakat">{{ tr('{kto} zostawia tu kałużę. Muchy są zachwycone, czynsz się nie zmienia.', {kto: szambo.imie}) }}</p>
        <button type="button" class="guzik" @click="sprzatnij"><Ikona znak="gotowe" /> {{ tr('Posprzątaj') }}</button>
      </div>
      <div class="co" @pointerenter="pokazKolo">
        <Plakietka :typ="typ.id" />
        <CoDaje :typ="typ.id" :bez="ryby ? ['premia'] : undefined" :szare="zamkniete" />
        <p v-if="kolo && typ.housing" class="kolo"><Ikona znak="kolko" /> {{ say(kolo.text) }}</p>
      </div>
      <p v-if="ryby" class="skutek">{{ ryby }}</p>
      <p v-if="zamkniete" class="rada plakat">{{ tr('Zamknięte, bo nikt tu nie pracuje. Dowieź ludzi albo postaw im domy.') }}</p>
      <p v-else-if="rada" class="rada plakat">{{ rada }}</p>
      <button v-if="pusto" type="button" class="guzik" @click="useTool({kind: 'stacja', layer: 'rail'})">
        <Ikona znak="stacja" /> {{ tr('Postaw przystanek') }}
      </button>
      <p v-if="gosc" class="cicho">
        {{ ziemia!.owner === ui.me?.id ? tr('Stoi na twojej ziemi.') : tr('Stoi na ziemi: {kto}.', {kto: ziemia!.ownerName}) }}
      </p>
      <p class="zart">{{ tr(typ.joke) }}</p>
    </section>

    <Zbiornik v-if="d.stacja" :d="{...d, stacja: d.stacja}" :moj="moj" />
    <WBudynku v-else-if="b && towarowy && !plac" :b="b" :moj="moj" @zmiana="odswiez()" />
    <Transport v-if="!plac && maTransport(typ)" :id="id" :bramka="bramka" />

    <template v-if="moj">
      <section v-if="d.upgrades.length" class="sekcja">
        <h3>{{ tr('Przebudowa') }} <small>{{ tr('lokatorzy zostają') }}</small></h3>
        <div v-for="u in d.upgrades" :key="u.to" class="przebudowa">
          <template v-if="zamiastCeny('budynek', u.to)">
            <b>{{ tr(buildingType(u.to).name) }}</b>
            <ZBiletem :rzecz="u.to" :cena="u.price" :poziom="buildingType(u.to).level" />
          </template>
          <Bilet
            v-else
            :opis="tr(buildingType(u.to).name)"
            :cena="u.price + (u.wycena?.koszt ?? 0)"
            :poziom="buildingType(u.to).level"
            :powod="daleko ? tr('podejdź bliżej') : u.wycena?.brak ? tr('brakuje materiałów') : undefined"
            :czeka="czeka"
            @kup="przebuduj(u.to, u.wycena)"
          >
            <Model :budynek="u.to" :szer="70" :wys="64" />
          </Bilet>
          <Dostawy v-if="u.wycena && buildingType(u.to).level <= (ui.me?.level ?? 1)" class="dostawa" :wycena="u.wycena" krotko />
        </div>
      </section>
      <section v-if="d.margin !== null && !plac" class="sekcja">
        <h3>{{ tr('Twoja prowizja') }} <span class="liczba procent">{{ Math.round(pokazana * 100) }}%</span></h3>
        <input
          type="range"
          min="0"
          :max="MAX_MARGIN"
          step="0.01"
          :value="pokazana"
          :aria-label="tr('Prowizja od każdego zakupu')"
          :aria-valuetext="tr('{n} procent', {n: Math.round(pokazana * 100)})"
          @input="marza = Number(($event.target as HTMLInputElement).value)"
          @change="ustalMarze"
        />
        <p class="cicho">{{ tr('Dolicza się do cen. Zbyt chciwy sklep klienci omijają.') }}</p>
      </section>
      <section class="sekcja rzad">
        <button v-if="b" type="button" class="guzik" @click="openPanel({kind: 'dzialka', plot: plotAt(b.x, b.y)})">
          <Ikona znak="granica" /> {{ tr('Działka i sprzedaż') }}
        </button>
        <button type="button" class="guzik grozny" :class="{pelny: pewnie}" :disabled="daleko" @click="zburz">
          <Ikona znak="burz" /> {{ napisBurzenia }}
        </button>
      </section>
    </template>
    <section v-else-if="b" class="sekcja rzad">
      <button type="button" class="guzik pelny" data-start @click="openPanel({kind: 'dzialka', plot: plotAt(b.x, b.y)})">
        <Ikona znak="granica" /> {{ tr('Czyja to ziemia i za ile') }}
      </button>
      <template v-if="gosc && ziemia!.owner === ui.me?.id">
        <button type="button" class="guzik grozny" :class="{pelny: pewnie}" :disabled="daleko" @click="zburz">
          <Ikona znak="burz" /> {{ pewnie ? tr('Na pewno?') : tr('Zburz dom gościa') }}
        </button>
        <p class="cicho">{{ tr('Połowa ceny wróci do właściciela: {kto}.', {kto: d.ownerName}) }}</p>
      </template>
    </section>
    <section v-if="miejscowosc" class="sekcja">
      <button type="button" class="guzik" @click="openPanel({kind: 'miasto', id: miejscowosc.id})">
        <Ikona znak="miasto" />
        {{ tr('{miasto}, {n} {n|mieszkaniec|mieszkańców|mieszkańców}', {miasto: miejscowosc.name, n: Math.round(miejscowosc.population)}) }}
      </button>
    </section>
  </Arkusz>
</template>

<style scoped>
.scena {
  position: relative;
  display: grid;
  flex: none;
  place-items: end center;
  padding: 16px 0 4px;
}

.wlasciciel {
  --faza: 7px;
  position: absolute;
  top: 14px;
  left: 12px;
  display: flex;
  align-items: center;
  gap: 8px;
  max-width: calc(100% - 24px);
  padding: 6px 12px 5px 10px;
  font: 700 19px/1 var(--napis);
}

.wlasciciel i {
  flex: none;
  width: 14px;
  height: 17px;
  clip-path: polygon(0 0, 100% 0, 100% 62%, 50% 100%, 0 62%);
}

.fakty {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(160px, 1fr));
  gap: 8px 14px;
}

.fakty li {
  display: flex;
  align-items: center;
  gap: 9px;
  font: 660 20px/1.05 var(--napis);
}

.fakty b {
  font-size: 28px;
  font-weight: 820;
}

small {
  color: var(--szary);
  font: 620 18px/1.05 var(--napis);
}

.fakty small {
  display: block;
}

.okolica {
  display: flex;
  flex-wrap: wrap;
  gap: 4px 14px;
  margin-top: 14px;
  font: 700 19px/1 var(--napis);
}

.okolica li {
  display: flex;
  align-items: center;
  gap: 5px;
}

.okolica .brak {
  color: var(--szary);
  filter: grayscale(1);
  opacity: 0.6;
}

.skutek {
  margin-top: 10px;
  color: var(--granat);
  font-weight: 600;
}

.co {
  display: grid;
  gap: 8px;
  justify-items: start;
  margin-top: 14px;
}

.kolo {
  --ikona: 17px;
  display: flex;
  gap: 8px;
  color: var(--granat);
  font-weight: 600;
}

.pogoda {
  --ikona: 20px;
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  margin-top: 12px;
}

.pogoda li {
  display: flex;
  align-items: center;
  gap: 7px;
  padding: 7px 11px 6px;
  border-radius: 7px;
  corner-shape: bevel;
  background: #d9efdc;
  color: #14532d;
  font: 700 18px/1 var(--napis);
}

.pogoda .zle {
  background: #fbdcd4;
  color: #7c1f12;
}

.cicho {
  margin-top: 6px;
}
.szambo .guzik {
  margin-top: 8px;
}

.rada {
  --faza: 10px;
  margin-top: 12px;
  padding: 10px 16px;
  font-weight: 560;
  line-height: 1.3;
}

.zart {
  margin-top: 12px;
  color: var(--szary);
  font-style: italic;
}

.budowa h3 {
  margin-bottom: 8px;
}

/* Taśma z placu budowy: żółte jest zrobione, a paski czekają */
.postep {
  overflow: hidden;
  height: 20px;
  border: 2px solid var(--druk);
  border-radius: 6px;
  corner-shape: bevel;
  background: repeating-linear-gradient(-45deg, #fff 0 9px, var(--linia) 9px 18px);
}

.postep i {
  display: block;
  height: 100%;
  background: var(--zolty);
  box-shadow: 2px 0 0 var(--druk);
  transition: width 0.5s linear;
}

.zostalo {
  margin-top: 7px;
  font: 760 23px/1 var(--napis);
}

.dojezdza {
  display: grid;
  gap: 3px;
  margin-top: 8px;
  font-weight: 560;
}

.dostawa {
  margin: 8px 4px 0;
}

.przebudowa + .przebudowa {
  margin-top: 18px;
}

.procent {
  font-size: 28px;
  font-weight: 820;
}

.guzik {
  --ikona: 20px;
}
</style>
