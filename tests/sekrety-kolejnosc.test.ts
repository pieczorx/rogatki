import {expect, it, vi} from 'vitest'

/** Moduły serwera importują się nawzajem, więc to, który wczyta się pierwszy, zależy od miejsca, z którego się zaczyna */
const WEJSCIA = {
  gra: () => import('../src/server/game.ts'),
  przejazdy: () => import('../src/server/sim/crossings.ts'),
  pociagi: () => import('../src/server/sim/trains.ts'),
  dziennik: () => import('../src/server/do/sekrety.ts'),
  ludzie: () => import('../src/server/sim/sekrety/ludzie.ts'),
  zwierzeta: () => import('../src/server/sim/sekrety/zwierzeta.ts'),
  pogoda: () => import('../src/server/sim/sekrety/pogoda.ts'),
  rezyser: () => import('../src/server/sim/sekrety/rezyser.ts')
}

it.each(Object.entries(WEJSCIA))('reżyser zna wszystkie scenki i ich warunki, gdy najpierw wczyta się: %s', async (_, wczytaj) => {
  vi.resetModules()
  await wczytaj()
  const {wszystkiePlany} = await import('../src/server/sim/sekrety/rezyser.ts')
  for (const plan of wszystkiePlany()) {
    expect(plan.graj, plan.co).toBeTypeOf('function')
    // Warunek, który się nie wczytał, znaczyłby „zawsze”: bałwan w lipcu
    if ('gdy' in plan) expect(plan.gdy, plan.co).toBeTypeOf('function')
  }
})
