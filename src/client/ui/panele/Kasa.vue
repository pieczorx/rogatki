<script setup lang="ts">
import {computed, onBeforeUnmount, onMounted, ref, useTemplateRef} from 'vue'
import {BILET_OD, ILE_NA_BILET} from '../../../shared/bilet.ts'
import {CENY, kwotaTekstem, type Produkt, type Waluta, WALUTY} from '../../../shared/ceny.ts'
import {addressOf} from '../../../shared/i18n/adresy.ts'
import {lang, locale, tr} from '../../../shared/i18n/tlumacz.ts'
import {czekaNaMiejsce, moje, odloz, odswiez, postaw} from '../../banery.ts'
import {oBilecie} from '../../bilet.ts'
import {kupBilet} from '../../bilet-zakup.ts'
import {mojaWaluta, powod, stanZakupu, type StanZakupu, zapamietajWalute, zaplac} from '../../kasa.ts'
import {openPanel, toast, ui} from '../../state.ts'
import {uslugi} from '../../uslugi.ts'
import Arkusz from '../Arkusz.vue'
import Bryla from '../Bryla.vue'
import Ikona from '../Ikona.vue'
import {sypnijZ} from '../konfetti.ts'
import {uklad} from '../uklad.ts'
import ZaPieniadze from '../ZaPieniadze.vue'

/** Kasa na prawdziwe pieniądze: przed zapłatą mówi, co i za ile, a po powrocie ze Stripe czeka na wpłatę i dziękuje */
const props = defineProps<{product?: Produkt; what?: string; nr?: string}>()

const RZECZ: Record<Produkt, {nazwa: string; opis: string}> = {
  baner: {
    nazwa: tr('Baner z twoją grafiką'),
    opis: tr('Miesiąc liczy się, odkąd baner zobaczą inni. Możesz go przestawiać i zmieniać grafikę.')
  },
  'baner-dalej': {nazwa: tr('Następny miesiąc banera'), opis: tr('Ten sam baner, ta sama grafika, miesiąc dłużej.')},
  'bez-reklam': {nazwa: tr('Gra bez reklam'), opis: tr('Płacisz raz i reklamy znikają na zawsze.')},
  bilet: {
    nazwa: tr('Bilet miesięczny'),
    opis: tr('Odnawia się sam co miesiąc, za tę samą cenę, aż zrezygnujesz. Rezygnujesz w grze, jednym przyciskiem.')
  },
  'bilet-raz': {
    nazwa: tr('Bilet na jeden miesiąc'),
    opis: tr('Miesiąc liczy się od zapłaty, a gdy masz już bilet, od jego końca. Potem nic się nie odnawia.')
  }
}
const naMiesiac = computed(() => props.product !== 'bez-reklam')
/** Bilet daje więcej do budowania, więc mówi o sobie co innego niż reszta kasy */
const naBilet = computed(() => props.product === 'bilet' || props.product === 'bilet-raz')
const odnawia = computed(() => props.product === 'bilet')
/** Biletu bez konta serwer nie sprzeda: nie byłoby jak z niego zrezygnować po zgubieniu telefonu */
const najpierwKonto = computed(() => naBilet.value && !ui.me?.konto)
const ZNAKI: Record<Waluta, string> = {pln: 'zł', eur: '€', usd: '$'}

const waluta = ref(mojaWaluta())
function wybierz(w: Waluta): void {
  waluta.value = w
  zapamietajWalute(w)
}
const cena = computed(() => (props.product ? kwotaTekstem(CENY[props.product][waluta.value], waluta.value, locale()) : ''))
/** To, na co się zgadza, zanim zapłaci */
const naCo = computed(() => {
  if (odnawia.value)
    return tr(
      'Chcę, żeby bilet działał od razu, zanim minie 14 dni na odstąpienie od umowy. Odstępując, płacę tylko za wykorzystane dni. Wiem, że {cena} pobierze się co miesiąc, aż zrezygnuję w panelu „Bilet miesięczny”.',
      {cena: cena.value}
    )
  if (naBilet.value)
    return tr('Chcę, żeby bilet działał od razu, zanim minie 14 dni na odstąpienie od umowy. Odstępując, płacę tylko za wykorzystane dni.')
  return naMiesiac.value
    ? tr(
        'Chcę, żeby baner zawisł, zanim minie 14 dni na odstąpienie od umowy. Odstępując, płacę tylko za wykorzystane dni, a po całym miesiącu odstąpić już nie można.'
      )
    : tr('Chcę dostać to od razu i wiem, że przez to tracę prawo do odstąpienia od umowy w 14 dni.')
})
const regulamin = `${addressOf('regulamin', lang())}#zakupy`
/** Bez konta zakup trzyma się tylko tej przeglądarki */
const bezKonta = computed(() => !ui.me?.konto && (uslugi.google || uslugi.facebook || uslugi.mail))

const zgoda = ref(false)
const idzie = ref(false)
async function plac(): Promise<void> {
  if (!props.product || !zgoda.value || idzie.value) return
  idzie.value = true
  try {
    await zaplac(props.product, props.what, waluta.value)
  } catch (error) {
    idzie.value = false
    toast(powod(error), 'zle')
  }
}
/** Wstecz ze strony Stripe oddaje tę kartę tak, jak ją zostawiono, razem z kręcącym się przyciskiem */
const wroc = (): void => void (idzie.value = false)

// --- Po powrocie ---

const PYTAJ_MS = 1500
/** Tyle razy pytamy, zanim powiemy, że to chwilę potrwa */
const CIERPLIWOSC = 14
const stan = ref<StanZakupu | null>(null)
const proby = ref(0)
const maBilet = computed(() => stan.value?.status === 'zaplacone' && stan.value.product.startsWith('bilet'))
/** Kupiony przed chwilą baner, który nigdzie jeszcze nie stoi: to ostatni krok, a nie dopisek */
const doPostawienia = computed(() => {
  const s = stan.value
  if (s?.status !== 'zaplacone' || s.product !== 'baner') return null
  return moje.value?.find(b => String(b.id) === s.ref && czekaNaMiejsce(b) && b.state !== 'pusty') ?? null
})
function nieTeraz(): void {
  odloz()
  openPanel(null)
}
const znak = useTemplateRef('znak')
let budzik = 0

async function sprawdz(): Promise<void> {
  const nowy = await stanZakupu(props.nr!).catch(() => null)
  // Najpierw baner, potem podziękowanie: inaczej przyciski zmieniłyby się pod palcem
  if (nowy?.status === 'zaplacone' && nowy.product === 'baner') await odswiez().catch(() => undefined)
  if (nowy) stan.value = nowy
  proby.value++
  if (stan.value?.status === 'zaplacone') sypnijZ(znak.value, {ile: 90, sila: 820, rozrzut: 3.1})
  else if (!stan.value || stan.value.status === 'czeka') budzik = window.setTimeout(sprawdz, proby.value < CIERPLIWOSC ? PYTAJ_MS : 6000)
}

onMounted(() => {
  addEventListener('pageshow', wroc)
  if (props.nr) void sprawdz()
})
onBeforeUnmount(() => {
  removeEventListener('pageshow', wroc)
  clearTimeout(budzik)
})

const wynik = computed((): {tytul: string; opis: string} => {
  const s = stan.value
  if (s?.status === 'zaplacone')
    return {
      tytul: tr('Dzięki, serwer żyje dzięki tobie'),
      opis: {
        baner: doPostawienia.value
          ? tr('Został jeden krok: postaw baner na swojej działce. Inni zobaczą go po akceptacji.')
          : tr('Baner czeka na akceptację. U siebie widzisz go od razu.'),
        'baner-dalej': tr('Baner dostaje następny miesiąc.'),
        'bez-reklam': tr('Reklamy już się nie pokażą.'),
        bilet: tr('Bilet już działa. Odnowi się za miesiąc, a zrezygnować możesz w każdej chwili.'),
        'bilet-raz': tr('Bilet już działa. Po miesiącu skończy się sam.')
      }[s.product]
    }
  if (s && s.status !== 'czeka')
    return {tytul: tr('Pieniądze wracają do ciebie'), opis: tr('Zwrot dociera zwykle w 5 do 10 dni roboczych.')}
  if (proby.value < CIERPLIWOSC) return {tytul: tr('Liczymy drobne'), opis: tr('Czekamy, aż Stripe potwierdzi wpłatę.')}
  return {tytul: tr('Bank się nie spieszy'), opis: tr('Możesz grać dalej. Gdy wpłata dojdzie, dostaniesz swoje bez klikania.')}
})
</script>

<template>
  <Arkusz :tytul="tr('Kasa')" :podtytul="tr('Tu płaci się naprawdę')">
    <section v-if="nr" class="po" role="status">
      <div class="niebo">
        <div ref="znak"><Bryla :znak="stan?.status === 'zaplacone' ? 'poziom' : 'semafor'" :wys="uklad.ciasno ? 96 : 132" /></div>
      </div>
      <h3>{{ wynik.tytul }}</h3>
      <p>{{ wynik.opis }}</p>
      <div v-if="doPostawienia" class="rzad">
        <button type="button" class="guzik pelny" data-start @click="postaw(doPostawienia)">{{ tr('Postaw baner') }}</button>
        <button type="button" class="guzik" @click="nieTeraz">{{ tr('Nie teraz') }}</button>
      </div>
      <button v-else-if="stan?.ref" type="button" class="guzik pelny" data-start @click="openPanel({kind: 'baner', id: Number(stan.ref)})">
        {{ tr('Pokaż mój baner') }}
      </button>
      <button v-else-if="maBilet" type="button" class="guzik pelny" data-start @click="oBilecie">
        {{ tr('Pokaż mój bilet') }}
      </button>
      <button v-else type="button" class="guzik pelny" data-start @click="openPanel(null)">{{ tr('Wracam do gry') }}</button>
    </section>

    <template v-else-if="product">
      <section class="sekcja co">
        <h3>{{ RZECZ[product].nazwa }}</h3>
        <p>{{ RZECZ[product].opis }}</p>
        <div class="wybor" role="group" :aria-label="tr('Waluta')">
          <button v-for="w in WALUTY" :key="w" type="button" :aria-pressed="waluta === w" @click="wybierz(w)">
            {{ ZNAKI[w] }} <small>{{ w.toUpperCase() }}</small>
          </button>
        </div>
      </section>

      <ul class="sekcja wiesz">
        <li v-if="naBilet">
          <Ikona znak="bilet" />
          {{ tr('{n} {n|rzecz|rzeczy|rzeczy} więcej do zbudowania i kupienia, od poziomu {od}.', {n: ILE_NA_BILET, od: BILET_OD}) }}
        </li>
        <li v-else><Ikona znak="nastroj" /> {{ tr('Utrzymujesz serwer tej gry i nie dostajesz za to żadnej przewagi.') }}</li>
        <li><Ikona znak="klodka" /> {{ tr('Płacisz na stronie Stripe. Numeru karty nie widzimy.') }}</li>
      </ul>

      <section v-if="najpierwKonto" class="sekcja konto">
        <p>{{ tr('Bilet kupuje się na konto. Dzięki temu działa na każdym twoim urządzeniu.') }}</p>
        <button type="button" class="guzik pelny" data-start @click="kupBilet(odnawia ? 'bilet' : 'bilet-raz')">
          {{ tr('Najpierw konto') }}
        </button>
      </section>
      <section v-else-if="bezKonta" class="sekcja konto">
        <p>{{ tr('Grasz bez konta, więc zakup pamięta tylko ta przeglądarka.') }}</p>
        <button type="button" class="guzik" @click="openPanel({kind: 'konto'})">{{ tr('Najpierw konto') }}</button>
      </section>
    </template>

    <template v-if="product && !nr && !najpierwKonto" #dol>
      <label class="zgoda">
        <input v-model="zgoda" type="checkbox" data-start />
        <span>
          {{ naCo }}
          <a :href="regulamin" target="_blank" rel="noopener">{{ tr('Regulamin zakupów') }}</a>
        </span>
      </label>
      <ZaPieniadze
        :opis="idzie ? tr('Otwieramy Stripe') : odnawia ? tr('Płacę co miesiąc') : tr('Zapłać')"
        :cena="cena"
        :za="odnawia ? tr('co miesiąc') : naMiesiac ? tr('za miesiąc') : undefined"
        :disabled="!zgoda || idzie || !uslugi.kasa"
        @click="plac"
      />
      <p v-if="odnawia" class="cicho">{{ tr('Następna opłata za miesiąc. Po rezygnacji nie będzie żadnej.') }}</p>
      <p v-else-if="naMiesiac" class="cicho">{{ tr('Płacisz raz. Nic nie pobierze się samo.') }}</p>
      <p v-if="uslugi.kasaProbna" class="cicho">{{ tr('Kasa działa na próbę: nikt nie pobierze pieniędzy.') }}</p>
    </template>
  </Arkusz>
</template>

<style scoped>
.co p {
  margin-bottom: 12px;
}

.wybor small {
  font-size: 16px;
  font-weight: 600;
}

.wiesz {
  --ikona: 20px;
  display: grid;
  gap: 9px;
}

.wiesz li {
  display: flex;
  align-items: center;
  gap: 11px;
  line-height: 1.3;
}

.wiesz .ikona {
  flex: none;
  color: var(--granat-j);
}

.konto {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 14px;
}

.konto .guzik {
  flex: none;
}

.zgoda {
  display: flex;
  align-items: flex-start;
  gap: 11px;
  min-height: 44px;
  margin-bottom: 11px;
  font-size: 15px;
  line-height: 1.35;
  cursor: var(--mysz-dlon);
  pointer-events: auto;
}

.zgoda input {
  flex: none;
  width: 26px;
  height: 26px;
  margin: 1px 0 0;
  accent-color: var(--granat);
  cursor: var(--mysz-dlon);
}

.zgoda a {
  color: var(--granat-j);
  font-weight: 650;
}

.za-pieniadze + .cicho {
  margin-top: 8px;
}

.ciasno .co {
  padding: 10px 0 12px;
}

.ciasno .co p {
  margin-bottom: 8px;
}

.ciasno :is(.co p, .wiesz) {
  font-size: 15px;
  line-height: 1.25;
}

.ciasno .wiesz {
  gap: 7px;
  padding: 10px 0 12px;
}

.po {
  display: grid;
  justify-items: center;
  gap: 10px;
  padding-bottom: 14px;
  text-align: center;
}

.po .niebo {
  display: grid;
  place-items: center;
  width: calc(100% + 32px);
  padding: 20px 0 12px;
}

.po h3 {
  margin-top: 6px;
  font-size: 31px;
}

.po .guzik {
  min-width: 220px;
  margin-top: 6px;
}

.po .rzad {
  justify-content: center;
}

.po .rzad .guzik {
  min-width: 150px;
}
</style>
