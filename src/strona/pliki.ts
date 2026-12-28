/** Pliki, które powstają razem ze stronami i leżą obok nich, na przykład spis do wyszukiwarki */
export interface StaticFile {
  /** Ścieżka od ukośnika, na przykład /szukaj/en.json */
  path: string
  body: string
}

export const staticFiles = (): StaticFile[] => []
