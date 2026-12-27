import type {PageId, StampId} from '../../../shared/album.ts'

/** Co widać w pustym miejscu albumu: model pojazdu, budynku albo piktogram */
export const SYLWETKI: Partial<Record<StampId, {pojazd?: string; budynek?: string; znak?: string}>> = {
  drezyna: {pojazd: 'drezyna'},
  parowoz: {pojazd: 'ol49'},
  szynobus: {pojazd: 'sa138'},
  elektryk: {pojazd: 'eu07'},
  towarowy: {pojazd: 'towarowy-eaos'},
  tramwaj: {pojazd: 'warszawa-13n'},
  wbiegu: {znak: 'gaz'},
  dlugi: {znak: 'pociag'},

  bocian: {znak: 'bocian'},
  sarna: {znak: 'sarna'},
  zajac: {znak: 'zajac'},
  lis: {znak: 'lis'},
  dzik: {znak: 'dzik'},
  kaczka: {znak: 'kaczka'},
  krowa: {znak: 'krowa'},
  jez: {znak: 'jez'},

  kamienica: {budynek: 'kamienica'},
  blok: {budynek: 'blok'},
  wiezowiec: {budynek: 'wiezowiec'},
  park: {budynek: 'park'},
  targ: {budynek: 'targ'},
  pomnik: {budynek: 'pomnik'},
  stadion: {budynek: 'stadion'},
  kurort: {budynek: 'hotel'},

  wschod: {znak: 'slonce'},
  zachod: {znak: 'zachod'},
  ksiezyc: {znak: 'ksiezyc'},
  mgla: {znak: 'mgla'},
  burza: {znak: 'burza'},
  sniezyca: {znak: 'snieg'},
  zamiec: {znak: 'zamiec'},

  szczyt: {znak: 'gora'},
  morze: {znak: 'woda'},
  most: {znak: 'most'},
  tunel: {znak: 'tunel'},
  rogatka: {znak: 'przejazd'},
  dworzec: {znak: 'stacja'},
  lodowisko: {znak: 'klima'},
  rzepak: {znak: 'pole'},
  zlotylas: {znak: 'las'},

  utknal: {znak: 'auto'},
  festyn: {znak: 'festyn'},
  widmo: {znak: 'widmo'},
  zlot: {znak: 'zlot'},
  golebie: {znak: 'golebie'},
  kometa: {znak: 'kometa'},
  stulecia: {znak: 'stulecia'}
}

export const STRONY: Record<PageId, string> = {
  pociagi: 'pociagi',
  zwierzeta: 'krowa',
  miasto: 'miasto',
  niebo: 'slonce',
  miejsca: 'mapa',
  wydarzenia: 'megafon'
}
