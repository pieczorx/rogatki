// Ujęcia z prawdziwego świata gry (studio/makieta.html), klatka po klatce. Strona nie wie, że jej zegar chodzi tylko wtedy, gdy mu każemy.
// W scenariuszu: {"u": "gra", "strona": "makieta.html?miejsce=miasto&godzina=13", "kamera": [[0, {"distance": 30, "yaw": 20}], [4, {"distance": 18, "yaw": 50}]]}
//   distance: odległość, yaw i tilt: stopnie; liczby pomiędzy kluczami płyną łagodnie

/** Działa w przeglądarce przed skryptami strony */
function zegar() {
  let teraz = 1000
  const start = 1_760_000_000_000
  let kolejka = new Map()
  let numer = 0
  performance.now = () => teraz
  Date.now = () => start + teraz
  window.requestAnimationFrame = f => {
    kolejka.set(++numer, f)
    return numer
  }
  window.cancelAnimationFrame = n => kolejka.delete(n)
  window.krok = ms => {
    teraz += ms
    const lista = kolejka
    kolejka = new Map()
    for (const f of lista.values()) f(teraz)
  }
}

/** `czasy`: chwila świata dla każdej klatki; wynik idzie na `adres` jako surowe RGBA */
export async function nagrajZGry(przegladarka, {strona, kamera = [], czasy, szer, wys, gestosc, adres, korzen}) {
  const kontekst = await przegladarka.newContext({viewport: {width: szer / gestosc, height: wys / gestosc}, deviceScaleFactor: gestosc})
  try {
    const page = await kontekst.newPage()
    page.on('pageerror', e => console.log('[błąd świata]', e.message))
    await page.addInitScript(zegar)
    await page.goto(new URL(`/studio/${strona}`, korzen).href, {waitUntil: 'load'})
    await page.waitForFunction('window.makieta', null, {timeout: 30_000})
    // Świat buduje się po kawałku na klatkę, a modele czytają się naprawdę, więc między krokami musi minąć prawdziwa chwila
    for (let i = 0; i < 400; i++) {
      const gotowy = await page.evaluate(() => {
        window.krok(1000 / 60)
        return window.makieta.state?.ready ?? window.makieta.ready
      })
      if (gotowy) break
      if (i === 399) throw new Error(`${strona}: świat się nie zbudował`)
    }
    await page.evaluate(
      async ({kamera, czasy, szer, wys, adres}) => {
        const {stage} = window.makieta
        const gl = stage.renderer.getContext()
        const w = (a, b, v) => {
          const k = b === a ? 1 : Math.max(0, Math.min(1, (v - a) / (b - a)))
          return k * k * (3 - 2 * k)
        }
        const ustaw = t => {
          if (!kamera.length) return
          let i = 1
          while (i < kamera.length - 1 && kamera[i][0] < t) i++
          const [a, b] = [kamera[i - 1], kamera[i] ?? kamera[i - 1]]
          for (const n of Object.keys(a[1])) {
            const v = a[1][n] + ((b[1][n] ?? a[1][n]) - a[1][n]) * w(a[0], b[0], t)
            stage[n] = n === 'distance' ? v : (v * Math.PI) / 180
          }
        }
        if (gl.drawingBufferWidth !== szer || gl.drawingBufferHeight !== wys)
          throw new Error(`Świat rysuje ${gl.drawingBufferWidth}x${gl.drawingBufferHeight}`)
        // Kamera dogania cel przez pół sekundy, więc pierwsza klatka nie może być jej początkiem
        ustaw(czasy[0])
        for (let i = 0; i < 60; i++) window.krok(1000 / 60)
        const bufory = [new Uint8Array(szer * wys * 4), new Uint8Array(szer * wys * 4)]
        let droga = Promise.resolve()
        for (let i = 0; i < czasy.length; i++) {
          ustaw(czasy[i])
          window.krok(i ? (czasy[i] - czasy[i - 1]) * 1000 : 0)
          const b = bufory[i % 2]
          gl.bindFramebuffer(gl.FRAMEBUFFER, null)
          gl.readPixels(0, 0, szer, wys, gl.RGBA, gl.UNSIGNED_BYTE, b)
          await droga
          droga = fetch(adres, {method: 'POST', body: b})
        }
        await droga
      },
      {kamera, czasy, szer, wys, adres}
    )
  } finally {
    await kontekst.close()
  }
}
