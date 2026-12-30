// Obrazki do bazy: każda rzecz z katalogów na przezroczystym tle, 640×480 WebP. Zapisuje je scripts/obrazki-bazy.mjs.
//   /studio/obrazki.html?dzial=pociagi&od=0&ile=40&bok=220   arkusz zbiorczy
//   window.obrazki.lista(), window.obrazki.zrob('pociagi', ['drezyna'])  to samo dla skryptu
import {
  ACESFilmicToneMapping,
  Color,
  DirectionalLight,
  HalfFloatType,
  HemisphereLight,
  Matrix4,
  Mesh,
  NearestFilter,
  NoBlending,
  OrthographicCamera,
  PCFShadowMap,
  PerspectiveCamera,
  PlaneGeometry,
  Scene,
  ShaderMaterial,
  Vector2,
  Vector3,
  WebGLRenderer,
  WebGLRenderTarget
} from 'three'
import {autoModel} from '../src/client/render/auta/index.ts'
import {portrait} from '../src/client/render/chars/portrait.ts'
import {loneGarment} from '../src/client/render/chars/ubrania.ts'
import {Shape, WORLD} from '../src/client/render/kit.ts'
import {type FaunaPart} from '../src/client/render/models/fauna.ts'
import * as M from '../src/client/render/models/index.ts'
import type {Knot} from '../src/client/render/line.ts'
import {bridgePicture} from '../src/client/render/models/mosty/index.ts'
import {wiaduktModel} from '../src/client/render/models/wiadukty.ts'
import {roadPicture} from '../src/client/render/models/nawierzchnie.ts'
import {fishShape} from '../src/client/render/models/rybki.ts'
import {goodsShape, itemShape} from '../src/client/render/models/rzeczy.ts'
import {findShape} from '../src/client/render/models/skarby.ts'
import {BODIES, type Body, type BodyKind, type ZooPart} from '../src/client/render/models/zwierzeta.ts'
import {statekShape} from '../src/client/render/statki/index.ts'
import {drawBed, drawRails, drawSleepers} from '../src/client/render/tracks.ts'
import {osWiaduktu} from '../src/client/render/wiadukty.ts'
import {przystanek} from '../src/client/ui/sceny.ts'
import {cargoLoad, vehicleWhole} from '../src/client/render/vehicles/index.ts'
import {still} from '../src/client/render/vehicles/bryla.ts'
import {LOCALS, partShape} from '../src/client/render/wildlife.ts'
import {ksztaltNowosci} from '../src/client/ui/obrazNowosci.ts'
import {AUTO_LIST} from '../src/shared/catalog/auta.ts'
import {BUILDING_LIST} from '../src/shared/catalog/buildings.ts'
import {BRIDGE_LIST} from '../src/shared/catalog/mosty.ts'
import {WIADUKT_LIST, type WiaduktType} from '../src/shared/catalog/wiadukty.ts'
import {isWear, ITEM_LIST, tryOn} from '../src/shared/catalog/rzeczy.ts'
import {WERSJE} from '../src/shared/nowosci/index.ts'
import {type Garment, garment, GARMENT_LIST} from '../src/shared/catalog/ubrania.ts'
import {GOODS, type Goods, type RegionGoods, type Vehicle, type VehicleClass, vehicleLength} from '../src/shared/catalog/types.ts'
import {VEHICLE_LIST, vehicle} from '../src/shared/catalog/vehicles.ts'
import {stopsFor} from '../src/shared/catalog/przystanki.ts'
import {STATEK_LIST} from '../src/shared/catalog/statki.ts'
import {ANIMAL_IDS, type AnimalLook} from '../src/shared/characters.ts'
import {DEFAULT_HUMAN, type HumanLook} from '../src/shared/ludzie.ts'
import {BIOME_IDS, type BiomeId} from '../src/shared/biomy.ts'
import {SIGHT_KINDS, type SightKind, sightType} from '../src/shared/cudanatury.ts'
import {ROADS} from '../src/shared/drogi.ts'
import {FIND_IDS} from '../src/shared/finds.ts'
import {FISH_IDS} from '../src/shared/fish.ts'
import {isRegional} from '../src/shared/handel.ts'
import {filary} from '../src/shared/wiadukty.ts'
import {Terrain} from '../src/shared/worldgen.ts'
import {zZajezdni} from '../src/shared/zajezdnie.ts'
import {pelnoWCzlonie} from '../src/shared/zapelnienie.ts'

const W = 640
const H = 480
/** Cień składa się z kostek o tylu pikselach i ma tyle odcieni */
const KOSTKA = 2
const STOPNIE = 24
/** Tyle stopni ma wygładzona krawędź; więcej nie widać, a każdy kosztuje */
const BRZEG = 4
/** Tyle ujęć składa się na jedno zdjęcie: każde z innego miejsca na niebie, stąd miękkie cienie i ciemniejsze zakamarki */
const UJEC = 48
const SLONCE = 16

interface Kadr {
  /** Obrót aparatu wokół rzeczy i kąt w dół, w stopniach; obiektyw */
  kat: number
  pochyl: number
  fov: number
  /** Rzecz wisi, zamiast stać: bez cienia na podłodze */
  wisi?: boolean
}
interface Rzecz {
  id: string
  ksztalt: () => Shape
  kadr?: Partial<Kadr>
  /** Gra koloruje to dopiero przy rysowaniu */
  barwa?: string
}
interface Dzial {
  kadr: Kadr
  rzeczy: () => Rzecz[]
}

const DOM: Kadr = {kat: 32, pochyl: 24, fov: 20}
const TWARZ: Kadr = {kat: 0, pochyl: 6, fov: 14}

const wagonem = (v: Vehicle): Shape => {
  const s = vehicleWhole(v)
  if (v.class !== 'towarowy' && v.class !== 'ciezarowka') return s
  // Pusty wagon to nuda, więc każdy coś wiezie
  const co: Goods[] = ['wegiel', 'drewno', 'ruda', 'zboze', 'stal', 'pierogi']
  const towar =
    WIEZIE[v.id] ??
    (v.id.includes('zboz') ? 'zboze' : v.id.includes('pierog') ? 'pierogi' : v.id.includes('mebl') ? 'meble' : co[v.id.length % co.length]!)
  for (let i = 0; i < v.look.sections; i++)
    still(s, cargoLoad(v, towar, pelnoWCzlonie(v, 0.86, i), i), ((v.look.sections - 1) / 2 - i) * v.look.length, 0, 0)
  return s
}
/** Do czego pojazd zrobiono, to wiezie na zdjęciu */
const WIEZIE: Readonly<Record<string, Goods>> = {
  'towarowy-koleba': 'ruda',
  'towarowy-klonice': 'drewno',
  'towarowy-akwarium': 'bursztyn',
  'towarowy-silos': 'zboze',
  'towarowy-igloo': 'lod',
  'towarowy-zwoje': 'stal',
  'towarowy-maszyny': 'maszyny',
  'towarowy-pietrowy': 'kawa',
  'zuk-a11': 'dynie',
  'star-28': 'cegly',
  'zil-130': 'deski',
  taczka: 'cegly',
  'jelcz-315': 'cegly',
  kamaz: 'wegiel',
  tatra: 'ruda',
  'scania-klonice': 'drewno',
  'volvo-kontener': 'herbata',
  'pociag-drogowy': 'ruda',
  betoniarka: 'cegly',
  'star-cysterna': 'pierogi'
}

/** Długi skład z boku byłby cienką kreską, więc im dłuższy, tym bardziej patrzymy na niego od przodu */
const skladem = (v: Vehicle): Partial<Kadr> => {
  const k = Math.min(1, Math.max(0, (vehicleLength(v) - 3.4) / 5))
  return {kat: 48 + k * 11, fov: 34 + k * 6}
}

const budynki = (ma: (grupa: string) => boolean): Rzecz[] =>
  BUILDING_LIST.filter(b => ma(b.group)).map(b => ({id: b.id, ksztalt: () => M.buildingShape(b.id, 3)}))

/** Towar krainy ma własny model, a reszta jedzie w wagonie, bo tak widuje się ją w grze */
const WAGON: Partial<Record<Goods, string>> = {
  drewno: 'towarowy-res',
  stal: 'towarowy-res',
  meble: 'towarowy-res',
  bizuteria: 'towarowy-res'
}
function towar(id: Goods): Shape {
  if (isRegional(id)) return goodsShape(id as RegionGoods)
  const v = vehicle(WAGON[id] ?? 'towarowy-es')
  const s = vehicleWhole(v)
  still(s, cargoLoad(v, id, 1), 0, 0, 0)
  return s
}

/** Wiadukt na kawałku łąki, z torem na górze i drugim na krzyż pod spodem */
function wiadukt({id, rampa}: WiaduktType): Shape {
  const n = rampa * 2 + 3
  const s = new Shape().box(0, -0.5, 0, n + 0.6, 0.5, 3.6, '#a9835a', {top: '#93c24f'})
  s.add(
    wiaduktModel(
      id,
      n,
      filary({kind: () => Terrain.GRASS, road: () => 0, rail: () => 0, tram: () => 0}, {type: id, layer: 'rail', x: 0, y: 0, dir: 2, n})
    )
  )
  const szyny = (line: readonly Knot[], ziemia: boolean): void => {
    const tor = new Shape()
    if (ziemia) drawBed(tor, line, 0.02)
    drawSleepers({s: tor, put: (shape, x, y, z, turn, scale) => tor.add(shape, x, y, z, turn, scale)}, line, false, 1, [], ziemia)
    drawRails(tor, line)
    s.add(tor)
  }
  szyny(
    osWiaduktu({type: id, layer: 'rail', x: 0, y: 0, dir: 2, n}).map(k => ({...k, x: k.x - n / 2, z: 0})),
    false
  )
  szyny(
    Array.from({length: 8}, (_, i) => ({x: 0, y: 0, z: -1.75 + i / 2, nx: -1, nz: 0})),
    true
  )
  return s
}

const zlozone = (czesci: readonly (readonly [FaunaPart | ZooPart, number?, number?, number?, number?, number?])[]): Shape => {
  const s = new Shape()
  const m = new Matrix4()
  const r = new Matrix4()
  for (const [co, x = 0, y = 0, z = 0, rx = 0, rz = 0] of czesci)
    s.place(partShape(co), m.makeTranslation(x, y, z).multiply(r.makeRotationZ(rz)).multiply(r.makeRotationX(rx)))
  return s
}
const nogi = (co: FaunaPart, x1: number, x2: number, y: number, z: number): [FaunaPart, number, number, number][] => [
  [co, x1, y, z],
  [co, x1, y, -z],
  [co, x2, y, z],
  [co, x2, y, -z]
]
const DZIKIE: Record<string, () => Shape> = {
  sarna: () => zlozone([['sarna'], ['koziolGlowa', 0.14, 0.33], ...nogi('sarnaNoga', 0.1, -0.13, 0.26, 0.038)]),
  lis: () => zlozone([['lis'], ...nogi('lisNoga', 0.07, -0.08, 0.11, 0.024)]),
  dzik: () => zlozone([['dzik'], ...nogi('dzikNoga', 0.08, -0.12, 0.14, 0.044)]),
  lawica: () =>
    zlozone([
      ['ryba', 0, 0.02, 0.05],
      ['karp', 0.03, 0.08, -0.02],
      ['ryba', -0.09, 0.05, 0.02],
      ['karp', -0.08, -0.01, 0.07],
      ['ryba', 0.08, 0.05, 0.02]
    ]),
  motyl: () =>
    zlozone([
      ['motylLewe', 0, 0, 0, 0.55],
      ['motylPrawe', 0, 0, 0, -0.55]
    ])
}
/** Zwierzę z mapy w całości, tak jak składa je render/wildlife.ts */
function dzikie(id: string): Shape {
  const znane = DZIKIE[id]
  if (znane) return znane()
  if (id in BODIES) {
    const kind = id as BodyKind
    const b: Body = BODIES[kind]
    const [x, z] = [b.long * 0.62, b.wide * 0.6]
    const noga: ZooPart = `${kind}Noga`
    return zlozone([
      [kind],
      [`${kind}Glowa`, b.neck[0], b.neck[1]],
      [noga, x, b.legs, z],
      [noga, x, b.legs, -z],
      [noga, -x, b.legs, z],
      [noga, -x, b.legs, -z]
    ])
  }
  if (['sep', 'papuga', 'ara', 'mewa'].includes(id))
    return zlozone([[id as ZooPart], [`${id}Lewe` as ZooPart, 0.01, 0.01, -0.03, 0.35], [`${id}Prawe` as ZooPart, 0.01, 0.01, 0.03, -0.35]])
  return partShape(id as ZooPart)
}
const LATA = new Set(['sep', 'papuga', 'ara', 'mewa', 'motyl', 'lawica'])
const GATUNKI = [...new Set(Object.values(LOCALS).flatMap(l => l.map(([, s]) => s.kind)))]

const GOLY: AnimalLook = {animal: 'szop', fur: 0, hat: 'brak', glasses: 'brak', outfit: 'brak'}
const MODEL: HumanLook = {...DEFAULT_HUMAN, hair: 'krotkie', wear: {tors: 'u:podk-bialy', nogi: 'u:gacie-biale'}}
/** Ubranie wisi samo, jak w sklepie, a dawne czapki i stroje, które są jedną bryłą z postacią, ma na sobie manekin */
function stroj(g: Garment): Rzecz {
  const twarz = g.slot === 'glowa' || g.slot === 'oczy'
  return {
    id: g.id.replace(':', '-'),
    ksztalt: () => (g.cut === 'dawne' ? portrait(tryOn(twarz ? {...MODEL, wear: {}} : MODEL, g.id), twarz, 0.35) : loneGarment(MODEL, g)),
    kadr: {
      wisi: g.slot !== 'stopy' && (g.cut !== 'dawne' || twarz),
      ...(g.cut !== 'dawne' && (g.slot === 'stopy' ? {kat: 32, pochyl: 24} : {kat: 14}))
    }
  }
}

const miejskie = (klasa: VehicleClass): Dzial => ({
  kadr: {kat: 48, pochyl: 17, fov: 34},
  rzeczy: () => VEHICLE_LIST.filter(v => v.class === klasa).map(v => ({id: v.id, ksztalt: () => vehicleWhole(v), kadr: skladem(v)}))
})

const DZIALY: Record<string, Dzial> = {
  pociagi: {
    kadr: {kat: 48, pochyl: 17, fov: 34},
    rzeczy: () => VEHICLE_LIST.filter(v => !zZajezdni(v) && v.class !== 'ciezarowka').map(v => ({id: v.id, ksztalt: () => wagonem(v), kadr: skladem(v)}))
  },
  tramwaje: miejskie('tramwaj'),
  autobusy: miejskie('autobus'),
  trolejbusy: miejskie('trolejbus'),
  ciezarowki: {
    kadr: {kat: 48, pochyl: 17, fov: 34},
    rzeczy: () => VEHICLE_LIST.filter(v => v.class === 'ciezarowka').map(v => ({id: v.id, ksztalt: () => wagonem(v), kadr: skladem(v)}))
  },
  auta: {
    kadr: {kat: 38, pochyl: 17, fov: 24},
    rzeczy: () => AUTO_LIST.map(a => ({id: a.id, ksztalt: () => autoModel(a.id, a.colors[0]!)}))
  },
  przystanki: {
    kadr: {kat: 32, pochyl: 24, fov: 22},
    rzeczy: () => (['rail', 'tram', 'bus', 'woda'] as const).flatMap(stopsFor).map(k => ({id: k.id, ksztalt: () => przystanek(k, 1)}))
  },
  statki: {
    kadr: {kat: 40, pochyl: 22, fov: 26},
    rzeczy: () => STATEK_LIST.map(s => ({id: s.id, ksztalt: () => statekShape(s.id, s.colors[0]!)}))
  },
  domy: {kadr: DOM, rzeczy: () => budynki(g => g === 'dom' || g === 'wiezowiec')},
  cuda: {kadr: DOM, rzeczy: () => budynki(g => g === 'cud')},
  sklepy: {kadr: DOM, rzeczy: () => budynki(g => !['dom', 'wiezowiec', 'cud'].includes(g))},
  mosty: {
    kadr: {kat: 28, pochyl: 20, fov: 22},
    rzeczy: () => BRIDGE_LIST.map(b => ({id: b.id, ksztalt: () => bridgePicture(b.id, Math.min(b.max, Math.max(b.min, 5)))}))
  },
  wiadukty: {kadr: {kat: 52, pochyl: 20, fov: 34}, rzeczy: () => WIADUKT_LIST.map(w => ({id: w.id, ksztalt: () => wiadukt(w)}))},
  drogi: {kadr: {kat: 34, pochyl: 32, fov: 20}, rzeczy: () => ROADS.map(r => ({id: r.key, ksztalt: () => roadPicture(r.id, 3)}))},
  przedmioty: {
    kadr: {kat: 28, pochyl: 20, fov: 18},
    rzeczy: () => ITEM_LIST.filter(i => !isWear(i.id)).map(i => ({id: i.id.replace(':', '-'), ksztalt: () => itemShape(i.id)}))
  },
  towary: {kadr: {kat: 30, pochyl: 24, fov: 20}, rzeczy: () => (Object.keys(GOODS) as Goods[]).map(id => ({id, ksztalt: () => towar(id)}))},
  zwierzeta: {
    kadr: {kat: 30, pochyl: 12, fov: 18},
    rzeczy: () => [
      ...ANIMAL_IDS.map(animal => ({id: animal, ksztalt: () => portrait({...GOLY, animal}, false, 0.35), kadr: TWARZ})),
      ...GATUNKI.map(id => ({
        id: `dzikie-${id}`,
        ksztalt: () => dzikie(id),
        kadr: LATA.has(id) ? {wisi: true, pochyl: id === 'lawica' ? 18 : 42, kat: id === 'lawica' ? 20 : 36} : {},
        ...(id === 'motyl' && {barwa: '#f08a2c'})
      }))
    ]
  },
  ryby: {kadr: {kat: 0, pochyl: 8, fov: 16, wisi: true}, rzeczy: () => FISH_IDS.map(id => ({id, ksztalt: () => fishShape(id)}))},
  // Tylko to, co jest w historii zmian; nowy wpis dorabia sobie obrazek sam
  nowosci: {
    kadr: {kat: 34, pochyl: 22, fov: 22},
    rzeczy: () =>
      [...new Set(WERSJE.flatMap(w => w.nowosci).map(n => n.obraz))].map(obraz => ({
        id: obraz.replace(':', '-'),
        ksztalt: () => ksztaltNowosci(obraz)!
      }))
  },
  znaleziska: {kadr: {kat: 26, pochyl: 26, fov: 18}, rzeczy: () => FIND_IDS.map(id => ({id, ksztalt: () => findShape(id)}))},
  stroje: {
    kadr: TWARZ,
    rzeczy: () => [...GARMENT_LIST, ...ITEM_LIST.filter(i => isWear(i.id)).map(i => garment(i.id)!)].map(stroj)
  }
}

/** Miejsca, które w pierwszym trafionym kawałku świata wyszły nudno albo pod złym kątem; z powtórzonego parametru liczy się pierwszy */
const KRAINY: Partial<Record<BiomeId, string>> = {lawenda: 'ktore=4', tundra: 'ktore=2', kanion: 'ktore=2'}
const CUDA_NATURY: Partial<Record<SightKind, string>> = {
  wulkan: 'odleglosc=48&wyzej=0.3',
  gora: 'odleglosc=60&wyzej=0.35',
  drzewo: 'odleglosc=36&wyzej=0.42',
  luk: 'odleglosc=30&wyzej=0.2',
  wodospad: 'odleglosc=29&wyzej=0.2',
  tecza: 'odleglosc=36&wyzej=0.15',
  kanion: 'odleglosc=36&nachylenie=38',
  rafa: 'odleglosc=17&nachylenie=48',
  gejzer: 'odleglosc=13'
}
/** Krainy i cuda natury potrzebują terenu, więc rysuje je studio/krainy.html pod takimi parametrami */
const teren = (): Record<string, Record<string, string>> => ({
  krainy: Object.fromEntries(BIOME_IDS.map(id => [id, `${KRAINY[id] ?? ''}&kraina=${id}&odleglosc=19&nachylenie=24&obrot=30&kawalki=4`])),
  'cuda-natury': Object.fromEntries(
    SIGHT_KINDS.map(id => [
      id,
      `${CUDA_NATURY[id] ?? ''}&cud=${id}&odleglosc=${sightType(id).size * 1.7 + 7}&nachylenie=30&obrot=30&kawalki=4`
    ])
  )
})

// --- Studio ---

const renderer = new WebGLRenderer({alpha: true, preserveDrawingBuffer: true})
renderer.setSize(W, H, false)
renderer.setClearColor(0, 0)
renderer.autoClear = false
renderer.shadowMap.enabled = true
renderer.shadowMap.type = PCFShadowMap

const scene = new Scene()
const swiatlo = new DirectionalLight('#fff', 1)
swiatlo.castShadow = true
swiatlo.shadow.mapSize.setScalar(2048)
swiatlo.shadow.radius = 1.5
const odbite = new HemisphereLight('#eaf2ff', '#d8c39a', 0.42)
/** Cień to jedna rozmyta plama: gładka przezroczystość waży w pliku ułamek tego, co prawdziwy cień z ziarnem */
const [plama, plama2] = [0, 1].map(() => new WebGLRenderTarget(384, 384, {type: HalfFloatType})) as [WebGLRenderTarget, WebGLRenderTarget]
const podloga = new Mesh(
  new PlaneGeometry(2, 2).rotateX(-Math.PI / 2),
  new ShaderMaterial({
    uniforms: {co: {value: plama.texture}},
    vertexShader: 'varying vec2 at; void main() { at = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: 'uniform sampler2D co; varying vec2 at; void main() { gl_FragColor = vec4(0.45 * texture2D(co, at).r); }'
  })
)
scene.add(swiatlo, swiatlo.target, odbite)
const parter = new Scene()
parter.add(podloga)
const camera = new PerspectiveCamera(20, W / H, 0.1, 100)

const ujecie = new WebGLRenderTarget(W, H, {type: HalfFloatType, samples: 4})
const suma = new WebGLRenderTarget(W, H, {type: HalfFloatType, minFilter: NearestFilter, magFilter: NearestFilter})
const cienie = new WebGLRenderTarget(W, H, {type: HalfFloatType, minFilter: NearestFilter, magFilter: NearestFilter})
const plasko = new OrthographicCamera(-1, 1, 1, -1, 0, 1)
const kartka = new PlaneGeometry(2, 2)
const vert = 'varying vec2 at; void main() { at = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }'
/** Dokłada ujęcie do sumy: każde waży tyle samo */
const doloz = new ShaderMaterial({
  uniforms: {co: {value: ujecie.texture}, waga: {value: 1}},
  vertexShader: vert,
  fragmentShader: 'uniform sampler2D co; uniform float waga; varying vec2 at; void main() { gl_FragColor = texture2D(co, at) * waga; }',
  transparent: true,
  depthTest: false,
  depthWrite: false
})
doloz.blending = 5 // CustomBlending
doloz.blendEquation = 100
doloz.blendSrc = doloz.blendDst = 201 // jeden plus jeden
/** Barwy liczy się dla samego przedmiotu, a przezroczystość krawędzi i cienia zostaje osobno */
const wywolaj = new ShaderMaterial({
  uniforms: {
    co: {value: suma.texture},
    cien: {value: cienie.texture},
    kostka: {value: KOSTKA},
    stopnie: {value: STOPNIE},
    brzeg: {value: BRZEG}
  },
  vertexShader: vert,
  fragmentShader: `uniform sampler2D co; uniform sampler2D cien; uniform float kostka; uniform float stopnie; uniform float brzeg; varying vec2 at;
    void main() {
      vec4 c = texture2D(co, at);
      gl_FragColor = vec4(c.rgb / max(c.a, 0.0001), 1.0);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
      float a = floor(c.a * brzeg + 0.5) / brzeg;
      // Przezroczystość pakuje się bezstratnie, więc gładki cień ważyłby tyle co cały przedmiot
      float s = texture2D(cien, (floor(gl_FragCoord.xy / kostka) + 0.5) * kostka / vec2(${W}.0, ${H}.0)).r;
      s = floor(sqrt(s) * stopnie + 0.5) / stopnie;
      s = s * s * (1.0 - a);
      // Czarny, bo ciemny granat przy małej przezroczystości zaokrągla się do szumu, a szum waży
      gl_FragColor = vec4(gl_FragColor.rgb * a, a + s);
    }`,
  blending: NoBlending,
  depthTest: false,
  depthWrite: false
})
const klisza = new Mesh(kartka, doloz)
klisza.frustumCulled = false
const ciemnia = new Scene()
ciemnia.add(klisza)

/** Jak daleko pada cień. Prawdziwy byłby dwa razy dłuższy, ale każdy piksel przezroczystości waży w pliku. */
const SKOS = 0.6
/** Rzut rzeczy na podłogę; im wyżej coś wisi, tym bledszy daje cień */
const rzut = new ShaderMaterial({
  uniforms: {skos: {value: new Vector2()}, siega: {value: 1}, wys: {value: 1}},
  vertexShader: `uniform vec2 skos; uniform float siega; uniform float wys; varying float h;
    void main() {
      h = position.y / wys;
      vec2 p = (position.xz - skos * position.y) / siega;
      gl_Position = vec4(p.x, -p.y, h * 1.8 - 0.9, 1.0);
    }`,
  fragmentShader: 'varying float h; void main() { gl_FragColor = vec4(mix(1.0, 0.45, smoothstep(0.0, 0.7, h)), 0.0, 0.0, 1.0); }',
  side: 2
})
const rozmyj = new ShaderMaterial({
  uniforms: {co: {value: null}, krok: {value: new Vector2()}},
  vertexShader: vert,
  fragmentShader: `uniform sampler2D co; uniform vec2 krok; varying vec2 at;
    void main() {
      float suma = 0.0; float waga = 0.0;
      for (int i = -10; i <= 10; i++) {
        float w = exp(-float(i * i) / 40.0);
        suma += texture2D(co, at + krok * float(i)).r * w;
        waga += w;
      }
      gl_FragColor = vec4(suma / waga, 0.0, 0.0, 1.0);
    }`,
  blending: NoBlending,
  depthTest: false,
  depthWrite: false
})
function polozCien(mesh: Mesh, r: number, wymiar: Vector3, slonce: Vector3): void {
  const siega = r * 2.4
  // Cienka rzecz ma wąski cień: rozmycie liczone od długości zrobiłoby z pociągu smugę
  const miekko = Math.min(1, Math.max(0.25, Math.min(wymiar.x, wymiar.z, wymiar.y * 1.5) / r)) / 384
  rzut.uniforms.skos!.value.set((slonce.x / slonce.y) * SKOS, (slonce.z / slonce.y) * SKOS)
  rzut.uniforms.siega!.value = siega
  rzut.uniforms.wys!.value = Math.max(wymiar.y, 1e-3)
  podloga.scale.setScalar(siega)
  const goly = new Scene()
  goly.add(new Mesh(mesh.geometry, rzut))
  goly.children[0]!.frustumCulled = false
  renderer.setRenderTarget(plama)
  renderer.clear()
  renderer.render(goly, plasko)
  klisza.material = rozmyj
  for (const [z, na, x, y] of [
    [plama, plama2, 1, 0],
    [plama2, plama, 0, 1]
  ] as const) {
    rozmyj.uniforms.co!.value = z.texture
    rozmyj.uniforms.krok!.value.set(x * miekko, y * miekko)
    renderer.setRenderTarget(na)
    renderer.render(ciemnia, plasko)
  }
}

const SKAD_SLONCE = new Vector3(-0.42, 0.78, 0.62).normalize()

/** Skąd świeci które ujęcie: najpierw tarcza słońca z lekkim rozrzutem, potem całe niebo */
function lampa(i: number, kat: number): {dir: Vector3; kolor: Color; moc: number} {
  const zloty = (i * 0.61803) % 1
  const a = zloty * Math.PI * 2
  if (i < SLONCE) {
    const r = 0.13 * Math.sqrt((i + 0.5) / SLONCE)
    const dir = SKAD_SLONCE.clone()
    dir.x += Math.cos(a) * r
    dir.z += Math.sin(a) * r
    // Słońce stoi względem aparatu, więc w każdym dziale pada z tej samej strony
    return {dir: dir.normalize().applyAxisAngle(new Vector3(0, 1, 0), kat), kolor: new Color('#fff0d6'), moc: (2.55 * UJEC) / SLONCE}
  }
  const n = (i - SLONCE + 0.5) / (UJEC - SLONCE)
  const w = Math.sqrt(1 - n * 0.94)
  const r = Math.sqrt(1 - w * w)
  return {dir: new Vector3(Math.cos(a) * r, w, Math.sin(a) * r), kolor: new Color('#d3e4ff'), moc: (1.75 * UJEC) / (UJEC - SLONCE)}
}

/**
 * Najbliższe miejsce, z którego widać całą rzecz i jej cień. Kierunek patrzenia jest stały, więc każdy brzeg kadru to jedna
 * nierówność na wierzchołek, a z największych wychodzi położenie aparatu wprost, bez przybliżania na próbę.
 */
function ustaw(p: Float32Array, k: Kadr, slonce: Vector3): void {
  const kat = (k.kat * Math.PI) / 180
  const w = (k.pochyl * Math.PI) / 180
  camera.fov = k.fov
  camera.position.set(Math.sin(kat) * Math.cos(w), Math.sin(w), Math.cos(kat) * Math.cos(w))
  camera.lookAt(0, 0, 0)
  const wPrawo = new Vector3(1, 0, 0).applyQuaternion(camera.quaternion)
  const wGore = new Vector3(0, 1, 0).applyQuaternion(camera.quaternion)
  const wTyl = new Vector3(0, 0, 1).applyQuaternion(camera.quaternion)
  const ty = Math.tan((k.fov * Math.PI) / 360) * 0.9
  const tx = Math.tan((k.fov * Math.PI) / 360) * camera.aspect * 0.92
  let [prawo, lewo, gora, dol, przod, tyl] = [-Infinity, -Infinity, -Infinity, -Infinity, -Infinity, Infinity]
  const v = new Vector3()
  const dolicz = (): void => {
    const [x, y, z] = [v.dot(wPrawo), v.dot(wGore), v.dot(wTyl)]
    prawo = Math.max(prawo, x + tx * z)
    lewo = Math.max(lewo, tx * z - x)
    gora = Math.max(gora, y + ty * z)
    dol = Math.max(dol, ty * z - y)
    przod = Math.max(przod, z)
    tyl = Math.min(tyl, z)
  }
  for (let i = 0; i < p.length; i += 3) {
    v.set(p[i]!, p[i + 1]!, p[i + 2]!)
    dolicz()
    if (k.wisi) continue
    v.set(p[i]! - (slonce.x / slonce.y) * p[i + 1]! * SKOS, 0, p[i + 2]! - (slonce.z / slonce.y) * p[i + 1]! * SKOS)
    dolicz()
  }
  const daleko = Math.max((prawo + lewo) / (2 * tx), (gora + dol) / (2 * ty))
  camera.position
    .set(0, 0, 0)
    .addScaledVector(wPrawo, (prawo - lewo) / 2)
    .addScaledVector(wGore, (gora - dol) / 2)
    .addScaledVector(wTyl, daleko)
  camera.near = (daleko - przod) * 0.5
  camera.far = (daleko - tyl) * 2
  camera.updateProjectionMatrix()
  camera.updateMatrixWorld()
}

function zdjecie(t: Rzecz, k: Kadr): void {
  const shape = t.ksztalt()
  const geometry = shape.build()
  const p = geometry.getAttribute('position').array as Float32Array
  if (t.barwa) {
    const kolor = new Color(t.barwa)
    const c = geometry.getAttribute('color')
    for (let i = 0; i < c.count; i++) c.setXYZ(i, c.getX(i) * kolor.r, c.getY(i) * kolor.g, c.getZ(i) * kolor.b)
  }
  // Bryła staje środkiem podstawy w zerze: modele z krain i ryby mają zero gdzie indziej
  geometry.computeBoundingBox()
  const {min, max} = geometry.boundingBox!
  geometry.translate(-(min.x + max.x) / 2, -min.y, -(min.z + max.z) / 2)
  geometry.computeBoundingSphere()
  const {center, radius} = geometry.boundingSphere!
  const kat = (k.kat * Math.PI) / 180
  const slonce = SKAD_SLONCE.clone().applyAxisAngle(new Vector3(0, 1, 0), kat)
  ustaw(p, k, slonce)
  const mesh = new Mesh(geometry, WORLD)
  mesh.castShadow = mesh.receiveShadow = true
  scene.add(mesh)
  podloga.position.y = -radius * 0.001
  const cam = swiatlo.shadow.camera
  Object.assign(cam, {
    left: -radius * 1.02,
    right: radius * 1.02,
    top: radius * 1.02,
    bottom: -radius * 1.02,
    near: radius,
    far: radius * 7
  })
  cam.updateProjectionMatrix()
  swiatlo.shadow.bias = -0.0006
  swiatlo.shadow.normalBias = radius * 0.004
  swiatlo.target.position.copy(center)

  renderer.toneMapping = 0
  if (!k.wisi) polozCien(mesh, radius, new Vector3().subVectors(max, min), slonce)
  renderer.setRenderTarget(cienie)
  renderer.clear()
  if (!k.wisi) renderer.render(parter, camera)
  renderer.setRenderTarget(suma)
  renderer.clear()
  for (let i = 0; i < UJEC; i++) {
    const {dir, kolor, moc} = lampa(i, kat)
    swiatlo.position.copy(center).addScaledVector(dir, radius * 3)
    swiatlo.color.copy(kolor)
    swiatlo.intensity = moc
    // Ułamek piksela w bok przy każdym ujęciu wygładza krawędzie lepiej niż jakikolwiek filtr
    camera.setViewOffset(W, H, ((i * 0.7549) % 1) - 0.5, ((i * 0.5698) % 1) - 0.5, W, H)
    renderer.setRenderTarget(ujecie)
    renderer.clear()
    renderer.render(scene, camera)
    doloz.uniforms.waga!.value = 1 / UJEC
    klisza.material = doloz
    renderer.setRenderTarget(suma)
    renderer.render(ciemnia, plasko)
  }
  camera.clearViewOffset()
  scene.remove(mesh)
  geometry.dispose()

  renderer.toneMapping = ACESFilmicToneMapping
  renderer.toneMappingExposure = 1.12
  klisza.material = wywolaj
  renderer.setRenderTarget(null)
  renderer.clear()
  renderer.render(ciemnia, plasko)
}

/** Pliki mają być lekkie: jakość schodzi, dopóki obrazek nie zmieści się w limicie */
function webp(limit: number): string {
  let url = ''
  for (const q of [0.82, 0.74, 0.66, 0.58, 0.5, 0.42]) {
    url = renderer.domElement.toDataURL('image/webp', q)
    if ((url.length * 3) / 4 < limit) break
  }
  return url
}

const oddech = (): Promise<void> => new Promise(done => setTimeout(done))

const obrazki = {
  teren,
  lista: (): Record<string, string[]> => Object.fromEntries(Object.entries(DZIALY).map(([id, d]) => [id, d.rzeczy().map(r => r.id)])),
  async zrob(dzial: string, ids?: readonly string[], limit = 12_000): Promise<{id: string; url: string}[]> {
    const d = DZIALY[dzial]!
    const out: {id: string; url: string}[] = []
    for (const r of d.rzeczy().filter(x => !ids || ids.includes(x.id))) {
      zdjecie(r, {...d.kadr, ...r.kadr})
      out.push({id: r.id, url: webp(limit)})
      await oddech()
    }
    return out
  }
}
Object.assign(window, {obrazki, cien: wywolaj.uniforms})

const query = new URLSearchParams(location.search)
const dzial = query.get('dzial')
if (dzial) {
  document.body.style.setProperty('--bok', `${query.get('bok') ?? 200}px`)
  const od = Number(query.get('od') ?? 0)
  const ids = query.get('tylko')?.split(',') ?? obrazki.lista()[dzial]!.slice(od, od + Number(query.get('ile') ?? 60))
  for (const id of ids) {
    const [o] = await obrazki.zrob(dzial, [id])
    const f = document.createElement('figure')
    const img = new Image(W, H)
    img.src = o!.url
    f.append(img, `${id} ${Math.round((o!.url.length * 3) / 4000)} KB`)
    document.body.append(f)
  }
}
Object.assign(window, {gotowe: true})
