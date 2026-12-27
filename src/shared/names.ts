import {pick, type Random} from './random.ts'

type Gender = 0 | 1 | 2 | 3

/** Nazwa i rodzaj: 0 męski, 1 żeński, 2 nijaki, 3 mnogi */
const PLACES: readonly (readonly [string, Gender])[] = [
  ['Wólka', 1],
  ['Kozia Wólka', 1],
  ['Psia Górka', 1],
  ['Dzikowo', 2],
  ['Bobrowniki', 3],
  ['Kretowisko', 2],
  ['Szopiec', 0],
  ['Opóźnionka', 1],
  ['Zadupie', 2],
  ['Pędzichrosty', 3],
  ['Bylejaków', 0],
  ['Objazdów', 0],
  ['Krzakowo', 2],
  ['Zakręcie', 2],
  ['Bocznica', 1],
  ['Semaforki', 3],
  ['Podkłady', 3],
  ['Szynowo', 2],
  ['Rozjazdów', 0],
  ['Zwrotnica', 1],
  ['Peronowo', 2],
  ['Kapuśniak', 0],
  ['Żurek', 0],
  ['Pierogowo', 2],
  ['Bigosław', 0],
  ['Kiszonka', 1],
  ['Ogórkowo', 2],
  ['Kompotów', 0],
  ['Kaczy Dół', 0],
  ['Gęsia Szyja', 1],
  ['Bocianowo', 2],
  ['Żabieniec', 0],
  ['Komarowo', 2],
  ['Błotnica', 1],
  ['Mokradła', 3],
  ['Wądół', 0],
  ['Trzciniec', 0],
  ['Brzózka', 1],
  ['Wierzbinek', 0],
  ['Dębina', 1],
  ['Jagodno', 2],
  ['Grzybno', 2],
  ['Rzepakowo', 2],
  ['Święty Spokój', 0],
  ['Cisza', 1],
  ['Drzemlikowo', 2],
  ['Ziewań', 0],
  ['Pobudka', 1],
  ['Niedziela', 1],
  ['Poniedziałek', 0],
  ['Przeciąg', 0],
  ['Dziurawiec', 0],
  ['Wertepy', 3],
  ['Koleiny', 3],
  ['Remontów', 0],
  ['Pachołkowo', 2],
  ['Rogatka', 1],
  ['Łękołodki', 3],
  ['Szczebrzuchy', 3],
  ['Gżegżółka', 1],
  ['Chrząszczewo', 2],
  ['Pszczółkowo', 2],
  ['Trzmielów', 0],
  ['Mżawka', 1]
]

const ADJECTIVES: readonly (readonly [string, string, string, string])[] = [
  ['Mały', 'Mała', 'Małe', 'Małe'],
  ['Wielki', 'Wielka', 'Wielkie', 'Wielkie'],
  ['Stary', 'Stara', 'Stare', 'Stare'],
  ['Nowy', 'Nowa', 'Nowe', 'Nowe'],
  ['Górny', 'Górna', 'Górne', 'Górne'],
  ['Dolny', 'Dolna', 'Dolne', 'Dolne'],
  ['Zaspany', 'Zaspana', 'Zaspane', 'Zaspane'],
  ['Drugi', 'Druga', 'Drugie', 'Drugie']
]

const TAILS = ['Kolonia', 'Parcele', 'Huby', 'Osada', 'Przystanek', 'Centralna', 'Towarowa', 'za Lasem', 'pod Górą', 'na Żądanie']

export function villageName(random: Random): string {
  const [name, gender] = pick(PLACES, random)
  const roll = random()
  if (roll < 0.42) return name
  if (roll < 0.8) return `${name} ${pick(ADJECTIVES, random)[gender]}`
  return `${name} ${pick(TAILS, random)}`
}
