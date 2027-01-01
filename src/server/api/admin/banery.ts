import {jestPowodem, POWODY, type Powod} from '../../../shared/banery.ts'
import {NOSNIKI} from '../../../shared/catalog/tablice.ts'
import {kwotaTekstem, WALUTY} from '../../../shared/ceny.ts'
import {approve, type Baner, blocked, diary, endOf, inQuestion, queue, reject, unlock, unproven} from '../../banery.ts'
import type {Game} from '../../game.ts'
import {KLUCZE} from '../../klucze.ts'
import {LIMITY} from '../../limity-banerow.ts'
import {refund} from '../../zakupy.ts'
import {type Html, html, token, WHEN, who} from './html.ts'
import type {Zakladka} from './zakladki.ts'

/** Co wisi, co czeka i ile wpadło */
export const banery: Zakladka = {
  id: 'banery',
  nazwa: 'Banery',
  widok: ({game}, form) => panel(game, form),
  async czynnosc({game: g}, co, form) {
    if (co === 'zwrot') {
      const z = g.world.zakupy.get(Number(form.get('zakup')))
      if (z) await refund(g, z)
      return true
    }
    if (co === 'odblokuj') {
      unlock(g, Number(form.get('gracz')))
      g.world.save()
      return true
    }
    if (co !== 'decyzja') return false
    const b = g.world.banery.get(Number(form.get('baner')))
    const hash = form.get('hash') ?? ''
    const why = form.get('powod')
    const done =
      b &&
      (form.get('co') === 'tak'
        ? approve(g, b, hash)
        : form.get('co') === 'nie' &&
          jestPowodem(why) &&
          reject(g, b, hash, why, (form.get('dopisek') ?? '').trim().slice(0, 200), form.get('blokada') === '1'))
    g.world.save()
    return done ? true : 'Gracz zdążył zmienić tę grafikę albo ktoś już zdecydował. Obejrzyj ją jeszcze raz.'
  }
}
const image = (hash: string, alt: string): Html => html`<img src="/admin/obraz/${hash}" alt="${alt}" />`
const LIVE_SHOWN = 60
const MONTH_MS = 30 * 24 * 60 * 60_000

function decide(b: Baner, hash: string, form: string, label: string): Html {
  const start = html`${token(form)}<input type="hidden" name="baner" value="${b.id}" /><input type="hidden" name="hash" value="${hash}" />`
  const reasons = Object.entries(POWODY).map(([id, text]) => html`<option value="${id}">${text}</option>`)
  return html`<details>
    <summary>${label}</summary>
    <form method="post" action="/admin/decyzja">
      ${start}
      <select name="powod" required aria-label="Powód">
        <option value="">Dlaczego?</option>
        ${reasons}
      </select>
      <input type="text" name="dopisek" maxlength="200" placeholder="Dopisek dla gracza (nie trzeba)" aria-label="Dopisek dla gracza" />
      <label class="w-wierszu"><input type="checkbox" name="blokada" value="1" /> Nie sprzedawaj tej osobie więcej banerów</label>
      <button class="nie" name="co" value="nie">${label}</button>
    </form>
  </details>`
}

const DAY_ONLY = new Intl.DateTimeFormat('pl-PL', {dateStyle: 'medium', timeZone: 'Europe/Warsaw'})
/** Do kiedy wisi i ile razy ktoś go przedłużył */
function term(g: Game, b: Baner): string {
  const longer = [...g.world.zakupy.values()].filter(
    z => z.product === 'baner-dalej' && z.ref === String(b.id) && z.status === 'zaplacone'
  ).length
  const until = b.ended ?? endOf(b)
  const when =
    until === null ? `miesiąc jeszcze nie ruszył, opłacone: ${b.paid.length}` : `${b.ended ? 'minął' : 'do'} ${DAY_ONLY.format(until)}`
  return `${when}, przedłużenia: ${longer}`
}

function card(g: Game, b: Baner, form: string): Html {
  const {hash} = inQuestion(b)!
  const change = !!(b.next && b.used)
  const reports = b.reports.map(r => html`<li>${POWODY[r.why]}: ${who(g, r.player)}, ${WHEN.format(r.at)}</li>`)
  return html`<article class="karta">
    ${image(hash, `Grafika na baner ${b.id}`)}
    <p>
      <b>${NOSNIKI.get(b.type)?.name ?? b.type}</b>, ${who(g, b.player)}<br />
      <small>Baner ${b.id}, ${WHEN.format(b.at)}${change ? ', zmiana grafiki' : ''}<br />${term(g, b)}</small>
    </p>
    ${b.hidden ? html`<p class="zle">Schowany po zgłoszeniach</p>` : null}
    ${
      reports.length
        ? html`<ul>
            ${reports}
          </ul>`
        : null
    }
    ${b.next && b.live ? html`<div class="stara">Teraz wisi: ${image(b.live.hash, 'Obecna grafika')}</div>` : null}
    <form method="post" action="/admin/decyzja">
      ${token(form)}
      <input type="hidden" name="baner" value="${b.id}" />
      <input type="hidden" name="hash" value="${hash}" />
      <button class="tak" name="co" value="tak">${b.next ? 'Zatwierdź' : 'Jest w porządku'}</button>
    </form>
    ${decide(b, hash, form, change ? 'Odrzuć tylko tę grafikę' : 'Odrzuć i oddaj pieniądze')}
  </article>`
}

function panel(g: Game, form: string): Html {
  const waiting = queue(g)
  const live = [...g.world.banery.values()]
    .filter(b => b.live && b.bought && !b.ended && !b.gone && !waiting.includes(b))
    .sort((a, b) => b.at - a.at)
    .slice(0, LIVE_SHOWN)
  const locked = blocked(g)
  const bought = [...g.world.zakupy.values()]
  const trouble = bought.filter(z => z.status === 'do-zwrotu' || z.trouble || z.status === 'spor')
  // Po odstąpieniu w trakcie miesiąca zostaje zapłata za dni, które minęły
  const paid = bought.flatMap(z =>
    z.test ? [] : z.status === 'zaplacone' ? [z] : z.status === 'zwrot' && z.back !== undefined ? [{...z, amount: z.amount - z.back}] : []
  )
  const income = WALUTY.map(w => {
    const sum = (from: number): string =>
      kwotaTekstem(
        paid.reduce((all, z) => (z.currency === w && z.at > from ? all + z.amount : all), 0),
        w,
        'pl-PL'
      )
    return html`<tr>
      <td>${w.toUpperCase()}</td>
      <td>${sum(Date.now() - MONTH_MS)}</td>
      <td>${sum(0)}</td>
    </tr>`
  })
  return html` ${
      /^[rs]k_test_/.test(KLUCZE.stripe ?? '')
        ? html`<p class="zle">Kasa ma klucze próbne. Każdy kupi teraz wszystko za darmo, więc nie zostawiaj tak gry.</p>`
        : null
    }
    <section>
      <h2>Do sprawdzenia: ${waiting.length}</h2>
      ${waiting.length ? html`<div class="karty">${waiting.map(b => card(g, b, form))}</div>` : html`<p>Pusto. Można iść spać.</p>`}
      <p class="male">
        Nowe banery, których nikt nie zatwierdził: ${unproven(g).length} z ${LIMITY.naSerwerze} na dobę. Po ostatnim sprzedaż staje.
      </p>
    </section>
    ${
      trouble.length
        ? html`<section>
            <h2>Pieniądze, które czekają</h2>
            <table>
              ${trouble.map(
                z =>
                  html`<tr>
                    <td>${WHEN.format(z.at)}</td>
                    <td>${z.product}, ${kwotaTekstem(z.amount, z.currency, 'pl-PL')}, ${who(g, z.player)}</td>
                    <td>${z.status}${z.trouble ? `: ${z.trouble}` : ''}<br /><small>${z.intent ?? z.session}</small></td>
                    <td>
                      ${
                        z.status === 'do-zwrotu'
                          ? html`<form method="post" action="/admin/zwrot">
                              ${token(form)}<input type="hidden" name="zakup" value="${z.id}" /><button>Oddaj teraz</button>
                            </form>`
                          : null
                      }
                    </td>
                  </tr>`
              )}
            </table>
          </section>`
        : null
    }
    <section>
      <h2>Wiszą: ${live.length === LIVE_SHOWN ? `ostatnie ${LIVE_SHOWN}` : live.length}</h2>
      <div class="karty">
        ${live.map(
          b =>
            html`<article class="karta">
              ${image(b.live!.hash, `Baner ${b.id}`)}
              <p>
                <b>${NOSNIKI.get(b.type)?.name ?? b.type}</b>, ${who(g, b.player)}<br />
                <small>${term(g, b)}</small>
              </p>
              ${decide(b, b.live!.hash, form, 'Zdejmij i oddaj pieniądze')}
            </article>`
        )}
      </div>
    </section>
    ${
      locked.length
        ? html`<section>
            <h2>Nie kupią banera</h2>
            <table>
              ${locked.map(
                id =>
                  html`<tr>
                    <td>${who(g, id)}</td>
                    <td>
                      <form method="post" action="/admin/odblokuj">
                        ${token(form)}<input type="hidden" name="gracz" value="${id}" /><button>Odblokuj</button>
                      </form>
                    </td>
                  </tr>`
              )}
            </table>
            <p class="male">Po odblokowaniu wystarczy jeden odrzucony baner, żeby blokada wróciła.</p>
          </section>`
        : null
    }
    <section>
      <h2>Wpłaty</h2>
      <table>
        <tr>
          <th>Waluta</th>
          <th>Ostatnie 30 dni</th>
          <th>Razem</th>
        </tr>
        ${income}
      </table>
      <p class="male">Bez zwrotów i zakupów próbnych, przed opłatą Stripe.</p>
    </section>
    <section>
      <h2>Dziennik</h2>
      <table>
        ${diary(40).map(
          w =>
            html`<tr>
              <td>${WHEN.format(new Date(w.at))}</td>
              <td>${w.what}</td>
              <td>${w.baner ? `baner ${w.baner}, ` : ''}gracz ${w.player}</td>
              <td>${w.why ? (POWODY[w.why as Powod] ?? w.why) : ''} ${w.note ?? ''}</td>
            </tr>`
        )}
      </table>
    </section>`
}
