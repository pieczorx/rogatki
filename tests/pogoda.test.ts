import {describe, expect, it} from 'vitest'
import {IKONY} from '../src/client/ui/ikony.ts'
import {krokOf, plow, SPOZNIENIE_MS} from '../src/server/sim/pogoda.ts'
import {incomeOf, usualIncome} from '../src/server/sim/ziemia.ts'
import {BIOMES, type BiomeId, type BiomeView} from '../src/shared/biomy.ts'
import {AUTO_LIST, autoType} from '../src/shared/catalog/auta.ts'
import {buildingType} from '../src/shared/catalog/buildings.ts'
import {garment} from '../src/shared/catalog/ubrania.ts'
import {type GearId, gearPace, GEARS} from '../src/shared/characters.ts'
import {DAY_MS, SEASON_MS} from '../src/shared/climate.ts'
import {ROADS} from '../src/shared/drogi.ts'
import {type FindId, findEpoch, findInCell, findOf, growsNow} from '../src/shared/finds.ts'
import {tileKey} from '../src/shared/geo.ts'
import EN from '../src/shared/i18n/en/index.ts'
import {burn, type Pace, topAt} from '../src/shared/jazda.ts'
import {DEFAULT_HUMAN} from '../src/shared/ludzie.ts'
import {
  auraAt,
  bezPradu,
  budynekPogoda,
  cenaPogoda,
  DZIEDZINY,
  HART,
  jazdaPo,
  krok,
  maPlug,
  marznie,
  nadchodzi,
  ochrona,
  opisOf,
  type Podloze,
  powody,
  SIERSC,
  silaOf,
  skutek,
  trwa,
  wagiOf,
  waves,
  WIDAC,
  zasypane,
  ZJAWISKA,
  type ZjawiskoId,
  zjawisko
} from '../src/shared/skutki.ts'
import {Terrain} from '../src/shared/worldgen.ts'
import {raise, TestGame} from './pomoc.ts'

const SPRING = 1_800_000_000_000
const LANDS = Object.keys(BIOMES) as BiomeId[]
const YEAR = SEASON_MS * 4
/** Trzy lata co niecałe dwie minuty: w tym czasie każda kraina pokazuje wszystko, na co ją stać */
const CHWILE = Array.from({length: 1500}, (_, i) => SPRING + Math.floor((i / 1500) * YEAR * 3))
const SKORA = ochrona([{cut: 'skora'}])
const PUCHOWKA = ochrona([{cut: 'puchowka'}, {cut: 'czapka'}, {cut: 'rekawiczki'}, {cut: 'kozaki'}])

/** Chwila, w której to zjawisko jest w tej krainie najmocniejsze */
function szczyt(id: ZjawiskoId, land: BiomeId): number {
  let best = CHWILE[0]!
  for (const t of CHWILE) if (silaOf(id, land, t) > silaOf(id, land, best)) best = t
  return best
}

describe('skutki pogody', () => {
  it('w żadnej krainie i w żadnej chwili nie rujnują gry', () => {
    for (const land of LANDS) {
      for (const t of CHWILE) {
        for (const d of DZIEDZINY) {
          const k = skutek(d, land, t)
          if (!(k >= 0.05 && k <= 3)) throw new Error(`${land} ${d}: ${k}`)
          if (!['slonce', 'policja', 'wiatrak'].includes(d) && k < 0.5) throw new Error(`${land} ${d}: ${k}`)
        }
        for (const under of [0, 1, 2] as Podloze[]) {
          const j = jazdaPo(land, t, under, false)
          if (!(j.predkosc >= 0.4 && j.predkosc <= 1.05)) throw new Error(`${land} predkosc ${j.predkosc}`)
          if (!(j.hamulec >= 0.45 && j.hamulec <= 1)) throw new Error(`${land} hamulec ${j.hamulec}`)
          for (const s of Object.values(j.spalanie)) if (!(s >= 0.95 && s <= 2.3)) throw new Error(`${land} spalanie ${s}`)
        }
        for (const o of [SKORA, PUCHOWKA, SIERSC]) {
          const k = krok(land, t, null, o, HART)
          if (!(k >= 0.55 && k <= 1.05)) throw new Error(`${land} krok ${k}`)
        }
        const w = waves(land, t)
        if (!(w >= 0 && w <= 1)) throw new Error(`${land} fala ${w}`)
      }
    }
  })

  it('przez cały rok wychodzą mniej więcej na zero: pogoda przesuwa zarobek, a nie go zabiera', () => {
    const all = ['dom', 'hotel', 'handel', 'turysci', 'kawa', 'cieple', 'mokre'] as const
    const sum = all.map(() => 0)
    for (const land of LANDS) for (const t of CHWILE) all.forEach((d, i) => (sum[i]! += skutek(d, land, t)))
    all.forEach((d, i) => {
      const mean = sum[i]! / LANDS.length / CHWILE.length
      expect(mean, d).toBeGreaterThan(0.85)
      expect(mean, d).toBeLessThan(1.2)
    })
  })

  it('zegar klienta może się spóźnić o dwie sekundy, a serwer i tak nie uzna go za oszusta', () => {
    // Serwer daje piętnaście procent zapasu, a dla nóg bierze jeszcze krok sprzed trzech sekund
    let legs = 1
    let wheels = 1
    for (const land of LANDS)
      for (const t of CHWILE) {
        const allowed = Math.max(krok(land, t, 'rolki', SKORA, HART), krok(land, t - SPOZNIENIE_MS, 'rolki', SKORA, HART))
        legs = Math.max(legs, krok(land, t - 2000, 'rolki', SKORA, HART) / allowed)
        for (const under of [0, 1, 2] as Podloze[])
          wheels = Math.max(wheels, jazdaPo(land, t - 2000, under, false).predkosc / jazdaPo(land, t, under, false).predkosc)
      }
    expect(legs).toBeLessThan(1.05)
    expect(wheels).toBeLessThan(1.1)
  })

  it('gracz z zegarem spóźnionym o dwie sekundy idzie przez początek zamieci bez odbijania', () => {
    const g = new TestGame()
    const p = g.join('ala')
    p.gear = null
    p.level = HART
    const land = g.world.biome(Math.floor(p.x), Math.floor(p.y))
    const o = ochrona([])
    // Najgorsza chwila całego roku: tu krok spada najszybciej
    let worst = CHWILE[0]!
    const drop = (t: number): number => krok(land, t - 2000, null, o, HART) / krok(land, t, null, o, HART)
    for (const t of CHWILE) if (drop(t) > drop(worst)) worst = t
    g.now = worst
    g.run(0.2)
    expect(krokOf(g.game, p) * 1.15).toBeGreaterThan(krok(land, g.now - 2000, null, SIERSC, HART))
  })

  it('każde zjawisko ma rysunek, zdanie i tłumaczenie', () => {
    for (const id of Object.keys(ZJAWISKA) as ZjawiskoId[]) {
      const {nazwa, ikona, zdanie, szansa, cicho} = zjawisko(id)
      expect(Object.keys(IKONY), id).toContain(ikona)
      for (const text of [nazwa, zdanie, szansa]) if (text && !cicho) expect(Object.keys(EN), text).toContain(text)
    }
  })

  it('zapowiedź zawsze się sprawdza', () => {
    let checked = 0
    for (const land of ['laki', 'tajga', 'pustynia'] as BiomeId[])
      for (let i = 0; i < 120; i++)
        for (const {id, at} of nadchodzi(land, SPRING + i * 7 * 60_000)) {
          checked++
          expect(trwa(land, at)).toContain(id)
        }
    expect(checked).toBeGreaterThan(60)
  })

  it('w gołoledzi auto hamuje dłużej, po odśnieżeniu jest lepiej, a na polu najgorzej', () => {
    const ice = szczyt('gololedz', 'laki')
    expect(silaOf('gololedz', 'laki', ice)).toBeGreaterThan(0.5)
    expect(jazdaPo('laki', ice, 0, false).hamulec).toBeLessThan(0.8)
    const snow = szczyt('zaspy', 'laki')
    const [main, side, clean] = [jazdaPo('laki', snow, 0, false), jazdaPo('laki', snow, 1, false), jazdaPo('laki', snow, 1, true)]
    expect(side.predkosc).toBeLessThan(main.predkosc)
    expect(clean.predkosc).toBeGreaterThan(side.predkosc)
    expect(clean.hamulec).toBeGreaterThan(side.hamulec)
  })

  it('mróz zjada baterię bardziej niż benzynę', () => {
    const t = szczyt('mroz', 'laki')
    const pace: Pace = {road: true, limit: 4, grip: 1, sky: jazdaPo('laki', t, 0, false)}
    const more = (fuel: string): number => {
      const type = AUTO_LIST.find(a => a.fuel === fuel)!
      return burn(type, 1, 3, pace) / burn(type, 1, 3, {...pace, sky: undefined})
    }
    expect(more('prad')).toBeGreaterThan(more('benzyna') * 1.1)
    expect(topAt(AUTO_LIST[0]!, pace)).toBeLessThanOrEqual(topAt(AUTO_LIST[0]!, {...pace, sky: undefined}))
  })

  it('jaskiniowiec w skórze marznie i zwalnia, puchówka pomaga, a futro ma swoje', () => {
    const t = szczyt('zamiec', 'tajga')
    const [skora, puch, futro] = [SKORA, PUCHOWKA, SIERSC].map(o => krok('tajga', t, null, o, HART))
    expect(marznie('tajga', t, SKORA)).toBeGreaterThan(0.5)
    expect(skora).toBeLessThan(puch! * 0.93)
    expect(futro).toBeGreaterThan(skora!)
    // Sweter z pierwszej wersji gry grzeje tak samo jak dzisiejszy
    expect(ochrona([garment('outfit:sweter')!]).warm).toBeCloseTo(ochrona([{cut: 'sweter'}]).warm)
    // Ubranie z innej części gry może powiedzieć samo, jak grzeje
    expect(ochrona([{cut: 'cokolwiek', warm: 0.6, wet: 0.3}])).toEqual({warm: 0.6, wet: 0.3})
  })

  it('nowego gracza w skórze pogoda najwyżej szczypie, a o mrozie słyszy dopiero, gdy naprawdę go spowalnia', () => {
    for (const land of LANDS)
      for (const t of CHWILE)
        for (const gear of [null, 'rolki', 'hulajnoga'] as const) {
          const k = krok(land, t, gear, SKORA, HART - 1)
          if (!(k >= 0.95)) throw new Error(`${land} ${gear}: ${k}`)
        }

    const g = new TestGame()
    const p = g.join('jaskiniowiec')
    p.look = {...DEFAULT_HUMAN, wear: {}}
    const land = g.world.biome(Math.floor(p.x), Math.floor(p.y))
    const cold = CHWILE.find(t => [0, 1, 2, 3, 4, 5].every(i => marznie(land, t + i * 60_000, SKORA) > 0.6))!
    const teeth = (): number => g.events('dymek').filter(e => JSON.stringify(e).includes('Zęby')).length
    g.now = cold
    g.game.sessions.get(p.id)!.since = cold
    p.level = HART - 1
    g.run(150)
    expect(teeth()).toBe(0)
    p.level = HART
    g.game.sessions.get(p.id)!.since = g.now
    g.run(110)
    expect(teeth()).toBe(0)
    g.run(20)
    expect(teeth()).toBe(1)
  })

  it('żaden pojazd nie przegrywa przez pogodę z butami: ani na drodze, ani na trawie, w żadnej krainie i porze', () => {
    const roads = ROADS.map(r => ({road: true, grip: r.grip}))
    for (const land of LANDS)
      for (const t of CHWILE.filter((_, i) => i % 6 === 0))
        for (const level of [1, HART]) {
          const pieszo = krok(land, t, null, SKORA, level)
          for (const gear of Object.keys(GEARS) as GearId[]) {
            const na = (at: {road: boolean; grip: number}): number => {
              const ride = gearPace(gear, at)
              return ride * krok(land, t, gear, SKORA, level, ride)
            }
            for (const at of roads) if (!(na(at) > pieszo)) throw new Error(`${land} ${gear} droga ${at.grip}: ${na(at)} i ${pieszo}`)
            if (GEARS[gear].field > 1 && !(na({road: false, grip: 0}) > pieszo)) throw new Error(`${land} ${gear} trawa`)
          }
        }
  })

  it('śnieg zabiera kołom część przewagi, a zimą wygrywają sanki, skuter śnieżny i quad', () => {
    for (const land of ['laki', 'tajga'] as BiomeId[]) {
      const t = szczyt('zaspy', land)
      const pieszo = krok(land, t, null, SIERSC, HART)
      const na = (gear: GearId, ride: number): number => ride * krok(land, t, gear, SIERSC, HART, ride)
      const zimowe = ['sanki', 'skuter-sniezny', 'quad'] as GearId[]
      for (const gear of Object.keys(GEARS) as GearId[]) {
        if (zimowe.includes(gear) || gear === 'traktorek') continue
        const {speed, field} = GEARS[gear]
        expect(na(gear, speed) / pieszo - 1, gear).toBeLessThan((speed - 1) * 0.8)
        for (const one of zimowe) {
          expect(na(one, GEARS[one].speed), gear).toBeGreaterThan(na(gear, speed))
          expect(na(one, GEARS[one].field), gear).toBeGreaterThan(na(gear, field))
        }
      }
    }
  })

  it('namiot w śnieżycy tanieje, blok trzyma cenę, a domy nad wodą lubią upał', () => {
    const blizzard = szczyt('zamiec', 'laki')
    const [tent, block] = ['namiot', 'blok'].map(id => budynekPogoda(buildingType(id), 'laki', blizzard, false))
    expect(tent).toBeLessThan(0.85)
    expect(block).toBeGreaterThan(0.95)
    const heat = szczyt('upal', 'laki')
    expect(budynekPogoda(buildingType('blok'), 'laki', heat, true)).toBeGreaterThan(
      budynekPogoda(buildingType('blok'), 'laki', heat, false)
    )
    expect(cenaPogoda('lody', 'laki', heat)).toBeGreaterThan(1.1)
    expect(cenaPogoda('mlotek', 'laki', heat)).toBe(1)
  })

  it('panel budynku mówi prawdę: powody pomnożone przez siebie dają to, co płaci serwer', () => {
    const shop = buildingType('supermarket')
    for (const land of LANDS)
      for (const t of CHWILE.filter((_, i) => i % 40 === 0)) {
        const shown = powody(wagiOf(shop, false), land, t).reduce((all, p) => all * p.ile, 1)
        expect(Math.abs(shown - budynekPogoda(shop, land, t, false))).toBeLessThan(0.1)
      }
  })

  it('w deszcz drożeją kalosze, w mróz czapki, a sklep z nimi ma większy ruch', () => {
    const [rain, frost, heat] = [szczyt('ulewa', 'laki'), szczyt('mroz', 'laki'), szczyt('upal', 'laki')]
    expect(cenaPogoda('parasol', 'laki', rain)).toBeGreaterThan(1.1)
    expect(cenaPogoda('hat:goralski', 'laki', frost)).toBeGreaterThan(1.1)
    expect(cenaPogoda('hat:goralski', 'laki', heat)).toBeLessThanOrEqual(1)
    expect(cenaPogoda('lody', 'laki', heat)).toBeGreaterThan(cenaPogoda('lody', 'laki', frost))
    const traffic = (id: string, t: number): number => budynekPogoda(buildingType(id), 'laki', t, false)
    // Supermarket ma parasole, a zegarmistrz nie ma niczego na pogodę
    expect(traffic('supermarket', rain)).toBeGreaterThan(traffic('zegarmistrz', rain) * 1.05)
    expect(traffic('zegarmistrz', heat)).toBe(1)
    expect(traffic('lodziarnia', heat)).toBeGreaterThan(1.3)
    expect(traffic('lodziarnia', frost)).toBeLessThan(0.7)
    for (const t of [rain, frost]) expect(traffic('odziezowy', t)).toBeGreaterThan(1.2)
    expect(traffic('odziezowy', heat)).toBeLessThan(0.9)
    for (const land of LANDS)
      for (const t of CHWILE)
        for (const id of ['parasol', 'lody', 'kawa', 'hat:goralski']) {
          const k = cenaPogoda(id, land, t)
          if (!(k > 0.75 && k < 1.6)) throw new Error(`${land} ${id}: ${k}`)
        }
  })

  it('po burzy i po deszczu leży dokładnie to, co gra obiecała, w każdej krainie', () => {
    const shore = (land: BiomeId, kind: Terrain): BiomeView =>
      ({kind: () => kind, biome: () => land, blocked: () => false, rail: () => 0, tram: () => 0, road: () => 0}) as unknown as BiomeView
    const count = (land: BiomeId, kind: Terrain, epoch: number, ok: (id: FindId) => boolean): number => {
      let n = 0
      for (let x = 0; x < 20; x++)
        for (let y = 0; y < 20; y++) {
          const f = findInCell(shore(land, kind), 7, x, y, epoch)
          if (f && ok(f.find)) n++
        }
      return n
    }
    const WHAT: Record<string, FindId> = {
      'Bursztyn na plaży': 'bursztyn',
      'Perły na plaży': 'perla',
      'Kokosy na plaży': 'kokos',
      'Listy w butelkach na plaży': 'butelka'
    }
    let [storms, rains, none] = [0, 0, 0]
    for (const land of LANDS)
      for (const t of CHWILE) {
        const next = findEpoch(t) + 1
        if (silaOf('burza', land, t) >= WIDAC && storms < 120) {
          storms++
          const {szansa, zdanie} = opisOf('burza', land, t)
          expect(
            count(land, Terrain.BEACH, next, id => id === WHAT[szansa!]),
            `${land} ${szansa}`
          ).toBeGreaterThan(200)
          expect(Object.keys(EN)).toContain(zdanie)
        }
        if (silaOf('pogrzyby', land, t) < WIDAC || rains > 200) continue
        rains++
        const mushrooms = (epoch: number): number => count(land, Terrain.FOREST, epoch, id => findOf(id).group === 'grzyby')
        if (opisOf('pogrzyby', land, t).zdanie.includes('grzyby'))
          expect(Math.max(mushrooms(next), mushrooms(next - 1)), land).toBeGreaterThan(60)
        else none++
      }
    expect(storms).toBeGreaterThan(10)
    expect(none).toBeGreaterThan(0)
    expect(none).toBeLessThan(rains)
    // Kalendarz też nie wymienia rzeczy z innej krainy
    expect(growsNow('pustynia', SPRING)).not.toContain('borowik')
    expect(growsNow('pustynia', SPRING)).toContain('daktyl')
  })

  it('obietnica zarobku znaczy, że coś naprawdę płaci więcej', () => {
    for (const land of LANDS)
      for (const t of CHWILE)
        for (const id of trwa(land, t)) {
          const {szansa, zysk = []} = opisOf(id, land, t)
          if (szansa) for (const d of zysk) if (!(skutek(d, land, t) > 1)) throw new Error(`${land} ${szansa}: ${skutek(d, land, t)}`)
        }
    // Kto widzi, że gmina płaci za odśnieżanie, ten naprawdę ma co odgarniać
    for (const t of CHWILE) if (silaOf('zaspy', 'laki', t) >= WIDAC) expect(zasypane('laki', t)).toBe(true)
  })

  it('burza gasi miejscowość czasem, najwyżej na minutę i nigdy bez burzy', () => {
    let outages = 0
    let storms = 0
    let run = 0
    let longest = 0
    let stormy = false
    for (let t = SPRING; t < SPRING + YEAR * 20; t += 5000) {
      const storm = silaOf('burza', 'laki', t) > 0.5
      if (storm && !stormy) storms++
      stormy = storm
      if (!bezPradu(7, 'laki', t)) {
        run = 0
        continue
      }
      expect(storm).toBe(true)
      if (!run) outages++
      longest = Math.max(longest, (run += 5))
    }
    expect(outages).toBeGreaterThan(storms * 0.25)
    expect(outages).toBeLessThan(storms)
    expect(longest).toBeLessThanOrEqual(65)
  })
})

describe('pogoda w grze', () => {
  it('czynsz idzie za pogodą, a po powrocie liczy się zwykły', () => {
    const g = new TestGame()
    const p = g.join('ala')
    const home = g.world.towns.get(g.world.spawnTown!)!
    const b = raise(g, p, 'namiot', home)
    b.people = buildingType('namiot').housing ?? 1
    const land = g.world.biome(b.x, b.y)
    g.now = szczyt('zamiec', land)
    g.run(0.2)
    const usual = usualIncome(g.game, b)
    expect(usual).toBeGreaterThan(0)
    expect(incomeOf(g.game, b)).toBeLessThan(usual)
  })

  it('pikap odśnieża drogę, gmina płaci za pole tylko raz, a po kilku minutach zasypuje znowu', () => {
    const g = new TestGame()
    const p = g.join('ala')
    const home = g.world.towns.get(g.world.spawnTown!)!
    const land = g.world.biome(home.x, home.y)
    g.now = szczyt('zaspy', land)
    g.run(0.2)
    let spot: {x: number; y: number} | null = null
    for (let r = 0; r < 30 && !spot; r++)
      for (let dx = -r; dx <= r && !spot; dx++)
        for (let dy = -r; dy <= r && !spot; dy++)
          if (g.world.road(home.x + dx, home.y + dy) && g.world.biome(home.x + dx, home.y + dy) === land)
            spot = {x: home.x + dx, y: home.y + dy}
    const pickup = AUTO_LIST.find(a => maPlug(a.body))!
    const small = AUTO_LIST.find(a => !maPlug(a.body))!
    const at = (type: string): Parameters<typeof plow>[2] => ({type, x: spot!.x + 0.5, y: spot!.y + 0.5}) as Parameters<typeof plow>[2]
    plow(g.game, p, at(small.id))
    expect(g.world.plowed.size).toBe(0)
    const money = p.money
    for (let i = 0; i < 5; i++) plow(g.game, p, at(pickup.id))
    expect(g.world.plowed.has(tileKey(spot!.x, spot!.y))).toBe(true)
    g.run(10)
    expect(p.money - money).toBeLessThan(5)
    expect(g.events('odsniezone').length).toBe(1)
    g.now += 5 * 60_000
    g.run(32)
    expect(g.world.plowed.size).toBe(0)
    expect(autoType(pickup.id).body).toMatch(/ciezarowka|pickup/)
  })

  it('megafon mówi o pogodzie rzadko', () => {
    const g = new TestGame()
    const p = g.join('ala')
    const from = g.now
    g.run(DAY_MS / 1000)
    const said = g.sent.filter(s => s.event[0] === 'megafon' && s.to === `gracz:${p.id}`).length
    expect(said).toBeLessThanOrEqual(Math.ceil((g.now - from) / (6 * 60_000)) + 1)
  })

  it('zegar i kalendarz mówią tylko o tym, co naprawdę czuć', () => {
    for (const land of LANDS)
      for (const t of CHWILE.filter((_, i) => i % 25 === 0))
        for (const id of trwa(land, t)) {
          expect(silaOf(id, land, t)).toBeGreaterThanOrEqual(WIDAC)
          expect(zjawisko(id).cicho).toBeUndefined()
        }
    expect(auraAt('lodowiec' in BIOMES ? ('lodowiec' as BiomeId) : LANDS[0]!, SPRING).temp).toBeLessThan(10)
  })
})
