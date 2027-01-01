import {openPanel, type Panel} from './state.ts'

/**
 * Panel otwarty samym adresem gry, na przykład `/graj?panel=bilet` z przycisku na stronie o bilecie miesięcznym.
 * Na liście są tylko panele, które niczego same nie kupują ani nie zmieniają: cudzy link może najwyżej coś pokazać.
 */
const WOLNO: ReadonlySet<string> = new Set(['bilet'])
const POLE = 'panel'

/** Nazwa panelu z adresu, o ile wolno go tak otworzyć, a ta wersja gry w ogóle go ma. O resztę nikt nie pyta. */
export function panelZ(szukane: string, panele: object): Panel['kind'] | null {
  const nazwa = new URLSearchParams(szukane).get(POLE)
  return nazwa !== null && WOLNO.has(nazwa) && Object.hasOwn(panele, nazwa) ? (nazwa as Panel['kind']) : null
}

/** Woła się raz po wejściu do gry. Adres od razu traci dopisek, więc odświeżenie strony nie otwiera panelu drugi raz. */
export function otworzPanelZAdresu(panele: object): void {
  const adres = new URL(location.href)
  if (!adres.searchParams.has(POLE)) return
  const kind = panelZ(adres.search, panele)
  adres.searchParams.delete(POLE)
  history.replaceState(history.state, '', adres)
  // Panel z tej listy nie potrzebuje niczego poza nazwą
  if (kind) openPanel({kind} as Panel)
}
