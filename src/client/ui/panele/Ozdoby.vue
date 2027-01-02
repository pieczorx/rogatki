<script lang="ts">
import {reactive} from 'vue'
import type {OzdobaGroup} from '../../../shared/catalog/ozdoby.ts'

/** Półka pamięta, na czym się skończyło: kto stawia dziesiątą latarnię, nie szuka jej od nowa */
const pamiec = reactive({polka: 'latarnie' as OzdobaGroup | 'moje' | 'szukaj', szukane: '', id: ''})
</script>

<script setup lang="ts">
import {computed, nextTick, onMounted, ref, useTemplateRef, watch} from 'vue'
import {colorOf, OZDOBA_LIST, OZDOBY, type OzdobaType} from '../../../shared/catalog/ozdoby.ts'
import {poRozdziale, zamkniete} from '../../../shared/cele/rozdzialy.ts'
import {CENY, kwotaTekstem} from '../../../shared/ceny.ts'
import {locale, msg, say, tr} from '../../../shared/i18n/tlumacz.ts'
import {vulgar} from '../../../shared/slownictwo.ts'
import {bezMiejsca, moje as mojeBanery, otworzMoje} from '../../banery.ts'
import {ochronaOd, opisOchrony} from '../../../shared/zywioly.ts'
import {mojaWaluta} from '../../kasa.ts'
import {obrazOzdoby} from '../../render/models/ozdoby/index.ts'
import {openPanel, ui, useTool} from '../../state.ts'
import {uslugi} from '../../uslugi.ts'
import Arkusz from '../Arkusz.vue'
import Bilet from '../Bilet.vue'
import Bryla from '../Bryla.vue'
import {drobiazgi, GRUPY, pasuje, przelaczUlubione, zapamietaj} from '../drobiazgi.ts'
import Ikona from '../Ikona.vue'
import Kolory from '../Kolory.vue'
import Obraz from '../Obraz.vue'
import {kwota} from '../slowa.ts'
import {uklad} from '../uklad.ts'

const props = defineProps<{polka?: OzdobaGroup}>()
if (props.polka) pamiec.polka = props.polka

/** Dotyk nie ma najechania, więc pierwsze stuknięcie pokazuje, a bierze dopiero bilet na dole */
const dotyk = matchMedia('(pointer: coarse)').matches
const poziom = computed(() => ui.me?.level ?? 1)
const kasa = computed(() => ui.me?.money ?? 0)
/** Pomnik czeka na swój rozdział celów; 0 = już wolno */
const zaRozdzial = (o: OzdobaType): number => {
  const nr = poRozdziale(o.id)
  return nr > zamkniete(ui.me?.cele.ile ?? 0) ? nr : 0
}
const wolno = (o: OzdobaType): boolean => (o.level ?? 1) <= poziom.value && o.price <= kasa.value && !zaRozdzial(o)
/** Nośniki na własną grafikę kupuje się w kasie, więc mają inną cenę i najpierw pytają o grafikę */
const naPolce = (o: OzdobaType): boolean => !o.image || uslugi.banery
const cenaBanera = tr('{cena} za miesiąc', {cena: kwotaTekstem(CENY.baner[mojaWaluta()], mojaWaluta(), locale())})
const cena = (o: OzdobaType): string => (o.image ? cenaBanera : kwota(o.price))

const poKolei = OZDOBA_LIST.toSorted((a, b) => +!!a.image - +!!b.image || (a.level ?? 1) - (b.level ?? 1) || a.price - b.price)
const moje = computed(() => {
  const ids = [...drobiazgi.ulubione, ...drobiazgi.ostatnie.filter(id => !drobiazgi.ulubione.includes(id))]
  return ids.map(id => OZDOBY.get(id)).filter(o => o !== undefined)
})
const znalezione = computed(() => {
  if (!pamiec.szukane.trim()) return []
  return poKolei
    .map(o => ({o, jak: pasuje(o, pamiec.szukane)}))
    .filter(x => x.jak)
    .toSorted((a, b) => b.jak - a.jak)
    .map(x => x.o)
})
const lista = computed((): readonly OzdobaType[] =>
  (pamiec.polka === 'moje'
    ? moje.value
    : pamiec.polka === 'szukaj'
      ? znalezione.value
      : poKolei.filter(o => o.group === pamiec.polka)
  ).filter(naPolce)
)
const wybrany = computed(() => lista.value.find(o => o.id === pamiec.id) ?? lista.value.find(wolno) ?? lista.value[0])

const kolorZ = (o: OzdobaType): string => (o.tint ? drobiazgi.kolory[o.id] : undefined) ?? colorOf(o)
const napis = ref('')
const brzydki = computed(() => !!wybrany.value?.text && vulgar(napis.value))

const katalog = useTemplateRef<HTMLElement>('katalog')
const pasek = useTemplateRef<HTMLElement>('pasek')
const lupa = useTemplateRef<HTMLInputElement>('lupa')
function pokaz(): void {
  katalog.value?.querySelector('.kafel.w')?.scrollIntoView({block: 'nearest'})
  pasek.value?.querySelector('[aria-selected="true"]')?.scrollIntoView({block: 'nearest', inline: 'center'})
}
onMounted(pokaz)
watch(() => pamiec.polka, pokaz, {flush: 'post'})
async function szukaj(): Promise<void> {
  pamiec.polka = 'szukaj'
  await nextTick()
  lupa.value?.focus()
  lupa.value?.select()
}

function wez(o: OzdobaType): void {
  if (o.image) {
    openPanel({kind: 'baner', id: 0, type: o.id})
    return
  }
  if (o.text && vulgar(napis.value)) return
  const kolor = o.tint ? kolorZ(o) : undefined
  zapamietaj(o.id)
  const tekst = o.text ? napis.value.trim().slice(0, o.text) : ''
  useTool({kind: 'ozdoba', type: o.id, ...(kolor && {color: kolor}), ...(tekst && {text: tekst})})
}
function kliknij(o: OzdobaType): void {
  pamiec.id = o.id
  if (!dotyk && wolno(o)) wez(o)
}

const etykieta = (o: OzdobaType): string => {
  const co = {nazwa: msg(o.name), cena: cena(o)}
  if (zaRozdzial(o)) return tr('{nazwa}, {cena}, po {n}. rozdziale celów', {...co, n: zaRozdzial(o)})
  return (o.level ?? 1) > poziom.value ? tr('{nazwa}, {cena}, od poziomu {n}', {...co, n: o.level!}) : tr('{nazwa}, {cena}', co)
}
const gdzie = (o: OzdobaType): string | null =>
  ochronaOd(o.id)
    ? say(opisOchrony(o.id)!)
    : o.mount === 'sciana'
      ? tr('Wisi na ścianie twojego budynku')
      : o.mount === 'dach'
        ? tr('Stoi na dachu twojego budynku')
        : o.ciag
          ? tr('Przeciągnij, a stanie od razu cały ciąg')
          : o.nad
            ? tr(o.nad === 'tor' ? 'Wskaż prosty tor przy swojej działce' : 'Wskaż prostą ulicę przy swojej działce')
            : null
</script>

<template>
  <Arkusz :tytul="tr('Drobiazgi')" :podtytul="tr('Wszystko, co świeci, stoi i nie ma zdania')" szeroki>
    <template #gora>
      <nav ref="pasek" class="zakladki" data-zakladki role="tablist" :aria-label="tr('Rodzaj drobiazgu')">
        <button
          type="button"
          role="tab"
          class="znakiem"
          :aria-label="tr('Szukaj')"
          :aria-selected="pamiec.polka === 'szukaj'"
          @click="szukaj"
        >
          <Ikona znak="lupa" />
        </button>
        <button
          v-if="moje.length"
          type="button"
          role="tab"
          class="znakiem"
          :aria-label="tr('Ulubione i ostatnie')"
          :aria-selected="pamiec.polka === 'moje'"
          @click="pamiec.polka = 'moje'"
        >
          <Ikona znak="gwiazda" />
        </button>
        <button
          v-for="[id, nazwa] in GRUPY"
          :key="id"
          type="button"
          role="tab"
          :data-karta="id"
          :aria-selected="pamiec.polka === id"
          @click="pamiec.polka = id"
        >
          {{ nazwa }}
        </button>
      </nav>
      <div v-if="pamiec.polka === 'szukaj'" class="szukaj">
        <input
          ref="lupa"
          v-model="pamiec.szukane"
          class="pole"
          type="search"
          maxlength="40"
          autocomplete="off"
          spellcheck="false"
          enterkeyhint="search"
          :placeholder="tr('Na przykład: neon, ławka, krasnal')"
          :aria-label="tr('Szukaj')"
          @keydown.stop
        />
      </div>
    </template>

    <section class="sekcja">
      <p v-if="!lista.length" class="cicho pusto">
        {{
          pamiec.polka === 'szukaj' && pamiec.szukane.trim() ? tr('Nic takiego nie ma. Jeszcze.') : tr('Wpisz, czego brakuje twojej wsi.')
        }}
      </p>
      <button
        v-if="pamiec.polka === 'ulica' || pamiec.polka === 'szukaj'"
        type="button"
        class="obok"
        @click="openPanel({kind: 'drogi', pieszo: true})"
      >
        <Ikona znak="droga" /> {{ tr('Chodniki, bruk i deptaki') }} <Ikona znak="dalej" />
      </button>
      <button
        v-if="bezMiejsca.length || (pamiec.polka === 'tablice' && mojeBanery?.length)"
        type="button"
        class="obok"
        @click="otworzMoje()"
      >
        <Bryla znak="baner" :wys="34" /> {{ bezMiejsca.length ? tr('Masz zapłacony baner. Postaw go.') : tr('Moje banery') }}
        <Ikona znak="dalej" />
      </button>
      <ul ref="katalog" class="katalog">
        <li v-for="o in lista" :key="o.id" :style="{'--swiatlo': kolorZ(o)}">
          <button
            type="button"
            class="kafel"
            :class="{zamkniety: (o.level ?? 1) > poziom || zaRozdzial(o), w: o.id === wybrany?.id}"
            :aria-label="etykieta(o)"
            :data-start="o.id === wybrany?.id || undefined"
            @pointerenter="dotyk || (pamiec.id = o.id)"
            @focus="dotyk || (pamiec.id = o.id)"
            @click="kliknij(o)"
          >
            <span class="okno" :class="o.light ? 'noc' : 'niebo'">
              <Obraz
                :klucz="`ozdoba ${o.id} ${kolorZ(o)}`"
                :ksztalt="() => obrazOzdoby(o.id, kolorZ(o))"
                :szer="uklad.ciasno ? 92 : 124"
                :wys="uklad.ciasno ? 78 : 104"
                :widok="o.mount || o.text ? 'skos' : 'dom'"
              />
            </span>
            <strong>{{ tr(o.name) }}</strong>
            <span v-if="(o.level ?? 1) > poziom" class="poziom"><Ikona znak="klodka" /> {{ tr('poziom {n}', {n: o.level!}) }}</span>
            <span v-else-if="zaRozdzial(o)" class="poziom"><Ikona znak="klodka" /> {{ tr('rozdział {n}', {n: zaRozdzial(o)}) }}</span>
            <span v-else class="cena liczba" :class="{drogi: o.price > kasa}">{{ cena(o) }}</span>
          </button>
          <button
            type="button"
            class="ulubiony"
            :aria-label="tr('Ulubione: {co}', {co: msg(o.name)})"
            :aria-pressed="drobiazgi.ulubione.includes(o.id)"
            @click="przelaczUlubione(o.id)"
          >
            <Ikona znak="gwiazda" />
          </button>
        </li>
      </ul>
    </section>

    <template v-if="wybrany" #dol>
      <div class="opis">
        <div class="slowa">
          <h3 v-if="!uklad.ciasno">{{ tr(wybrany.name) }}</h3>
          <p v-if="!uklad.ciasno" class="zart">{{ tr(wybrany.joke) }}</p>
          <p v-if="gdzie(wybrany) && !uklad.lezy" class="warunek">{{ gdzie(wybrany) }}</p>
          <Kolory
            v-if="wybrany.tint"
            class="kolory"
            :kolor="kolorZ(wybrany)"
            :swiatlo="!!wybrany.light"
            @zmien="k => (drobiazgi.kolory[wybrany!.id] = k)"
          />
          <input
            v-if="wybrany.text && !uklad.lezy"
            v-model="napis"
            class="pole"
            :maxlength="wybrany.text"
            :placeholder="tr('Co ma być napisane')"
            :aria-label="tr('Co ma być napisane')"
            enterkeyhint="done"
            @keydown.stop
            @keydown.enter="wez(wybrany!)"
          />
        </div>
        <button v-if="wybrany.image" type="button" class="guzik pelny bierz" @click="wez(wybrany!)">
          {{ tr('Własna grafika') }}, {{ cenaBanera }}
        </button>
        <Bilet
          v-else
          class="bierz"
          :opis="uklad.ciasno ? tr(wybrany.name) : tr('Wskaż miejsce')"
          :cena="wybrany.price"
          :poziom="wybrany.level ?? 1"
          :powod="
            brzydki
              ? tr('Tego na tablicy nie napiszemy. Dzieci czytają.')
              : zaRozdzial(wybrany)
                ? tr('Po {n}. rozdziale celów', {n: zaRozdzial(wybrany)})
                : undefined
          "
          @kup="wez(wybrany!)"
        />
      </div>
    </template>
  </Arkusz>
</template>

<style scoped>
.zakladki {
  flex: none;
  padding: 0 8px;
}

.zakladki .znakiem {
  --ikona: 21px;
  flex: 0 0 48px;
  display: grid;
  place-items: center;
}

.szukaj {
  flex: none;
  padding: 10px 16px 2px;
}

.pusto {
  padding: 18px 4px;
  font-size: 17px;
}

.katalog {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(136px, 1fr));
  gap: 12px 10px;
}

.katalog li {
  position: relative;
}

.obok {
  --ikona: 22px;
  display: flex;
  align-items: center;
  gap: 9px;
  width: 100%;
  min-height: 48px;
  margin-bottom: 16px;
  padding: 8px 12px;
  border: 0;
  border-radius: 3px;
  background: var(--karton);
  box-shadow: 0 3px 0 var(--karton-c);
  color: var(--druk);
  font: 720 20px/1 var(--napis);
  text-align: left;
}

.obok .ikona:last-child {
  --ikona: 16px;
  margin-left: auto;
}

.kafel {
  display: grid;
  grid-template-rows: auto 1fr;
  gap: 5px;
  width: 100%;
  height: 100%;
  padding: 0 0 9px;
  border: 0;
  border-radius: 11px;
  corner-shape: bevel;
  background: #fff;
  color: var(--druk);
  box-shadow: 0 4px 0 var(--linia);
  text-align: left;
  transition:
    translate 0.3s var(--sprezyna),
    box-shadow 0.12s;
}

.kafel.w {
  box-shadow:
    0 0 0 3px var(--zolty),
    0 6px 0 var(--zolty-c);
}

.kafel:hover {
  translate: 0 -2px;
}

.kafel:active {
  translate: 0 3px;
  transition-duration: 0.05s;
}

.okno {
  display: grid;
  place-items: end center;
  overflow: hidden;
  padding: 9px 0 6px;
  border-radius: 11px 11px 0 0;
  corner-shape: bevel;
}

/* Lampę kupuje się po zmroku: za nią poświata w jej własnym kolorze, a pod nią plama na ziemi */
.noc {
  background:
    radial-gradient(ellipse 46% 13% at 50% 91%, color-mix(in oklab, var(--swiatlo), transparent 25%), transparent),
    radial-gradient(circle at 50% 46%, color-mix(in oklab, var(--swiatlo), transparent 38%), transparent 62%),
    linear-gradient(#141d3d, #26345f 76%, #1b2543 0);
}

.ulubiony {
  --ikona: 20px;
  position: absolute;
  top: 0;
  right: 0;
  display: grid;
  place-items: center;
  width: 44px;
  height: 44px;
  padding: 0;
  border: 0;
  background: none;
  color: rgb(255 255 255 / 0.55);
  filter: drop-shadow(0 1px 1px rgb(10 20 45 / 0.55));
  transition:
    color 0.12s,
    scale 0.3s var(--sprezyna);
}

.ulubiony:hover {
  color: #fff;
  scale: 1.12;
}

.ulubiony[aria-pressed='true'] {
  color: var(--zolty);
}

strong {
  padding: 2px 10px 0;
  font: 740 20px/0.98 var(--napis);
  text-wrap: balance;
}

.cena,
.poziom {
  --ikona: 14px;
  display: inline-flex;
  align-items: center;
  justify-self: start;
  gap: 6px;
  margin-left: 10px;
  padding: 5px 9px 3px;
  border-radius: 5px;
  corner-shape: bevel;
  background: var(--karton);
  box-shadow: 0 2px 0 var(--karton-c);
  font: 780 20px/1 var(--napis);
}

.cena.drogi {
  background: var(--papier-c);
  box-shadow: none;
  color: var(--czerwien-c);
}

.poziom {
  padding-left: 0;
  background: none;
  box-shadow: none;
  color: var(--szary);
  font-weight: 660;
}

.zamkniety strong {
  color: var(--szary);
}

.zamkniety .okno {
  filter: grayscale(0.75);
  opacity: 0.6;
}

.opis {
  display: grid;
  grid-template-columns: 1fr minmax(220px, 280px);
  gap: 8px 18px;
  align-items: center;
}

.slowa {
  display: grid;
  gap: 5px;
  min-width: 0;
}

.zart {
  color: var(--szary);
  font-size: 15px;
  font-style: italic;
}

.warunek {
  color: var(--granat);
  font-weight: 600;
  font-size: 15px;
}

.ciasno .katalog {
  grid-template-columns: repeat(auto-fill, minmax(100px, 1fr));
  gap: 9px 8px;
}

.ciasno strong {
  font-size: 18px;
}

.ciasno .cena,
.ciasno .poziom {
  font-size: 18px;
}

.ciasno .opis {
  grid-template-columns: 1fr;
}

/* Na telefonie próbki jadą w bok jednym rzędem, żeby kafle miały gdzie żyć */
.ciasno .kolory :deep(.probki) {
  flex-wrap: nowrap;
  overflow-x: auto;
  scrollbar-width: none;
}

.lezy .bierz {
  min-height: 48px;
}
</style>
