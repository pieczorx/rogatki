import {reactive} from 'vue'

/** Własny wypadek na ekranie: podpis, rachunek i ciemność, w której postać wraca do domu */
export const crash = reactive({
  on: false,
  /** Obraz jest czarny: kamera i świat przestawiają się na dom */
  dark: false,
  line: '',
  bill: 0,
  dropped: 0
})
