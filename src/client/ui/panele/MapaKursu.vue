<script setup lang="ts">
import {onBeforeUnmount, onMounted, ref, watch} from 'vue'
import {clamp} from '../../../shared/geo.ts'
import {tr} from '../../../shared/i18n/tlumacz.ts'
import type {ReachStop} from '../../../shared/protocol.ts'
import {atlas, type Kadr, naEkran} from '../mapa.ts'

/** Mapa do układania kursu: tylko stacje, do których ten pociąg dojedzie, i miejsce, w którym droga się urywa */
const props = defineProps<{
  stacje: readonly ReachStop[]
  /** Przystanki kursu po kolei */
  kurs: readonly {id: number; name: string; x: number; y: number}[]
  pociag: {x: number; y: number} | null
  urwane: {x: number; y: number} | null
}>()
const emit = defineEmits<{wybierz: [id: number]}>()

const plotno = ref<HTMLCanvasElement>()
const kadr: Kadr = {x: 0, y: 0, skala: 2, w: 0, h: 0, px: 1}
let zegar = 0

/** Cały zasięg w kadrze, z miejscem na nazwy */
function dopasuj(): void {
  const punkty = [...props.stacje, ...props.kurs, ...[props.pociag, props.urwane].filter(p => p !== null)]
  if (!punkty.length || !kadr.w) return
  const [xs, ys] = [punkty.map(p => p.x), punkty.map(p => p.y)]
  const [x0, x1, y0, y1] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)]
  kadr.x = (x0 + x1) / 2 + 0.5
  kadr.y = (y0 + y1) / 2 + 0.5
  kadr.skala = clamp(Math.min((kadr.w - 90) / (x1 - x0 + 1), (kadr.h - 76) / (y1 - y0 + 1)), 0.25, 7)
}

function rysuj(): void {
  const c = plotno.value
  if (!c?.clientWidth) return
  Object.assign(kadr, {px: Math.min(2, devicePixelRatio || 1), w: c.clientWidth, h: c.clientHeight})
  dopasuj()
  const [w, h] = [Math.round(kadr.w * kadr.px), Math.round(kadr.h * kadr.px)]
  if (c.width !== w || c.height !== h) Object.assign(c, {width: w, height: h})
  const ctx = c.getContext('2d')!
  atlas.rysuj(ctx, kadr)
  ctx.lineJoin = 'round'
  ctx.textAlign = 'center'

  if (props.kurs.length > 1) {
    ctx.beginPath()
    for (const s of [...props.kurs, props.kurs[0]!]) ctx.lineTo(...naEkran(kadr, s.x + 0.5, s.y + 0.5))
    for (const [barwa, gruba] of [
      ['rgb(255 247 226 / 0.9)', 7],
      ['#cf3f2b', 3.5]
    ] as const) {
      ctx.strokeStyle = barwa
      ctx.lineWidth = gruba
      ctx.stroke()
    }
  }

  const zajete: [number, number, number, number][] = []
  // Ostatni przystanek kursu nie jest celem, bo pociąg już tam będzie, ale na linii musi być widoczny
  const wKursie = props.kurs.filter((k, i) => props.kurs.findIndex(o => o.id === k.id) === i)
  for (const s of [...wKursie, ...props.stacje.filter(o => !wKursie.some(k => k.id === o.id))]) {
    const [x, y] = naEkran(kadr, s.x + 0.5, s.y + 0.5)
    const nr = props.kurs.findIndex(k => k.id === s.id) + 1
    ctx.beginPath()
    ctx.arc(x, y, nr ? 11 : 8, 0, Math.PI * 2)
    ctx.fillStyle = nr ? '#ffc83d' : '#1d3560'
    ctx.fill()
    ctx.strokeStyle = nr ? '#1b2338' : '#fff7e2'
    ctx.lineWidth = 2.5
    ctx.stroke()
    ctx.textBaseline = 'middle'
    if (nr) {
      ctx.font = "800 16px 'Sofia Sans Extra Condensed Variable', sans-serif"
      ctx.fillStyle = '#1b2338'
      ctx.fillText(String(nr), x, y + 1)
    }
    ctx.font = "740 17px 'Sofia Sans Extra Condensed Variable', sans-serif"
    const pol = ctx.measureText(s.name).width / 2 + 3
    const sx = clamp(x, pol, kadr.w - pol)
    const pole: [number, number, number, number] = [sx - pol, y - 30, sx + pol, y - 13]
    if (zajete.some(z => pole[0] < z[2] && pole[2] > z[0] && pole[1] < z[3] && pole[3] > z[1])) continue
    zajete.push(pole)
    ctx.strokeStyle = 'rgb(16 31 60 / 0.85)'
    ctx.lineWidth = 4
    ctx.strokeText(s.name, sx, y - 21)
    ctx.fillStyle = '#fff'
    ctx.fillText(s.name, sx, y - 21)
  }

  if (props.pociag) {
    const [x, y] = naEkran(kadr, props.pociag.x, props.pociag.y)
    ctx.beginPath()
    ctx.roundRect(x - 9, y - 6, 18, 12, 3)
    ctx.fillStyle = '#e2543c'
    ctx.fill()
    ctx.strokeStyle = '#fff7e2'
    ctx.lineWidth = 2.5
    ctx.stroke()
  }
  if (props.urwane) {
    // Znak zakazu w miejscu, w którym kończy się droga
    const [x, y] = naEkran(kadr, props.urwane.x + 0.5, props.urwane.y + 0.5)
    ctx.beginPath()
    ctx.arc(x, y, 11, 0, Math.PI * 2)
    ctx.fillStyle = '#cf3f2b'
    ctx.fill()
    ctx.strokeStyle = '#fff'
    ctx.lineWidth = 2.5
    ctx.stroke()
    ctx.fillStyle = '#fff'
    ctx.fillRect(x - 6, y - 2, 12, 4)
  }
}

function stuk(e: MouseEvent): void {
  const r = plotno.value!.getBoundingClientRect()
  let najblizsza: number | null = null
  // Palec jest szerszy od kropki na mapie
  let ile = 26
  for (const s of props.stacje) {
    const [x, y] = naEkran(kadr, s.x + 0.5, s.y + 0.5)
    const d = Math.hypot(x - (e.clientX - r.left), y - (e.clientY - r.top))
    if (d < ile) [ile, najblizsza] = [d, s.id]
  }
  if (najblizsza !== null) emit('wybierz', najblizsza)
}

onMounted(() => {
  rysuj()
  zegar = window.setInterval(rysuj, 200)
})
onBeforeUnmount(() => clearInterval(zegar))
watch(() => [props.stacje, props.kurs, props.urwane], rysuj)
</script>

<template>
  <!-- Klawiatura i pad wybierają z listy pod mapą -->
  <canvas ref="plotno" role="img" :aria-label="tr('Mapa przystanków, do których dojedzie ten pociąg')" @click="stuk" />
</template>

<style scoped>
canvas {
  display: block;
  width: 100%;
  height: 230px;
  margin-bottom: 10px;
  border-radius: 11px;
  corner-shape: bevel;
  background: #17294d;
  cursor: pointer;
}
</style>
