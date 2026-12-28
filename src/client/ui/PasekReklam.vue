<script setup lang="ts">
import {onBeforeUnmount, onMounted, ref, useTemplateRef, watch} from 'vue'
import {lang} from '../../shared/i18n/tlumacz.ts'
import {PODPIS} from '../../strona/reklamy.ts'
import {zamow} from '../../strona/klient/google.ts'
import {uslugi} from '../uslugi.ts'

/**
 * Jedna reklama obok świata, nigdy na nim. Google radzi trzymać ją co najmniej 150 pikseli od gry, więc pasek mieści się
 * tylko na szerokim ekranie z myszą; na telefonie nie ma go wcale. Między grą a reklamą leży tor, w który nie ma po co klikać.
 */
const SZEROKOSC = 320
const miejsce = matchMedia('(min-width: 1500px) and (min-height: 660px) and (hover: hover) and (pointer: fine)')
/** Po tylu ms bez odpowiedzi świat zabiera miejsce z powrotem */
const CIERPLIWOSC = 8000

const jest = ref(miejsce.matches)
const ins = useTemplateRef('ins')

const zmiesc = (): void => {
  document.documentElement.style.setProperty('--reklama', jest.value ? `${SZEROKOSC}px` : '0px')
  dispatchEvent(new Event('resize'))
}
watch(jest, zmiesc, {immediate: true, flush: 'sync'})

const schowaj = (): void => {
  if (ins.value?.dataset.adStatus !== 'filled') jest.value = false
}
const wezsze = (): void => {
  if (!miejsce.matches) jest.value = false
}
const widz = new MutationObserver(() => ins.value?.dataset.adStatus && schowaj())
let budzik = 0
onMounted(() => {
  miejsce.addEventListener('change', wezsze)
  if (!ins.value) return
  widz.observe(ins.value, {attributes: true, attributeFilter: ['data-ad-status']})
  budzik = window.setTimeout(schowaj, CIERPLIWOSC)
  zamow(1)
})
onBeforeUnmount(() => {
  clearTimeout(budzik)
  widz.disconnect()
  miejsce.removeEventListener('change', wezsze)
  jest.value = false
})
</script>

<template>
  <aside v-if="jest" class="pasek" :aria-label="PODPIS[lang()]">
    <svg class="tor" viewBox="0 0 90 60" preserveAspectRatio="xMidYMin slice" aria-hidden="true">
      <defs>
        <pattern id="podklady" width="90" height="30" patternUnits="userSpaceOnUse">
          <path class="podklad" d="M8 9h74v11H8z" />
          <path class="spod" d="M8 20h74v3H8z" />
          <path class="szyna" d="M24 0h6v30h-6zM60 0h6v30h-6z" />
          <path class="blask" d="M24 0h2v30h-2zM60 0h2v30h-2z" />
        </pattern>
      </defs>
      <rect width="90" height="3000" fill="url(#podklady)" />
    </svg>
    <div>
      <p>{{ PODPIS[lang()] }}</p>
      <ins
        ref="ins"
        class="adsbygoogle"
        :data-ad-client="uslugi.adsense"
        :data-ad-slot="uslugi.adsenseGra"
        :data-adtest="uslugi.adsenseProba ? 'on' : undefined"
      />
    </div>
  </aside>
</template>

<style scoped>
.pasek {
  position: fixed;
  z-index: 1;
  top: 0;
  right: 0;
  bottom: 0;
  display: flex;
  align-items: center;
  justify-content: space-between;
  width: var(--reklama);
  padding-right: 6px;
  background: var(--papier-c);
  box-shadow: inset 6px 0 0 -2px var(--linia);
}

.tor {
  width: 90px;
  height: 100%;
  margin-left: 30px;
  overflow: visible;
}

.podklad {
  fill: #b98d5e;
}

.spod {
  fill: #8d6740;
}

.szyna {
  fill: #5d6878;
}

.blask {
  fill: #a9b4c2;
}

p {
  margin-bottom: 4px;
  color: var(--szary);
  font-size: 13px;
  line-height: 1;
  text-align: center;
}

ins {
  display: block;
  width: 160px;
  height: 600px;
  text-decoration: none;
}
</style>
