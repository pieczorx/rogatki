import {Mesh, type Sprite} from 'three'
import {watch} from 'vue'
import {REACH} from '../../shared/balance.ts'
import {buildingType} from '../../shared/catalog/buildings.ts'
import type {Point} from '../../shared/geo.ts'
import {tr} from '../../shared/i18n/tlumacz.ts'
import {plotAt, priceOf, sellable} from '../../shared/ziemia.ts'
import {bramkaPod} from '../bramki.ts'
import {Shape, WORLD} from '../render/kit.ts'
import {label, type LabelStyle, setLabel, sizeLabel} from '../render/labels.ts'
import {ownerColor} from '../render/town.ts'
import {type Sign, signsNear} from '../render/ziemia.ts'
import {openPanel, type Prompt, ui} from '../state.ts'
import {panelBramki} from '../transport.ts'
import {world} from '../world.ts'
import type {NowaCecha} from './cecha.ts'

/** Tabliczki dalej niż tyle pól od środka obrazu i tak są nieczytelne */
const SEEN = 46
const MOST = 48
/** Na tabliczce z ceną ważna jest cena, a własnych działek nie trzeba podpisywać krajem */
const flagFor = (s: Sign): string | undefined => (s.price === null && s.owner !== ui.me?.id ? s.ownerCountry : undefined)

interface Board {
  sign: Sign
  text: string
  style: LabelStyle
  sprite: Sprite
  stake: Mesh
}

/** Działki i budynki: tabliczki właścicieli, panel działki, podpowiedzi przy budynku */
export const ziemia: NowaCecha = ({scene, self, view}) => {
  // Zgoda znajomego zmienia napisy na jego tabliczkach
  watch(
    () => ui.me?.pozwalaja.join(),
    () => (stale = true)
  )
  const boards: Board[] = []
  const stake = new Shape().look({season: 'odsniezany'}).box(0, -0.05, 0, 0.05, 0.42, 0.05, '#7a5636', {taper: 0.85}).build()
  let stale = true
  let next = 0
  let from = {x: NaN, y: NaN}
  for (const name of ['parcels', 'building', 'building-gone', 'chunk', 'chunk-gone', 'tiles'] as const) world.on(name, () => (stale = true))

  const drop = (b: Board): void => {
    scene.remove(b.sprite, b.stake)
    b.sprite.material.dispose()
  }

  /** Napisy i kołki przestawia się tylko wtedy, gdy coś się zmieniło, bo w dużym mieście są ich dziesiątki */
  function refresh(x: number, y: number): void {
    const signs = signsNear(x, y, SEEN)
      .sort((a, b) => Math.hypot(a.x - x, a.y - y) - Math.hypot(b.x - x, b.y - y))
      .slice(0, MOST)
    while (boards.length > signs.length) drop(boards.pop()!)
    for (const [i, sign] of signs.entries()) {
      const mine = sign.owner === ui.me?.id
      const text =
        sign.price !== null
          ? tr('NA SPRZEDAŻ {cena:zl}', {cena: sign.price})
          : mine
            ? tr('Moje')
            : world.moge(sign.owner)
              ? tr('{kto}: buduj śmiało', {kto: sign.ownerName})
              : sign.ownerName
      const style: LabelStyle = sign.price === null ? 'dzialka' : 'oferta'
      const color = ownerColor(sign.owner)
      let b = boards[i]
      if (!b) {
        const post = new Mesh(stake, WORLD)
        post.castShadow = true
        boards.push((b = {sign, text, style, sprite: label(text, style, color), stake: post}))
        scene.add(b.sprite, b.stake)
      }
      Object.assign(b, {sign, text, style})
      setLabel(b.sprite, text, style, color)
      b.stake.position.set(sign.x, Math.max(0, world.ground(sign.x, sign.y)), sign.y)
    }
  }

  const offers = (): Prompt[] => {
    const {me} = ui
    if (!me || me.riding !== null || me.auto !== null || me.statek !== null || ui.tool) return []
    const out: Prompt[] = []
    const {x, y} = self
    const plot = plotAt(x, y)
    const here = world.parcel(plot)
    const standing = world.buildingsOn(plot)
    const near = standing.find(b => {
      const {size} = buildingType(b.type)
      return b.owner === me.id && Math.hypot(b.x + size / 2 - x, b.y + size / 2 - y) < REACH + size / 2 - 0.5
    })
    if (near)
      out.push({
        id: `budynek${near.id}`,
        icon: 'budynki',
        text: tr(buildingType(near.type).name),
        run: () => openPanel({kind: 'budynek', id: near.id})
      })
    else if (here && world.moge(here.owner) && !standing.length)
      out.push({id: 'stawiaj', icon: 'budynki', text: tr('Postaw tu coś'), run: () => openPanel({kind: 'budynki'})})
    if (here?.owner === me.id) {
      out.push({id: 'dzialka', icon: 'granica', text: tr('Twoja działka'), run: () => openPanel({kind: 'dzialka', plot})})
      return out
    }
    if (!sellable(world, plot)) return out
    const price = priceOf(world, plot)
    // Na pustkowiu wszystko jest na sprzedaż, więc przypominanie o tym co krok byłoby reklamą
    if (price === null || (!here && !world.townAt(Math.floor(x), Math.floor(y)))) return out
    out.push({id: 'dzialka', icon: 'granica', text: tr('Działka: {cena:zl}', {cena: price}), run: () => openPanel({kind: 'dzialka', plot})})
    return out
  }

  const select = (at: Point): boolean => {
    const board = boards.find(b => Math.hypot(b.sign.x - at.x, b.sign.y - at.y) < 0.8)
    if (board) {
      openPanel({kind: 'dzialka', plot: board.sign.plot})
      return true
    }
    // Bramka stoi w ścianie, więc pyta się o nią przed budynkiem, a przystanki są jeszcze dalej w kolejce
    const {x: okoX, y: h, z: okoY} = view.stage.camera.position
    const bramka = bramkaPod(at.x, at.y, {x: okoX, y: okoY, h})
    const ustawienia = bramka && panelBramki(bramka)
    if (ustawienia) {
      openPanel(ustawienia)
      return true
    }
    const [x, y] = [Math.floor(at.x), Math.floor(at.y)]
    const b = world.buildingsAt(x, y).find(q => q.solid)?.b
    if (b) {
      openPanel({kind: 'budynek', id: b.id})
      return true
    }
    // Klik w gołą ziemię to zawsze spacer, bo pierwszy tor kupuje działki po drodze i wzdłuż niego nie dałoby się przejść.
    // Panel działki otwiera jej tabliczka, podpowiedź i narzędzie Ziemia.
    return false
  }

  return {
    offers,
    select,
    update({now, x, y, grow}) {
      if ((stale && now > next) || Math.hypot(x - from.x, y - from.y) > 8 || Number.isNaN(from.x)) {
        stale = false
        next = now + 400
        from = {x, y}
        refresh(x, y)
      }
      for (const b of boards) {
        // Trzyma napis w pamięci tekstur, dopóki go widać
        setLabel(b.sprite, b.text, b.style, ownerColor(b.sign.owner), flagFor(b.sign))
        sizeLabel(b.sprite, grow)
        b.sprite.position.set(b.sign.x, b.stake.position.y + 0.3 + b.sprite.scale.y * 0.5, b.sign.y)
      }
    }
  }
}
