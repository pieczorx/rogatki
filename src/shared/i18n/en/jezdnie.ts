import type {Dict} from '../tlumacz.ts'

// Szerokie drogi, ronda, estakady i węzły
export default {
  // Odmowy
  'Nie ma czego cofać': 'Nothing to undo',
  'Ktoś już coś tu zmienił, więc cofnąć się nie da': 'Someone has already changed things here, so there is no going back',
  'Nie ma takiego węzła': 'No such junction',
  'Taka estakada się nie utrzyma': 'A flyover that size would simply lie down',
  'Tramwaj na estakadę nie wjedzie': 'Trams do not do hills',
  'To nie twój węzeł': 'That is not your junction',
  'Za ciasno na łuk: potrzeba {n} pól przed zakrętem i za nim': 'Too tight for the bend: it needs {n} tiles either side',
  'Nie zmieści się: coś stoi na {n} {n|polu|polach|polach}': 'It will not fit: something is in the way on {n} {n|tile|tiles}',
  '{co}: nie na takiej nawierzchni': '{co}: not on this surface'
} satisfies Dict
