<script setup lang="ts">
import {computed, onBeforeUnmount, onMounted, ref} from 'vue'
import {czynny} from '../../shared/budowy.ts'
import {autoType} from '../../shared/catalog/auta.ts'
import {type Msg, msg, say, tr} from '../../shared/i18n/tlumacz.ts'
import {czasDo, ladowarka, trwa} from '../../shared/ladowanie.ts'
import {czekaKtosInny, ktoStoi, mojaKolej, obcyWKolejce, stanAuta} from '../ladowanie.ts'
import {serverNow, wheel} from '../state.ts'
import {world} from '../world.ts'
import Ikona from './Ikona.vue'

/** Kartka o ładowaniu: najpierw ile potrwa i ile kosztuje, potem ile już jest, a przy zajętej ładowarce ile czekać */
const teraz = ref(0)
let zegar = 0
onMounted(() => (zegar = window.setInterval(() => teraz.value++, 1000)))
onBeforeUnmount(() => clearInterval(zegar))

interface Kartka {
  ikona: string
  glowna: Msg
  drugie: Msg
  /** Bateria, 0-1 */
  czesc?: number
  zle?: boolean
}

const kartka = computed((): Kartka | null => {
  void teraz.value
  const {prad} = wheel
  const a = prad && world.autos.get(prad.auto)?.info
  if (!prad || !a) return null
  const now = serverNow()
  const stan = stanAuta(a)
  if (a.lad && stan) {
    const l = ladowarka(a.lad.typ)
    const cennik = {gratis: trwa(l.zapas * 60_000), stawka: l.stawka, limit: l.limit}
    const czesc = stan.fuel
    if (stan.laduje)
      return {
        ikona: 'trakcja',
        glowna: msg('Do pełna {czas}', {czas: trwa(stan.zostalo)}),
        drugie: a.lad.swoja
          ? msg('Własna ładowarka: stoisz za darmo')
          : msg('Potem {gratis} za darmo, dalej {stawka:zl} za minutę', cennik),
        czesc
      }
    const glowna = a.lad.brak ? msg('Stanęło, bo zabrakło pieniędzy') : msg('Naładowane')
    if (a.lad.swoja) return {ikona: 'gotowe', glowna, drugie: msg('Własna ładowarka: stoisz za darmo'), czesc}
    if (stan.gratis > 0)
      return {
        ikona: 'gotowe',
        glowna,
        drugie: msg('Za darmo jeszcze {czas}, potem {stawka:zl} za minutę', {...cennik, czas: trwa(stan.gratis)}),
        czesc,
        zle: a.lad.brak
      }
    return {
      ikona: 'zegar',
      glowna: msg('Postój: {stawka:zl} za minutę', cennik),
      drugie: msg('Na razie {ile:zl}, najwyżej {limit:zl}', {...cennik, ile: a.lad.postoj}),
      czesc,
      zle: true
    }
  }
  const b = world.buildings.get(prad.stand)
  if (!b) return null
  const kolej = mojaKolej(b)
  const zajeta = ktoStoi(b)
  const moja = b.ladowarka?.kolejka[0]?.do
  if (kolej === 1 && !zajeta && moja !== undefined)
    return {ikona: 'gotowe', glowna: msg('Twoja kolej!'), drugie: msg('Podjedź w ciągu {czas}', {czas: trwa(moja - now)})}
  const zwolni: Msg = !zajeta
    ? msg('Teraz podjeżdża ktoś z kolejki')
    : zajeta.auto
      ? zajeta.do > now
        ? msg('Będzie pełne za {czas}: {auto}', {czas: trwa(zajeta.do - now), auto: msg(autoType(zajeta.auto.info.type).name)})
        : msg('Stoi tu już naładowane auto: {kto}', {kto: zajeta.auto.info.ownerName})
      : msg('Zwolni się za {czas}', {czas: trwa(zajeta.do - now)})
  if (kolej) return {ikona: 'zegar', glowna: msg('Miejsce w kolejce: {n}', {n: kolej + obcyWKolejce(b)}), drugie: zwolni}
  if (zajeta || czekaKtosInny(b)) return {ikona: 'zegar', glowna: msg('Ładowarka zajęta'), drugie: zwolni}
  const l = ladowarka(czynny(b).id)
  return {
    ikona: 'trakcja',
    glowna: msg('Do pełna {czas}', {czas: trwa(czasDo(l, a.fuel))}),
    drugie:
      b.owner === a.owner
        ? msg('Własna ładowarka: stoisz za darmo')
        : msg('Potem {gratis} za darmo, dalej {stawka:zl} za minutę, najwyżej {limit:zl}', {
            gratis: trwa(l.zapas * 60_000),
            stawka: l.stawka,
            limit: l.limit
          })
  }
})
</script>

<template>
  <section v-if="kartka" class="ladowanie szklo" :class="{zle: kartka.zle}" role="status">
    <span
      v-if="kartka.czesc !== undefined"
      class="bateria"
      role="img"
      :aria-label="tr('Bateria {n}%', {n: Math.floor(kartka.czesc * 100)})"
    >
      <i :style="{width: `${Math.max(4, kartka.czesc * 100)}%`}" /><b class="liczba">{{ Math.floor(kartka.czesc * 100) }}%</b>
    </span>
    <Ikona v-else :znak="kartka.ikona" />
    <span class="slowa">
      <b>{{ say(kartka.glowna) }}</b>
      <small>{{ say(kartka.drugie) }}</small>
    </span>
  </section>
</template>

<style scoped>
.ladowanie {
  --faza: 10px;
  --ikona: 28px;
  display: flex;
  align-items: center;
  gap: 12px;
  max-width: 100%;
  padding: 9px 16px 8px 12px;
}

.slowa {
  display: grid;
  gap: 4px;
  min-width: 0;
}

b {
  font: 780 22px/1 var(--napis);
}

small {
  color: #d5e0f2;
  font: 650 17px/1.1 var(--napis);
  text-wrap: balance;
}

/* Bateria leży, jak na telefonie, a w środku ma tyle, ile naprawdę wpłynęło */
.bateria {
  position: relative;
  display: grid;
  flex: none;
  place-items: center;
  width: 78px;
  height: 36px;
  overflow: hidden;
  border: 2.5px solid #fff;
  border-radius: 7px;
  background: rgb(9 18 38 / 0.6);
}

.bateria i {
  position: absolute;
  inset: 0 auto 0 0;
  background: #35a865;
  transition: width 0.8s linear;
}

.bateria b {
  position: relative;
  color: #fff;
}

.zle .bateria i {
  background: #d8542a;
}

.zle .slowa b {
  color: #ffb3a4;
}

.ciasno .ladowanie {
  gap: 9px;
  max-width: min(74vw, 330px);
  padding: 7px 11px 6px 9px;
}

.ciasno b {
  font-size: 19px;
}

.ciasno small {
  font-size: 15px;
}

.ciasno .bateria {
  width: 64px;
  height: 31px;
}
</style>
