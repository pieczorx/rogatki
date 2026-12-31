import type {Dict} from '../tlumacz.ts'

/** Teksty wersji 0.6.1: wagony nie zapychają się garścią towaru */
export default {
  'Miejsce dla drewna': 'Room for timber',
  'Pociąg towarowy nie rozkłada już garści towaru po wszystkich wagonach.':
    'Freight trains no longer spread a handful of goods across every wagon.',
  'Parę dyń nie zajmuje całego pociągu': 'A few pumpkins no longer fill a train',
  'Mała sterta jedzie w jednym wagonie, a reszta czeka na to, co leży dalej. Place przy trasie zapełnią się bez zmian w kursie.':
    'A small pile rides in one wagon, and the rest wait for what lies ahead. Yards along the line fill up without touching the route.',
  'Widać, czemu towar został na rampie': 'See why goods stay on the loading bay',
  'Gdy pociąg staje, ale wagony ma pełne czegoś innego, panel Surowce mówi, który to pociąg i co wiezie.':
    'When a train stops with its wagons full of something else, the Resources panel names the train and its load.',

  '{towar}: staje tu {pociag}, ale wagony ma już zajęte ({co}). Dołóż wagon albo ustaw w kursie, gdzie ma nic nie brać.':
    '{towar}: {pociag} stops here, but its wagons are already taken ({co}). Add a wagon, or set a stop on its route where it loads nothing.'
} satisfies Dict
