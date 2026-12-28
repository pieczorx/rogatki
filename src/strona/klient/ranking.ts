import '../style/ranking.css'

/** Świat nie stoi, więc listy same się odświeżają, ale tylko gdy ktoś na nie patrzy */
const parts = [...document.querySelectorAll<HTMLElement>('[data-wstawka]')]
const {lang} = document.documentElement

setInterval(() => {
  if (document.hidden) return
  for (const part of parts)
    void fetch(`/api/wstawka/${part.dataset.wstawka}/${lang}`)
      .then(async r => {
        if (r.ok) part.innerHTML = await r.text()
      })
      // Bez sieci zostaje to, co już widać
      .catch(() => undefined)
}, 20_000)
