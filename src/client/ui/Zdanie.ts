import type {FunctionalComponent} from 'vue'

/**
 * Zdanie z wyróżnionym kawałkiem. Co w tłumaczeniu stoi w nawiasach kwadratowych, trafia do slotu,
 * więc każdy język sam decyduje, gdzie w zdaniu wypada pogrubiona liczba.
 *
 *   <Zdanie v-slot="{t}" :t="tr('Dostawa: [{cena}]', {cena})"><b>{{ t }}</b></Zdanie>
 */
const Zdanie: FunctionalComponent<{t: string}, [], {default: (props: {t: string}) => unknown}> = ({t}, {slots}) =>
  t.split(/\[(.*?)\]/).map((part, i) => (i % 2 ? slots.default({t: part}) : part))
Zdanie.props = ['t']

export default Zdanie
