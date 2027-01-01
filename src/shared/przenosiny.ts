/**
 * Do wersji 0.10 gra nazywała się Rogatki i stała pod innym adresem. Przeglądarka trzyma klucz do postaci osobno dla każdego
 * adresu, więc samo przekierowanie zostawiłoby wszystkich bez postaci. Zapisy przewozi src/server/przenosiny.ts.
 */
export const STARY_ADRES = 'https://rogatki.apkeo.pl'

/** Tu nowy adres odbiera to, co przyjechało ze starego */
export const ODBIOR = '/przenosiny'

/** Klucz ze starego adresu, gdy pod nowym ktoś już gra inną postacią. Czeka w karcie na decyzję na ekranie startowym. */
export const DAWNA = 'wykolejka-dawna'

/** Zapisy sprzed zmiany nazwy pod tym samym adresem, na przykład na komputerze, na którym powstaje gra */
export function przemianuj(): void {
  try {
    for (const stara of Object.keys(localStorage)) {
      if (!stara.startsWith('rogatki-')) continue
      const nowa = stara.replace('rogatki-', 'wykolejka-')
      const co = localStorage.getItem(stara)!
      // Najpierw miejsce: album potrafi zająć połowę pamięci i dwa razy by się nie zmieścił
      localStorage.removeItem(stara)
      if (localStorage.getItem(nowa) === null) localStorage.setItem(nowa, co)
    }
  } catch {
    // Zablokowana pamięć: nie ma czego przenosić
  }
}
