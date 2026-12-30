import type {Body, Pattern, Vehicle, VehicleLook} from './types.ts'

// Ciężarówki. Jedna wozi mało i płaci za paliwo, za to jedzie każdą ulicą, więc sprawdza się tam, gdzie nie warto kłaść toru.
// Pierwsza jest tania i od drugiego poziomu, a każda droższa umie coś, czego nie umie tańsza.

type Opis = Omit<Vehicle, 'class' | 'traction' | 'pull' | 'price' | 'seats' | 'comfort' | 'operator' | 'cargo'> & {cargo: number}

/** Płaci się za ładowność i prędkość, a im wyższy poziom, tym drożej, tak samo jak u autobusów i wagonów */
const cena = ({level, cargo, speed}: Opis): number => {
  const raw = (8 + 2.4 * level) * cargo * speed
  const step = raw < 1000 ? 10 : raw < 5000 ? 50 : 100
  return Math.round(raw / step) * step
}
const ciezarowka = (v: Opis): Vehicle => ({class: 'ciezarowka', traction: 'spalinowy', pull: 0, price: cena(v), seats: 0, comfort: 1, ...v})

const kolory = (body: string, accent: string, front: string, roof: string): VehicleLook['colors'] => ({body, accent, front, roof})
/** `body` to skrzynia albo naczepa, `front` kabina, `accent` pasy, a `roof` rama */
const look = (
  body: Body,
  length: number,
  sections: number,
  colors: VehicleLook['colors'],
  pattern: Pattern,
  more: Pick<VehicleLook, 'extras' | 'sign'> & {nose?: VehicleLook['nose']} = {}
): VehicleLook => ({body, nose: 'plaski', length, sections, colors, pattern, ...more})

export const CIEZAROWKI: readonly Vehicle[] = [
  ciezarowka({
    id: 'zuk-a11',
    name: 'Żuk Złota Rączka',
    model: 'FSC Żuk A-11',
    city: 'Lublin',
    level: 2,
    speed: 6,
    cargo: 8,
    joke: 'Wiezie lodówkę, szwagra i wiarę, że pod górę też pojedzie.',
    look: look('skrzyniowa', 0.9, 1, kolory('#8a6a45', '#e8e2d2', '#5f8f8a', '#33363d'), 'gladki', {nose: 'oply'})
  }),
  ciezarowka({
    id: 'star-28',
    name: 'Gwiazda Drugiego Planu',
    model: 'Star 28',
    city: 'Starachowice',
    level: 3,
    speed: 5.5,
    cargo: 12,
    joke: 'Grała we wszystkich filmach o budowie. Zawsze stoi w tle i dymi.',
    look: look('skrzyniowa', 0.95, 1, kolory('#7d5a38', '#e8e2d2', '#3f6b4a', '#33363d'), 'gladki')
  }),
  ciezarowka({
    id: 'robur',
    name: 'Robur po Dziadku',
    model: 'Robur LO 3000',
    country: 'DE',
    level: 4,
    speed: 6.5,
    cargo: 13,
    joke: 'Plandeka pamięta kolonie w Mielnie. Plandeka nie wybacza.',
    look: look('plandeka', 0.95, 1, kolory('#6f7a55', '#d8cfb2', '#4f7f9c', '#33363d'), 'gladki', {nose: 'oply'})
  }),
  ciezarowka({
    id: 'zil-130',
    name: 'Ził Zamiast Siłowni',
    model: 'ZIŁ-130',
    country: 'RU',
    level: 5,
    speed: 5.5,
    cargo: 18,
    joke: 'Wspomagania nie ma. Kierowca ma za to jeden biceps większy.',
    look: look('skrzyniowa', 1, 1, kolory('#6b5038', '#f2ede0', '#5d93b8', '#2b2d33'), 'gladki', {nose: 'skosny'})
  }),
  ciezarowka({
    id: 'taczka',
    name: 'Taczka z Silnikiem',
    level: 5,
    speed: 7.5,
    cargo: 14,
    joke: 'Robotnicy biegali obok niej dwa lata, zanim ktoś dołożył siedzenie.',
    look: look('taczka', 0.95, 1, kolory('#3f8f5a', '#e0a92e', '#3f8f5a', '#2b2d33'), 'gladki')
  }),
  ciezarowka({
    id: 'jelcz-315',
    name: 'Kierownica w Zębach',
    model: 'Jelcz 315',
    city: 'Jelcz-Laskowice',
    level: 6,
    speed: 6.5,
    cargo: 22,
    joke: 'Za kierownicą zmieści się koło od roweru. Czasem jeździ zamiast niej.',
    look: look('skrzyniowa', 0.95, 2, kolory('#8c5a34', '#f3ecd8', '#d0762c', '#33363d'), 'gladki')
  }),
  ciezarowka({
    id: 'kamaz',
    name: 'Kamaz Nie Pyta o Drogę',
    model: 'KamAZ-5511',
    country: 'RU',
    level: 7,
    speed: 6,
    cargo: 26,
    joke: 'Droga pyta jego. Potem trzeba ją kłaść od nowa.',
    look: look('wywrotka', 0.95, 1, kolory('#c9642a', '#f3ecd8', '#c9642a', '#2b2d33'), 'gladki')
  }),
  ciezarowka({
    id: 'star-cysterna',
    name: 'Mleczna Droga',
    model: 'Star 200 z cysterną',
    level: 8,
    speed: 7.5,
    cargo: 24,
    joke: 'Rusza o czwartej rano. Kierowca od lat nie widział słońca ani kakao.',
    look: look('cysterna-drogowa', 1, 1, kolory('#eef1f2', '#3f86c4', '#3f86c4', '#33363d'), 'pas', {sign: 'MLEKO'})
  }),
  ciezarowka({
    id: 'betoniarka',
    name: 'Betoniarka Didżeja',
    level: 9,
    speed: 7,
    cargo: 29,
    joke: 'Kręci całą noc. Rano parkiet jest twardy jak nigdy.',
    look: look('betoniarka', 1, 1, kolory('#e25a9a', '#f6d23a', '#7a4fc0', '#2b2d33'), 'gladki', {sign: 'DISCO'})
  }),
  ciezarowka({
    id: 'tatra',
    name: 'Tatra na Przełaj',
    model: 'Tatra 815',
    country: 'CZ',
    level: 10,
    speed: 6.5,
    cargo: 33,
    joke: 'Sześć kół, z których na ziemi stoją zwykle cztery. Czeskie.',
    look: look('wywrotka', 1.05, 1, kolory('#e0a92e', '#2b2d33', '#e0a92e', '#2b2d33'), 'pas')
  }),
  ciezarowka({
    id: 'scania-klonice',
    name: 'Szwed z Lasu',
    model: 'Scania R 500',
    country: 'SE',
    level: 11,
    speed: 7.5,
    cargo: 32,
    joke: 'Pachnie żywicą i świętym spokojem. Dźwig na plecach to jego jedyny przyjaciel.',
    look: look('klonicowa', 0.95, 2, kolory('#5a626f', '#f2c230', '#c8322a', '#33363d'), 'gladki', {nose: 'oply'})
  }),
  ciezarowka({
    id: 'daf-chlodnia',
    name: 'Holender z Tulipanem',
    model: 'DAF XF',
    country: 'NL',
    level: 12,
    speed: 8.5,
    cargo: 34,
    joke: 'W środku zimno, w kabinie firanki. Tulipan jest zawsze świeży.',
    look: look('plandeka', 0.9, 2, kolory('#f2f4f5', '#e8772e', '#e8772e', '#3a3d45'), 'fala', {
      nose: 'oply',
      extras: ['naczepa', 'klimatyzator'],
      sign: 'TULIPAN'
    })
  }),
  ciezarowka({
    id: 'tir',
    name: 'TIR Stoi od Wtorku',
    model: 'MAN TGX',
    country: 'DE',
    level: 13,
    speed: 8,
    cargo: 40,
    joke: 'Na granicy, na parkingu i na obiedzie. Mimo to jest wszędzie.',
    look: look('plandeka', 0.95, 2, kolory('#2f5fa8', '#f4f1e8', '#e9ecef', '#3a3d45'), 'pas', {
      nose: 'oply',
      extras: ['naczepa'],
      sign: 'OD WTORKU'
    })
  }),
  ciezarowka({
    id: 'volvo-kontener',
    name: 'Kontener bez Adresu',
    model: 'Volvo FH16',
    country: 'SE',
    level: 15,
    speed: 8.5,
    cargo: 42,
    joke: 'Nadawca nieczytelny, odbiorca na urlopie, w środku coś stuka.',
    look: look('kontenerowa', 0.95, 2, kolory('#5a626f', '#d9dde2', '#2a7f8f', '#3a3d45'), 'gladki', {nose: 'oply', extras: ['naczepa']})
  }),
  ciezarowka({
    id: 'pociag-drogowy',
    name: 'Pociąg, Który Zjechał z Torów',
    model: 'Kenworth C509',
    country: 'AU',
    level: 18,
    speed: 9,
    cargo: 45,
    joke: 'Australijczycy nie położyli szyn, bo kangury by je wyniosły.',
    look: look(
      'wywrotka',
      0.95,
      3,
      kolory('#b8452f', '#f2c230', '#1f2c52', '#2b2d33'),
      'pas',
      {nose: 'skosny', extras: ['naczepa', 'komin']}
    )
  })
]