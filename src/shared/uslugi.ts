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
  adsense: string | null
}

/** Konto połączone z postacią; null, gdy ktoś gra bez konta */
export interface Konto {
  /** Adres z zasłoniętym środkiem, do pokazania właścicielowi */
  mail: string | null
  ways: ('mail' | 'google' | 'facebook')[]
  /** Reklamy wyłączone */
  bezReklam: boolean
}
