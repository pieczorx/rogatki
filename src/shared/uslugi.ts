/** Co jest podłączone na tym serwerze; klient pyta o to raz, pod /api/uslugi, i chowa resztę przycisków */
export interface Uslugi {
  google: boolean
  facebook: boolean
  mail: boolean
  kasa: boolean
  /** Kasa ma klucze próbne: nikt naprawdę nie płaci */
  kasaProbna: boolean
  /** Banery sprzedajemy tylko wtedy, gdy ma je kto zatwierdzać */
  banery: boolean
  /** Bilet miesięczny działa: jest czym zapłacić i na co się zalogować. Bez tego nic w grze nie jest na bilet. */
  bilet: boolean
  /** Numer wydawcy AdSense; null = na tym serwerze nie ma reklam */
  adsense: string | null
  /** Jednostka na pasek obok gry */
  adsenseGra?: string | null
  /** Google pozwoliło temu kontu na przerwy na cały ekran */
  adsensePrzerwy?: boolean
  adsenseProba?: boolean
}

/** Konto połączone z postacią; null, gdy ktoś gra bez konta */
export interface Konto {
  /** Adres z zasłoniętym środkiem, do pokazania właścicielowi */
  mail: string | null
  ways: ('mail' | 'google' | 'facebook')[]
  /** Reklamy wyłączone */
  bezReklam: boolean
}
