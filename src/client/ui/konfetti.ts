/**
 * Konfetti z trójkątów: te same ścianki, z których ułożony jest świat, tylko luzem.
 * Płótno żyje wyłącznie wtedy, gdy coś spada, więc przez resztę gry nic nie kosztuje.
 */
interface Skrawek {
  x: number
  y: number
  vx: number
  vy: number
  /** Obrót na ekranie i koziołkowanie, od którego skrawek mruga jasną i ciemną stroną */
  a: number
  va: number
  k: number
  vk: number
  r: number
  jasny: string
  ciemny: string
  zostalo: number
}

export const KOLORY = [
  ['#ffd668', '#cf8d14'],
  ['#ee6a52', '#b13425'],
  ['#6fcf97', '#2b8056'],
  ['#7cc3ea', '#2f78b7'],
  ['#fff4d9', '#d3c8b0']
] as const

const spokoj = matchMedia('(prefers-reduced-motion: reduce)')
const zywe: Skrawek[] = []
let plotno: HTMLCanvasElement | null = null
let petla = 0
let ostatnio = 0

function klatka(teraz: number): void {
  const c = plotno
  if (!c) return
  const dt = Math.min(0.05, (teraz - ostatnio) / 1000)
  ostatnio = teraz
  const px = Math.min(1.5, devicePixelRatio || 1)
  const [w, h] = [innerWidth, innerHeight]
  if (c.width !== Math.round(w * px) || c.height !== Math.round(h * px)) {
    c.width = Math.round(w * px)
    c.height = Math.round(h * px)
  }
  const ctx = c.getContext('2d')!
  ctx.setTransform(px, 0, 0, px, 0, 0)
  ctx.clearRect(0, 0, w, h)
  for (let i = zywe.length - 1; i >= 0; i--) {
    const s = zywe[i]!
    s.zostalo -= dt
    if (s.zostalo <= 0 || s.y > h + 20) {
      zywe.splice(i, 1)
      continue
    }
    // Skrawek ma mało masy i dużo powierzchni: wystrzeliwuje szybko, a opada kołysząc się
    const opor = Math.exp(-dt * 2.6)
    s.vx *= opor
    s.vy = s.vy * opor + 620 * dt
    s.x += (s.vx + Math.sin(s.k) * 26) * dt
    s.y += s.vy * dt
    s.a += s.va * dt
    s.k += s.vk * dt
    const plasko = Math.cos(s.k)
    ctx.save()
    ctx.globalAlpha = Math.min(1, s.zostalo * 2.5)
    ctx.translate(s.x, s.y)
    ctx.rotate(s.a)
    ctx.scale(1, plasko)
    ctx.fillStyle = plasko > 0 ? s.jasny : s.ciemny
    ctx.beginPath()
    ctx.moveTo(0, -s.r)
    ctx.lineTo(s.r * 0.9, s.r * 0.7)
    ctx.lineTo(-s.r * 0.9, s.r * 0.7)
    ctx.fill()
    ctx.restore()
  }
  if (zywe.length) petla = requestAnimationFrame(klatka)
  else {
    petla = 0
    c.remove()
    plotno = null
  }
}

export interface Wybuch {
  ile?: number
  sila?: number
  /** Kierunek w radianach, 0 = w prawo; domyślnie w górę */
  kat?: number
  rozrzut?: number
  kolory?: readonly (readonly [string, string])[]
  r?: number
}

export function sypnij(x: number, y: number, o: Wybuch = {}): void {
  if (spokoj.matches) return
  const {ile = 40, sila = 620, kat = -Math.PI / 2, rozrzut = 0.9, kolory = KOLORY, r = 8} = o
  for (let i = 0; i < ile && zywe.length < 260; i++) {
    const a = kat + (Math.random() - 0.5) * 2 * rozrzut
    const v = sila * (0.35 + Math.random() * 0.75)
    const [jasny, ciemny] = kolory[Math.floor(Math.random() * kolory.length)]!
    zywe.push({
      x,
      y,
      vx: Math.cos(a) * v,
      vy: Math.sin(a) * v,
      a: Math.random() * 6.3,
      va: (Math.random() - 0.5) * 9,
      k: Math.random() * 6.3,
      vk: 5 + Math.random() * 9,
      r: r * (0.55 + Math.random() * 0.8),
      jasny,
      ciemny,
      zostalo: 1.5 + Math.random() * 1.4
    })
  }
  if (!plotno) {
    plotno = document.createElement('canvas')
    plotno.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;z-index:9;pointer-events:none'
    plotno.setAttribute('aria-hidden', 'true')
    document.body.append(plotno)
  }
  if (!petla) {
    ostatnio = performance.now()
    petla = requestAnimationFrame(klatka)
  }
}

/** Skrawki lecą spod wskazanego elementu */
export function sypnijZ(el: Element | null | undefined, o?: Wybuch): void {
  const p = el?.getBoundingClientRect()
  if (p?.width) sypnij(p.left + p.width / 2, p.top + p.height / 2, o)
}
