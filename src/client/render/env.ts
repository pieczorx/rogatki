import {Color, DataTexture, type Texture, Vector3, Vector4} from 'three'

const empty = new DataTexture(new Uint8Array([0, 0, 0, 255]), 1, 1)
empty.needsUpdate = true

/**
 * Pogoda, pora roku i światło jako zmienne wspólne dla wszystkich shaderów świata.
 * Ustawia je `Stage` raz na klatkę, a materiały tylko czytają.
 */
export const env = {
  /** 0 = dzień, 1 = noc */
  night: {value: 0},
  /** Jak późno w nocy: 0 wieczorem, 1 nad ranem. Gasi okna. */
  late: {value: 0},
  /** 1 = burza wyłączyła prąd pod kamerą: gaśnie wszystko z materiału `SIEC` i latarnie bez `own` */
  brak: {value: 0},
  /** Sekundy, zawija się po tysiącu */
  time: {value: 0},
  /** x, z = kierunek wiatru, y = siła 0-1 */
  wind: {value: new Vector3(0.8, 0.3, 0.6)},
  bloom: {value: 0},
  autumn: {value: 0},
  bare: {value: 0},
  snow: {value: 0},
  ice: {value: 0},
  /** Mokro po deszczu, 0-1 */
  wet: {value: 0},
  skyTop: {value: new Color('#5aa9e6')},
  skyLow: {value: new Color('#cfe8f5')},
  /** Skąd świeci słońce albo księżyc, znormalizowane */
  sun: {value: new Vector3(0.5, 0.7, 0.5)},
  sunColor: {value: new Color('#fff')},
  /** Plamy światła latarń widziane z góry; prostokąt: x0, z0, bok, moc */
  glowMap: {value: empty as Texture},
  glowRect: {value: new Vector4(0, 0, 1, 0)}
}
