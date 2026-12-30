// Zapisuje muzykę do plików wav, żeby dało się ją ocenić w earshot:
//   node scripts/dzwieki/nagraj.mjs <adres Vite> <folder> [sekundy] [utwór,utwór]
import {writeFileSync} from 'node:fs'
import {join} from 'node:path'
import {przegladarka} from '../przegladarka.mjs'

const [url, folder, seconds = '60', moods = 'start,spacer,budowa,jazda,noc'] = process.argv.slice(2)
if (!url || !folder) throw new Error('Użycie: node scripts/dzwieki/nagraj.mjs <adres Vite> <folder> [sekundy] [utwory]')

function wav(samples) {
  const head = Buffer.alloc(44)
  head.write('RIFF', 0)
  head.writeUInt32LE(36 + samples.length, 4)
  head.write('WAVEfmt ', 8)
  head.writeUInt32LE(16, 16)
  head.writeUInt16LE(1, 20)
  head.writeUInt16LE(2, 22)
  head.writeUInt32LE(48_000, 24)
  head.writeUInt32LE(48_000 * 4, 28)
  head.writeUInt16LE(4, 32)
  head.writeUInt16LE(16, 34)
  head.write('data', 36)
  head.writeUInt32LE(samples.length, 40)
  return Buffer.concat([head, samples])
}

const browser = await przegladarka({channel: 'chrome'})
try {
  const page = await browser.newPage()
  page.on('pageerror', e => console.log('[błąd strony]', e.message))
  await page.goto(`${url}/studio/dzwieki.html`, {waitUntil: 'load'})
  await page.waitForFunction('window.nagraj')
  for (const mood of moods.split(',')) {
    const data = await page.evaluate(([m, s]) => window.nagraj(m, s), [mood, Number(seconds)])
    writeFileSync(join(folder, `${mood}.wav`), wav(Buffer.from(data, 'base64')))
    console.log(mood)
  }
} finally {
  await browser.close()
}
