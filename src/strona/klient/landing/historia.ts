import {gladko, mix} from './klocki.ts'
import {miejsceW} from './opowiesc.ts'
import {mieszaj, type Nastroj, NOC, ZLOTA} from './plan.ts'
import type {Budowa, Klatka} from './rezyser.ts'
import {type Swiat, swiat} from './swiat.ts'
import {BEZ_PRADU, type Klucz, kamera, okoZ, PIASKOWA, pora, SNIEZYCA} from './ujecia.ts'

const aura = ({pogoda}: Swiat): Klatka['aura'] => ({
  snieg: pogoda.snieg,
  wiatr: pogoda.snieg > pogoda.piasek ? [0.9, 0.5, mix(0.3, 0.8, pogoda.snieg)] : [0.9, 0.5, mix(0.3, 1, pogoda.piasek)],
  brak: pogoda.prad > 0.5
})

/** Od skóry mamuta do metropolii: jeden świat i jedna kamera na całe przewijanie */
export const opowiesc: Budowa = function* (pion) {
  const w = yield* swiat(pion)
  return {
    scene: w.scene,
    rozbieg: 0.4,
    dalej: w.dalej,
    doKad: () => w.doKad(),
    zdazyla: p => w.doKad() >= miejsceW(p),
    klatka(s) {
      const u = miejsceW(s.p)
      const lampy = w.ustaw(s, u)
      let k = kamera(pion, u)
      // Mały statek ogląda się z bliska, a przy nocnym mieście i tak widać całą zatokę
      const wPorcie = gladko(5.7, 6.2, u) * (1 - gladko(6.7, 7.2, u))
      if (wPorcie) {
        const blisko = mix(1, min1((w.statek.dlugosc + (pion ? 3.2 : 2.6)) / 16.6), wPorcie)
        const [az, wzwyz, dal, x, y, z, kat] = k
        const cel: Klucz = [az, wzwyz, dal * blisko, mix(1.4, x, blisko), mix(0.35, y, blisko), mix(19.8, z, blisko), kat]
        k = k.map((v, i) => mix(v, cel[i]!, wPorcie)) as unknown as Klucz
      }
      const [, , dal, x, y, z, kat] = k
      const {pogoda} = w
      let nastroj: Nastroj = pora(u)
      if (pogoda.snieg) nastroj = mieszaj(nastroj, SNIEZYCA, pogoda.snieg)
      if (pogoda.piasek) nastroj = mieszaj(nastroj, PIASKOWA, pogoda.piasek)
      if (pogoda.prad) nastroj = mieszaj(nastroj, BEZ_PRADU, pogoda.prad)
      const gesto = Math.max(pogoda.snieg * 0.55, pogoda.piasek * 0.85)
      return {
        ujecie: {
          oko: okoZ(k, s.mx, s.my, Math.sin(s.t * 0.13) * 1.1),
          cel: [x, y, z],
          kat,
          ostrosc: dal,
          rozmycie: u < 3.6 ? 0.7 : 0.35,
          przed: dal * 0.55,
          za: dal * 1.4 + 4,
          mgla: [mix(dal + 30, dal * 0.7, gesto), mix(dal + 130, dal + 26, gesto)],
          cien: [x, 0, z - dal * 0.12, Math.max(6, Math.min(36, dal * 0.86))]
        },
        nastroj,
        lampy,
        aura: aura(w)
      }
    }
  }
}
const min1 = (v: number): number => Math.min(1, v)

const PRZED_SWITEM: Nastroj = {
  ...mieszaj(NOC, ZLOTA, 0.4),
  azymut: 118,
  wysokosc: 16,
  slonce: '#ffb58e',
  moc: 2.6,
  niebo: '#a9b4ee',
  ziemia: '#9a86a8',
  tlo: 1.75,
  gora: '#3a5fc8',
  dol: '#ffc7a0',
  noc: 0.72,
  ekspozycja: 1.14
}

/** Ten sam przejazd, co na początku, tylko dookoła stoi miasto, a szlaban jest w górze */
export const final: Budowa = function* (pion) {
  const w = yield* swiat(pion)
  while (!w.dalej.next().done) yield
  const klucz: Klucz = pion ? [6, 7, 7.6, 0.95, 1.05, 0.6, 44] : [6, 5, 7, 0.5, 1.12, 0.6, 34]
  return {
    scene: w.scene,
    rozbieg: 0.5,
    klatka(s) {
      const lampy = w.ustaw(s, 8)
      const [az, wzwyz, dal, x, y, z, kat] = klucz
      const k: Klucz = [az, wzwyz, dal * (1.16 - gladko(0.1, 0.8, s.p) * 0.16), x, y, z, kat]
      return {
        ujecie: {
          oko: okoZ(k, s.mx, s.my, 0),
          cel: [x, y, z],
          kat,
          ostrosc: k[2],
          przed: 2.4,
          za: 18,
          rozmycie: 0.55,
          mgla: [24, 90],
          cien: [0, 0, 0, 12]
        },
        nastroj: PRZED_SWITEM,
        lampy
      }
    }
  }
}
