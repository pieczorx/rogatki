<script setup lang="ts">
import {computed, nextTick, ref} from 'vue'
import {CAR_ROADS, type RoadType, ROADS, roadType, WALKWAYS} from '../../../shared/drogi.ts'
import {tr} from '../../../shared/i18n/tlumacz.ts'
import {PRZEKROJE, type Przekroj as Profil} from '../../../shared/pasy.ts'
import {BRAMKI, cenaWezla, przekrojWezla, type TypWezla, WEZLY} from '../../../shared/wezly.ts'
import {roadPicture} from '../../render/models/nawierzchnie.ts'
import {obrazDrogi, obrazWezla} from '../../render/models/wezly.ts'
import {obrazBramek} from '../../render/myta.ts'
import {ui, useTool} from '../../state.ts'
import Arkusz from '../Arkusz.vue'
import Ikona from '../Ikona.vue'
import Obraz from '../Obraz.vue'
import Przekroj from '../Przekroj.vue'
import {kwota} from '../slowa.ts'

type Rodzaj = 'ulica' | 'aleja' | 'ekspresowka' | 'autostrada' | 'rondo' | 'wezel' | 'bramki' | 'chodnik'

const props = defineProps<{
  /** Od razu na chodnikach */
  pieszo?: boolean | undefined
}>()
const poziom = computed(() => ui.me?.level ?? 1)
const kasa = computed(() => ui.me?.money ?? 0)
const droga = (key: string): RoadType => ROADS.find(r => r.key === key)!
const ZWYKLA = przekrojWezla(0)!
const zPrzekrojow = (ok: (p: Profil) => boolean): Profil[] => PRZEKROJE.filter(ok).toSorted((a, b) => a.level - b.level)

/** Drogi, na których wybiera się tylko przekrój, bo nawierzchnia jest jedna */
const SZEROKIE: Record<'aleja' | 'ekspresowka' | 'autostrada', {droga: RoadType; profile: Profil[]; obraz: number}> = {
  aleja: {
    droga: droga('asfalt'),
    // Aleja z dwoma torami przed tą z jednym, bo to ona jest tą zwykłą
    profile: zPrzekrojow(p => p.wide > 1 && p.roads.includes('asfalt')).toSorted((a, b) => a.level - b.level || b.id - a.id),
    obraz: 4
  },
  ekspresowka: {
    droga: droga('ekspresowka'),
    profile: [ZWYKLA, ...zPrzekrojow(p => p.key === '2+1' || (p.srodek === 'bariera' && p.roads.includes('ekspresowka')))],
    obraz: 5
  },
  autostrada: {
    droga: droga('autostrada'),
    profile: [ZWYKLA, ...zPrzekrojow(p => p.srodek === 'bariera' && p.roads.includes('autostrada'))],
    obraz: 8
  }
}
/** Na ulicy wybiera się jedno i drugie: najpierw pasy, potem nawierzchnię */
const ULICZNE = [ZWYKLA, ...zPrzekrojow(p => p.wide === 1)]
const NAWIERZCHNIE = CAR_ROADS.filter(r => r.key !== 'ekspresowka' && r.key !== 'autostrada').toSorted(
  (a, b) => a.level - b.level || a.limit - b.limit
)
const CHODNIKI = WALKWAYS.toSorted((a, b) => a.level - b.level || a.cost - b.cost)
/** O ile procent raźniej, osobno dla butów i dla dwóch kółek */
const razniej = (r: RoadType): {znak: string; ile: number; opis: string}[] => {
  const {krok = 1, kolka} = r
  const buty = Math.round((krok - 1) * 100)
  const kola = Math.round(((kolka ?? krok) - 1) * 100)
  return [
    {znak: 'osoba', ile: buty, opis: tr('Pieszo o {n}% szybciej', {n: buty})},
    ...(kolka ? [{znak: 'rower', ile: kola, opis: tr('Na kółkach o {n}% szybciej niż po asfalcie', {n: kola})}] : [])
  ]
}

const zaPole = (r: RoadType, p: Profil): number => Math.round(r.cost * p.razy) * p.wide
const odPoziomu = (r: RoadType, p: Profil): number => Math.max(r.level, p.id ? p.level : 1)

const RONDA = WEZLY.filter(w => w.grupa === 'rondo')
const WEZLOWE = WEZLY.filter(w => w.grupa !== 'rondo').toSorted((a, b) => a.level - b.level)

/** Na obrazku bramki stoją na autostradzie po dwa pasy, bo tam najłatwiej je poznać */
const BRAMKI_NA = PRZEKROJE.find(p => p.srodek === 'bariera' && p.roads.includes('autostrada'))!.id

const KAFLE: readonly {id: Rodzaj; nazwa: string; klucz: string; obraz: () => ReturnType<typeof obrazDrogi>; level: number}[] = [
  {id: 'ulica', nazwa: tr('Ulica'), klucz: 'droga 4 0', obraz: () => obrazDrogi(4, 0), level: 1},
  ...(['aleja', 'ekspresowka', 'autostrada'] as const).map(id => {
    const {droga: r, profile, obraz} = SZEROKIE[id]
    return {
      id,
      nazwa: id === 'aleja' ? tr('Aleja') : tr(r.name),
      klucz: `droga ${r.id} ${obraz}`,
      obraz: () => obrazDrogi(r.id, obraz),
      level: Math.min(...profile.map(p => odPoziomu(r, p)))
    }
  }),
  {id: 'rondo', nazwa: tr('Rondo'), klucz: 'wezel rondo', obraz: () => obrazWezla('rondo'), level: RONDA[0]!.level},
  {id: 'wezel', nazwa: tr('Węzeł'), klucz: 'wezel koniczyna', obraz: () => obrazWezla('koniczyna'), level: WEZLOWE[0]!.level},
  {id: 'bramki', nazwa: tr('Bramki'), klucz: 'myto', obraz: () => obrazBramek(BRAMKI_NA, droga('autostrada').id), level: BRAMKI.level},
  {id: 'chodnik', nazwa: tr('Chodnik'), klucz: 'nawierzchnia deptak', obraz: () => roadPicture(droga('deptak').id), level: 1}
]

const wybrany = ref<Rodzaj | null>((props.pieszo ?? (ui.tool?.kind === 'droga' && roadType(ui.tool.road).foot === true)) ? 'chodnik' : null)
const profil = ref<Profil>(ZWYKLA)
const naEstakade = ref<Profil>(ZWYKLA)
const tytul = computed(() => KAFLE.find(k => k.id === wybrany.value)?.nazwa ?? tr('Drogi'))
const podtytul = computed(() => {
  if (!wybrany.value) return tr('Co budujemy?')
  if (wybrany.value === 'chodnik') return tr('Przez ulicę: same malują się pasy')
  if (wybrany.value === 'rondo') return tr('Na skrzyżowaniu albo w szczerym polu')
  return wybrany.value === 'wezel' ? tr('Drogi obok podłączają się same') : tr('Starą drogę można poszerzyć w miejscu')
})

const tresc = ref<HTMLElement>()
async function wejdz(id: Rodzaj | null): Promise<void> {
  wybrany.value = id
  await nextTick()
  // Z klawiatury i pada idzie się dalej od pierwszej pozycji, a nie od początku ekranu
  tresc.value?.querySelector<HTMLElement>('button:not(:disabled)')?.focus({preventScroll: true})
  tresc.value?.closest('.arkusz')?.scrollTo?.({top: 0})
}

const uliczne = computed(() => NAWIERZCHNIE.filter(r => !profil.value.id || profil.value.roads.includes(r.key)))
const szerokie = computed(() => {
  const w = wybrany.value
  return w === 'aleja' || w === 'ekspresowka' || w === 'autostrada' ? SZEROKIE[w] : null
})

const NAJSZYBSZA = Math.max(...CAR_ROADS.map(r => r.limit))
const TEMPO = [tr('Auto tu wlecze się'), tr('Auto tu telepie się'), tr('Auto tu jedzie'), tr('Auto tu śmiga'), tr('Auto tu pędzi')] as const
const ile = (r: RoadType): number => (r.limit - 2) / (NAJSZYBSZA - 2)
const slowo = (r: RoadType): string => TEMPO[Math.min(4, Math.floor(ile(r) * 5))]!

// --- Ronda i węzły ---

/** Rondo bierze zwykły asfalt, a węzeł najszybszą drogę, na jaką pozwala poziom */
function nawierzchnia(w: TypWezla): RoadType {
  const all = ROADS.filter(r => w.roads.includes(r.key) && r.level <= Math.max(poziom.value, w.level))
  return (w.grupa === 'rondo' ? all.find(r => r.key === 'asfalt') : undefined) ?? all.toSorted((a, b) => b.limit - a.limit)[0]!
}
const ESTAKADOWE = [ZWYKLA, ...zPrzekrojow(p => p.srodek !== 'torowisko' && p.roads.includes('ekspresowka'))]
const pasyWezla = (w: TypWezla): number => (w.grupa === 'estakada' ? naEstakade.value.id : 0)
const cena = (w: TypWezla): number => cenaWezla({type: w.id, turn: 0, n: 13, przekroj: pasyWezla(w), kind: nawierzchnia(w).id})
const zaPoziom = (w: TypWezla): number => Math.max(w.level, w.grupa === 'estakada' && naEstakade.value.id ? naEstakade.value.level : 1)
/** Rzeczy dochodzą po kolei: widać to, co już wolno, i najwyżej to, co przyjdzie z następnym poziomem */
const kafle = computed(() => KAFLE.filter(k => k.level <= poziom.value + 1))
/** Najniższa cena pod kaflem: nowa osoba wybiera kieszenią, a nie obrazkiem */
function najtaniej(id: Rodzaj): number {
  const wolno = <T>(list: readonly T[], level: (one: T) => number): T[] => list.filter(one => level(one) <= poziom.value)
  if (id === 'ulica') return Math.min(...wolno(NAWIERZCHNIE, r => r.level).map(r => zaPole(r, ZWYKLA)))
  if (id === 'chodnik') return Math.min(...wolno(CHODNIKI, r => r.level).map(r => zaPole(r, ZWYKLA)))
  if (id === 'bramki') return cenaWezla({type: BRAMKI.id, turn: 0, n: 0, przekroj: 0, kind: droga('ekspresowka').id})
  if (id === 'rondo' || id === 'wezel') return Math.min(...wolno(id === 'rondo' ? RONDA : WEZLOWE, w => w.level).map(cena))
  const {droga: r, profile} = SZEROKIE[id]
  return Math.min(...wolno(profile, p => odPoziomu(r, p)).map(p => zaPole(r, p)))
}
const cenaKafla = (id: Rodzaj): string =>
  [tr('od {cena}', {cena: kwota(najtaniej(id))}), ...(id === 'rondo' || id === 'wezel' || id === 'bramki' ? [] : [tr('za pole')])].join(' ')
const wez = (w: TypWezla): void => useTool({kind: 'wezel', type: w.id, road: nawierzchnia(w).id, przekroj: pasyWezla(w)})
</script>

<template>
  <Arkusz :tytul="tytul" :podtytul="podtytul">
    <template v-if="wybrany" #gora>
      <nav class="gora">
        <button type="button" class="powrot" @click="wejdz(null)"><Ikona znak="wstecz" /> {{ tr('Drogi') }}</button>
        <div v-if="wybrany === 'ulica'" class="profile" role="radiogroup" :aria-label="tr('Ile pasów')">
          <button
            v-for="p in ULICZNE"
            :key="p.id"
            type="button"
            role="radio"
            :aria-checked="profil.id === p.id"
            :aria-label="tr(p.name)"
            :title="p.id && p.level > poziom ? tr('poz. {n}', {n: p.level}) : tr(p.name)"
            :disabled="p.id > 0 && p.level > poziom"
            @click="profil = p"
          >
            <Przekroj :id="p.id" />
          </button>
        </div>
      </nav>
    </template>

    <section ref="tresc" class="sekcja">
      <div v-if="!wybrany" class="kafle">
        <button
          v-for="k in kafle"
          :key="k.id"
          type="button"
          class="kafel"
          :class="{zamkniety: k.level > poziom}"
          :disabled="k.level > poziom"
          data-start
          @click="k.id === 'bramki' ? useTool({kind: 'myto'}) : wejdz(k.id)"
        >
          <Obraz :klucz="k.klucz" :ksztalt="k.obraz" :szer="196" :wys="132" />
          <strong>{{ k.nazwa }}</strong>
          <span v-if="k.level > poziom" class="poziom"><Ikona znak="klodka" /> {{ tr('poz. {n}', {n: k.level}) }}</span>
          <span v-else class="od">{{ cenaKafla(k.id) }}</span>
        </button>
      </div>

      <ul v-else-if="wybrany === 'ulica' || wybrany === 'chodnik'">
        <li v-for="r in wybrany === 'ulica' ? uliczne : CHODNIKI" :key="r.id">
          <button
            type="button"
            class="wiersz"
            :class="{zamkniety: r.level > poziom}"
            :disabled="r.level > poziom"
            @click="useTool({kind: 'droga', road: r.id, przekroj: r.foot ? 0 : profil.id})"
          >
            <Obraz :klucz="`nawierzchnia ${r.id}`" :ksztalt="() => roadPicture(r.id)" :szer="140" :wys="92" />
            <span class="nazwa">
              <strong>{{ tr(r.name) }}</strong>
              <span v-if="r.foot" class="krok">
                <span v-for="k in razniej(r)" :key="k.znak" role="img" :aria-label="k.opis" :title="k.opis">
                  <Ikona :znak="k.znak" /> +{{ k.ile }}%
                </span>
              </span>
              <span v-else class="tempo" role="img" :aria-label="slowo(r)">
                <span class="tor"><i :style="{width: `${ile(r) * 100}%`}" /></span>
                <Ikona znak="auto" :style="{left: `calc(${ile(r) * 100}% - ${ile(r) * 26}px)`}" />
              </span>
              <em>{{ tr(r.joke) }}</em>
            </span>
            <span v-if="r.level > poziom" class="poziom"><Ikona znak="klodka" /> {{ tr('poz. {n}', {n: r.level}) }}</span>
            <span v-else class="cena liczba">{{ kwota(zaPole(r, r.foot ? ZWYKLA : profil)) }}<small>{{ tr('za pole') }}</small></span>
          </button>
        </li>
      </ul>

      <ul v-else-if="szerokie">
        <li v-for="p in szerokie.profile" :key="p.id">
          <button
            type="button"
            class="wiersz"
            :class="{zamkniety: odPoziomu(szerokie.droga, p) > poziom}"
            :disabled="odPoziomu(szerokie.droga, p) > poziom"
            @click="useTool({kind: 'droga', road: szerokie.droga.id, przekroj: p.id})"
          >
            <span class="przekroj"><Przekroj :id="p.id" /></span>
            <span class="nazwa">
              <strong>{{ p.id ? tr(p.name) : tr('Po jednym pasie') }}</strong>
              <em>{{ tr(p.id ? p.joke : szerokie.droga.joke) }}</em>
            </span>
            <span v-if="odPoziomu(szerokie.droga, p) > poziom" class="poziom">
              <Ikona znak="klodka" /> {{ tr('poz. {n}', {n: odPoziomu(szerokie.droga, p)}) }}
            </span>
            <span v-else class="cena liczba">{{ kwota(zaPole(szerokie.droga, p)) }}<small>{{ tr('za pole') }}</small></span>
          </button>
        </li>
      </ul>

      <ul v-else>
        <li v-for="w in wybrany === 'rondo' ? RONDA : WEZLOWE" :key="w.id">
          <button
            type="button"
            class="wiersz wezel"
            :class="{zamkniety: zaPoziom(w) > poziom}"
            :disabled="zaPoziom(w) > poziom || cena(w) > kasa"
            @click="wez(w)"
          >
            <Obraz :klucz="`wezel ${w.id} ${pasyWezla(w)}`" :ksztalt="() => obrazWezla(w.id, pasyWezla(w))" :szer="380" :wys="190" />
            <strong>{{ tr(w.name) }}</strong>
            <span v-if="zaPoziom(w) > poziom" class="poziom"><Ikona znak="klodka" /> {{ tr('poz. {n}', {n: zaPoziom(w)}) }}</span>
            <span v-else class="cena liczba" :class="{drogi: cena(w) > kasa}">
              {{ w.grupa === 'estakada' ? tr('od {cena}', {cena: kwota(cena(w))}) : kwota(cena(w)) }}
              <small v-if="cena(w) > kasa" class="brak">{{ tr('brakuje {n}', {n: Math.round(cena(w) - kasa)}) }}</small>
            </span>
            <em>{{ tr(w.joke) }}</em>
          </button>
          <div v-if="w.grupa === 'estakada' && w.level <= poziom" class="profile" role="radiogroup" :aria-label="tr('Ile pasów')">
            <button
              v-for="p in ESTAKADOWE"
              :key="p.id"
              type="button"
              role="radio"
              :aria-checked="naEstakade.id === p.id"
              :aria-label="tr(p.name)"
              :title="p.id && p.level > poziom ? tr('poz. {n}', {n: p.level}) : tr(p.name)"
              :disabled="p.id > 0 && p.level > poziom"
              @click="naEstakade = p"
            >
              <Przekroj :id="p.id" />
            </button>
          </div>
        </li>
      </ul>
    </section>
  </Arkusz>
</template>

<style scoped>
.kafle {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 10px;
}

/* Kafel to pocztówka: obrazek na całą szerokość, a pod nim sama nazwa */
.kafel {
  display: grid;
  justify-items: center;
  gap: 2px;
  min-width: 0;
  padding: 8px 6px 12px;
  border: 0;
  border-radius: 4px;
  background: var(--karton);
  box-shadow: 0 3px 0 var(--karton-c);
  color: var(--granat);
  cursor: var(--mysz-dlon);
  transition: translate 0.12s;
}

.kafel:last-child:nth-child(odd) {
  grid-column: 1 / -1;
}

.kafel:hover:not(:disabled) {
  translate: 0 -2px;
  background: var(--zolty);
}

.kafel:active:not(:disabled) {
  translate: 0 2px;
  box-shadow: 0 1px 0 var(--karton-c);
}

.kafel:focus-visible {
  outline: 3px solid var(--granat);
  outline-offset: 2px;
}

.od {
  font: 600 18px/1.2 var(--napis);
  opacity: 0.85;
}

.kafel .obraz {
  max-width: 100%;
  height: auto !important;
}

.gora {
  display: flex;
  flex: none;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  padding: 10px 14px 6px;
}

.powrot {
  --ikona: 18px;
  display: flex;
  align-items: center;
  gap: 6px;
  min-height: 44px;
  padding: 0 12px 0 8px;
  border: 0;
  border-radius: 3px;
  background: none;
  color: var(--granat);
  font: 700 20px/1 var(--napis);
  cursor: var(--mysz-dlon);
}

.powrot:hover {
  background: var(--karton);
}

.profile {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}

.profile button {
  width: 48px;
  height: 48px;
  overflow: hidden;
  padding: 3px;
  border: 0;
  border-radius: 4px;
  background: var(--papier-c);
  cursor: var(--mysz-dlon);
}

.profile button svg {
  display: block;
  width: 100%;
  height: 100%;
  border-radius: 2px;
}

.profile [aria-checked='true'] {
  background: var(--zolty);
  box-shadow: 0 0 0 2px var(--granat);
}

.profile button:disabled {
  cursor: var(--mysz);
  opacity: 0.35;
  filter: grayscale(1);
}

.profile button:focus-visible,
.powrot:focus-visible {
  outline: 3px solid var(--granat);
  outline-offset: 2px;
}

li > .profile {
  padding: 6px 0 14px;
}

.krok {
  --ikona: 20px;
  display: flex;
  gap: 6px 14px;
  color: var(--granat);
  font: 720 19px/1 var(--napis);
}

.krok span {
  display: inline-flex;
  align-items: center;
  gap: 5px;
}

.wiersz {
  min-height: 96px;
  margin: 0 -8px;
  width: calc(100% + 16px);
  padding: 6px 8px;
}

li:last-child .wiersz {
  border: 0;
}

.wezel {
  display: grid;
  grid-template-columns: 1fr auto;
  align-items: center;
  gap: 4px 12px;
  padding-bottom: 14px;
}

.wezel .obraz {
  grid-column: 1 / -1;
  justify-self: center;
  max-width: 100%;
  height: auto !important;
}

.wezel em {
  grid-column: 1 / -1;
}

.przekroj {
  flex: none;
  width: 104px;
  height: 80px;
}

.przekroj svg {
  display: block;
  width: 100%;
  height: 100%;
  border-radius: 4px;
}

.nazwa {
  display: grid;
  flex: 1;
  gap: 5px;
  min-width: 0;
}

strong {
  font: 760 23px/0.95 var(--napis);
}

/* Autko stoi tam, dokąd w tym czasie dojedzie */
.tempo {
  --ikona: 26px;
  position: relative;
  display: block;
  height: 24px;
  color: var(--granat);
}

.tempo .ikona {
  position: absolute;
  bottom: 3px;
}

.tor {
  position: absolute;
  inset: auto 0 0;
  height: 7px;
  overflow: hidden;
  border-radius: 2px;
  background: var(--linia);
}

.tor i {
  display: block;
  height: 100%;
  background: var(--zolty);
}

em {
  color: var(--szary);
  font: 450 15px/1.25 var(--tekst);
}

.cena {
  display: grid;
  flex: none;
  justify-items: end;
  padding: 7px 10px 5px;
  border-radius: 3px;
  background: var(--karton);
  box-shadow: 0 2px 0 var(--karton-c);
  font: 780 22px/1 var(--napis);
  white-space: nowrap;
}

.cena.drogi {
  background: var(--papier-c);
  box-shadow: none;
  color: var(--szary);
}

.cena small {
  font: 600 16px/1 var(--napis);
}

.cena .brak {
  color: var(--czerwien-c);
}

.poziom {
  --ikona: 14px;
  display: flex;
  align-items: center;
  gap: 5px;
  color: var(--szary);
  font: 650 19px/1 var(--napis);
  white-space: nowrap;
}

.zamkniety {
  color: var(--szary);
  cursor: var(--mysz);
}

.zamkniety .obraz,
.zamkniety .przekroj,
.zamkniety .tempo {
  opacity: 0.45;
  filter: grayscale(0.7);
}
</style>
