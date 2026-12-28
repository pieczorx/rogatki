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
    <svg class="tor" aria-hidden="true">
      <defs>
        <pattern id="podsypka" width="132" height="96" patternUnits="userSpaceOnUse">
          <path fill="#b9ad97" d="M0 0h132v96H0z" />
          <path
            fill="#a89b84"
            d="M4 8l12-5 9 8-7 9-13-3zM108 40l13-4 7 10-11 8-11-5zM10 60l10-6 11 7-6 10-13-2zM112 84l9-6 9 6-5 9-12-1z"
          />
          <path fill="#cdc2ac" d="M112 6l10-4 8 8-9 8-10-4zM6 34l9-5 9 7-7 8-11-2zM116 64l8-4 6 6-6 7-8-2zM14 82l9-4 7 7-7 7-9-3z" />
        </pattern>
        <pattern id="podklady" width="132" height="32" patternUnits="userSpaceOnUse">
          <path fill="#8d6740" d="M22 8h88l4 3v13l-4 3H22l-4-3V11z" />
          <path fill="#b98d5e" d="M22 8h88l4 3v8l-4 3H22l-4-3v-8z" />
          <path fill="#4d5566" d="M36 0h10v32H36zM86 0h10v32H86z" />
          <path fill="#a9b4c2" d="M36 0h4v32h-4zM86 0h4v32h-4z" />
          <path fill="#33394a" d="M32 12h4v6h-4zM46 12h4v6h-4zM82 12h4v6h-4zM96 12h4v6h-4z" />
        </pattern>
      </defs>
      <rect width="132" height="100%" fill="url(#podsypka)" />
      <rect width="132" height="100%" fill="url(#podklady)" />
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
}

.tor {
  width: 132px;
  height: 100%;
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
