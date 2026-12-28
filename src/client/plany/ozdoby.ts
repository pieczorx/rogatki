import {tr} from '../../shared/i18n/tlumacz.ts'
import type {Planner} from './plan.ts'

export const planOzdoba: Planner<'ozdoba'> = (_tool, c) => c.fail({}, tr('Tego jeszcze nie ma w grze'))
