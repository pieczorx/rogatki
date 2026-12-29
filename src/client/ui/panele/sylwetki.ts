import type {PageId, StampId} from '../../../shared/album.ts'

/** Co widać w pustym miejscu albumu: model pojazdu, budynku albo piktogram */
export const SYLWETKI: Partial<Record<StampId, {pojazd?: string; budynek?: string; znak?: string}>> = {
  'misja-poslaniec': {znak: 'wyslij'},
  'misja-zwierzaki': {znak: 'krowa'},
  'misja-tropiciel': {znak: 'lupa'},
  'misja-kolej': {znak: 'przejazd'},
  'misja-kuchnia': {znak: 'ryba'},
  'misja-wyczyny': {znak: 'meta'},
  'misja-towarzyskie': {znak: 'tanczy'},
  'misja-przyroda': {znak: 'ksiezyc'},
  'misja-kierowca': {znak: 'auto'},
  'misja-rece': {znak: 'narzedzia'},
  'misja-historie': {znak: 'album'},

  'gora-krzyz': {znak: 'gora'},
  'gora-schronisko': {znak: 'gora'},
  'gora-wysoka': {znak: 'gora'},
  'gora-noc': {znak: 'ksiezyc'},
  'gora-wschod': {znak: 'slonce'},
  'gora-zima': {znak: 'snieg'},
  'gora-korona': {znak: 'gora'},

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
  wydarzenia: 'megafon',
  misje: 'misja',
  gory: 'gora'
}
