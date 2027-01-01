import {createApp} from 'vue'
import '@fontsource-variable/sofia-sans'
import '@fontsource-variable/sofia-sans-extra-condensed'
import './style.css'
import './analityka.ts'
import App from './App.vue'

// Tablice w świecie są rysowane na płótnie, a ono nie poczeka na czcionkę samo
void Promise.allSettled([
  document.fonts.load('700 24px "Sofia Sans Extra Condensed Variable"', 'ĄĆĘŁŃÓŚŹŻabc123'),
  document.fonts.load('500 16px "Sofia Sans Variable"', 'ąćęłńóśźżabc')
]).then(() => createApp(App).mount('#app'))
