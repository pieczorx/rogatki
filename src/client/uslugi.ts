import {reactive} from 'vue'
import type {Uslugi} from '../shared/uslugi.ts'
import {secretKey} from './profile.ts'

export const uslugi = reactive<Uslugi>({
  google: false,
  facebook: false,
  mail: false,
  kasa: false,
  kasaProbna: false,
  bilet: false,
  banery: false,
  adsense: null
})

/** Pytanie do serwera poza Socket.IO; podpisuje się tym samym kluczem co gra */
export async function pytaj<T>(path: string, init: RequestInit = {}, key = secretKey()): Promise<T> {
  const answer = await fetch(path, {...init, headers: {...init.headers, authorization: `Bearer ${key}`}})
  const data = (await answer.json()) as T & {error?: string}
  if (!answer.ok) throw new Error(data.error ?? String(answer.status))
  return data
}

void fetch('/api/uslugi')
  .then(r => r.json())
  .then(list => Object.assign(uslugi, list))
  // Bez odpowiedzi zostaje wersja bez logowania i bez kasy, a grać i tak się da
  .catch(() => undefined)
