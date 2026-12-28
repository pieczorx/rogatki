import type {Shape} from '../../kit.ts'
import * as kultura from './publiczne-kultura.ts'
import * as nauka from './publiczne-nauka.ts'
import * as sport from './publiczne-sport.ts'
import * as szkoly from './publiczne-szkoly.ts'
import * as urzedy from './publiczne-urzedy.ts'
import * as wiara from './publiczne-wiara.ts'
import * as zdrowie from './publiczne-zdrowie.ts'
import {przytnij} from './uslugi/klocki.ts'
import {minigolf} from './uslugi/rozrywka.ts'

/** Budynki publiczne: szkoły, lekarze, urzędy, świątynie, scena i sport. Klucz to id z katalogu; front patrzy w +Z. */
export const MODELE_PUBLICZNE: Record<string, (seed: number) => Shape> = {
  ...szkoly,
  ...nauka,
  ...zdrowie,
  ...urzedy,
  ...wiara,
  ...kultura,
  ...sport,
  minigolf: seed => przytnij(minigolf(seed), 2)
}
