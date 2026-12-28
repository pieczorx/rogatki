import type {OzdobaType} from '../ozdoby.ts'

const group = 'latarnie'

/** Światło na słupie, z różnych epok i krajów */
export const LATARNIE: readonly OzdobaType[] = [
  {
    id: 'latarnia',
    name: 'Latarnia z gazowni',
    group,
    price: 60,
    light: {color: '#ffc36b', r: 2.6, power: 1.2, effect: 'swieca'},
    solid: 0.05,
    joke: 'Świeci, odkąd ktoś przestał o nią dbać.'
  },
  {
    id: 'lampa-grzybek',
    name: 'Grzybek osiedlowy',
    group,
    price: 35,
    light: {color: '#ffd9a0', r: 1.5, power: 1.1},
    solid: 0.05,
    joke: 'Jadalny tylko raz, i to dla psa.'
  },
  {
    id: 'slupek-swietlny',
    name: 'Słupek ze światłem',
    group,
    price: 30,
    light: {color: '#fff0d0', r: 1.3, power: 1.1},
    tint: true,
    solid: 0.04,
    joke: 'Najniżej zawieszona poprzeczka w oświetleniu.'
  },
  {
    id: 'rteciowka',
    name: 'Rtęciówka spod pegeeru',
    group,
    price: 45,
    light: {color: '#c4f2e2', r: 2.8, power: 1.1, effect: 'iskry'},
    solid: 0.04,
    joke: 'Miga od reformy rolnej. Ćmy mówią na nią „dom”.'
  },
  {
    id: 'sodowa',
    name: 'Sodówka',
    group,
    price: 70,
    light: {color: '#ff9a2e', r: 3, power: 1.35},
    solid: 0.05,
    joke: 'W jej świetle każdy samochód jest brązowy, a każde dzieciństwo szczęśliwe.'
  },
  {
    id: 'parkowa',
    name: 'Kula parkowa',
    group,
    price: 80,
    light: {color: '#ffe2ae', r: 2.2, power: 1.2},
    tint: true,
    solid: 0.05,
    joke: 'Pod nią się całowano, pod nią się rozstawano, na nią się wchodziło.'
  },
  {
    id: 'pastoral',
    name: 'Pastorał',
    group,
    price: 95,
    light: {color: '#ffc27a', r: 2.6, power: 1.3},
    solid: 0.05,
    joke: 'Zgięty z grzeczności. Kłania się każdemu, kto wraca po północy.'
  },
  {
    id: 'peronowa',
    name: 'Lampa peronowa',
    group,
    price: 90,
    light: {color: '#ffdb9c', r: 2.7, power: 1.3},
    solid: 0.05,
    joke: 'Pociąg opóźniony, za to widoczny z daleka.'
  },
  {
    id: 'led-uliczna',
    name: 'LED z dotacji',
    group,
    price: 110,
    level: 2,
    light: {color: '#dfeaff', r: 3.2, power: 1.35},
    solid: 0.04,
    joke: 'Oszczędza prąd, który wieś wydaje potem na rolety.'
  },
  {
    id: 'sloneczna',
    name: 'Latarnia na słońce',
    group,
    price: 120,
    level: 2,
    light: {color: '#f2f6ff', r: 2.3, power: 1.15},
    solid: 0.05,
    joke: 'W grudniu świeci głównie nadzieją.'
  },
  {
    id: 'nadmorska',
    name: 'Latarnia z deptaka',
    group,
    price: 130,
    level: 2,
    light: {color: '#ffe6b8', r: 2.7, power: 1.3},
    solid: 0.05,
    joke: 'Mewa w zestawie. Gofry trzymaj blisko ciała.'
  },
  {
    id: 'holenderska',
    name: 'Latarnia znad kanału',
    group,
    price: 110,
    level: 2,
    light: {color: '#ffcf87', r: 2.2, power: 1.2},
    solid: 0.05,
    joke: 'Ustawiona tak, żeby rower dało się do niej przypiąć dwanaście razy.'
  },
  {
    id: 'andon',
    name: 'Andon z papieru',
    group,
    price: 75,
    level: 2,
    light: {color: '#ffcf8f', r: 1.7, power: 1.1, effect: 'swieca'},
    tint: true,
    solid: 0.08,
    joke: 'Papier, drewno i ogień. Straż pożarna prosi o adres.'
  },
  {
    id: 'toro',
    name: 'Kamienna Toro',
    group,
    price: 160,
    level: 3,
    light: {color: '#ffb868', r: 1.8, power: 1.15, effect: 'swieca'},
    solid: 0.13,
    joke: 'Waży tyle, że złodziej najpierw musiałby ją polubić.'
  },
  {
    id: 'z-szafy',
    name: 'Latarnia z głębi szafy',
    group,
    price: 170,
    level: 3,
    light: {color: '#ffd07a', r: 3, power: 1.35, effect: 'swieca'},
    solid: 0.06,
    joke: 'Nikt nie wie, kto ją postawił w lesie. Fauna coś ukrywa.'
  },
  {
    id: 'nowojorska',
    name: 'Hak z piątej alei',
    group,
    price: 180,
    level: 3,
    light: {color: '#ffc98a', r: 3.1, power: 1.35},
    solid: 0.05,
    joke: 'Taksówka i tak się nie zatrzyma, ale jest klimat.'
  },
  {
    id: 'mostowa',
    name: 'Lampa z mostu szpiegów',
    group,
    price: 190,
    level: 4,
    light: {color: '#e8f0d8', r: 2.6, power: 1.3},
    solid: 0.05,
    joke: 'Pod nią wymienia się agentów, a w niedziele naklejki.'
  },
  {
    id: 'paryska',
    name: 'Kandelabr z Paryża',
    group,
    price: 260,
    level: 5,
    light: {color: '#ffd28c', r: 3.2, power: 1.45},
    solid: 0.07,
    joke: 'Romantyczny, dopóki nie spojrzysz na rachunek w kawiarni obok.'
  },
  {
    id: 'wielkomiejska',
    name: 'Pięć kul z alei',
    group,
    price: 320,
    level: 5,
    light: {color: '#ffe0a6', r: 3.4, power: 1.5},
    tint: true,
    solid: 0.08,
    joke: 'Jedna by wystarczyła, ale prezydent lubi zdjęcia.'
  },
  {
    id: 'reflektor',
    name: 'Reflektor na szpilce',
    group,
    price: 85,
    level: 2,
    light: {color: '#fff2d6', r: 3.6, power: 1.6, cone: 0.5},
    tint: true,
    solid: 0.05,
    joke: 'Oświetla fasadę. Albo sąsiada, jeśli źle go obrócisz.'
  },
  {
    id: 'teatralny',
    name: 'Reflektor z opery',
    group,
    price: 210,
    level: 4,
    light: {color: '#fff0c8', r: 4.6, power: 1.8, cone: 0.4},
    tint: true,
    solid: 0.08,
    joke: 'Kto w niego wejdzie, ten musi coś zaśpiewać.'
  },
  {
    id: 'boiskowa',
    name: 'Jupitery z orlika',
    group,
    price: 480,
    level: 6,
    light: {color: '#eef4ff', r: 6.5, power: 1.8, cone: 0.7},
    solid: 0.07,
    joke: 'Do dwudziestej drugiej mecz, po dwudziestej drugiej skargi.'
  },
  {
    id: 'latarenka',
    name: 'Latarnia morska na skwer',
    group,
    price: 650,
    level: 7,
    light: {color: '#fff1bf', r: 6, power: 1.7, cone: 0.34, effect: 'obrot'},
    tint: true,
    solid: 0.13,
    joke: 'Od kiedy stoi, żaden statek nie wpadł na rondo.'
  }
]
