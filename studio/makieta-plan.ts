import {createApp} from 'vue'
import type {Scene} from 'three'
import type {Point} from '../src/shared/geo.ts'
import {PLANNERS} from '../src/client/plany/index.ts'
import type {Idea, PlanContext, Planner} from '../src/client/plany/plan.ts'
import {Overlay} from '../src/client/render/overlay.ts'
import {type BuildTool, kladzenie, type Me, ui} from '../src/client/state.ts'

/**
 * Narzędzie w ręku na makiecie: ten sam podgląd i ta sama karta, co w grze.
 * ?narzedzie={"kind":"droga","road":6,"przekroj":8}&od=24,20&do=60,20 i do tego &karta=1, &poziom=9, &most=kamienny
 */
export async function planNaMakiecie(query: URLSearchParams, scene: Scene, me: number): Promise<(grow: number, time: number) => void> {
  const tool = JSON.parse(query.get('narzedzie')!) as BuildTool
  const punkt = (name: string): Point | null => {
    const [x, y] = (query.get(name) ?? '').split(',').map(Number)
    return x === undefined || y === undefined || Number.isNaN(y) ? null : {x, y}
  }
  const level = Number(query.get('poziom') ?? 30)
  const depot = {cegly: 999, deski: 999, drewno: 999, stal: 999, szklo: 999}
  ui.me = {id: me, money: 5e6, xp: 0, level, items: {}, stats: {}, plots: 0, pozwalaja: [], riding: null, depot} as unknown as Me
  ui.tool = tool
  kladzenie.most = query.get('most')
  const hover = punkt('do')!
  const plan = PLANNERS[tool.kind] as Planner<BuildTool['kind']>
  const context: PlanContext = {
    start: punkt('od'),
    hover,
    exact: {x: hover.x + 0.5, y: hover.y + 0.5},
    near: () => true,
    fail: (draft, error, more) => ({
      draft,
      plan: {cost: null, length: 0, bridges: 0, tunnels: 0, crossings: 0, started: true, ...more, error},
      actions: null
    })
  }
  const idea: Idea = plan(tool, context)
  ui.plan = idea.plan
  ui.phase = 'gra'
  if (query.has('karta')) {
    await import('../src/client/style.css')
    const {default: Plan} = await import('../src/client/ui/Plan.vue')
    const {uklad} = await import('../src/client/ui/uklad.ts')
    const miejsce = document.body.appendChild(document.createElement('div'))
    // Te same klasy co w grze, bo na telefonie karta ma inny układ
    miejsce.classList.toggle('ciasno', uklad.ciasno)
    miejsce.classList.toggle('lezy', uklad.lezy)
    miejsce.style.cssText = 'position:fixed;left:50%;bottom:18px;translate:-50% 0;z-index:2'
    createApp(Plan).mount(miejsce)
  }
  const overlay = new Overlay(scene)
  return (grow, time) => overlay.show(idea.draft, grow, time)
}
