import type {Wersja} from '../typy.ts'
import cele from './cele.ts'
import poziom from './poziom.ts'
import zjawiska from './zjawiska.ts'
import ruch from './ruch.ts'
import swiat from './swiat.ts'

export default {
  id: '0.12',
  nazwa: 'Cele bez końca, sekrety i tornado',
  dzien: '2027-01-02',
  opis: 'Cele już się nie kończą, po kliknięciu w poziom widać, jak go podnieść, a w świecie czekają sekrety i groźna pogoda.',
  nowosci: [...cele, ...poziom, ...zjawiska, ...ruch, ...swiat]
} satisfies Wersja
