/** Krainy świata. Kolejność jest numerem w bajtach kawałka, więc nowe dopisuje się na końcu. */
export const BIOMES = {
  laki: 'Łąki',
  puszcza: 'Puszcza',
  bor: 'Bór sosnowy',
  bagna: 'Bagna',
  wrzosowiska: 'Wrzosowiska',
  lawenda: 'Lawendowe pola',
  step: 'Step',
  sawanna: 'Sawanna',
  pustynia: 'Pustynia',
  kanion: 'Czerwone kaniony',
  tundra: 'Tundra',
  tajga: 'Tajga',
  lodowiec: 'Lodowiec',
  dzungla: 'Dżungla',
  bambus: 'Bambusowy las',
  sakura: 'Wzgórza wiśni',
  wulkan: 'Wulkaniczne pola',
  solnisko: 'Solnisko',
  tropiki: 'Tropikalne wybrzeże',
  jesienny: 'Wieczna jesień'
} as const
export type BiomeId = keyof typeof BIOMES
export const BIOME_IDS = Object.keys(BIOMES) as BiomeId[]
export const biomeIndex = (id: BiomeId): number => BIOME_IDS.indexOf(id)
