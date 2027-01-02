import {SEKRET_IDS} from '../sekrety/index.ts'

/**
 * Ukryte cele: gracz widzi tylko, ile ich jest. Nazwę i żart dostaje dopiero, gdy któryś zaliczy.
 * Kiedy to następuje, mówi `server/cele/ukryte.ts`.
 */

export interface Ukryty {
  nazwa: string
  zart: string
}

const ZARTY = {
  'zestaw-z-dna': {nazwa: 'Zestaw z dna', zart: 'But, rower i opona w jedną dobę. Brakuje tylko właściciela.'},
  'tysiac-drezyna': {nazwa: 'Rekin szos żelaznych', zart: 'Tysiąc pól drezyną. Ramiona proszą o urlop.'},
  'nikt-nie-wysiada': {nazwa: 'Przystanek bez powodu', zart: 'Przez całą dobę nikt tu nie wysiadł. Ławka się cieszy, bo ma spokój.'},
  'honorowy-pasazer': {nazwa: 'Honorowy czekający', zart: 'Pięć minut na peronie bez ruchu. Gołębie przyjęły cię do stada.'},
  'zdjecie-niczego': {nazwa: 'Zdjęcie o północy', zart: 'Na zdjęciu jest ciemność. Bardzo udana ciemność.'},
  'puste-kieszenie': {nazwa: 'Kieszeń z dziurą', zart: 'Na koncie zero. Równe, okrągłe, własne zero.'},
  'machanie-w-burzy': {nazwa: 'Dyrygent burzy', zart: 'Machasz, a błyska. Przypadek? Chmury mówią, że tak.'},
  trojaczki: {nazwa: 'Trojaczki', zart: 'Trzy pojazdy o tym samym imieniu. Megafon woła raz, przyjeżdżają wszystkie.'},
  trzynastka: {nazwa: 'Linia 13', zart: 'Jeździ, i to punktualnie. Czarny kot kupił miesięczny.'},
  'dluga-nazwa': {nazwa: 'Nie mieści się na tablicy', zart: 'Nazwa przystanku jest tak długa, że pociąg rusza, zanim ktoś ją doczyta.'},
  'przerebel-o-polnocy': {nazwa: 'Nocna zmiana pod lodem', zart: 'Ryba złowiona zimą w środku nocy. Oboje byliście zaskoczeni.'},
  'machanie-ze-szczytu': {nazwa: 'Pozdrowienia z góry', zart: 'Pomachane ze szczytu. Odmachała jedna owca i echo.'},
  'ekspres-powietrze': {nazwa: 'Ekspres Powietrze', zart: 'Ponad sto pustych miejsc i gwizdek na odjazd. Powietrze dojechało na czas.'},
  'pieszo-szybciej': {nazwa: 'Pieszo byłoby szybciej', zart: 'Dwa przystanki, z których widać się nawzajem. Kierowca macha sam do siebie.'},
  muzeum: {nazwa: 'Muzeum pod plandeką', zart: 'Dziesięć pojazdów w garażu. Zwiedzanie codziennie, oprócz wtedy, gdy nie.'},
  foka: {nazwa: 'Foka honorowa', zart: 'Dwa tysiące pól wpław. Foki proszą o autograf.'},
  'szafa-gaci': {nazwa: 'Szafa pełna gaci', zart: 'Sześć par. Na każdy dzień i jedna na święta.'},
  muchomory: {nazwa: 'Bukiet muchomorów', zart: 'Dziesięć muchomorów w kieszeni. Kieszeń patrzy na ciebie z wyrzutem.'},
  pomidorowa: {nazwa: 'Zupa pomidorowa', zart: 'Dwadzieścia celnych rzutów w ciebie. Jeszcze makaron i jest obiad.'},
  'imie-wlasne': {nazwa: 'Pociąg imienia samego siebie', zart: 'Skromność wysiadła na poprzednim przystanku.'},
  'dlugi-sklad': {nazwa: 'Koniec w innej gminie', zart: 'Dwanaście wagonów. Przód już jest na miejscu, tył jeszcze je śniadanie.'},
  'kapitan-nocny': {nazwa: 'Kapitan bez snu', zart: 'Pięć minut na wodzie w środku nocy. Księżyc robi za latarnię i bierze mniej.'},
  'okno-pasazera': {
    nazwa: 'Właściciel przy oknie',
    zart: 'Kwadrans własnym pociągiem jako pasażer. Bilet sprawdzono dwa razy, dla zasady.'
  },
  'sam-sobie-sasiad': {nazwa: 'Sam sobie sąsiad', zart: 'Dom tak daleko od wszystkich, że cukier pożycza się od siebie.'},
  'zbieracz-zgub': {nazwa: 'Czyja to rękawiczka', zart: 'Trzydzieści zgub. Właściciele dalej szukają, tylko w innych miejscach.'},
  'trzy-po-trzy': {nazwa: 'Trzy po trzy', zart: 'Poziom, przystanki i pojazdy pokazują tę samą liczbę. Numerolog prosi o krzesło.'}
} as const satisfies Record<string, Ukryty>

/** Po tylu odkrytych easter eggach; zostają tylko progi, do których w ogóle da się dojść */
const ZA_SEKRETY = [
  {ile: 5, nazwa: 'Nos do sekretów', zart: 'Pięć sekretów. Detektyw z naprzeciwka zasłonił okno.'},
  {ile: 10, nazwa: 'Dziesiąta szuflada', zart: 'Dziesięć sekretów. Lupa zaczyna się przegrzewać.'},
  {ile: 25, nazwa: 'Kto pyta, ten wie', zart: 'Dwadzieścia pięć sekretów. Tajemnice umawiają się z tobą na wizytę.'},
  {ile: 50, nazwa: 'Archiwum dziwnych spraw', zart: 'Pięćdziesiąt sekretów. Trzeba będzie dokupić regał.'},
  {ile: 100, nazwa: 'Nic się nie ukryje', zart: 'Sto sekretów. Ostatni sam zadzwonił, żeby mieć to za sobą.'}
] as const
export const PROGI_SEKRETOW: readonly number[] = ZA_SEKRETY.map(s => s.ile).filter(n => n <= SEKRET_IDS.length)
export const idZaSekrety = (n: number): string => `sekrety-${n}`

export type UkrytyId = keyof typeof ZARTY
export const UKRYTE: Readonly<Record<string, Ukryty>> = {
  ...ZARTY,
  ...Object.fromEntries(
    ZA_SEKRETY.filter(s => PROGI_SEKRETOW.includes(s.ile)).map(({ile, nazwa, zart}) => [idZaSekrety(ile), {nazwa, zart}])
  )
}
export const UKRYTE_IDS = Object.keys(UKRYTE)
/** Do słownika: także te progi, które dopiero się pojawią */
export const TEKSTY_UKRYTYCH: readonly string[] = [...Object.values(ZARTY), ...ZA_SEKRETY].flatMap(u => [u.nazwa, u.zart])
