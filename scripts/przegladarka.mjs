// Jedyne miejsce, które otwiera Chrome do zdjęć, filmów i pomiarów. Gra po kliknięciu zamyka mysz w swoim oknie, a Windows
// oddaje jej wtedy prawdziwy kursor nawet bez widocznego okna, czyli zabiera go temu, kto siedzi przy komputerze.
import {chromium} from 'playwright-core'

const bezMyszy = () => {
  Element.prototype.requestPointerLock = () => Promise.reject(new DOMException('Mysz zostaje przy człowieku', 'NotAllowedError'))
}

/** @param {import('playwright-core').LaunchOptions} [options] */
export async function przegladarka(options = {}) {
  const browser = await chromium.launch({channel: 'chrome', ...options})
  const nowy = browser.newContext.bind(browser)
  browser.newContext = async settings => {
    const context = await nowy(settings)
    await context.addInitScript(bezMyszy)
    return context
  }
  browser.newPage = async settings => (await browser.newContext(settings)).newPage()
  return browser
}
