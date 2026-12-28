/**
 * Ile banerów wolno kupić, zanim ktoś je obejrzy. Przy zwrocie Stripe zatrzymuje swoją opłatę, więc każdy odrzucony kosztuje
 * do 2,12 zł (5 EUR kartą spoza Europy). Najwięcej na dobę da się więc stracić `naSerwerze` razy tyle.
 *
 * Miejsce zajmuje baner, który czeka na pierwszą decyzję albo przepadł w ostatniej dobie, a także otwarta kasa. Zatwierdzony
 * od razu je zwalnia.
 */
export const LIMITY = {
  /** Z jednego adresu, czyli zwykle z jednego domu */
  zMiejsca: 3,
  naSerwerze: 20,
  /** Po tylu odrzuconych ta osoba nic nie kupi, dopóki ktoś nie odblokuje jej w /admin */
  odrzuconych: 2,
  /** Tyle razy w miesiącu można odstąpić od umowy i dalej kupować: każde odstąpienie też kosztuje opłatę Stripe */
  odstapien: 2,
  /** Najczęściej co tyle wychodzi list o czekających banerach */
  listCoMs: 15 * 60_000
} as const
