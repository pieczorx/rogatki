import {SOURCE} from '../shared/i18n/jezyki.ts'
import {type Msg, msg, translate} from '../shared/i18n/tlumacz.ts'
import {EXPLORE_REWARD, GOAL_XP, levelFor, OFFLINE_MS, PLOT, RUN_SPEED, SIGHT, START_MONEY} from '../shared/balance.ts'
import {affordableWear, type Buffs, perkOf, traitOf, wardrobeOfAnimal} from '../shared/catalog/rzeczy.ts'
import {CHAT_LENGTH, cleanName, type GearId, gearPace, isHuman} from '../shared/characters.ts'
import {cleanCountry} from '../shared/kraje.ts'
import {townTint, type Trasa} from '../shared/miasta.ts'
import {decentName} from '../shared/slownictwo.ts'
import {strideAt} from '../shared/drogi.ts'
import type {ZrodloPunktow} from '../shared/punkty.ts'
import {bodyOf, bodyPrice, CAVE_WEAR, cleanHuman, DEFAULT_HUMAN} from '../shared/ludzie.ts'
import {landPace, swimPace} from '../shared/dzialanie.ts'
import type {WorldEvent} from '../shared/events.ts'
import {
  CHUNK,
  chunkAt,
  chunkKey,
  chunkOf,
  clamp,
  DX,
  DY,
  hasDir,
  inChunks,
  inWorld,
  type Point,
  SIDES,
  tileIndex,
  tileKey,
  toChunk
} from '../shared/geo.ts'
import {czynny} from '../shared/budowy.ts'
import {bridgeType, bridgeUnder} from '../shared/catalog/mosty.ts'
import {goalId, GOALS, type Stat} from '../shared/goals.ts'
import {cutAhead, headingAt, headTile, poseAt, tileAt} from '../shared/motion.ts'
import {naBiezaco, SPRZED} from '../shared/nowosci/index.ts'
import {
  type Action,
  type ActionResult,
  type AutoInfo,
  type BuildingInfo,
  type ChunkInfo,
  type CrossingInfo,
  type Drive,
  type Me,
  type Place,
  type PlayerInfo,
  type Profile,
  type StatekInfo,
  type StationInfo,
  TICK_MS,
  type Toast,
  type TownInfo,
  type TrainInfo,
  VIEW,
  type Welcome
} from '../shared/protocol.ts'
import {planksAt} from '../shared/pomosty.ts'
import {paceAt} from '../shared/jazda.ts'
import type {Race} from '../shared/races.ts'
import {krokPieszo, osiadzPieszo, zar, zbocze} from '../shared/gory.ts'
import {frozenIn, standable, swimmable} from '../shared/seasons.ts'
import {type Szczyt, viewFrom} from '../shared/szczyty.ts'
import {isOpen} from '../shared/skutki-budynkow.ts'
import type {Kategoria} from '../shared/surowce.ts'
import {WireWriter} from '../shared/wire.ts'
import {isRock, isWater} from '../shared/worldgen.ts'
import {aloft, barred, LAG} from '../shared/zwodzone.ts'
import {act} from './actions.ts'
import {licznikRosnie, odmowiono, udaloSie} from './analityka/czynnosci.ts'
import {zdarzenie} from './analityka.ts'
import {maBilet, mojBilet} from './bilet-stan.ts'
import {celePoLiczniku, stepCele, wejdzDoCelow} from './cele/index.ts'
import {celeGracza} from './cele/stan.ts'
import {tydzienDla} from './cele/tydzien.ts'
import {accountOf, deviceSeen} from './konta.ts'
import {leaveAuto, stepPicks} from './do/auta.ts'
import {type Cast, cutLine, stepFishing} from './do/fishing.ts'
import {onSlope} from './do/gory.ts'
import {pokazZnak, stepKompas} from './do/kompas.ts'
import {stepPodroze} from './do/podroz.ts'
import {stepWyceny} from './do/taksowka.ts'
import {stepUtkniecia} from './do/utkniecie.ts'
import {bridgeInfo, strainBridge} from './do/mosty.ts'
import {leaveTrial, stepTrials} from './do/salony.ts'
import {dueOf} from './sim/bilety.ts'
import {openOffices, openShops, spawnVillage, stepOffices} from './do/town.ts'
import {askedBy, stepOffers} from './do/unia.ts'
import {stopsOf} from './do/przystanki.ts'
import {landOf, parcelInfo} from './do/ziemia.ts'
import {awardTitles, stepGears} from './do/fun.ts'
import {advanceOrders, stepOrders} from './do/orders.ts'
import {zajmij} from './do/okolice.ts'
import {grantOf, pairUp, showLine, shownLine, stepLines} from './do/pierwsza.ts'
import {nowyStart} from './do/start.ts'
import {checkFinish, stepRaces} from './do/race.ts'
import {raw, rawLayer} from './raw.ts'
import {odstaw, skrec, wysiadka} from './sim/autobusy.ts'
import {standOf, stepAutos, steerAuto} from './sim/auta.ts'
import {honk, stepCrossings} from './sim/crossings.ts'
import {eventNow, stepEvents} from './sim/events.ts'
import {garazInfo, stepGaraz} from './sim/garaz.ts'
import {stepBudowy} from './sim/budowy.ts'
import {stepIndustry} from './sim/industry.ts'
import {zastojOf} from './sim/ladunki.ts'
import {stepTransport} from './sim/transport.ts'
import {stepTransporty} from './sim/transporty.ts'
import {stepPaliwo, zalejStacje} from './sim/paliwo.ts'
import {rozliczTaxi} from './sim/taksowka.ts'
import {spiszWklady} from './sim/wklady.ts'
import {przeniesZasieg} from './sim/trasy.ts'
import {kasaOf, stepKsiega, zapisz} from './sim/ksiega.ts'
import {stepDeliveries} from './sim/kurier.ts'
import {licznik, niesie, stepMisje, zapalone} from './sim/misje.ts'
import {stepMyto, wezelInfo} from './sim/myto.ts'
import {Network} from './sim/network.ts'
import {areaOf} from './sim/okolica.ts'
import {exchange, spawnPassengers} from './sim/passengers.ts'
import {stepSwim, swim} from './sim/plywanie.ts'
import {peopleOn} from './sim/kulig.ts'
import {stepPodpowiedzi} from './sim/podpowiedzi.ts'
import {przyDrzwiach, stepPodrozni} from './sim/podrozni.ts'
import {krokOf, stepPogoda} from './sim/pogoda.ts'
import {stepPolice} from './sim/policja.ts'
import {notuj, stepPraca} from './sim/punkty.ts'
import {type Climate, climateAt, shore, stepSeasons} from './sim/seasons.ts'
import {stepSekretySwiat} from './sim/sekrety-swiat.ts'
import {signalInfo, stepSignals} from './sim/semafory.ts'
import {stepSekretyRuchu} from './sim/sekrety-ruch.ts'
import {slawaOf, stepSlawa} from './sim/slawa.ts'
import {hornStatek, leaveStatek, returnToDeck, steerStatek, stepStatki} from './sim/statki.ts'
import {Occupancy} from './sim/zajetosc.ts'
import {stepBezPradu} from './sim/zakup.ts'
import {stepTowns} from './sim/towns.ts'
import {stepPorzucone, uKogo} from './sim/kraksy.ts'
import {stepKursy} from './sim/kurs.ts'
import {ponumeruj} from './sim/linie.ts'
import {krokPoPokladzie, stepPoklady} from './sim/poklad.ts'
import {stepPromy} from './sim/promy.ts'
import {przewozyIn} from './sim/przewozy.ts'
import {ladowarkaInfo, naKablu} from './sim/ladowanie.ts'
import {stepSzambo, szamboPrzy} from './sim/szambo.ts'
import {mojeSzkody, przypomnijSzkody, stanZywiolow, stepZywioly} from './sim/zywioly.ts'
import {spawnWozy} from './sim/wozy.ts'
import {ruchOf} from './sim/ruchwodny.ts'
import {specOf, stepTrain} from './sim/trains.ts'
import {stepTramwaje} from './sim/tramwaje.ts'
import {stepAccidents} from './sim/wypadki.ts'
import {comeBack, greet, stepLand, stepRent, totalIncome, zapamietaj} from './sim/ziemia.ts'
import {pusc} from './sim/zwisanie.ts'
import {stepZwodzone} from './sim/zwodzone.ts'
import {
  type Auto,
  type Building,
  type Crossing,
  freshHobby,
  type Outbox,
  type Player,
  type Start,
  type Statek,
  type Station,
  type Town,
  type Train
} from './types.ts'
import {skonczPodglad, stepPodglady} from './podglad.ts'
import {plotOrigin, type World} from './world.ts'
import {pozwalaja} from './zgody.ts'

/** Tylu kroków z jednego kawałka mapy leci w jednym takcie. W tłumie każdy odświeża się rzadziej, zamiast zatkać wszystkim łącza. */
const CROWD = 40

/** Odmowa z powodem, który gracz zobaczy na ekranie */
export class Refusal extends Error {
  readonly reason: Msg
  /** Cudze pojazdy, przez które się nie udało: gracz może je stąd odesłać */
  readonly zawadza: number[] | undefined
  constructor(reason: Msg, zawadza?: number[]) {
    super(translate(SOURCE, typeof reason === 'string' ? reason : reason.t))
    this.reason = reason
    this.zawadza = zawadza
  }
}
export const refuse = (reason: Msg, zawadza?: number[]): never => {
  throw new Refusal(reason, zawadza)
}

export interface Session {
  player: Player
  /** Kiedy wszedł do gry */
  since: number
  /** Kawałki, które klient ma u siebie */
  chunks: Set<number>
  center: number
  /** Kawałek, na którym stoi teraz */
  here: number
  explored: Set<number>
  /** Zapas drogi na chodzenie: rośnie z czasem, więc opóźnione paczki nie wyglądają jak oszustwo */
  stride: number
  strideAt: number
  run: boolean
  honkedAt: number
  /** Kiedy znowu wolno zrobić daną rzecz */
  readonly ready: Map<string, number>
  /** Oberwanie pomidorem zwalnia do tej chwili, a do drugiej nikt już nie trafi */
  slowUntil: number
  immuneUntil: number
  /** Kawa i spółka: co działa i do kiedy */
  buffs: Buffs
  /** Do tej chwili nic nie może go rozjechać */
  safeUntil: number
  /** Gdzie był w poprzednim takcie; `safe` to chwila na zejście z torów po przeniesieniu */
  was: {x: number; y: number; safe: number} | null
  /** Od kiedy płynie nad głębią; 0 = nie płynie */
  deepSince: number
  /** Przepłynięte pola, których jeszcze nie ma w liczniku */
  swum: number
  /** Pojazd niesiony pod pachą, dopóki jego właściciel pływa */
  stowed: GearId | null
}

const HORN_MS = 400
const WARM_MS = 2000
/** Kto nie grał od doby, raczej nie czeka pod drzwiami */
const WARM_DAY = 86_400_000
/** Tyle w jednym takcie pracują obserwatoria. Do tego dochodzi najwyżej jedna zaczęta szosa, czyli do czterech milisekund. */
const SURVEY_MS = 2
/** Tyle milisekund w takcie wolno wytyczać teren, na który ktoś zaraz wejdzie */
const TEREN_MS = 5

/** Co o sobie mówi przeglądarka; każde pole może być czymkolwiek albo może go nie być */
export type Claims = Partial<Record<keyof Profile, unknown>>

/** W którym takcie każdej sekundy przychodzi kolej na wielkie rachunki całego świata */
const RATA = {przemysl: 2, wozy: 3, miasta: 4, ziemia: 6, cele: 8}

export class Game {
  readonly world: World
  readonly network: Network
  readonly track: Occupancy
  readonly out: Outbox
  readonly sessions = new Map<number, Session>()
  /** Kawałek -> ilu graczy go ogląda */
  readonly watched = new Map<number, number>()
  /** Pociągi, których ruch zmienił się w tym takcie */
  readonly motionChanged = new Set<Train>()
  readonly trainsChanged = new Set<Train>()
  /** Auta, które ruszyły się w tym takcie, i te, w których zmieniło się coś innego */
  readonly autosMoved = new Set<Auto>()
  readonly autosChanged = new Set<Auto>()
  readonly statkiMoved = new Set<Statek>()
  readonly statkiChanged = new Set<Statek>()
  readonly stationsChanged = new Set<Station>()
  readonly townsChanged = new Set<Town>()
  /** Kto zmienił imię: burmistrza widać na mapie u wszystkich, także daleko od jego miejscowości */
  readonly #renamed = new Set<number>()
  readonly clock: () => number
  readonly random: () => number
  time: number
  tick = 0
  /** Zarzucone wędki */
  readonly casts = new Map<number, Cast>()
  /** Kto jest teraz w wodzie */
  readonly swimmers = new Set<Session>()
  readonly races = new Map<number, Race>()
  /** Zapowiedziane albo trwające wydarzenie świata */
  event: WorldEvent | null = null
  eventOn = false
  climate: Climate

  readonly #walked = new Set<Player>()
  readonly #me = new Map<number, Partial<Me>>()
  readonly #writers = new Map<number, WireWriter>()
  /** Gracze według kawałka, na którym stoją */
  readonly #around = new Map<number, Set<Session>>()
  /** Opisy kawałków z jednej chwili: w tłumie kilka osób naraz wchodzi w to samo miejsce. Null, gdy świat akurat się rusza. */
  #still: Map<number, ChunkInfo> | null = null

  constructor(world: World, out: Outbox, clock: () => number = Date.now, random: () => number = Math.random) {
    this.world = world
    this.track = new Occupancy(world.znaki)
    // Co ktoś zobaczył jako zmianę, to nie jest już takie jak w gotowym opisie
    this.out = {...out, chunk: (key, ...event) => (this.stale(key), out.chunk(key, ...event))}
    this.clock = clock
    this.random = random
    this.time = world.now = clock()
    this.climate = climateAt(this.time)
    this.network = new Network(world)
    this.#ensureSpawn()
    openOffices(this)
    ponumeruj(this)
    przeniesZasieg(this)
    zalejStacje(this)
    spiszWklady(world)
  }

  #ensureSpawn(): void {
    const now = this.world.towns.get(this.world.spawnTown ?? -1)
    if (now) return openShops(this, now)
    const v = this.world.gen.nearestVillage(0, 0)
    if (!v) throw new Error('Generator nie dał ani jednej wsi koło środka świata')
    this.world.chunk(toChunk(v.x), toChunk(v.y))
    this.world.setSpawn([...this.world.towns.values()].find(t => t.site === v.site)!)
  }

  // --- Wejście i wyjście ---

  /** `key` to skrót klucza z przeglądarki. Ten sam klucz oddaje tę samą postać. */
  join(key: string, profile: Claims & {edited?: unknown; od?: unknown}): Player {
    const known = this.world.playersByKey.get(key)
    let player = known === undefined ? undefined : this.world.players.get(known)
    if (player) {
      comeBack(this, player)
      deviceSeen(this, player, key)
      if (!isHuman(player.look)) {
        // Zwierzęta są już tylko mieszkańcami: gracz wybiera człowieka, a jego rzeczy zostają w szafie
        player.wardrobe = wardrobeOfAnimal(player.wardrobe, player.look)
        player.look = {...cleanHuman(profile.look), wear: CAVE_WEAR}
      }
      if (profile.edited === true) this.#dress(player, profile)
      // Kto grał, zanim zaczęliśmy pytać o kraj, dostaje ten z ekranu startowego
      else if (player.country === undefined && profile.country !== undefined) player.country = cleanCountry(profile.country)
    } else {
      const {start, trasa, spot} = this.#firstPlace(profile.od)
      player = {
        id: this.world.newId(),
        key,
        name: decentName(profile.name, 'Gapowicz'),
        look: {...cleanHuman(profile.look), wear: CAVE_WEAR},
        ...(profile.country !== undefined && {country: cleanCountry(profile.country)}),
        x: spot.x,
        y: spot.y,
        money: START_MONEY,
        xp: 0,
        level: 1,
        goal: 0,
        cel: goalId(0),
        ...(start && {start, trasa}),
        stats: {},
        explored: [],
        riding: null,
        auto: null,
        statek: null,
        wanted: null,
        seen: this.time,
        grane: 0,
        nowosci: naBiezaco(),
        ...freshHobby()
      }
      this.world.addPlayer(player)
      zdarzenie('postac', {gracz: player.id})
      if (start && trasa) zajmij(this, player.id, start, trasa)
    }
    if (player.gear !== null && !player.gears.includes(player.gear)) player.gear = null
    // Lód mógł stopnieć pod kimś, kto wyszedł z gry na środku jeziora
    if (!this.canHold(player.x, player.y)) Object.assign(player, shore(this, player.x, player.y) ?? this.spawnSpot(player))
    player.seen = this.time
    const session: Session = {
      player,
      since: this.time,
      chunks: new Set(),
      center: -1,
      here: -1,
      explored: new Set(player.explored),
      stride: 3,
      strideAt: this.time,
      run: false,
      honkedAt: 0,
      ready: new Map(),
      slowUntil: 0,
      immuneUntil: 0,
      buffs: {},
      safeUntil: 0,
      was: null,
      deepSince: 0,
      swum: 0,
      stowed: null
    }
    this.sessions.set(player.id, session)
    this.#place(session)
    this.world.touch('gracz', player)
    return player
  }

  welcome(player: Player): Welcome {
    const session = this.sessions.get(player.id)!
    const towns = [...this.world.towns.values()].filter(t => [t, ...(t.districts ?? [])].some(d => session.explored.has(chunkAt(d.x, d.y))))
    return {
      seed: this.world.gen.seed,
      time: this.time,
      me: this.meOf(player),
      profile: {name: player.name, look: player.look, country: player.country ?? ''},
      explored: player.explored,
      towns: towns.map(t => this.townInfo(t)),
      online: this.sessions.size,
      event: this.event,
      zywioly: stanZywiolow(this)
    }
  }

  /** Cała okolica naraz, dla kogoś, kto dopiero się zjawił */
  lookAround(player: Player): void {
    this.#look(this.sessions.get(player.id)!, true)
  }

  /** Po powitaniu: okolica i to, co z niej widać */
  enter(player: Player): void {
    this.lookAround(player)
    this.explore(player, true)
    this.out.chunk(chunkAt(player.x, player.y), 'gracze', [this.playerInfo(player)])
    returnToDeck(this, player)
    greet(this, player)
    przypomnijSzkody(this, player)
    // Kto miał już połączone przystanki, zanim cel zaczął o nie pytać, od razu go zalicza
    pairUp(this, player)
    showLine(this, player)
    wejdzDoCelow(this, player)
  }

  leave(id: number): void {
    const session = this.sessions.get(id)
    if (!session) return
    const {player} = session
    const from = chunkAt(player.x, player.y)
    leaveTrial(this, player)
    pokazZnak(this, player, null)
    pusc(this, player)
    if (player.riding !== null) this.stepOff(player)
    rozliczTaxi(this, player)
    if (player.auto !== null) leaveAuto(this, player)
    if (player.statek !== null) leaveStatek(this, player)
    this.casts.delete(id)
    if (session.stowed) player.gear ??= session.stowed
    this.swimmers.delete(session)
    player.seen = this.time
    zapamietaj(player)
    this.world.touch('gracz', player)
    for (const key of session.chunks) this.unwatch(key)
    skonczPodglad(this, id)
    this.#around.get(session.here)?.delete(session)
    this.sessions.delete(id)
    this.#me.delete(id)
    // Zejście z pokładu mogło go przenieść do sąsiedniego kawałka mapy, a w starym zostałby duch
    for (const key of new Set([from, chunkAt(player.x, player.y)])) this.out.chunk(key, 'bez-gracza', id)
  }

  isOnline(id: number): boolean {
    return this.sessions.has(id)
  }

  /** Maszyniści nieobecnego właściciela jeżdżą jeszcze jakiś czas */
  isActive(owner: number): boolean {
    if (this.sessions.has(owner)) return true
    const p = this.world.players.get(owner)
    return !!p && this.time - p.seen < OFFLINE_MS
  }

  /** Skąd zaczyna nowa osoba. `od` to numer znajomego, który ją zaprosił: wtedy szuka się miejsca w jego okolicy. */
  #firstPlace(od: unknown): {start?: Start; trasa?: Trasa; spot: Point} {
    const znajomy = typeof od === 'number' ? (this.world.players.get(od) ?? null) : null
    const nowy = nowyStart(this, znajomy)
    // Na zapełnionym świecie zostaje wspólna wieś, byle miała jeszcze wolną ziemię
    if (!nowy) spawnVillage(this)
    return {...nowy, spot: this.spawnSpot(nowy ?? undefined)}
  }

  /** Wolne miejsce przy rynku wsi, w której ta osoba zaczęła, a bez niej tam, gdzie zaczyna każdy */
  spawnSpot(p?: {start?: Start}): {x: number; y: number} {
    const town = p?.start ? {x: p.start.a[0], y: p.start.a[1]} : this.world.towns.get(this.world.spawnTown ?? -1)!
    for (let i = 0; i < 60; i++) {
      const x = town.x + 0.5 + (this.random() - 0.5) * (4 + i * 0.3)
      const y = town.y + 0.5 + (this.random() - 0.5) * (4 + i * 0.3)
      if (this.canStand(x, y) && !this.world.blocked(Math.floor(x), Math.floor(y))) return {x, y}
    }
    return {x: town.x + 0.5, y: town.y + 0.5}
  }

  canStand(px: number, py: number): boolean {
    const x = Math.floor(px)
    const y = Math.floor(py)
    if (!inWorld(x, y)) return false
    // Z zapasem, żeby zaokrąglenie nie cofało kogoś, kto tylko otarł się o ścianę
    if (this.world.przody.sciana(px, py, 0.42)) return false
    return !this.world.gen.sightWall(x, y) && !aloft(this.world, px, py) && standable(...this.#underfoot(px, py))
  }

  /** Czy da się tu zostać. Na zboczu góry też, ale nikogo się tam nie stawia: `canStand` szuka miejsca na ziemi. */
  canHold(px: number, py: number): boolean {
    return this.canStand(px, py) || isRock(this.world.kind(Math.floor(px), Math.floor(py)))
  }

  canSwim(px: number, py: number): boolean {
    return inWorld(Math.floor(px), Math.floor(py)) && swimmable(...this.#underfoot(px, py))
  }

  /** Co jest pod nogami: teren, tor, droga, lód, most i deski pomostu */
  #underfoot(px: number, py: number): Parameters<typeof standable> {
    const x = Math.floor(px)
    const y = Math.floor(py)
    const kind = this.world.kind(x, y)
    const bridge = isWater(kind) ? bridgeUnder(this.world, px, py) : undefined
    const track = this.world.naZiemi('rail', x, y) | this.world.naZiemi('tram', x, y)
    // Lód zależy od krainy: na lodowcu trzyma cały rok, na pustyni nigdy
    const frozen = isWater(kind) && frozenIn(this.world.biome(x, y), this.time)
    const planks = isWater(kind) && (planksAt(this.world, px, py) || this.world.rampy.trzyma(px, py))
    return [kind, track, this.world.road(x, y), frozen, bridge && bridgeType(bridge.type), planks]
  }

  /** Czy minęło dość czasu od poprzedniego razu; jeśli tak, zaczyna odliczać od nowa */
  ready(p: Player, what: string, ms: number): boolean {
    const s = this.sessions.get(p.id)
    if (!s || (s.ready.get(what) ?? 0) > this.time) return false
    s.ready.set(what, this.time + ms)
    return true
  }

  /** Stawia gracza w innym miejscu i mówi o tym jemu i sąsiadom */
  teleport(p: Player, x: number, y: number): void {
    if (p.wisi) pusc(this, p)
    const before = chunkAt(p.x, p.y)
    p.x = x
    p.y = y
    p.z = osiadzPieszo(this.world, x, y, p.z ?? 0)
    const s = this.sessions.get(p.id)
    if (s) {
      s.stride = 3
      this.#place(s)
      if (s.center !== chunkAt(x, y)) this.#look(s, true)
    }
    this.tell(p, {x, y, z: p.z ?? 0})
    this.showPlayer(p)
    // Kto został w starym miejscu, też musi zobaczyć, że tu nikogo już nie ma
    if (s && before !== chunkAt(x, y)) this.out.chunk(before, 'gracze', [this.playerInfo(p)])
    this.world.touch('gracz', p)
  }

  /** Coś się w postaci zmieniło: pojazd, tytuł, wędka */
  showPlayer(p: Player): void {
    if (this.sessions.has(p.id)) this.out.chunk(chunkAt(p.x, p.y), 'gracze', [this.playerInfo(p)])
  }

  // --- Chodzenie i widok ---

  walk(id: number, x: number, y: number, run: boolean): void {
    const s = this.sessions.get(id)
    if (!s || s.player.riding !== null || s.player.auto !== null || !Number.isFinite(x) || !Number.isFinite(y)) return
    const p = s.player
    // Kto trzyma się mostu, ten przebiera nogami w powietrzu
    if (p.wisi) return
    if (p.statek !== null) {
      s.stride = Math.min(RUN_SPEED * 1.5, s.stride + ((this.time - s.strideAt) / 1000) * RUN_SPEED * 1.15)
      s.strideAt = this.time
      const move = krokPoPokladzie(this, p, x, y, s.stride)
      if (move === null) return
      s.stride -= move
      s.run = run
      this.#walked.add(p)
      this.#zwinPoKroku(p, x, y)
      return
    }
    // Trafienie pomidorem klient liczy dokładnie, a serwer z zapasem, bo wieść o nim idzie przez sieć
    const rock = isRock(this.world.kind(Math.floor(x), Math.floor(y)))
    // Klient ściął róg przed wylotem i sam wie, że jest już nad tunelem: ściana w środku góry nikogo nie cofa
    const z = krokPieszo(this.world, p.x, p.y, p.z ?? 0, x, y, 0.5, 0.2) ?? (rock ? zbocze(this.world, x, y) : null)
    const wet = !z && this.canSwim(x, y)
    const fit = landPace(p.items, s.buffs, this.time)
    // Kawa i trampki pomagają nogom, a nie pływaniu
    const ride = this.#gearPace(p, x, y)
    const legs = wet && this.canSwim(p.x, p.y) ? swimPace(p.items) : RUN_SPEED * ride * fit * krokOf(this, p, ride)
    // Na chodniku idzie się raźniej; liczy się lepsze z dwóch pól, bo krok bywa w połowie krawężnika
    const paved = wet ? 1 : Math.max(strideAt(this.world, x, y, p.gear), strideAt(this.world, p.x, p.y, p.gear))
    const pace = legs * paved * (s.slowUntil > this.time ? 0.8 : 1)
    s.stride = Math.min(pace * 1.5, s.stride + ((this.time - s.strideAt) / 1000) * pace * 1.15)
    s.strideAt = this.time
    const move = Math.hypot(x - p.x, y - p.y)
    const gate = !z && barred(this.world, p, {x, y}, this.time - LAG)
    const hot = rock && z !== null && z > 0.03 && zar(this.world, x, y)
    if (move > s.stride || z === null || gate || hot || !(wet || z > 0.03 || this.canStand(x, y))) {
      this.tell(p, {x: p.x, y: p.y, z: p.z ?? 0})
      return
    }
    if (z > 0.03) p.z = z
    else delete p.z
    s.stride -= move
    s.run = run
    p.x = x
    p.y = y
    this.#place(s)
    this.#walked.add(p)
    this.#zwinPoKroku(p, x, y)
    checkFinish(this, p)
    if (rock && p.z) onSlope(this, p)
    if (wet || this.swimmers.has(s)) swim(this, s, move)
    strainBridge(this, p)
  }

  /** Krok w bok zwija wędkę, na lądzie i na pokładzie */
  #zwinPoKroku(p: Player, x: number, y: number): void {
    const cast = this.casts.get(p.id)
    if (cast && Math.hypot(x - cast.x, y - cast.y) > 0.7) cutLine(this, p, 'Wędka zwinięta')
  }

  /** Pojazd osobisty na drodze jest szybszy; na jej skraju liczy się lepsze z dwóch pól, bo krok jest już zrobiony */
  #gearPace(p: Player, x: number, y: number): number {
    if (p.gear === null) return 1
    return Math.max(gearPace(p.gear, paceAt(this.world, x, y)), gearPace(p.gear, paceAt(this.world, p.x, p.y)))
  }

  /** Przenosi gracza razem z pociągiem */
  carry(p: Player, x: number, y: number): void {
    p.x = x
    p.y = y
    const s = this.sessions.get(p.id)
    if (!s) return
    this.#place(s)
    if (s.center !== s.here) this.#look(s)
  }

  /** Póki trwa `praca`, nic na świecie nie jedzie, więc ten sam opis kawałka służy każdemu, kto o niego zapyta */
  bezRuchu(praca: () => void): void {
    this.#still = new Map()
    try {
      praca()
    } finally {
      this.#still = null
    }
  }

  /** W kawałku coś się zmieniło, więc jego opis z tej chwili jest nieaktualny */
  stale(key: number): void {
    this.#still?.delete(key)
  }

  /** Gracze z kawałków, których dotyka kwadrat o podanym promieniu */
  *playersNear(x: number, y: number, reach: number): Generator<Player> {
    for (let cx = toChunk(x - reach); cx <= toChunk(x + reach); cx++)
      for (let cy = toChunk(y - reach); cy <= toChunk(y + reach); cy++)
        for (const s of this.#around.get(chunkKey(cx, cy)) ?? []) yield s.player
  }

  /** Spis graczy na kawałkach */
  #place(s: Session): void {
    const here = chunkAt(s.player.x, s.player.y)
    this.stale(here)
    if (here === s.here) return
    this.stale(s.here)
    this.#around.get(s.here)?.delete(s)
    s.here = here
    const all = this.#around.get(here)
    if (all) all.add(s)
    else this.#around.set(here, new Set([s]))
  }

  /** `odRazu` dla tego, kto właśnie się gdzieś zjawił. Idącemu wystarczy, że nowy teren zdąży powstać, zanim do niego dojdzie. */
  #look(s: Session, odRazu = false): void {
    s.center = chunkAt(s.player.x, s.player.y)
    const wanted = new Set<number>()
    this.#view(s.player, key => wanted.add(key))
    for (const key of s.chunks) {
      if (wanted.has(key)) continue
      s.chunks.delete(key)
      this.unwatch(key)
    }
    for (const key of wanted) {
      if (s.chunks.has(key)) continue
      if (!odRazu && !this.world.znany(key)) {
        this.#czekaNaTeren(s, key)
        continue
      }
      this.#pokaz(s, key)
      // Zdarzenia z tego kawałka dostaje odtąd cała okolica, więc nikt w niej nie może zostać bez samego kawałka
      this.#terenGotowy(key)
    }
  }

  #pokaz(s: Session, key: number): void {
    s.chunks.add(key)
    this.watch(key)
    this.out.player(s.player.id, 'kawalek', this.chunkInfo(key))
  }

  /** Teren, na którym nikt jeszcze nie był, i ci, którzy na niego czekają */
  readonly #nowyTeren = new Map<number, Set<Session>>()
  #mierniczy: {key: number; praca: Generator<void>} | null = null

  #czekaNaTeren(s: Session, key: number): void {
    const kto = this.#nowyTeren.get(key)
    if (kto) kto.add(s)
    else this.#nowyTeren.set(key, new Set([s]))
  }

  /** Wytyczanie szos przez nowy teren trwa, więc idzie po odrobinie na takt, a kawałek trafia do czekających gotowy */
  #wytyczTeren(): void {
    if (!this.#nowyTeren.size) return
    const until = performance.now() + TEREN_MS
    do {
      if (!this.#mierniczy) {
        const [key] = this.#nowyTeren.keys()
        const {x, y} = chunkOf(key!)
        this.#mierniczy = {key: key!, praca: this.world.prepare(x, y)}
      }
      if (!this.#mierniczy.praca.next().done) continue
      const {key} = this.#mierniczy
      this.#mierniczy = null
      this.#terenGotowy(key)
    } while (this.#nowyTeren.size && performance.now() < until)
  }

  #terenGotowy(key: number): void {
    const kto = this.#nowyTeren.get(key)
    if (!kto) return
    this.#nowyTeren.delete(key)
    for (const s of kto) {
      if (this.sessions.get(s.player.id) !== s) continue
      this.#view(s.player, k => {
        if (k === key && !s.chunks.has(key)) this.#pokaz(s, key)
      })
      this.#wandered.add(s.player)
    }
  }

  /**
   * Przed otwarciem drzwi: po restarcie wszyscy wracają w tej samej sekundzie, więc teren wokół tych, którzy grali
   * ostatnio, wczytuje się już teraz. Najwyżej `ms`, bo zamknięte drzwi też nikogo nie cieszą.
   */
  warm(ms = WARM_MS): void {
    const until = performance.now() + ms
    for (const s of this.world.stations.values()) areaOf(this, s)
    const recent = [...this.world.players.values()].filter(p => this.time - p.seen < WARM_DAY).sort((a, b) => b.seen - a.seen)
    for (const p of recent) {
      if (performance.now() > until) return
      this.#view(p, key => {
        const {x, y} = chunkOf(key)
        this.world.chunk(x, y)
      })
    }
  }

  /** Kawałki, które gracz ma mieć u siebie */
  #view(p: Player, use: (key: number) => void): void {
    const [cx, cy] = [toChunk(p.x), toChunk(p.y)]
    for (let x = cx - VIEW; x <= cx + VIEW; x++) for (let y = cy - VIEW; y <= cy + VIEW; y++) if (inChunks(x, y)) use(chunkKey(x, y))
  }

  watch(key: number): void {
    this.watched.set(key, (this.watched.get(key) ?? 0) + 1)
  }

  unwatch(key: number): void {
    const n = (this.watched.get(key) ?? 0) - 1
    if (n > 0) this.watched.set(key, n)
    else this.watched.delete(key)
  }

  /** Kawałki w promieniu, których gracz jeszcze nie ma na mapie, od najbliższego */
  #unseen(explored: ReadonlySet<number>, x: number, y: number, sight: number): number[] {
    const out: {key: number; far: number}[] = []
    for (let cx = toChunk(x - sight); cx <= toChunk(x + sight); cx++) {
      for (let cy = toChunk(y - sight); cy <= toChunk(y + sight); cy++) {
        const key = chunkKey(cx, cy)
        if (explored.has(key) || !inChunks(cx, cy)) continue
        const dx = clamp(x, cx * CHUNK, (cx + 1) * CHUNK) - x
        const dy = clamp(y, cy * CHUNK, (cy + 1) * CHUNK) - y
        const far = dx * dx + dy * dy
        if (far <= sight * sight) out.push({key, far})
      }
    }
    return out.sort((a, b) => a.far - b.far).map(({key}) => key)
  }

  /** Dopisuje kawałki do mapy gracza razem z miejscowościami, które na nich leżą */
  #show(p: Player, fresh: number[]): void {
    const explored = this.sessions.get(p.id)?.explored
    for (const key of fresh) {
      const {x, y} = chunkOf(key)
      this.world.chunk(x, y)
      explored?.add(key)
      p.explored.push(key)
    }
    this.world.touch('gracz', p)
    this.out.player(p.id, 'odkryte', fresh)
    const towns = [...this.world.towns.values()].filter(t => [t, ...(t.districts ?? [])].some(d => fresh.includes(chunkAt(d.x, d.y))))
    if (towns.length)
      this.out.player(
        p.id,
        'miasta',
        towns.map(t => this.townInfo(t))
      )
  }

  #lookout: Generator<void> | null = null
  /** Widoki ze szczytów czekające na swoją kolej */
  readonly #views = new Map<number, Szczyt>()

  /** Z góry widać dalej: kawałki dochodzą do mapy po trochu, żeby nikt na dole tego nie poczuł */
  lookFrom(p: Player, s: Szczyt): void {
    const seen = this.sessions.get(p.id)?.explored
    if (seen && this.#unseen(seen, s.x, s.y, viewFrom(s)).length) this.#views.set(p.id, s)
  }

  *#lookDown(id: number, s: Szczyt): Generator<void> {
    let n = 0
    for (const key of this.#unseen(this.sessions.get(id)?.explored ?? new Set(), s.x, s.y, viewFrom(s))) {
      const {x, y} = chunkOf(key)
      yield* this.world.prepare(x, y)
      const now = this.sessions.get(id)
      if (!now) return
      if (now.explored.has(key)) continue
      this.#show(now.player, [key])
      n++
      yield
    }
    const p = this.sessions.get(id)?.player
    if (p && n) this.toast(p, msg('Ze szczytu widać {n} {n|nowy kawałek|nowe kawałki|nowych kawałków} mapy.', {n}), 'dobrze')
  }
  /** Obserwatoria po kolei, po odrobinie na takt. Co zostało, widać z budynku i mapy gracza, więc restart niczego nie gubi. */
  #survey(): void {
    const {lookouts, buildings, players} = this.world
    if (!lookouts.size && !this.#views.size && !this.#lookout) return
    const until = performance.now() + SURVEY_MS
    do {
      const [view] = this.#lookout ? [] : this.#views
      if (view) {
        this.#views.delete(view[0])
        this.#lookout = this.#lookDown(...view)
      } else if (!this.#lookout) {
        const open = [...lookouts].map(id => buildings.get(id)!).find(b => players.has(b.owner ?? 0) && isOpen(b))
        if (!open) return
        this.#lookout = this.#lookAround(open)
      }
      if (this.#lookout.next().done) this.#lookout = null
    } while (performance.now() < until)
  }

  *#lookAround(b: Building): Generator<void> {
    const {buildings, lookouts, players} = this.world
    const {size, effect} = czynny(b)
    const p = players.get(b.owner!)!
    const seen = (): ReadonlySet<number> => this.sessions.get(p.id)?.explored ?? new Set(p.explored)
    let n = 0
    for (const key of this.#unseen(seen(), b.x + size / 2, b.y + size / 2, effect!.reach)) {
      const {x, y} = chunkOf(key)
      yield* this.world.prepare(x, y)
      // W przerwach budynek mógł zniknąć albo zmienić właściciela, a na miejsce ktoś mógł dojść pieszo
      if (buildings.get(b.id) !== b || b.owner !== p.id) return
      if (seen().has(key)) continue
      this.#show(p, [key])
      n++
      yield
    }
    lookouts.delete(b.id)
    b.surveyed = true
    this.world.touch('budynek', b)
    // Za cudze oczy nie ma nagrody, jest tylko mapa
    if (n) this.toast(p, msg('Nowe kawałki na mapie: {n}. Nogi nawet nie bolą.', {n}), 'dobrze')
  }

  explore(p: Player, odRazu = false): void {
    const s = this.sessions.get(p.id)
    if (!s) return
    const fresh = this.#unseen(s.explored, p.x, p.y, SIGHT * perkOf(p.items, 'wzrok')).filter(key => {
      const jest = odRazu || this.world.znany(key)
      if (!jest) this.#czekaNaTeren(s, key)
      return jest
    })
    if (!fresh.length) return
    this.#show(p, fresh)
    // Pierwsze rozejrzenie się po okolicy to nie wyprawa
    const reward = p.explored.length === fresh.length ? 0 : fresh.length
    if (reward) {
      this.earn(p, reward * EXPLORE_REWARD, 'misje')
      this.experience(p, reward, 'przygody')
      this.bump(p, 'odkryte', reward)
      advanceOrders(this, p, o => o.kind === 'wyprawa', reward)
    }
  }

  // --- Pociąg pod ręką ---

  drive(id: number, drive: Drive): void {
    const p = this.sessions.get(id)?.player
    const t = p?.riding == null ? undefined : this.world.trains.get(p.riding)
    if (!t || t.driver?.kind !== 'gracz' || t.driver.id !== id) return
    const throttle = drive.throttle > 0 ? 1 : drive.throttle < 0 ? -1 : 0
    const steer = drive.steer > 0 ? 1 : drive.steer < 0 ? -1 : 0
    if (t.steer !== steer) {
      t.steer = steer
      // Zwrotnica przed pociągiem ma posłuchać od razu, a nie dopiero za kilkanaście pól
      t.motion.dirs.length = Math.min(t.motion.dirs.length, t.motion.seg + 1)
      if (t.layer === 'bus') skrec(this, t)
      this.track.letGo(t)
      this.motionChanged.add(t)
    }
    t.throttle = throttle
  }

  steer(id: number, x: number, y: number, angle: number, v: number): void {
    const p = this.sessions.get(id)?.player
    if (!p || ![x, y, angle, v].every(Number.isFinite)) return
    if (p.auto !== null) steerAuto(this, p, x, y, angle, v)
    else if (p.statek !== null) steerStatek(this, p, x, y, angle, v)
  }

  honk(id: number): void {
    const s = this.sessions.get(id)
    if (s && s.player.statek !== null) return hornStatek(this, s.player)
    const t = s?.player.riding == null ? undefined : this.world.trains.get(s.player.riding)
    if (!s || !t || t.driver?.kind !== 'gracz' || t.driver.id !== id || this.time - s.honkedAt < HORN_MS) return
    s.honkedAt = this.time
    honk(this, t, s.player)
  }

  /** Skraca plan jazdy do pól, na których tor nadal leży */
  trimPlan(t: Train): void {
    const m = t.motion
    let {x, y} = tileAt(m, m.seg)
    for (let i = m.seg; i < m.dirs.length; i++) {
      const d = m.dirs[i]!
      if (!hasDir(this.world.mask(t.layer, x, y, headingAt(m, i)), d)) {
        cutAhead(m, i)
        this.motionChanged.add(t)
        break
      }
      x += DX[d]
      y += DY[d]
    }
    t.route = []
  }

  stepOff(p: Player): void {
    const t = this.#getOut(p)
    if (t) {
      if (t.driver?.kind === 'gracz' && t.driver.id === p.id) {
        t.driver = null
        t.throttle = -1
        this.trainsChanged.add(t)
        if (t.layer === 'bus') odstaw(this, t)
      }
      const head = headTile(t.motion)
      const near = [1, 2, 3].flatMap(far => SIDES.map(d => ({x: head.x + DX[d] * far, y: head.y + DY[d] * far})))
      const free = near.filter(q => this.canStand(q.x, q.y) && !this.world.blocked(q.x, q.y))
      // Obok bywa drugi tor, a na nim drugi pociąg, więc najpierw szuka się miejsca zupełnie poza torami
      const spot = free.find(q => !this.world.rail(q.x, q.y) && !this.world.tram(q.x, q.y)) ?? free[0] ?? head
      const door = t.layer === 'bus' ? wysiadka(this, t) : przyDrzwiach(this, t)
      p.x = door?.x ?? spot.x + 0.5
      p.y = door?.y ?? spot.y + 0.5
    }
    const s = this.sessions.get(p.id)
    if (s) {
      s.stride = 3
      this.#place(s)
      this.#look(s, true)
    }
    this.tell(p, {riding: null, x: p.x, y: p.y})
    this.out.chunk(chunkAt(p.x, p.y), 'gracze', [this.playerInfo(p)])
    this.world.touch('gracz', p)
  }

  act(id: number, action: Action): ActionResult {
    const p = this.sessions.get(id)?.player
    if (!p) return {ok: false, error: 'Najpierw trzeba wejść do gry'}
    try {
      const wynik = act(this, p, action)
      if (wynik.ok) udaloSie(id, action)
      else odmowiono(id, action, wynik.error)
      return wynik
    } catch (error) {
      if (error instanceof Refusal) {
        odmowiono(id, action, error.reason)
        return {ok: false, error: error.reason, ...(error.zawadza && {zawadza: error.zawadza})}
      }
      // Popsuta wiadomość z sieci nie może zatrzymać świata innym
      console.error('[czynność]', action?.t, error)
      return {ok: false, error: 'Coś się zacięło, spróbuj jeszcze raz'}
    }
  }

  // --- Pieniądze i rozwój ---

  tell(p: Player, patch: Partial<Me>): void {
    if (!this.sessions.has(p.id)) return
    const waiting = this.#me.get(p.id)
    if (waiting) Object.assign(waiting, patch)
    else this.#me.set(p.id, {...patch})
  }

  toast(p: Player, text: Msg, tone: Toast['tone'] = 'info'): void {
    this.out.player(p.id, 'dymek', {text, tone})
  }

  /** `co` trafia do księgi gracza; kwota bywa ujemna, gdy rachunek schodzi z konta bez pytania */
  earn(p: Player, amount: number, co: Kategoria = 'inne'): void {
    const ile = Math.round(amount)
    p.money += ile
    zapisz(this, p, ile, co)
    this.tell(p, {money: p.money})
    this.world.touch('gracz', p)
  }

  /** Pobiera zapłatę albo odmawia. Wołać dopiero, gdy reszta warunków jest sprawdzona. */
  charge(p: Player, amount: number, co: Kategoria = 'inne'): void {
    const cost = Math.round(amount)
    if (p.money < cost) refuse(msg('Brakuje {ile:zl}', {ile: cost - p.money}))
    p.money -= cost
    zapisz(this, p, -cost, co)
    this.tell(p, {money: p.money})
    this.world.touch('gracz', p)
  }

  experience(p: Player, amount: number, za: ZrodloPunktow = 'inne'): void {
    const ile = amount * (eventNow(this, 'kometa') ? 2 : 1) * traitOf(p.items, this.sessions.get(p.id)?.buffs ?? {}, 'nauka', this.time)
    p.xp += ile
    p.punkty = {...p.punkty, [za]: (p.punkty?.[za] ?? 0) + ile}
    notuj(this, p, za, ile)
    const level = levelFor(p.xp)
    this.tell(p, {xp: p.xp})
    if (level > p.level) {
      p.level = level
      zdarzenie('poziom', {gracz: p.id, ile: level})
      this.tell(p, {level})
      this.out.chunk(chunkAt(p.x, p.y), 'efekt', {t: 'awans', player: p.id, level})
    }
    this.world.touch('gracz', p)
  }

  bump(p: Player, stat: Stat, amount = 1): void {
    licznikRosnie(p.id, stat, p.stats[stat] ?? 0)
    p.stats[stat] = (p.stats[stat] ?? 0) + amount
    this.tell(p, {stats: p.stats as Record<string, number>})
    for (let goal = GOALS[p.goal]; goal && (p.stats[goal.stat] ?? 0) >= goal.count; goal = GOALS[p.goal]) {
      const grant = grantOf(this, p, goal)
      zdarzenie('cel', {gracz: p.id, co: goalId(p.goal), ile: p.grane ?? 0})
      p.goal++
      p.cel = goalId(p.goal)
      this.tell(p, {goal: p.goal})
      const [cel, nagroda] = [msg(goal.text), goal.reward]
      this.toast(
        p,
        grant
          ? msg('Zrobione: {cel}. Nagroda {nagroda:zl}, a na następny krok gmina daje {grant:zl}.', {cel, nagroda, grant})
          : msg('Zrobione: {cel}. Nagroda {nagroda:zl}.', {cel, nagroda}),
        'dobrze'
      )
      this.earn(p, goal.reward + grant, 'misje')
      this.experience(p, p.goal * GOAL_XP, 'cele')
      showLine(this, p)
    }
    awardTitles(this, p, stat)
    licznik(this, p, stat, amount)
    celePoLiczniku(this, p, stat, amount)
    this.world.touch('gracz', p)
  }

  // --- Zegar ---

  step(): void {
    const began = performance.now()
    this.time = this.world.now = this.clock()
    this.tick++
    const dt = TICK_MS / 1000
    stepSignals(this)
    for (const t of this.world.trains.values()) stepTrain(this, t, dt)
    stepKursy(this, began)
    if (this.tick % 100 === 50) stepPorzucone(this)
    if (this.tick % 10 === 7) stepGaraz(this)
    if (this.tick % 20 === 13) stepBezPradu(this)
    if (this.tick % 600 === 37) stepPraca(this)
    if (this.tick % 600 === 137) stepMyto(this)
    stepAutos(this, dt)
    stepStatki(this, dt)
    stepPromy(this)
    if (this.tick % 3 === 0) stepPodrozni(this)
    if (this.tick % 5 === 0) stepPoklady(this)
    if (this.tick % 3 === 0) stepZwodzone(this)
    if (this.tick % 5 === 0) {
      stepPicks(this)
      stepTrials(this)
    }
    this.bezRuchu(() => stepAccidents(this))
    stepTramwaje(this)
    this.network.step(1)
    if (this.tick % 3 === 0) for (const t of this.world.pojazdy()) exchange(this, t, dt * 3)
    if (this.tick % 5 === 0) this.#explorers()
    this.#survey()
    this.#wytyczTeren()
    if (this.casts.size) stepFishing(this)
    stepLines(this, began)
    const rata = this.tick % 10
    if (rata === 0) {
      stepSeasons(this)
      stepEvents(this)
      stepGears(this)
      if (this.swimmers.size) stepSwim(this)
      stepOrders(this)
      if (this.races.size) stepRaces(this)
      stepCrossings(this)
    }
    spawnPassengers(this, rata)
    // To, co dzieje się raz na sekundę, ale w całym świecie, ma swój takt: razem byłoby je czuć jako szarpnięcie
    if (rata === RATA.wozy) spawnWozy(this, 1)
    if (rata === RATA.przemysl) {
      stepIndustry(this, 1)
      stepTransport(this)
      stepPaliwo(this, 1)
    }
    if (rata === RATA.miasta) stepTowns(this, 1)
    if (this.tick % 100 === RATA.miasta) {
      stepOffices(this)
      stepOffers(this)
      stepPodpowiedzi(this)
    }
    if (rata === RATA.ziemia) {
      stepBudowy(this)
      stepLand(this)
      stepRent(this, 1)
      stepKsiega(this)
    }
    stepPolice(this)
    if (rata === 0) {
      stepDeliveries(this)
      stepSzambo(this)
    }
    if (rata === RATA.przemysl) stepTransporty(this)
    stepMisje(this)
    if (rata === 0) {
      stepPogoda(this)
      stepSlawa(this)
      stepPodglady(this)
      stepUtkniecia(this)
      stepZywioly(this)
    }
    if (rata === RATA.cele) stepCele(this)
    if (this.tick % 15 === 0) stepKompas(this)
    stepPodroze(this)
    stepWyceny(this)
    stepSekretyRuchu(this)
    stepSekretySwiat(this)
    this.#flush()
  }

  /** Co który takt rozsyłany jest ruch; w tłoku rzadziej, a klienci i tak wygładzają go sami */
  pace = 1
  readonly #wandered = new Set<Player>()

  #explorers(): void {
    for (const p of this.#wandered) this.explore(p)
    this.#wandered.clear()
  }

  #flush(): void {
    if (this.tick % this.pace === 0) this.#moves()

    if (this.tick % 4 === 0) {
      for (const t of this.trainsChanged) {
        const statek = this.world.promy.get(t.id)
        if (statek) {
          this.statkiChanged.add(statek)
          continue
        }
        const {x, y} = headTile(t.motion)
        this.out.chunk(chunkAt(x, y), 'pociagi', [this.trainInfo(t)])
      }
      this.trainsChanged.clear()
      for (const a of this.autosChanged) this.out.chunk(chunkAt(a.x, a.y), 'auta', [this.autoInfo(a)])
      this.autosChanged.clear()
      for (const s of this.statkiChanged) this.out.chunk(chunkAt(s.x, s.y), 'statki', [this.statekInfo(s)])
      this.statkiChanged.clear()
    }
    if (this.tick % 10 === 0) {
      for (const s of this.stationsChanged) this.out.chunk(chunkAt(s.x, s.y), 'stacja', this.stationInfo(s))
      this.stationsChanged.clear()
    }
    if (this.tick % 30 === 0) {
      for (const t of this.townsChanged) this.out.chunk(chunkAt(t.x, t.y), 'miasta', [this.townInfo(t)])
      this.townsChanged.clear()
      const ruled = this.#renamed.size ? [...this.world.towns.values()].filter(t => t.owner !== null && this.#renamed.has(t.owner)) : []
      if (ruled.length)
        this.out.all(
          'miasta',
          ruled.map(t => this.townInfo(t))
        )
      this.#renamed.clear()
    }
    for (const [id, patch] of this.#me) this.out.player(id, 'ja', patch)
    this.#me.clear()
  }

  #moves(): void {
    const sent = new Map<number, number>()
    this.#still = new Map()
    for (const p of this.#walked) {
      const s = this.sessions.get(p.id)
      if (!s) {
        this.#walked.delete(p)
        continue
      }
      // Kto się nie zmieścił, zostaje na początku kolejki i poleci w następnym takcie
      const key = chunkAt(p.x, p.y)
      const n = sent.get(key) ?? 0
      if (n >= CROWD && s.center === key) continue
      sent.set(key, n + 1)
      this.#walked.delete(p)
      this.#wandered.add(p)
      this.world.moved('gracz', p)
      // Kto chodzi po pokładzie w rejsie, tego kroki liczą się od środka statku
      const krok = {id: p.id, x: p.na?.u ?? p.x, y: p.na?.v ?? p.y, run: s.run}
      this.#writer(chunkAt(p.x, p.y)).player(krok)
      if (s.center !== chunkAt(p.x, p.y)) {
        // Sąsiedzi z obu kawałków muszą zobaczyć krok, inaczej ludek zostałby u nich na granicy
        this.#writer(s.center).player(krok)
        this.#look(s)
      }
    }
    this.#still = null

    for (const t of this.motionChanged) {
      const {x, y} = headTile(t.motion)
      this.#writer(chunkAt(x, y)).train(t.id, t.motion)
    }
    this.motionChanged.clear()
    for (const a of this.autosMoved) this.#writer(chunkAt(a.x, a.y)).auto(a)
    this.autosMoved.clear()
    for (const s of this.statkiMoved) this.#writer(chunkAt(s.x, s.y)).statek(s)
    this.statkiMoved.clear()
  }

  #writer(key: number): WireWriter {
    let w = this.#writers.get(key)
    if (!w) this.#writers.set(key, (w = new WireWriter()))
    return w
  }

  /** Ruch z tego taktu w podziale na kawałki; bez kawałków, na które nikt nie patrzy */
  takeMotion(): Map<number, Uint8Array> {
    const out = new Map<number, Uint8Array>()
    for (const [key, w] of this.#writers) if (this.watched.has(key) && w.size) out.set(key, w.take())
    this.#writers.clear()
    return out
  }

  readonly #riders = new Map<number, Set<Player>>()

  hasRiders(t: Train): boolean {
    return this.#riders.has(t.id)
  }

  riders(t: Train): Player[] {
    return [...(this.#riders.get(t.id) ?? [])]
  }

  getIn(p: Player, t: Train): void {
    p.riding = t.id
    const set = this.#riders.get(t.id)
    if (set) set.add(p)
    else this.#riders.set(t.id, new Set([p]))
  }

  #getOut(p: Player): Train | undefined {
    if (p.riding === null) return undefined
    const set = this.#riders.get(p.riding)
    set?.delete(p)
    if (!set?.size) this.#riders.delete(p.riding)
    const t = this.world.trains.get(p.riding)
    p.riding = null
    return t
  }

  // --- Opisy dla klienta ---

  meOf(p: Player): Me {
    const trasa = shownLine(p)
    const {id, money, xp, level, x, y, riding, goal, gear, gears, pocket, taken, album, pages, fish, orders, title, titles} = p
    const {auto, items, bag, depot, unread, wardrobe, wanted, show} = p
    const stats = p.stats as Record<string, number>
    return {
      id,
      money,
      xp,
      level,
      x,
      y,
      z: p.z ?? 0,
      riding,
      goal,
      stats,
      trasa,
      gear,
      gears,
      pocket,
      taken,
      album,
      pages,
      fish,
      orders,
      title,
      titles,
      szczyty: p.szczyty ?? [],
      drobiazgi: this.world.trinkets.get(id)?.size ?? 0,
      sekrety: p.sekrety ?? [],
      cele: celeGracza(p),
      tydzien: tydzienDla(this, p),
      szkody: mojeSzkody(this, id),
      auto,
      items,
      bag,
      depot,
      unread,
      pozwalaja: pozwalaja(this, p),
      wardrobe,
      wanted,
      statek: p.statek,
      na: p.na ?? null,
      misje: p.misje,
      kompas: p.kompas,
      konto: accountOf(this, p),
      grane: p.grane ?? 0,
      bezReklam: p.bezReklam ?? false,
      bilet: mojBilet(this, id),
      phone: (items.telefon ?? 0) > 0,
      income: Math.round(totalIncome(this, id)),
      ...kasaOf(this, p),
      ...landOf(this, p),
      ...stopsOf(this, id),
      closed: p.closed ?? false,
      ...(p.stawka && {stawka: p.stawka}),
      ...(p.myta && {myta: p.myta}),
      show,
      buffs: this.sessions.get(id)?.buffs ?? {},
      nowosci: p.nowosci ?? SPRZED
    }
  }

  playerInfo(p: Player): PlayerInfo {
    const {id, name, look, level, x, y, riding, title} = p
    const activity = this.casts.has(id) ? 'lowi' : null
    const rzecz = niesie(p)
    const lampy = zapalone(this, p)
    const slawa = slawaOf(this, id)
    return {
      id,
      name,
      look,
      country: p.country ?? '',
      level,
      x,
      y,
      ...(p.z && {z: p.z}),
      riding,
      ...(p.auto !== null && {auto: p.auto}),
      ...(p.statek !== null && {statek: p.statek}),
      ...(p.na && {na: p.na}),
      ...(p.wisi && {wisi: p.wisi}),
      ...(title && {title}),
      ...(slawa && {slawa}),
      ...(maBilet(this, id) && {bilet: true}),
      ...(p.show && {show: p.show}),
      ...(rzecz && {niesie: rzecz}),
      ...(lampy && {lampy}),
      ...(p.items['parasol-groszki'] && {parasol: true}),
      ...(p.gear && riding === null && {gear: p.gear}),
      ...(activity && {activity})
    }
  }

  nameOf(owner: number | null): string {
    return (owner === null ? undefined : this.world.players.get(owner)?.name) ?? ''
  }

  countryOf(owner: number | null): string {
    return (owner === null ? undefined : this.world.players.get(owner)?.country) ?? ''
  }

  trainInfo(t: Train): TrainInfo {
    const {powod} = this.track.trip(t)
    const host = t.motion.v || t.status === 'wykolejony' || t.layer === 'woda' || t.garaz ? null : uKogo(this, t)
    const garaz = garazInfo(t)
    const zastoj = zastojOf(t)
    const passengers = new Map<number, number>()
    for (const g of t.groups) passengers.set(g.to, (passengers.get(g.to) ?? 0) + g.count)
    return {
      id: t.id,
      name: t.name,
      layer: t.layer,
      owner: t.owner,
      ownerName: this.nameOf(t.owner),
      cars: t.cars,
      driver: t.driver,
      passengers: [...passengers],
      ...(t.groups.length > 0 && {due: dueOf(this, t)}),
      ...(t.wozy && {wozy: t.wozy.map(w => [w.to, w.count] as [number, number])}),
      seats: specOf(t).seats,
      stops: t.stops,
      next: t.next,
      ...(t.tryb && {tryb: t.tryb}),
      ...(t.wstecz && {wstecz: t.wstecz}),
      ...(t.auto && {auto: t.auto}),
      ...(t.linia !== undefined && {linia: t.linia, ...(t.wlasna && {wlasna: t.wlasna})}),
      ...(t.postoje && {postoje: t.postoje}),
      ...(zastoj && {zastoj}),
      ...(t.zamowienia && {zamowienia: t.zamowienia}),
      status: t.status,
      ...(powod && {powod}),
      ...(host && {gosc: host.id}),
      ...(t.status === 'wykolejony' && {until: t.waitUntil}),
      ...(garaz && {garaz})
    }
  }

  stationInfo(st: Station): StationInfo {
    // Przejechane pola leżącego towaru są sprawą serwera
    const {droga: _, zaplacone: _z, zaliczone: _l, ...s} = st
    return {...s, waiting: Object.entries(s.waiting).map(([to, n]) => [Number(to), n])}
  }

  /** Stacja albo miejscowość o tym numerze. Brak, gdy znikła. */
  placeOf(id: number): Place | undefined {
    const at = this.world.stations.get(id) ?? this.world.towns.get(id)
    return at && {id, name: at.name, x: at.x, y: at.y}
  }

  townInfo(t: Town): TownInfo {
    const {id, name, x, y, owner, founded, renamed, took, rival} = t
    const asked = askedBy(this, t)
    return {
      id,
      name,
      x,
      y,
      owner,
      population: Math.floor(t.population),
      ownerName: owner === null ? null : this.nameOf(owner),
      ...(rival && {rival: {...rival, name: this.nameOf(rival.id)}}),
      ...(asked && {asked}),
      ...(founded && {built: founded}),
      ...(renamed && {renamed}),
      ...(took && {took})
    }
  }

  buildingInfo(b: Building): BuildingInfo {
    const {id, type, x, y, town, owner, turn, margin} = b
    const szambo = szamboPrzy(this, id)
    const ladowarka = ladowarkaInfo(this, id)
    return {
      id,
      type,
      x,
      y,
      town,
      owner,
      ...(turn !== undefined && {turn}),
      ...(margin !== undefined && {margin}),
      ...(szambo && {szambo}),
      ...(ladowarka && {ladowarka}),
      ...(b.staff ? {staff: b.staff} : {}),
      ...(b.budowa && {budowa: b.budowa}),
      ...(b.szkoda && {szkoda: b.szkoda}),
      ...(Object.keys(b.stock).length ? {stock: b.stock} : {})
    }
  }

  autoInfo(a: Auto): AutoInfo {
    const {id, type, color, plate, owner, x, y, angle, driver, fuel, siren, alarm, rozbity} = a
    const ownerName = owner ? this.nameOf(owner) : ''
    const kulig = peopleOn(this, a)
    const tank = standOf(this, a)
    const extra = {
      ...(a.z && {z: a.z}),
      ...(siren && {siren}),
      ...(alarm && {alarm}),
      ...(rozbity && {rozbity}),
      ...(a.szkoda && {szkoda: a.szkoda}),
      ...(a.plonie && {plonie: a.plonie}),
      ...(kulig && {kulig}),
      ...(tank && {tank}),
      ...(a.lad && {lad: naKablu(a.lad)}),
      ...(a.prom && {prom: a.prom})
    }
    return {id, type, color, plate, owner, ownerName, x, y, angle, driver, fuel, ...extra}
  }

  statekInfo(s: Statek): StatekInfo {
    const {id, type, name, color, owner, x, y, angle, helm, fuel, sail, hauled, sunk, guests, cargo, kurs} = s
    const rejs = ruchOf(this).kursy.get(id)?.rejs
    const rampa = this.world.rampy.all.get(id)?.kon
    return {
      id,
      type,
      name,
      color,
      owner,
      ownerName: this.nameOf(owner),
      x,
      y,
      angle,
      helm,
      fuel,
      sail,
      ...(hauled && {hauled: hauled.until, haul: {since: hauled.since, from: [x, y], to: hauled.at, rail: hauled.rail}}),
      ...(sunk !== undefined && {sunk}),
      ...(guests && {guests}),
      ...(cargo && {cargo}),
      ...(rejs && {rejs}),
      ...(rampa && {rampa}),
      ...(kurs && {kurs: this.trainInfo(kurs)})
    }
  }

  crossingInfo({x, y, category, sign, owner, accidents}: Crossing): CrossingInfo {
    return {x, y, category, sign, owner, accidents}
  }

  chunkInfo(key: number): ChunkInfo {
    const known = this.#still?.get(key)
    if (known) return known
    const info = this.#describe(key)
    this.#still?.set(key, info)
    return info
  }

  #describe(key: number): ChunkInfo {
    const {x: cx, y: cy} = chunkOf(key)
    const w = this.world
    const c = w.chunk(cx, cy)
    const buried = w.buriedIn(cx, cy)
    const here = (x: number, y: number): boolean => chunkAt(x, y) === key
    const trains: TrainInfo[] = []
    for (const id of [...w.trainGrid.in(key)].sort((a, b) => a - b)) {
      const t = w.trains.get(id)!
      trains.push(this.trainInfo(t))
      // Opis mówi, co to za pociąg, a gdzie jest, powie najbliższa paczka ruchu
      this.motionChanged.add(t)
    }
    const players: PlayerInfo[] = []
    for (const s of this.#around.get(key) ?? []) players.push(this.playerInfo(s.player))
    return {
      cx,
      cy,
      rail: rawLayer(c.rail),
      tram: rawLayer(c.tram),
      road: rawLayer(c.road),
      wire: rawLayer(c.wire),
      surface: rawLayer(c.surface),
      pasy: rawLayer(c.pasy),
      ...(buried.length && {buried}),
      plots: w.plotsIn(key),
      parcels: w.parcelsIn(key).map(plot => parcelInfo(this, plot)),
      bridges: w.bridgesIn(key).map(bridgeInfo),
      wezly: w.wezlyIn(key).map(wezelInfo),
      wiadukty: w.wiaduktyIn(key),
      signals: [...w.signalGrid.in(key)].map(id => signalInfo(w.signals.get(id)!)),
      autos: [...w.autoGrid.in(key)].map(id => this.autoInfo(w.autos.get(id)!)),
      statki: [...w.statekGrid.in(key)].map(id => this.statekInfo(w.statki.get(id)!)),
      ozdoby: [...w.ozdobaGrid.in(key)].map(id => w.ozdoby.get(id)!),
      buildings: [...w.buildingGrid.in(key)].map(id => this.buildingInfo(w.buildings.get(id)!)),
      ...przewozyIn(this, key),
      stations: [...w.stationGrid.in(key)].map(id => this.stationInfo(w.stations.get(id)!)),
      crossings: [...w.crossingGrid.in(key)].map(id => this.crossingInfo(w.crossings.get(id)!)),
      obstacles: [...w.obstacles.values()]
        .filter(o => here(o.x, o.y))
        .map(({x, y, kind, variant, nerve}) => ({x, y, kind, variant, nerve})),
      trains,
      players
    }
  }

  /** Rozsyła zmienione pola do kawałków, w których leżą */
  sendTiles(tiles: Iterable<{x: number; y: number}>): void {
    const byChunk = new Map<number, number[]>()
    const seen = new Set<number>()
    for (const {x, y} of tiles) {
      if (seen.has(tileKey(x, y))) continue
      seen.add(tileKey(x, y))
      const key = chunkAt(x, y)
      const list = byChunk.get(key)
      if (list) list.push(...this.world.tileRecord(x, y))
      else byChunk.set(key, this.world.tileRecord(x, y))
    }
    for (const [key, list] of byChunk) this.out.chunk(key, 'pola', list)
  }

  #dress(p: Player, {name, look, country}: Claims): void {
    const before = p.name
    p.name = decentName(name, p.name)
    if (p.name !== before) this.#renamed.add(p.id)
    const now = isHuman(p.look) ? p.look : DEFAULT_HUMAN
    const wanted = cleanHuman(look, now)
    // Kto już zarabia, ten za nowe ciało płaci w lustrze (do/cialo.ts), a nie wchodząc drugi raz do gry
    const body = bodyOf(bodyPrice(p.level) ? now : wanted)
    p.look = {...body, wear: affordableWear(wanted.wear, p.wardrobe, now.wear)}
    // Karta otwarta przed nowością nic nie wie o krajach, więc nie może go też skasować
    if (country !== undefined) p.country = cleanCountry(country)
  }

  setProfile(id: number, profile: Claims): void {
    const p = this.sessions.get(id)?.player
    if (!p) return
    this.#dress(p, profile)
    this.world.touch('gracz', p)
    this.out.chunk(chunkAt(p.x, p.y), 'gracze', [this.playerInfo(p)])
  }

  who(id: number, players: number[], trains: number[], autos: number[], statki: number[]): void {
    const p = players.slice(0, 200).flatMap(n => (this.sessions.has(n) ? [this.playerInfo(this.world.players.get(n)!)] : []))
    const t = trains.slice(0, 200).flatMap(n => (this.world.trains.has(n) ? [this.world.trains.get(n)!] : []))
    if (p.length) this.out.player(id, 'gracze', p)
    if (t.length)
      this.out.player(
        id,
        'pociagi',
        t.map(train => this.trainInfo(train))
      )
    for (const train of t) this.motionChanged.add(train)
    const a = autos.slice(0, 200).flatMap(n => (this.world.autos.has(n) ? [this.autoInfo(this.world.autos.get(n)!)] : []))
    if (a.length) this.out.player(id, 'auta', a)
    const s = statki.slice(0, 200).flatMap(n => (this.world.statki.has(n) ? [this.statekInfo(this.world.statki.get(n)!)] : []))
    if (s.length) this.out.player(id, 'statki', s)
  }

  mapOf(id: number, chunks: number[]): [number, Uint8Array][] {
    const explored = this.sessions.get(id)?.explored
    const out: [number, Uint8Array][] = []
    for (const key of chunks) {
      if (!explored?.has(key)) continue
      const {x, y} = chunkOf(key)
      const {rail, tram, road} = this.world.chunk(x, y)
      const plots = this.world.plotsIn(key)
      if (!rail && !tram && !road && !plots.length) continue
      const flags = new Uint8Array(CHUNK * CHUNK)
      for (let i = 0; i < flags.length; i++) flags[i] = (rail?.[i] ? 1 : 0) | (tram?.[i] ? 2 : 0) | (road?.[i] ? 4 : 0)
      for (const [plot, town] of plots) {
        const o = plotOrigin(plot)
        for (let i = 0; i < PLOT * PLOT; i++) flags[tileIndex(o.x + (i % PLOT), o.y + Math.floor(i / PLOT))]! |= townTint(town) << 3
      }
      out.push([key, raw(flags)])
    }
    return out
  }

  say(id: number, text: unknown): void {
    const p = this.sessions.get(id)?.player
    const clean = cleanName(text, '', CHAT_LENGTH)
    if (!p || !clean) return
    // Do statystyk idzie samo to, że ktoś coś napisał, nigdy co
    zdarzenie('czat', {gracz: p.id})
    const kto = [p.id, p.name, clean, p.country ?? ''] as const
    if (maBilet(this, p.id)) this.out.all('czat', ...kto, true)
    else this.out.all('czat', ...kto)
  }

  /** Środek czoła pociągu w świecie */
  trainSpot(t: Train): {x: number; y: number} {
    const statek = this.world.promy.get(t.id)
    if (statek) return {x: statek.x, y: statek.y}
    if (t.garaz) return {x: t.motion.x + 0.5, y: t.motion.y + 0.5}
    const {x, y} = poseAt(t.motion)
    return {x, y}
  }
}
