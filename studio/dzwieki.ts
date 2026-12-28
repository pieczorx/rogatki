// Odsłuch wszystkich dźwięków poza grą: studio/dzwieki.html
// Skrypt scripts/dzwieki/nagraj.mjs woła stąd window.nagraj, żeby zapisać muzykę do pliku i ocenić ją w earshot.
import {audio, type Ambience, type LoopHandle, type LoopName, type Mood, type SoundName} from '../src/client/audio/audio.ts'
import {musicBus, Player} from '../src/client/audio/music.ts'
import {LOOPS, SOUNDS} from '../src/client/audio/names.ts'
import {HEARING} from '../src/client/audio/space.ts'

const row = (id: string): HTMLElement => document.getElementById(id)!

function button(into: string, text: string, run: (b: HTMLButtonElement) => void): HTMLButtonElement {
  const b = document.createElement('button')
  b.textContent = text
  b.addEventListener('click', () => run(b))
  row(into).append(b)
  return b
}

function slider(into: string, text: string, [min, max, value]: [number, number, number], run: (value: number) => void): void {
  const label = document.createElement('label')
  const input = document.createElement('input')
  Object.assign(input, {type: 'range', min, max, step: 0.01, value})
  input.addEventListener('input', () => run(input.valueAsNumber))
  label.append(text, input)
  row(into).append(label)
}

const volume = {sound: 0.7, music: 0.35}
slider('glosnosc', 'Dźwięki', [0, 1, volume.sound], v => audio.volumes((volume.sound = v), volume.music))
slider('glosnosc', 'Muzyka', [0, 1, volume.music], v => audio.volumes(volume.sound, (volume.music = v)))
audio.volumes(volume.sound, volume.music)

const moods: (Mood | null)[] = ['start', 'spacer', 'budowa', 'jazda', 'noc', null]
for (const mood of moods)
  button('muzyka', mood ?? 'cisza', b => {
    for (const other of row('muzyka').children) other.classList.toggle('gra', other === b && mood !== null)
    audio.music(mood)
  })

const mix: Ambience = {forest: 0, water: 0, town: 0, wind: 0, night: 0}
const BEDS: Record<keyof Ambience, string> = {
  forest: 'las',
  water: 'woda',
  town: 'miasto',
  wind: 'wiatr',
  night: 'noc',
  rain: 'deszcz',
  blizzard: 'zamieć',
  summer: 'lato',
  jungle: 'dżungla',
  desert: 'pustynia',
  swamp: 'bagno',
  volcano: 'wulkan',
  coast: 'mewy'
}
for (const key of Object.keys(BEDS) as (keyof Ambience)[])
  slider('tlo', BEDS[key], [0, 1, 0], v => {
    mix[key] = v
    audio.ambience(mix)
  })

const running = new Map<LoopName, LoopHandle>()
let rate = 1
for (const name of Object.keys(LOOPS) as LoopName[])
  button('petle', name, b => {
    const old = running.get(name)
    old?.stop()
    if (old) running.delete(name)
    else running.set(name, audio.loop(name, {rate}))
    b.classList.toggle('gra', !old)
  })
slider('predkosc', 'Prędkość', [0.5, 1.8, 1], v => {
  rate = v
  for (const loop of running.values()) loop.set({rate})
})

let last: SoundName = 'klakson'
for (const name of Object.keys(SOUNDS) as SoundName[])
  button('krotkie', name, () => {
    last = name
    audio.play(name)
  })

audio.listener(0, 0, 0, 22)
row('okolica').addEventListener('click', e => {
  const box = row('okolica').getBoundingClientRect()
  const tiles = (part: number): number => (part - 0.5) * 2 * HEARING
  audio.at(last, tiles((e.clientX - box.left) / box.width), tiles((e.clientY - box.top) / box.height))
})

/** Muzyka zagrana bez głośników: stereo 16 bitów, 48 kHz, zapisane jako base64 */
async function nagraj(mood: Mood, seconds: number, section = 0): Promise<string> {
  const ctx = new OfflineAudioContext(2, seconds * 48_000, 48_000)
  const player = new Player(ctx, musicBus(ctx, ctx.destination), mood, 0.1, section)
  player.plan(seconds)
  const result = await ctx.startRendering()
  const [left, right] = [result.getChannelData(0), result.getChannelData(1)]
  const samples = new Int16Array(left.length * 2)
  for (let i = 0; i < left.length; i++) {
    samples[2 * i] = Math.max(-1, Math.min(1, left[i]!)) * 32_767
    samples[2 * i + 1] = Math.max(-1, Math.min(1, right[i]!)) * 32_767
  }
  const bytes = new Uint8Array(samples.buffer)
  let text = ''
  for (let i = 0; i < bytes.length; i += 32_768) text += String.fromCharCode(...bytes.subarray(i, i + 32_768))
  return btoa(text)
}
Object.assign(window, {nagraj, audio})
