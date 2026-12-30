import {constants} from 'node:perf_hooks'
import {expect, it, vi} from 'vitest'
import {pilnujPamieci, sterta} from '../src/server/pamiec.ts'

it('serwer uprzedza w logu, że kończy mu się pamięć, ale nie krzyczy co sekundę ani z powodu śmieci', () => {
  vi.useFakeTimers()
  const log: string[] = []
  let zajete = 700
  const sprawdz = pilnujPamieci(
    () => ({zajete, limit: 1000}),
    text => log.push(text)
  )
  sprawdz(constants.NODE_PERFORMANCE_GC_MAJOR)
  zajete = 900
  // Małe porządki nie mówią, ile naprawdę zostało
  sprawdz(constants.NODE_PERFORMANCE_GC_MINOR)
  expect(log).toHaveLength(0)
  for (let i = 0; i < 5; i++) sprawdz(constants.NODE_PERFORMANCE_GC_MAJOR)
  expect(log).toHaveLength(1)
  expect(log[0]).toContain('900 z 1000 MB')
  vi.advanceTimersByTime(61_000)
  sprawdz(constants.NODE_PERFORMANCE_GC_MAJOR)
  expect(log).toHaveLength(2)
  vi.useRealTimers()
  expect(sterta().limit).toBeGreaterThan(sterta().zajete)
})
