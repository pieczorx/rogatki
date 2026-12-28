import {autoType} from '../../../shared/catalog/auta.ts'
import {AUTO_LONG} from '../../../shared/skala.ts'
import {Shape} from '../kit.ts'

/** Model auta: przód w +X, koła na y = 0, środek w (0, 0). Po `id` widać, co to za auto. */
export function autoModel(id: string, color: string): Shape {
  const type = autoType(id)
  const s = new Shape()
  const long = type.body === 'van' ? AUTO_LONG * 1.15 : AUTO_LONG
  s.box(0, 0.05, 0, long, 0.1, 0.24, color)
  s.box(-0.02, 0.15, 0, long * 0.55, 0.09, 0.21, color)
  return s
}
