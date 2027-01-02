import {watch} from 'vue'
import {ITEMS} from '../../shared/catalog/rzeczy.ts'
import {MEET_REACH} from '../../shared/handel.ts'
import {tr} from '../../shared/i18n/tlumacz.ts'
import {opisDaru} from '../../shared/dary.ts'
import type {Friend, Sms} from '../../shared/protocol.ts'
import {audio} from '../audio/audio.ts'
import {pad} from '../input/pad.ts'
import {szukamyKogos} from '../sledzenie.ts'
import {act, actions, phone, type Prompt, serverNow, toast, ui} from '../state.ts'
import {oglosZnacznik} from '../trop.ts'
import {prowadz} from '../ui/drogowskaz.ts'
import {world} from '../world.ts'
import type {NowaCecha} from './cecha.ts'
import {siedziZa} from './podwozka.ts'

/** Rozmowa otwarta właśnie na ekranie telefonu: jej wiadomości nie dzwonią, bo i tak je widać */
export const talk = {with: null as number | null}

/** Wiadomość jednym wierszem: na liście rozmów i w dymku na ekranie */
export function trescSms({text, dar, mine}: Sms): string {
  if (!dar) return text
  if (dar.t === 'zdjecie') return tr('Zdjęcie')
  return mine ? tr('Paczka: {co}', {co: opisDaru(dar)}) : tr('Prezent: {co}', {co: opisDaru(dar)})
}

const POLL_MS = 4000
/** Tyle po zaproszeniu guzik nie wraca: teraz kolej na drugą osobę */
const CZEKA_MS = 60_000

const cenaTelefonu = ITEMS.get('telefon')!.price

/** Bez telefonu nikogo się nie doda, więc guzik mówi dlaczego i od razu prowadzi po telefon. Druga osoba dowiaduje się od serwera. */
async function najpierwTelefon(player: number, kto: string): Promise<void> {
  void actions.act({t: 'zapros', player})
  toast(tr('Znajomych dodaje się telefonem za {cena:zl}. {kto} już wie, że chcesz.', {cena: cenaTelefonu, kto}))
  const sklep = await act({t: 'najblizszy-salon', what: 'telefon'})
  if (sklep?.place) prowadz(sklep.place)
}

/** Pyta o cały telefon od nowa: po wejściu do gry i po zerwanym połączeniu */
export async function refreshPhone(read?: number): Promise<void> {
  const result = await actions.act({t: 'telefon', ...(read !== undefined && {read})})
  if (result.ok && result.phone) phone.state = result.phone
}

/** Telefon i znajomi */
export const telefon: NowaCecha = ({self}) => {
  watch(
    () => ui.phase,
    phase => {
      if (phase !== 'gra') return
      void refreshPhone()
      oglosZnacznik()
    },
    {immediate: true}
  )

  phone.ring = (sms, from) => {
    if (talk.with === sms.with) {
      void actions.act({t: 'telefon', read: sms.with})
      audio.play('ui-klik', {volume: 0.5})
      return
    }
    audio.play('sms')
    pad.wzor('moneta')
    const tresc = trescSms(sms)
    toast(`${from}: ${tresc.length > 70 ? `${tresc.slice(0, 68)}…` : tresc}`)
  }
  watch(
    () => phone.state?.asks.length ?? 0,
    (now, before) => {
      if (now > before) audio.play('telefon')
    }
  )

  /** Kiedy kogo zaproszono */
  const wyslane = new Map<number, number>()

  // Gdzie są znajomi, trzeba wiedzieć tylko wtedy, gdy ktoś na nich patrzy
  let asked = 0
  const poll = async (now: number): Promise<void> => {
    asked = now
    const result = await actions.act({t: 'gdzie-znajomi'})
    if (result.ok && result.friends && phone.state) phone.state.friends = result.friends
  }

  return {
    offers() {
      const {me} = ui
      const state = phone.state
      if (!me || !state || ui.tool || me.riding !== null || me.auto !== null || me.statek !== null) return []
      const out: Prompt[] = []
      // W tłumie zaprasza się tego, kto stoi najbliżej
      let obok: {id: number; name: string} | null = null
      let near = MEET_REACH - 0.4
      for (const w of world.players.values()) {
        const {id, name} = w.info
        const far = Math.hypot(w.x - self.x, w.y - self.y)
        if (id === me.id || w.info.riding !== null || far > MEET_REACH - 0.4) continue
        if (state.friends.some(f => f.id === id) || state.blocked.some(f => f.id === id)) continue
        if (state.asks.some((f: Friend) => f.id === id)) {
          if (out.length) continue
          out.push(
            {
              id: `numer${id}`,
              icon: 'gotowe',
              text: tr('Przyjmij numer: {kto}', {kto: name}),
              run: () => void act({t: 'przyjmij', player: id, ok: true})
            },
            {id: `numer-nie${id}`, icon: 'zamknij', text: tr('Nie teraz'), run: () => void act({t: 'przyjmij', player: id, ok: false})}
          )
        } else if (far < near && serverNow() - (wyslane.get(id) ?? 0) > CZEKA_MS) {
          near = far
          obok = {id, name}
        }
      }
      if (!obok) return out
      const {id, name} = obok
      const wozi = siedziZa(id)
      out.push({
        id: `telefon${id}`,
        icon: 'telefon',
        text: !me.phone
          ? tr('Dodaj do znajomych: telefon {cena:zl}', {cena: cenaTelefonu})
          : wozi
            ? tr('Dodaj do znajomych i jedź razem: {kto}', {kto: name})
            : tr('Dodaj do znajomych: {kto}', {kto: name}),
        run: async () => {
          if (!me.phone) return najpierwTelefon(id, name)
          if (!(await act({t: 'zapros', player: id}))) return
          wyslane.set(id, serverNow())
          toast(
            wozi
              ? tr('Numer podany. Gdy {kto} go przyjmie, pojedziecie razem.', {kto: name})
              : tr('Numer podany. Teraz kolej na: {kto}', {kto: name})
          )
        }
      })
      return out
    },

    update(f) {
      const kind = ui.panel?.kind
      if ((kind === 'mapa' || kind === 'telefon' || szukamyKogos()) && f.now - asked > POLL_MS && phone.state?.friends.length) void poll(f.now)
    }
  }
}
