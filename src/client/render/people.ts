import {BufferAttribute, BufferGeometry, type Camera, DirectionalLight, Mesh, MeshBasicMaterial, type Scene, type Sprite} from 'three'
import {RUN_SPEED, WALK_SPEED} from '../../shared/balance.ts'
import {ANIMAL_IDS, FUR_COUNT, type Look} from '../../shared/characters.ts'
import {drogaPod} from '../../shared/drogi.ts'
import {DX, DY} from '../../shared/geo.ts'
import {statekType} from '../../shared/catalog/statki.ts'
import {krokPieszo, osiadzPieszo, tunelPod} from '../../shared/gory.ts'
import {zeSwiata} from '../../shared/poklady.ts'
import {type ZBaruId, zaBurta} from '../../shared/zajecia.ts'
import {say, tr} from '../../shared/i18n/tlumacz.ts'
import {planksAt} from '../../shared/pomosty.ts'
import type {Effect, TrainInfo} from '../../shared/protocol.ts'
import {PERSON_TALL} from '../../shared/skala.ts'
import {titleOf} from '../../shared/titles.ts'
import {isWater} from '../../shared/worldgen.ts'
import type {Wisi} from '../../shared/zwodzone.ts'
import {party} from '../party.ts'
import {phone, ui} from '../state.ts'
import {kolorZnajomego} from '../ui/znajomi.ts'
import {type Boat, type Walker, world} from '../world.ts'
import {Actor, BODY, type Doing, holds} from './chars/actor.ts'
import {Bits} from './chars/bits.ts'
import {Cast} from './chars/cast.ts'
import {Crowd} from './chars/crowd.ts'
import {lookKey} from './chars/figure.ts'
import {UNLIT} from './chars/jednoslady.ts'
import {type Seating, seatOf} from './chars/seating.ts'
import {hatch, put} from './chars/things.ts'
import {Rings} from './chars/rings.ts'
import {gotowa} from './chars/warsztat.ts'
import {type Krawedz, type Zwis, zwis} from './chars/wisi.ts'
import type {NaStatku} from './statki.ts'
import {label, setPlayerLabel} from './labels.ts'
import {lamps} from './lamps.ts'
import {Tragarze} from './tragarze.ts'
import type {Trains} from './trains.ts'
import {ASPHALT, HALF} from './models/nawierzchnie.ts'
import {depthAt, WATER_LEVEL} from './water.ts'

const {hypot, atan2, abs, sin, cos, min, max, exp, floor, PI} = Math

/** Miejsce w pociągu: punkt na torze, kierunek jazdy i wysokość dachu */
export interface Seat {
  x: number
  y: number
  z: number
  angle: number
  roof: number
}

interface Puppet {
  actor: Actor
  doing: Doing
  look: string
  name: Sprite
  /** Ile widać nad głową: 0 samo imię, 1 także poziom i tytuł, 2 także to, z czego słynie */
  tag: 0 | 1 | 2
  /** Kiedy napis nad głową sprawdza się znowu */
  tagAt: number
  /** Dłuższy napis jest większy, bo ma drobny druk; rośnie płynnie */
  tagSize: number
  /** Wygładzona prędkość: z sieci położenie przychodzi skokami */
  speed: number
  /** Kiedy ostatnio poleciała łza, nutka albo kurz */
  puff: number
  /** Na lądzie, brodzi po dnie czy płynie; przy zmianie wysokość dochodzi płynnie o `drop` */
  footing: 'lad' | 'brod' | 'woda' | null
  drop: number
  /** Podłoże z poprzedniej klatki: na próg peronu wchodzi się krokiem, a nie teleportem */
  floor: number | null
  /** O tyle wyżej stoi się na jezdni niż na trawie obok; bez tego bruk zakrywa bose stopy */
  kerb: number
  /** Skąd rzucił się do krawędzi podnoszonego mostu i na ile już się jej trzyma, 0-1 */
  chwyt: {x: number; y: number; z: number; k: number; od: number}
  lastX: number
  lastY: number
}

const MAX_FIGURES = 140
/** O tyle pól dalej zostaje na scenie ten, kto już na niej jest */
const KEEP = 6
/** Auta są w skali mniejsze od ludzi, więc w fotelu trzeba się trochę skurczyć */
const IN_AUTO = 0.72

/** Złoże to stos wyższy od pasa, a da się przez nie przejść */
const inHeap = (x: number, y: number): boolean =>
  [-0.45, 0.45].some(dx =>
    [-0.45, 0.45].some(dy => {
      const [tx, ty] = [floor(x + dx), floor(y + dy)]
      return world.deposit(tx, ty) !== undefined && !world.occupied(tx, ty)
    })
  )

/** Nad pociągiem w tunelu skała się rozchyla, więc sylwetka tylko by przeszkadzała; pieszemu nikt jej nie rozchyli */
const buried = (x: number, z: number): boolean => tunelPod(world, Math.floor(x), Math.floor(z))
const NAMED = 40
/** Od ilu pól i najwyżej u ilu osób widać coraz więcej nad głową: w tłumie wystarczą imiona */
const TAGS = [
  {far: 16, many: 12},
  {far: 5, many: 5}
] as const
const TAG_MS = 400
/** Tyle sekund trwa skok do krawędzi podnoszonego mostu i tyle wstawanie, gdy most już opadł */
const SKOK = 0.45
const WSTAWANIE = 0.7
/** Od tego momentu wchodzenia w głowę własnej postaci już nie widać */
const HEAD = 0.55

/** Czy w tym punkcie pod stopami jest jezdnia, a nie pobocze */
function paved(px: number, py: number): boolean {
  const q = drogaPod(world, px, py)
  // Na moście poziom jezdni jest już w poziomie gruntu
  if (!q || world.bridgeInfo(q.x, q.y)) return false
  const {x, y} = q
  const mask = world.road(x, y)
  const [u, v] = [px - x - 0.5, py - y - 0.5]
  if (hypot(u, v) < HALF) return true
  for (let d = 0; d < 8; d++) {
    const [a, b] = [DX[d]!, DY[d]!]
    if (mask & (1 << d) && u * a + v * b > 0 && abs(u * b - v * a) < HALF * hypot(a, b)) return true
  }
  return false
}

/** Gracze, ich pojazdy i rekwizyty, tłum na peronach i przechodnie */
export class People {
  readonly #scene: Scene
  readonly #cast: Cast
  readonly #bits = new Bits()
  readonly #crowd: Crowd
  readonly #tragarze: Tragarze
  readonly #puppets = new Map<number, Puppet>()
  /** Najęci maszyniści drezyn, według numeru pociągu */
  readonly #hired = new Map<number, {actor: Actor; doing: Doing}>()
  readonly #probe: Mesh
  /** Własna postać rusza się od razu, więc nie czeka na sieć */
  readonly self = {x: 0, y: 0, z: 0, moving: false, run: false}
  /** 0 = widać całą postać, 1 = kamera siedzi w jej głowie */
  inside = 0
  #eyes = 0
  /** Czyjejś postaci nie widać, bo właśnie zbiera się do kupy */
  gone: number | null = null
  /** Kto unosi się nad ziemią, na przykład na latającym dywanie, i jak wysoko */
  readonly lifted = new Map<number, number>()
  /** Ktoś wpadł do wody; siła 0-1 */
  splashed: (x: number, y: number, force: number) => void = () => {}
  /** Czyjaś ręka weszła w wodę */
  stroked: (x: number, y: number, mine: boolean) => void = () => {}
  readonly #rings: Rings
  /** Miejsce w pociągu dla pasażera, licząc od czoła; podaje je ten, kto rysuje pociągi */
  ride: (train: number, behind: number) => Seat | null = () => null
  /** Pierwszy człon pociągu, żeby załoga drezyny trzymała się tego, co naprawdę widać */
  car: Trains['car'] = () => null
  /** Własne miejsce na drezynie albo w pociągu, dla kamery w widoku z oczu */
  place: Seating | null = null
  /** Na jakiej wysokości ma oczy własna postać */
  oczy = 0
  /** Głowa n-tej osoby w aucie bez dachu */
  drive: (auto: number, n: number) => Seat | null = () => null
  /** Kto co trzyma w ręku po wizycie w barze na promie i do kiedy, na zegarze przeglądarki */
  readonly przekaska = new Map<number, {co: ZBaruId; do: number}>()
  /** Krawędź podnoszonego mostu; podaje ją ten, kto rysuje przęsła */
  klapa: (most: number, m: number) => Krawedz | null = () => null
  /** Własne oczy, gdy trzyma się mostu, i to, jak mocno gracz przebiera nogami */
  zwis: Zwis['oczy'] | null = null
  szarpie = 0
  /** Miejsce na pokładzie; podaje je ten, kto rysuje statki */
  deck: (statek: number, player: number) => NaStatku | null = () => null

  constructor(scene: Scene) {
    this.#scene = scene
    this.#cast = new Cast(scene)
    this.#crowd = new Crowd(this.#cast)
    this.#tragarze = new Tragarze(scene, this.#cast, this.#crowd)
    this.#rings = new Rings(scene)
    // Pusty trójkąt, który zawsze się rysuje: podgląda kamerę, żeby nie liczyć ludzi poza kadrem
    const geometry = new BufferGeometry().setAttribute('position', new BufferAttribute(new Float32Array(9), 3))
    this.#probe = new Mesh(geometry, new MeshBasicMaterial({colorWrite: false, depthWrite: false}))
    this.#probe.frustumCulled = false
    this.#probe.onBeforeRender = (_r, _s, camera: Camera) => {
      // Jakość zna tylko scena: na niskiej mapa cieni jest mała
      const sun = scene.children.find(o => o instanceof DirectionalLight) as DirectionalLight | undefined
      this.#crowd.watch(camera, !sun || sun.shadow.mapSize.x > 1500)
    }
    scene.add(this.#probe)
    world.on('player-gone', id => this.#remove(id))
    world.on('effect', e => this.#effect(e))
  }

  get crowd(): Crowd {
    return this.#crowd
  }

  /** W którą stronę patrzy gracz */
  yawOf(id: number): number {
    return this.#puppets.get(id)?.actor.yaw ?? 0
  }

  /** Stopy i czubek głowy gracza na ekranie; null, gdy go nie widać albo w czymś siedzi */
  glowa(id: number): {x: number; y: number; h: number; top: number; yaw: number} | null {
    const p = this.#puppets.get(id)
    if (!p || p.doing.seat) return null
    return {x: p.doing.x, y: p.doing.z, h: p.doing.y, top: p.doing.y + p.actor.top, yaw: p.actor.yaw}
  }

  /** O ile radianów kołysze się własna postać, gdy komuś zakręciło się w głowie od kamery */
  chwieje = 0

  /** Gdzie naprawdę stoi gracz i jak wysoko sięga to, co ma na głowie */
  gdzie(id: number): {x: number; y: number; z: number; czubek: number; yaw: number} | null {
    const p = this.#puppets.get(id)
    return p ? {x: p.doing.x, y: p.doing.y, z: p.doing.z, czubek: p.doing.y + p.actor.top, yaw: p.actor.yaw} : null
  }

  /** Ilu ludzi jest teraz na scenie; do zdjęć i testów */
  get count(): Record<string, number> {
    return {gracze: this.#puppets.size, ...this.#crowd.count, tragarze: this.#tragarze.count, rzeczy: this.#cast.size}
  }

  #remove(id: number): void {
    const p = this.#puppets.get(id)
    if (!p) return
    this.#scene.remove(p.name)
    p.name.material.dispose()
    this.#puppets.delete(id)
  }

  /** `n` to miejsce w kolejce od najbliższej osoby, a `far` odległość od niej. Zapas przy odchodzeniu, żeby napis nie migał. */
  #tag(p: Puppet, w: Walker, n: number, far: number, now: number): void {
    const fits = ({far: reach, many}: (typeof TAGS)[number], had: boolean): boolean =>
      far < reach + (had ? 1.5 : 0) && n <= many + (had ? 2 : 0)
    const mine = far < 0
    const tag = !fits(TAGS[0], p.tag > 0) ? 0 : !mine && fits(TAGS[1], p.tag > 1) ? 2 : 1
    if (tag === p.tag && now < p.tagAt) return
    p.tag = tag
    p.tagAt = now + TAG_MS
    const {id, name, country, level, title, slawa, bilet} = w.info
    const friend = tag > 0 && phone.state?.friends.some(f => f.id === id)
    setPlayerLabel(p.name, {
      name,
      country,
      ...(tag > 0 && {level, title: title ? tr(titleOf(title).name) : undefined, bilet}),
      ...(friend && {friend: kolorZnajomego(id)}),
      ...(tag > 1 && {fame: [friend ? tr('w znajomych') : '', slawa ? say(slawa) : ''].filter(Boolean).join(' · ')})
    })
  }

  /** Bez `ready` postać zostaje w tym, co ma na sobie */
  #puppet(w: Walker, ready: boolean): Puppet {
    const {look} = w.info
    let p = this.#puppets.get(w.info.id)
    const key = lookKey(look)
    if (!p) {
      const name = label(w.info.name, 'gracz')
      this.#scene.add(name)
      p = {
        actor: new Actor(look, w.info.id),
        doing: {x: w.x, y: 0, z: w.y, speed: 0},
        look: key,
        name,
        tag: 0,
        tagAt: 0,
        tagSize: 1,
        speed: 0,
        puff: 0,
        footing: null,
        drop: 0,
        floor: null,
        kerb: 0,
        // Kto wchodzi w kadr, już wisząc, ten się dopiero nie rzuca
        chwyt: {x: w.x, y: 0, z: w.y, k: w.info.wisi ? 1 : 0, od: 0},
        lastX: w.x,
        lastY: w.y
      }
      this.#puppets.set(w.info.id, p)
    }
    if (ready && p.look !== key) {
      p.look = key
      p.actor.dress(look)
      p.actor.trick('podskok')
    }
    return p
  }

  update(dt: number, time: number, yaw: number, focusX: number, focusY: number, grow: number): void {
    const cast = this.#cast
    // Kamera nisko nad ziemią to widok z oczu albo zza pleców
    this.#eyes += ((this.#crowd.low ? 1 : 0) - this.#eyes) * min(1, dt * 6)
    // Z daleka postać rośnie, ale wolniej niż napisy: ma być widoczna, a nie większa od domu
    const big = 1 + max(0, min(0.7, (grow - 0.9) * 0.5)) * (1 - this.#eyes)
    this.#tick(dt)
    cast.begin()
    this.#crowd.prepare()
    const me = ui.me?.id
    // Kto już jest na scenie, ma pierwszeństwo, żeby dwie osoby na skraju nie zamieniały się w kółko miejscami
    const near = [...world.players.values()]
      .map(w => {
        const far = w.info.id === me ? -1 : hypot(w.x - focusX, w.y - focusY)
        return {w, far, turn: this.#puppets.has(w.info.id) ? far - KEEP : far}
      })
      .sort((a, b) => a.turn - b.turn)
      .slice(0, MAX_FIGURES)
      .sort((a, b) => a.far - b.far)
    const shown = new Set<number>()
    const seats = new Map<number, number>()
    const seated = new Map<number, number>()
    let {rich} = this.#crowd
    const now = performance.now()
    near.forEach(({w, far: apart}, i) => {
      const {auto} = w.info
      const driver = auto == null ? null : world.autos.get(auto)?.info.driver
      const wheel = auto == null ? null : this.drive(auto, driver?.kind === 'gracz' && driver.id === w.info.id ? 0 : 1)
      // W zwykłym aucie widać samo auto. Imię kierowcy wisi nad nim tak czy inaczej.
      if (auto != null && !wheel) return
      const mine = w.info.id === me
      const here = this.#puppets.has(w.info.id)
      // Nowy strój lepi się w tle, a do tego czasu widać stary. Tylko własna postać nie może czekać przy wejściu do gry.
      const ready = (mine && !here) || gotowa(w.info.look, 'gracz')
      if (!ready && !here) return
      const p = this.#puppet(w, ready)
      const {doing: d, actor} = p
      if (mine) this.oczy = actor.figure.eye * BODY
      d.scale = w.info.riding === null && w.info.statek == null ? big : 1
      d.swims = false
      d.deck = null
      delete d.wisi
      if (mine) this.zwis = null
      let seat: Seat | null = null
      let roof: number | null = null
      if (wheel) {
        seat = wheel
        d.scale = IN_AUTO
        this.#sit(p, w, seat, {behind: 0, back: false, how: 'siedzi', floor: 0})
        const {eye, top} = actor.figure
        d.y = min(wheel.z - eye * IN_AUTO * BODY, wheel.roof - top * IN_AUTO * BODY)
        d.seat = 'kieruje'
      } else if (w.info.riding !== null) {
        const n = seats.get(w.info.riding) ?? 0
        seats.set(w.info.riding, n + 1)
        // Kto prowadzi, ten siedzi z przodu, choćby wsiadł ostatni
        const train = world.trains.get(w.info.riding)
        const drives = train?.driver?.kind === 'gracz' ? train.driver.id : null
        const free = drives === null && !(train && this.#pumped(train))
        const at = w.info.id === drives ? 0 : free ? n : n - (seated.get(w.info.riding) ?? 0) + 1
        if (w.info.id === drives) seated.set(w.info.riding, 1)
        const place = train && at < 6 ? seatOf(train.cars, at) : null
        if (mine) this.place = place
        seat = place && this.ride(w.info.riding, place.behind)
        if (!seat || !place) return
        roof = place.how === 'dach' ? place.floor : null
        this.#sit(p, w, seat, place)
      } else if (w.info.statek != null) {
        if (!this.#board(p, w)) return
      } else if (!w.info.wisi || !this.#trzyma(p, w, w.info.wisi, mine, dt)) this.#go(p, w, mine, dt)
      shown.add(w.info.id)

      const inside = mine ? this.inside : 0
      const hidden = inside > HEAD
      // Na drezynie i za sterem głowa patrzy, gdzie chce, a ręce zostają na uchwytach
      const busy = holds(d)
      if (hidden && !busy) actor.yaw = d.yaw = yaw + PI
      // Kadr znamy z poprzedniej klatki, a własna postać nie może mrugnąć przy każdym przeskoku kamery
      const visible = w.info.id !== this.gone && (mine || this.#crowd.sees(d.x, d.y, d.z))
      const far = this.#crowd.far(d.x, d.y, d.z)
      d.far = far > 40
      // Zapas trzech miejsc, żeby dwie osoby idące obok siebie nie zamieniały się co klatkę na szczegóły
      d.lite = !mine && (far > this.#crowd.detail * 1.7 || rich <= (d.lite ? 3 : 0))
      if (visible && !d.lite) rich--
      d.plain = far > this.#crowd.plain
      const je = d.speed < 0.08 && !d.activity && !d.swims && !busy ? this.przekaska.get(w.info.id) : undefined
      if (je && je.do > now) d.wait = je.co === 'gofr' ? 'gofr' : 'kawa'
      else delete d.wait
      actor.update(dt, d)
      d.ghost = hidden
      const heap = mine && !seat && inHeap(w.x, w.y)
      if (mine) cast.heap = heap
      d.trace = mine && !wheel && inside < 0.05 && (heap || this.#eyes < 0.4) && (w.info.riding === null || !buried(d.x, d.z))
      cast.dim = far > this.#crowd.shade
      if (visible || hidden) {
        if (!hidden || !seat || busy) actor.draw(cast, d)
        if (hidden && (busy || (!seat && !d.swims))) actor.paws(cast, d)
        if (seat && !hidden && roof !== null) put(cast, hatch(), {x: seat.x, y: seat.z + roof, z: seat.y, yaw: actor.yaw, scale: BODY})
      }
      this.#extras(p, dt, far, mine)

      // Z oczu nazwy zza domów robiłyby z ekranu książkę telefoniczną
      const open = this.#eyes < 0.5 || (far < 16 && this.#crowd.clear(d.x, d.z))
      const named = i < NAMED && !hidden && !wheel && visible && open
      p.name.visible = named
      if (!named) return
      this.#tag(p, w, i, apart, now)
      // Z góry napis rośnie z odległością kamery, a z bliska trzyma stały rozmiar na ekranie
      const eyes = this.#eyes
      p.tagSize += (1 + p.tag * 0.17 - p.tagSize) * min(1, dt * 7)
      const tall = (0.25 * grow * (1 - eyes) + max(0.05, min(0.5, far * 0.034)) * eyes) * p.tagSize
      const top = d.y + actor.top * (d.swims ? 0.6 : 1) + (d.gear ? 0.12 * BODY * big : 0) + 0.03 + tall * 0.55
      const {ratio, rows = 1} = p.name.userData as {ratio: number; rows?: number}
      p.name.position.set(d.x, top + ((rows - 1) * tall) / 2, d.z)
      p.name.scale.set(tall * rows * ratio, tall * rows, 1)
    })
    for (const id of this.#puppets.keys()) if (!shown.has(id)) this.#remove(id)
    for (const id of this.#hired.keys()) if (!world.trains.has(id)) this.#hired.delete(id)
    for (const [id, t] of world.trains) if (this.#pumped(t)) this.#hire(id, t, dt)
    this.#crowd.update(dt, time, focusX, focusY, big)
    this.#tragarze.update(dt, time, big)
    this.#bits.update(dt)
    this.#bits.draw(cast, yaw)
    this.#rings.update(dt)
    cast.end(dt)
  }

  /** Czy na odkrytej drezynie pracuje najęty maszynista */
  #pumped(t: TrainInfo): boolean {
    return t.driver?.kind === 'maszynista' && !!seatOf(t.cars, 0).deck
  }

  /** W zwykłym pociągu maszynista jest częścią modelu, ale przy wahaczu musi się ruszać, bo inaczej belka pompowałaby się sama */
  #hire(id: number, t: TrainInfo, dt: number): void {
    const car = this.car(id)
    if (!car) return
    let h = this.#hired.get(id)
    if (!h) {
      const look: Look = {
        animal: ANIMAL_IDS[id % ANIMAL_IDS.length]!,
        fur: id % FUR_COUNT,
        hat: 'konduktor',
        glasses: 'brak',
        outfit: 'maszynista'
      }
      if (!gotowa(look, 'tlum')) return
      this.#hired.set(id, (h = {actor: new Actor(look, id), doing: {x: 0, y: 0, z: 0, speed: 0}}))
    }
    const {actor, doing: d} = h
    actor.board(d, seatOf(t.cars, 0), car.matrix, car.road, car.v)
    const far = this.#crowd.far(d.x, d.y, d.z)
    if (far > this.#crowd.shade * 2 || !this.#crowd.sees(d.x, d.y, d.z)) return
    d.far = far > 40
    d.lite = far > this.#crowd.detail * 1.7
    actor.update(dt, d)
    this.#cast.dim = far > this.#crowd.shade
    actor.draw(this.#cast, d)
  }

  #go(p: Puppet, w: Walker, mine: boolean, dt: number): void {
    const {doing: d} = p
    let moving = mine ? this.self.moving : false
    if (mine) {
      w.x = this.self.x
      w.y = this.self.y
      w.z = this.self.z
    } else {
      // Pociąg wyrzucił kogoś do domu albo fala na brzeg: bez przejazdu przez pół mapy
      const ease = hypot(w.tx - w.x, w.ty - w.y) > 5 ? 1 : 1 - exp(-dt * 11)
      const {x, y} = w
      w.x += (w.tx - w.x) * ease
      w.y += (w.ty - w.y) * ease
      w.z = krokPieszo(world, x, y, w.z, w.x, w.y, 0.4, 0.2) ?? osiadzPieszo(world, w.x, w.y, w.z)
      moving = hypot(w.tx - w.x, w.ty - w.y) > 0.03
    }
    const dx = w.x - p.lastX
    const dy = w.y - p.lastY
    p.lastX = w.x
    p.lastY = w.y
    // Przeskok po wysiadaniu albo poprawce z serwera to nie bieg
    const speed = dt > 0 && hypot(dx, dy) < 1.5 ? hypot(dx, dy) / dt : 0
    p.speed += ((moving ? min(9, speed) : 0) - p.speed) * (1 - exp(-dt * (moving ? 10 : 22)))
    const {gear, activity} = w.info
    d.x = w.x
    d.y = this.#level(p, w, dt)
    d.z = w.y
    d.seat = null
    d.pitch = d.roll = mine ? this.chwieje : 0
    d.speed = moving ? max(0.4, p.speed) : p.speed > 0.25 ? p.speed : 0
    d.run = !gear && !d.swims && ((mine ? this.self.run : w.run) || p.speed > (WALK_SPEED + RUN_SPEED) / 2) && p.speed > WALK_SPEED * 0.7
    d.gear = d.swims ? null : (gear ?? null)
    d.activity = moving ? null : (activity ?? null)
    if (moving && hypot(dx, dy) > dt * 0.3) d.yaw = atan2(dx, dy)
    d.water = d.activity === 'lowi' ? this.#water(p, w, mine) : null
    if (d.water) d.yaw = atan2(d.water.x - d.x, d.water.z - d.z)
    if (p.chwyt.k) this.#wstaje(p, dt)
  }

  /** Trzyma się krawędzi mostu, który idzie w górę: najpierw rzuca się do niej na brzuch, a potem wisi. False = mostu nie widać. */
  #trzyma(p: Puppet, w: Walker, wisi: Wisi, mine: boolean, dt: number): boolean {
    const at = this.klapa(wisi.most, wisi.m)
    if (!at) return false
    const {doing: d, actor, chwyt} = p
    if (!chwyt.k) Object.assign(chwyt, {x: d.x, y: d.y, z: d.z, od: 0})
    // Kto dopiero wszedł w kadr, tego widać już na miejscu
    if (hypot(chwyt.x - at.x, chwyt.z - at.z) > 4) chwyt.k = 1
    chwyt.k = min(1, chwyt.k + dt / SKOK)
    chwyt.od += dt
    const szarpie = mine ? this.szarpie : 0
    const z = zwis(actor.figure, (d.scale ?? 1) * BODY, at, wisi.m, chwyt.od, szarpie)
    const k = chwyt.k * chwyt.k * (3 - 2 * chwyt.k)
    d.x = chwyt.x + (z.x - chwyt.x) * k
    d.y = chwyt.y + (z.y - chwyt.y) * k + sin(k * PI) * 0.09
    d.z = chwyt.z + (z.z - chwyt.z) * k
    d.yaw = z.yaw
    d.pitch = z.pitch * k
    d.roll = z.roll
    d.wisi = {pion: z.pion, szarpie}
    d.speed = p.speed = 0
    d.seat = d.gear = d.activity = d.water = null
    d.run = false
    if (mine) this.zwis = {x: d.x + (z.oczy.x - z.x), y: d.y + (z.oczy.y - z.y), z: d.z + (z.oczy.z - z.z)}
    // Wstanie dokładnie tam, gdzie leżał, więc nikt się potem nie przesuwa
    w.x = p.lastX = w.tx = w.info.x
    w.y = p.lastY = w.ty = w.info.y
    p.footing = null
    p.floor = null
    return true
  }

  /** Przęsło leży: kto się trzymał, ten podnosi się z brzucha */
  #wstaje(p: Puppet, dt: number): void {
    const {doing: d, chwyt} = p
    // Przeniesiony gdzie indziej stoi tam od razu na nogach
    chwyt.k = hypot(d.x - chwyt.x, d.z - chwyt.z) > 3 ? 0 : max(0, chwyt.k - dt / WSTAWANIE)
    const k = chwyt.k * chwyt.k * (3 - 2 * chwyt.k)
    d.pitch = (d.pitch ?? 0) + (PI / 2) * k
    d.y += 0.07 * k
  }

  /** Wysokość stóp, a u pływaka tafla wody. Przy brzegu, gdzie jest płytko, brodzi się po dnie. */
  #level(p: Puppet, w: Walker, dt: number): number {
    const {doing: d, actor} = p
    let level = world.ground(w.x, w.y, w.z)
    let footing: Puppet['footing'] = 'lad'
    if (world.swims(w.x, w.y, w.z)) {
      const deep = depthAt(w.x, w.y)
      d.swims = deep > actor.top * 0.45
      footing = d.swims ? 'woda' : 'brod'
      level = d.swims ? WATER_LEVEL : WATER_LEVEL - deep
    }
    // Wyżej niż na peron już się nie wchodzi, tylko trafia gdzie indziej
    if (p.floor !== null && footing === 'lad' && p.footing === 'lad' && abs(level - p.floor) < 0.3) {
      const step = level - p.floor
      if (abs(step) > 0.05) p.drop -= step
    }
    p.floor = level
    if (p.footing && p.footing !== footing) {
      p.drop += d.y - p.drop - p.kerb - level
      // Skok przez pół mapy to nie skok do wody
      if (abs(p.drop) > 0.6) p.drop = 0
      if (footing === 'woda') this.splash(w.x, w.y, min(1, 0.45 + p.speed * 0.15))
    }
    p.footing = footing
    p.drop *= exp(-dt * 8)
    p.kerb += ((footing === 'lad' && paved(w.x, w.y) ? ASPHALT : 0) - p.kerb) * (1 - exp(-dt * 18))
    return level + p.drop + p.kerb + (d.swims ? 0 : (this.lifted.get(w.info.id) ?? 0))
  }

  /** Kropla po kropli i kręgi: skok do wody, a z większą siłą fala */
  splash(x: number, y: number, force: number): void {
    const n = Math.round(8 + force * 14)
    for (let i = 0; i < n; i++) {
      const a = (i / n) * PI * 2 + Math.random()
      const v = (0.35 + Math.random() * 0.6) * (0.6 + force)
      this.#bits.add('kropla', x + cos(a) * 0.06, WATER_LEVEL, y + sin(a) * 0.06, {
        vx: cos(a) * v,
        vz: sin(a) * v,
        vy: (1.1 + Math.random() * 1.3) * (0.7 + force * 0.6),
        fall: 6,
        life: 0.45 + force * 0.25 + Math.random() * 0.2,
        size: 0.7 + Math.random() * force
      })
    }
    this.#rings.add(x, y, 0.35 + force * 0.5)
    this.#rings.add(x, y, 0.2 + force * 0.25)
    this.splashed(x, y, force)
  }

  /** Gdzie pływa spławik: własny zna wędka, a cudzy to najbliższa woda przed postacią */
  #water(p: Puppet, w: Walker, mine: boolean): Doing['water'] {
    const rod = mine ? party.rod : null
    if (rod) return {x: rod.x, z: rod.y, y: rod.ice ? -0.1 : -0.17, tug: rod.state === 'bierze' || rod.state === 'hol'}
    if (p.doing.water) return p.doing.water
    let best: Doing['water'] = null
    let score = Infinity
    for (let d = 0; d < 8; d++) {
      const x = Math.floor(w.x) + DX[d]!
      const y = Math.floor(w.y) + DY[d]!
      if (!isWater(world.kind(x, y)) || planksAt(world, x + 0.5, y + 0.5)) continue
      const far = hypot(x + 0.5 - w.x, y + 0.5 - w.y)
      if (far < score) [best, score] = [{x: x + 0.5, z: y + 0.5, y: -0.17, tug: null}, far]
    }
    return best
  }

  /** Jedzie w okrągłym włazie w dachu i widać go do pasa, a na drezynie jedzie na wierzchu */
  #sit(p: Puppet, w: Walker, s: Seat, place: Seating): void {
    const {doing: d, actor} = p
    const car = place.deck && this.car(w.info.riding!)
    d.pitch = d.roll = 0
    d.x = w.x = w.tx = p.lastX = s.x
    d.z = w.y = w.ty = p.lastY = s.y
    d.y = s.z + place.floor - actor.seat - (place.how === 'dach' ? 0.13 * BODY : 0)
    d.yaw = PI / 2 - s.angle + (place.back ? PI : 0)
    d.speed = p.speed = 0
    d.seat = place.how === 'dach' ? 'siedzi' : place.how
    if (car) actor.board(d, place, car.matrix, car.road, car.v)
    d.gear = d.activity = null
    d.run = false
    d.water = null
  }

  /** Stoi na pokładzie i kołysze się razem z nim; false = pod pokładem */
  #board(p: Puppet, w: Walker): boolean {
    const at = this.deck(w.info.statek!, w.info.id)
    if (!at) return false
    const {doing: d, actor} = p
    d.x = w.x = w.tx = p.lastX = at.x
    d.z = w.y = w.ty = p.lastY = at.z
    d.y = at.y - (at.sits ? actor.seat : 0)
    d.yaw = at.yaw
    d.speed = p.speed = at.krok?.speed ?? 0
    d.seat = at.sits ? 'siedzi' : null
    d.deck = at.crew
    d.gear = null
    d.run = at.krok?.run ?? false
    const b = d.speed < 0.05 && w.info.activity === 'lowi' ? world.statki.get(w.info.statek!) : undefined
    d.activity = b ? 'lowi' : null
    d.water = b ? this.#zaBurta(b, at, w.info.id === ui.me?.id) : null
    if (d.water) d.yaw = atan2(d.water.x - d.x, d.water.z - d.z)
    p.footing = null
    return true
  }

  /** Z pokładu spławik płynie razem ze statkiem, za bliższą burtą */
  #zaBurta(b: Boat, at: {x: number; z: number}, mine: boolean): NonNullable<Doing['water']> {
    const {x, y} = zaBurta(b, statekType(b.info.type).width, zeSwiata(b, at.x, at.z))
    const rod = mine ? party.rod : null
    return {x, z: y, y: -0.17, tug: rod ? rod.state === 'bierze' || rod.state === 'hol' : null}
  }

  // --- Drobiazgi wokół postaci ---

  #extras(p: Puppet, dt: number, far: number, mine: boolean): void {
    const {actor, doing: d} = p
    if (actor.flashing) lamps.flash({x: d.x + sin(actor.yaw) * 0.8, z: d.z + cos(actor.yaw) * 0.8, r: 3.4, color: '#e8f2ff', power: 2.6})
    if (d.gear && !UNLIT.has(d.gear)) {
      lamps.flash({
        x: d.x + sin(actor.yaw) * 0.2,
        z: d.z + cos(actor.yaw) * 0.2,
        r: 3.6,
        color: '#ffe2ae',
        power: 1.1,
        angle: PI / 2 - actor.yaw,
        cone: 0.5
      })
    }
    if (far > 45) return
    p.puff += dt
    const at = (kind: Parameters<Bits['add']>[0], up: number, side: number, o: Parameters<Bits['add']>[4]): void =>
      this.#bits.add(kind, d.x + cos(actor.yaw) * side, d.y + up, d.z - sin(actor.yaw) * side, o)
    const {top, eye} = actor
    switch (actor.doing) {
      case 'plynie':
        if (actor.step) this.stroked(d.x, d.z, mine)
        if (p.puff < 0.5) break
        p.puff = 0
        this.#rings.add(d.x + sin(actor.yaw) * top * 0.4, d.z + cos(actor.yaw) * top * 0.4, 0.3)
        if (far < 30)
          this.#bits.add('kropla', d.x - sin(actor.yaw) * top * 0.4, d.y, d.z - cos(actor.yaw) * top * 0.4, {
            vx: (Math.random() - 0.5) * 0.4,
            vz: (Math.random() - 0.5) * 0.4,
            vy: 0.7 + Math.random() * 0.4,
            fall: 6,
            life: 0.3,
            size: 0.7
          })
        break
      case 'unosi':
        if (p.puff < 1.1) break
        p.puff = 0
        this.#rings.add(d.x, d.z, 0.26)
        break
      case 'gest-spi':
        if (p.puff > 1.5) {
          p.puff = 0
          at('zet', top * 0.8, -0.08, {vy: 0.22, vx: 0.05, life: 2.4, size: 0.7})
        }
        break
      case 'gest-placze':
        if (p.puff > 0.13) {
          p.puff = 0
          const side = Math.random() < 0.5 ? 1 : -1
          at('lza', eye, side * 0.065, {
            vx: cos(actor.yaw) * side * 0.4 + sin(actor.yaw) * 0.25,
            vz: -sin(actor.yaw) * side * 0.4 + cos(actor.yaw) * 0.25,
            vy: 0.7,
            fall: 5,
            life: 0.45,
            size: 0.7
          })
        }
        break
      case 'gest-tanczy':
        if (p.puff > 0.55) {
          p.puff = 0
          at('nuta', top * 0.9, Math.random() < 0.5 ? 0.13 : -0.13, {vy: 0.4, life: 1.3, size: 0.7})
        }
        break
      case 'trafienie':
        if (p.puff > 0.28) {
          p.puff = 0
          const a = Math.random() * 6
          this.#bits.add('gwiazda', d.x + cos(a) * 0.11, d.y + top + 0.02, d.z + sin(a) * 0.11, {life: 0.6, vy: 0.1, size: 0.7})
        }
        break
      case 'biegnie':
        if (actor.step && far < 26) at('kurz', 0.02, (Math.random() - 0.5) * 0.08, {vy: 0.2, life: 0.4, size: 0.45 + Math.random() * 0.35})
    }
  }

  // --- Zdarzenia ---

  #effect(e: Effect): void {
    if (e.t === 'gest') {
      const p = this.#puppets.get(e.player)
      if (!p) return
      p.actor.gesture(e.gesture)
      this.#crowd.react(e.gesture, p.doing.x, p.doing.z)
    } else if (e.t === 'krzyk') {
      const p = this.#puppets.get(e.player)
      if (!p) return
      p.actor.shout()
      this.#crowd.react('krzyk', p.doing.x, p.doing.z)
    } else if (e.t === 'rzut') this.#throw(e)
    else if (e.t === 'awans' || e.t === 'brawo') {
      const p = this.#puppets.get(e.player)
      const w = world.players.get(e.player)
      if (w && e.t === 'awans') w.info.level = e.level
      if (!p) return
      p.actor.gesture('kibicuje')
      this.#burst('gwiazda', p, 9)
    } else if (e.t === 'prezent') {
      for (const id of [e.player, e.to]) {
        const p = this.#puppets.get(id)
        if (p) this.#burst('serce', p, 5)
      }
      this.#puppets.get(e.to)?.actor.trick('podskok')
    }
  }

  #burst(kind: 'gwiazda' | 'serce', p: Puppet, many: number): void {
    const {doing: d, actor} = p
    for (let i = 0; i < many; i++) {
      const a = (i / many) * PI * 2
      this.#bits.add(kind, d.x, d.y + actor.top * 0.8, d.z, {
        vx: cos(a) * 0.7,
        vz: sin(a) * 0.7,
        vy: 1.6 + Math.random() * 0.5,
        fall: 3.2,
        life: 1.1,
        size: 0.85
      })
    }
  }

  #throw(e: Extract<Effect, {t: 'rzut'}>): void {
    const p = this.#puppets.get(e.player)
    if (p) {
      p.doing.yaw = p.actor.yaw = atan2(e.tx - e.x, e.ty - e.y)
      p.actor.toss()
    }
    // Wodę z wiadra leją easter eggi: cechy/sekrety/daty.ts
    const {what} = e
    if (what === 'woda') return
    const fly = (): void => {
      const target = e.hit === null ? undefined : this.#puppets.get(e.hit)
      const ground = world.ground(e.tx, e.ty)
      const to: [number, number, number] = target
        ? [target.doing.x, target.doing.y + target.actor.top * 0.62, target.doing.z]
        : [e.tx, ground + 0.03, e.ty]
      const from: [number, number, number] = p ? p.actor.hand : [e.x, world.ground(e.x, e.y) + PERSON_TALL, e.y]
      this.#bits.throwIt(what, from, to, () => {
        this.#bits.splash(what, to[0], to[1], to[2], ground)
        target?.actor.hit()
      })
    }
    // Kulka opuszcza łapę dopiero w połowie zamachu
    this.#later.push({at: Actor.RELEASE, run: fly})
  }

  readonly #later: {at: number; run: () => void}[] = []

  /** Odliczanie do rzeczy, które mają się stać za chwilę */
  #tick(dt: number): void {
    for (let i = this.#later.length - 1; i >= 0; i--) {
      const l = this.#later[i]!
      if ((l.at -= dt) > 0) continue
      this.#later.splice(i, 1)
      l.run()
    }
  }
}
