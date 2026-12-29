<script setup lang="ts">
import {computed, onBeforeUnmount, onMounted, reactive, shallowRef, useTemplateRef, watch} from 'vue'
import {tr} from '../../shared/i18n/tlumacz.ts'
import type {Nowosc} from '../../shared/nowosci/index.ts'
import {czekaTu, obejrzane, pokazywana} from './nowosci.ts'
import NowoscKarta from './NowoscKarta.vue'

/**
 * Nowości, które czekały na gracza właśnie tutaj. Panel dostaje je za darmo z `Arkusz.vue`, a zakładki i kafelki świecą
 * tabliczką „Nowe”, dopóki się do nich nie zajrzy. Zakładka mówi, kim jest, atrybutem `data-karta`, a kafelek `data-rzecz`.
 */
const props = defineProps<{
  miejsca: readonly string[]
  /** Bez papieru dookoła: karta leży na świecie, a nie w panelu */
  luzem?: boolean
}>()

const korzen = useTemplateRef('korzen')
/** Lista z chwili otwarcia: obejrzana nowość nie gasi drogowskazów, póki ktoś jeszcze po nich idzie */
const prosto = pokazywana.value
const lista: readonly Nowosc[] = [...(prosto ? [prosto] : []), ...czekaTu(props.miejsca).filter(n => n !== prosto)]
const karty = shallowRef<{sa: readonly string[]; otwarte: readonly string[]}>({sa: [], otwarte: []})
const zamkniete = reactive(new Set<string>())
const byl = new Set<string>()

const kartyNowosci = (n: Nowosc): string[] =>
  n.gdzie.flatMap(g => ('panel' in g && g.karta && props.miejsca.includes(`panel:${g.panel}`) ? [g.karta] : []))
/** Nowość z zakładki czeka w tej zakładce, a gdy panel zakładek nie ma, pokazuje się od razu */
const naMiejscu = (n: Nowosc): boolean => {
  const swoje = kartyNowosci(n)
  return !swoje.length || !karty.value.sa.length || swoje.some(k => karty.value.otwarte.includes(k))
}
const kolejka = computed(() => lista.filter(n => !zamkniete.has(n.id) && naMiejscu(n)))

let od = 0
watch(
  () => kolejka.value[0]?.id,
  () => (od = performance.now()),
  {immediate: true}
)

function odhacz(ktore: readonly Nowosc[]): void {
  for (const n of ktore) zamkniete.add(n.id)
  obejrzane(ktore.map(n => n.id))
}

let patrzy: MutationObserver | null = null
let arkusz: HTMLElement | null = null

function oznacz(el: HTMLElement, nowe: boolean): void {
  if (nowe === (el.dataset.nowe !== undefined)) return
  if (nowe) el.dataset.nowe = tr('Nowe')
  else delete el.dataset.nowe
}

/** Zagląda do gotowego panelu, bo zakładki rysuje każdy po swojemu, także kilka poziomów niżej */
function zajrzyj(): void {
  if (!arkusz) return
  const zakladki = [...arkusz.querySelectorAll<HTMLElement>('[data-karta]')]
  const sa = zakladki.map(z => z.dataset.karta!)
  const otwarte = zakladki.filter(z => z.ariaSelected === 'true').map(z => z.dataset.karta!)
  if (sa.join() !== karty.value.sa.join() || otwarte.join() !== karty.value.otwarte.join()) karty.value = {sa, otwarte}
  for (const k of otwarte) byl.add(k)
  for (const z of zakladki)
    oznacz(z, !byl.has(z.dataset.karta!) && lista.some(n => !zamkniete.has(n.id) && kartyNowosci(n).includes(z.dataset.karta!)))
  for (const r of arkusz.querySelectorAll<HTMLElement>('[data-rzecz]')) {
    const rzecz = r.dataset.rzecz!
    oznacz(r.closest('button') ?? r, !byl.has(rzecz) && lista.some(n => n.gdzie.some(g => 'rzecz' in g && g.rzecz === rzecz)))
  }
}

/** Kafelek gaśnie, gdy się go wybierze */
function klik(e: Event): void {
  const kafel = (e.target as HTMLElement).closest('[data-nowe]')
  const rzecz = kafel?.querySelector<HTMLElement>('[data-rzecz]') ?? (kafel as HTMLElement | null)
  if (rzecz?.dataset.rzecz) byl.add(rzecz.dataset.rzecz)
  zajrzyj()
}

onMounted(() => {
  pokazywana.value = null
  arkusz = korzen.value!.closest<HTMLElement>('.arkusz')
  if (!lista.length || !arkusz) return
  zajrzyj()
  const [karta] = prosto ? kartyNowosci(prosto) : []
  if (karta && !karty.value.otwarte.includes(karta)) arkusz.querySelector<HTMLElement>(`[data-karta="${CSS.escape(karta)}"]`)?.click()
  arkusz.addEventListener('click', klik)
  patrzy = new MutationObserver(zajrzyj)
  patrzy.observe(arkusz, {childList: true, subtree: true, attributes: true, attributeFilter: ['aria-selected', 'data-rzecz']})
})
onBeforeUnmount(() => {
  patrzy?.disconnect()
  arkusz?.removeEventListener('click', klik)
  // Kto zamknął panel, a karta zdążyła się przeczytać, nie musi zamykać jej osobno
  const [teraz] = kolejka.value
  if (teraz && performance.now() - od > 1800) obejrzane([teraz.id])
})
</script>

<template>
  <div ref="korzen" class="nowosci" :class="{pusto: !kolejka.length, luzem}">
    <NowoscKarta
      v-if="kolejka[0]"
      :key="kolejka[0].id"
      :n="kolejka[0]"
      :ile="kolejka.length"
      @dalej="odhacz([kolejka[0]])"
      @zamknij="odhacz(kolejka)"
    />
  </div>
</template>

<style scoped>
.nowosci {
  flex: none;
  padding: 12px 12px 10px;
  background: var(--papier-c);
}

.ciasno .nowosci {
  padding: 9px 10px 8px;
}

.nowosci.luzem {
  width: 340px;
  max-width: 100%;
  padding: 0;
  background: none;
}

.nowosci.pusto {
  display: none;
}
</style>
