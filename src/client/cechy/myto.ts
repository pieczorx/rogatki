import {type BufferGeometry, Group, Mesh} from 'three'
import {tr} from '../../shared/i18n/tlumacz.ts'
import {KASA, kierunekPlacu, naPlacu, type PasMyta, pasPlacu, type PlacMyta, srodekPlacu, SZLABAN, toMyto} from '../../shared/myto.ts'
import {kat} from '../../shared/pasy.ts'
import type {Effect} from '../../shared/protocol.ts'
import {placNa, type Wezel} from '../../shared/wezly.ts'
import {audio} from '../audio/audio.ts'
import {ileDlaMnie, myto as stan, wypatruj, zapamietajPrzejazd} from '../myto.ts'
import {type Shape, WORLD} from '../render/kit.ts'
import {obrotModelu} from '../render/myta.ts'
import {RAMIE, ramieMyta, rekaMyta, SWIATLA, swiatloMyta, zawias} from '../render/models/myto.ts'
import {V} from '../render/traffic.ts'
import {act, openPanel, type Prompt, serverNow, ui, wheel} from '../state.ts'
import {type Szlaban, szlabany} from '../szlabany.ts'
import {zl} from '../ui/slowa.ts'
import {world} from '../world.ts'
import type {NowaCecha} from './cecha.ts'

/** Dalej niż tyle pól od gracza ramiona stoją w miejscu, bo i tak nikt ich nie widzi */
const WIDAC = 60
/** Tyle pól od skraju placu właściciel sięga jeszcze do kasy, żeby nie musiał wchodzić między auta */
const OBOK = 2
/** Tyle sekund kierowca z tła szuka drobnych */
const DROBNE = 0.65
/** Ile pól przed kasą ramię idzie w górę temu, kto może jechać */
const Z_DALEKA = 5
/** Ten, kto nie hamuje, jest już zgodzony: widać to po tym, że nie zdążyłby się zatrzymać */
const HAMUJE = 8.5

const geometrie = new Map<Shape, BufferGeometry>()
function bryla(s: Shape, cien = true): Mesh {
  let g = geometrie.get(s)
  if (!g) geometrie.set(s, (g = s.build()))
  const mesh = new Mesh(g, WORLD)
  mesh.castShadow = mesh.receiveShadow = cien
  return mesh
}

interface Tor extends Szlaban {
  pas: PasMyta
  od: number
  ramie: Group
  zielone: Mesh
  czerwone: Mesh
  reka: Mesh
  /** Od ilu sekund stoi przed nim auto z tła */
  drobne: number
  chce: boolean
  macha: number
}
interface Stoi {
  key: string
  w: Wezel
  pl: PlacMyta
  root: Group
  tory: Tor[]
}

const MACHA = [
  tr('Jedź, jedź. Szef nie patrzy.'),
  tr('Bez drobnych? Zdarza się każdemu.'),
  tr('Dziś na koszt firmy!'),
  tr('Szerokiej drogi! Jakoś to zaksięguję.')
]

const tuStoi = (x: number, y: number): Wezel | undefined => world.spis.na(Math.floor(x), Math.floor(y)).find(toMyto)

/** Ramiona szlabanów, światła nad pasami i zgoda na opłatę. Same bramki rysuje warstwa ulic. */
export const myto: NowaCecha = ({scene, view, self}) => {
  const stoja = new Map<number, Stoi>()
  const pasZa = new Map<number, Tor>()
  let sprawdz = 0

  const usun = (id: number, s: Stoi): void => {
    scene.remove(s.root)
    for (const t of s.tory) {
      szlabany.delete(t.od)
      pasZa.delete(t.od)
    }
    stoja.delete(id)
  }

  const postaw = (w: Wezel, key: string): void => {
    const pl = placNa(w)
    const {x, y} = srodekPlacu(pl, w)
    const odcinki = world.mapa.na(Math.floor(x), Math.floor(y)).flatMap(p => p.odcinki.filter(o => o.bramka))
    const root = new Group()
    root.position.set(x, 0, y)
    root.rotation.y = obrotModelu(w)
    const tory: Tor[] = []
    for (const pas of pl.pasy) {
      const od = odcinki.find(o => o.nr === pas.nr)?.od
      if (od === undefined) continue
      const ramie = new Group()
      ramie.position.set(SZLABAN * pas.way, RAMIE.y, zawias(pl, pas.o, pas.way))
      ramie.rotation.set(0, (-pas.way * Math.PI) / 2, 0, 'YZX')
      ramie.add(bryla(ramieMyta()))
      const [zielone, czerwone] = [true, false].map(ok => {
        const m = bryla(swiatloMyta(ok), false)
        m.position.set(-pas.way * SWIATLA.x, SWIATLA.y, pas.o)
        m.rotation.y = pas.way > 0 ? 0 : Math.PI
        return m
      }) as [Mesh, Mesh]
      const reka = bryla(rekaMyta())
      reka.position.set(pas.way * 0.145, 0.3, pas.o - pas.way * (pl.rozstaw / 2 - 0.075))
      reka.visible = false
      root.add(ramie, zielone, czerwone, reka)
      const t: Tor = {pas, od, ramie, zielone, czerwone, reka, otwarty: 0, wpuszczony: null, drobne: 0, chce: false, macha: 0}
      tory.push(t)
      szlabany.set(od, t)
      pasZa.set(od, t)
    }
    scene.add(root)
    stoja.set(w.id, {key, w, pl, root, tory})
  }

  const przejrzyj = (fx: number, fy: number): void => {
    for (const w of world.spis.all.values()) {
      if (!toMyto(w)) continue
      const {x, y} = srodekPlacu(placNa(w), w)
      const blisko = Math.hypot(x - fx, y - fy) < WIDAC
      // Przebudowana droga ma nowe odcinki, a z nimi nowe styki
      const key = `${w.x} ${w.y} ${w.turn} ${w.przekroj}`
      const old = stoja.get(w.id)
      if (old && (!blisko || old.key !== key)) usun(w.id, old)
      if (blisko && !stoja.has(w.id)) postaw(w, key)
      else if (old) old.w = w
    }
    for (const [id, s] of stoja) if (!world.spis.all.has(id)) usun(id, s)
  }

  /** Auta z tła: stają na chwilę, dostają swój przejazd i jadą, a karetka nie staje wcale */
  const zTla = (dt: number): void => {
    for (const t of pasZa.values()) t.chce = false
    const pierwsze = new Map<Tor, object>()
    /** Pasy, których wpuszczone auto naprawdę jeszcze tędy jedzie */
    const jada = new Set<Tor>()
    for (const c of view.traffic.cars) {
      const za = pasZa.get(c.odc.od)
      if (za) {
        if (za.wpuszczony === c) jada.add(za)
        // Póki tył nie minie ramienia, nie wolno go opuścić na dach
        if (c.s < 0.62) za.chce = true
        else if (za.wpuszczony === c) za.wpuszczony = null
        continue
      }
      const przed = pasZa.get(c.odc.do)
      if (!przed) continue
      const daleko = c.odc.linia.long - c.s
      if (c.variant === V.siren && daleko < Z_DALEKA) przed.chce = true
      if (przed.wpuszczony === c) {
        przed.chce = true
        jada.add(przed)
      } else if (!przed.wpuszczony && daleko < 1.05 && c.v < 0.4) pierwsze.set(przed, c)
    }
    for (const t of pasZa.values()) {
      // Ruch uliczny zabrał je w połowie drogi, a następne czekałoby na nie bez końca
      if (!jada.has(t)) t.wpuszczony = null
      const kto = pierwsze.get(t)
      t.drobne = kto ? t.drobne + dt : 0
      if (!kto || t.drobne < DROBNE) continue
      t.wpuszczony = kto
      t.chce = true
      t.drobne = 0
    }
  }

  /** Auta graczy i autobusy na tym placu: komu podnieść i przed kim trzymać na dole */
  const gracze = (s: Stoi, teraz: number): Set<Tor> => {
    const trzyma = new Set<Tor>()
    const kierunek = kat(kierunekPlacu(s.w))
    const jedzie = (x: number, y: number, angle: number, v: number, wolno: boolean | null): void => {
      const {s: at, o} = naPlacu(s.pl, s.w, x, y)
      if (Math.abs(at) > s.pl.long / 2 + Z_DALEKA || Math.abs(o) > s.pl.wide / 2) return
      const przod = Math.cos(angle - kierunek) * (v < 0 ? -1 : 1) >= 0 ? 1 : -1
      const t = s.tory.find(one => one.pas === pasPlacu(s.pl, at, o).pas)
      if (!t) return
      const daleko = KASA - at * przod
      if (daleko <= 0) {
        if (daleko > -1.05) t.chce = true
        return
      }
      if (daleko > Z_DALEKA) return
      const przejedzie = wolno ?? v * v > 2 * HAMUJE * Math.max(0, daleko - 0.1)
      if (przejedzie) t.chce = true
      else trzyma.add(t)
    }
    const moje = wheel.auto?.driver ? wheel.auto.id : null
    for (const a of world.autos.values()) {
      if (Math.hypot(a.x - s.root.position.x, a.y - s.root.position.z) > 16) continue
      const kto = a.info.driver?.kind
      if (!kto) continue
      // Policja, kurier i taksówka jadą na koszt firmy
      jedzie(a.x, a.y, a.angle, a.v, kto !== 'gracz' ? true : a.info.id === moje ? ileDlaMnie(s.w, teraz).jak !== 'pyta' : null)
    }
    for (const b of view.traffic.zawady) if (b.autobus) jedzie(b.x, b.y, b.angle, b.v, true)
    return trzyma
  }

  const ruszaj = (s: Stoi, dt: number, teraz: number): void => {
    const trzyma = gracze(s, teraz)
    const stoje = stan.przed?.id === s.w.id && stan.przed.jak === 'pyta' ? stan.przed.way : 0
    for (const t of s.tory) {
      const byl = t.otwarty
      t.otwarty = Math.max(0, Math.min(1, t.otwarty + (t.chce ? dt * 3.2 : -dt * 1.7)))
      if (byl !== t.otwarty) {
        const k = t.otwarty * t.otwarty * (3 - 2 * t.otwarty)
        t.ramie.rotation.z = RAMIE.gora * k
      }
      const stop = !t.chce && (trzyma.has(t) || stoje === t.pas.way)
      t.zielone.visible = !stop
      t.czerwone.visible = stop
      if (!t.macha) continue
      t.macha = Math.max(0, t.macha - dt)
      t.reka.visible = t.macha > 0
      t.reka.rotation.z = Math.sin(t.macha * 11) * 0.55 * t.pas.way
    }
  }

  const przejazd = (e: Extract<Effect, {t: 'myto'}>): void => {
    const s = stoja.get(e.id)
    const moj = e.player === ui.me?.id
    if (moj) zapamietajPrzejazd(e.id, e.jak, serverNow())
    const h = world.ground(e.x, e.y)
    // Kto jedzie, ten zaraz minie to miejsce, więc jego napisy wyskakują kawałek przed maską
    const a = moj && wheel.auto?.driver ? world.autos.get(wheel.auto.id) : undefined
    const przed = a ? Math.min(5, Math.max(0, a.v)) : 0
    const [x, y] = a ? [e.x + Math.cos(a.angle) * przed, e.y + Math.sin(a.angle) * przed] : [e.x, e.y]
    const mow = (co: string): void => view.floats.say(x, h + 0.95, y, co, 2.6)
    if (e.jak === 'zaplacone') {
      const pan = world.spis.all.get(e.id)?.owner === ui.me?.id
      if (moj || pan) {
        view.floats.add(x, h + 0.8, y, `${pan ? '+' : '-'}${zl(e.zl)}`, pan ? 'zarobek' : 'strata', {life: 2.2, rise: 1})
        audio.at('kasa', e.x, e.y, {volume: 0.8})
      }
    } else if (e.jak === 'reka') {
      if (s) {
        const {s: at, o} = naPlacu(s.pl, s.w, e.x, e.y)
        const {pas} = pasPlacu(s.pl, at, o)
        for (const t of s.tory) if (t.pas === pas) t.macha = 3
      }
      mow(MACHA[e.id % MACHA.length]!)
    } else if (moj && e.jak === 'znajomy') mow(tr('Znajomi szefa? Zapraszam!'))
    else if (moj && e.jak === 'dosc') mow(tr('Na dziś już dość. Dalej gratis.'))
    else if (moj && e.jak === 'bilet') mow(tr('Bilet jeszcze ważny'))
  }

  return {
    offers(): Prompt[] {
      const p = stan.przed
      if (p?.jak === 'pyta')
        return [
          {
            id: `myto-zgoda:${p.id}`,
            icon: 'bramki',
            text: tr('Zapłać {cena:zl} i jedź', {cena: p.zl}),
            run: () => void act({t: 'myto-zgoda', id: p.id, zl: p.zl})
          }
        ]
      if (ui.me?.auto != null) return []
      const w = [...stoja.values()].find(({w: one, pl}) => {
        const {s, o} = naPlacu(pl, one, self.x, self.y)
        return one.owner === ui.me?.id && Math.abs(s) < pl.long / 2 && Math.abs(o) < pl.wide / 2 + OBOK
      })?.w
      if (!w) return []
      return [{id: `myto:${w.id}`, icon: 'bramki', text: tr('Twoje bramki'), run: () => openPanel({kind: 'myto', id: w.id})}]
    },
    select(at) {
      const w = tuStoi(at.x, at.y)
      if (!w || (ui.me?.auto != null && w.owner !== ui.me.id)) return false
      openPanel({kind: 'myto', id: w.id})
      return true
    },
    effect(e) {
      if (e.t === 'myto') przejazd(e)
    },
    update(f) {
      const a = wheel.auto?.driver ? world.autos.get(wheel.auto.id) : undefined
      wypatruj(a ?? null, f.now)
      if (f.now >= sprawdz) {
        sprawdz = f.now + 500
        przejrzyj(f.x, f.y)
      }
      if (!stoja.size) return
      zTla(f.dt)
      const teraz = serverNow()
      for (const s of stoja.values()) ruszaj(s, f.dt, teraz)
    }
  }
}
