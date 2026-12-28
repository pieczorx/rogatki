import {watch} from 'vue'
import {MEET_REACH} from '../../shared/handel.ts'
import {tr} from '../../shared/i18n/tlumacz.ts'
import type {Friend} from '../../shared/protocol.ts'
import {audio} from '../audio/audio.ts'
import {pad} from '../input/pad.ts'
import {act, actions, phone, type Prompt, toast, ui} from '../state.ts'
import {world} from '../world.ts'
import type {NowaCecha} from './cecha.ts'

/** Rozmowa otwarta właśnie na ekranie telefonu: jej wiadomości nie dzwonią, bo i tak je widać */
export const talk = {with: null as number | null}

const POLL_MS = 4000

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
      if (phase === 'gra') void refreshPhone()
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
    toast(`${from}: ${sms.text.length > 70 ? `${sms.text.slice(0, 68)}…` : sms.text}`)
  }
  watch(
    () => phone.state?.asks.length ?? 0,
    (now, before) => {
      if (now > before) audio.play('telefon')
    }
  )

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
      for (const w of world.players.values()) {
        const {id, name} = w.info
        if (id === me.id || w.info.riding !== null || Math.hypot(w.x - self.x, w.y - self.y) > MEET_REACH - 0.4) continue
        const asks = state.asks.some((f: Friend) => f.id === id)
        if (state.friends.some(f => f.id === id) || (!asks && !me.phone) || state.blocked.some(f => f.id === id)) continue
        out.push(
          asks
            ? {
                id: `telefon${id}`,
                icon: 'gotowe',
                text: tr('Przyjmij numer: {kto}', {kto: name}),
                run: () => void act({t: 'przyjmij', player: id, ok: true})
              }
            : {
                id: `telefon${id}`,
                icon: 'telefon',
                text: tr('Wymień się numerem: {kto}', {kto: name}),
                run: async () => {
                  if (await act({t: 'zapros', player: id})) toast(tr('Numer podany. Teraz kolej na: {kto}', {kto: name}))
                }
              }
        )
        if (out.length === 2) break
      }
      return out
    },

    update(f) {
      const kind = ui.panel?.kind
      if ((kind === 'mapa' || kind === 'telefon') && f.now - asked > POLL_MS && phone.state?.friends.length) void poll(f.now)
    }
  }
}
