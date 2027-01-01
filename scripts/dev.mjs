// Gra jednym poleceniem: serwer świata i Vite razem. `npm run dev`, a dla telefonu w tej samej sieci `npm run dev -- --lan`.
import {spawn} from 'node:child_process'
import {createServer} from 'node:net'
import {networkInterfaces} from 'node:os'

const lan = process.argv.includes('--lan')

const free = (port, host) =>
  new Promise(resolve => {
    const probe = createServer()
    probe.once('error', error => resolve(error.code === 'EADDRNOTAVAIL'))
    probe.listen(port, host, () => probe.close(() => resolve(true)))
  })
/** Windows pozwala zająć ten sam port osobno dla IPv4, IPv6 i wszystkich adresów, więc trzeba zapytać o każdy */
async function works(port) {
  for (const host of ['::', '0.0.0.0', '127.0.0.1', '::1']) if (!(await free(port, host))) return false
  return true
}

/** Windows co restart rezerwuje inne zakresy portów, więc stały numer kiedyś by nie zadziałał */
async function freePort(wanted, taken) {
  for (let port = wanted; port < wanted + 2000; port += 37) if (port !== taken && (await works(port))) return port
  throw new Error('Nie ma wolnego portu')
}

const game = process.env.VITE_PORT ? Number(process.env.VITE_PORT) : await freePort(4700)
const server = process.env.SERVER_PORT ? Number(process.env.SERVER_PORT) : await freePort(4701, game)
// Z telefonu też wchodzi się przez Vite, więc sam serwer nie musi być widoczny w sieci
const env = {HOST: '127.0.0.1', ...process.env, SERVER_PORT: String(server), VITE_PORT: String(game), FORCE_COLOR: '1'}

const children = []
let closing = false
function stop(code = 0) {
  if (closing) return
  closing = true
  process.exitCode = code
  for (const child of children) child.kill()
}

function run(name, color, args) {
  const child = spawn(process.execPath, args, {env, stdio: ['ignore', 'pipe', 'pipe']})
  children.push(child)
  for (const stream of [child.stdout, child.stderr]) {
    let rest = ''
    stream.setEncoding('utf8').on('data', text => {
      const lines = (rest + text).split('\n')
      rest = lines.pop()
      for (const line of lines) if (line.trim()) console.log(`\x1b[${color}m${name}\x1b[0m ${line}`)
    })
  }
  child.on('exit', code => stop(code ?? 0))
}

run('serwer', 33, ['--watch-path=src/server', '--watch-path=src/shared', 'src/server/index.ts'])
run('klient', 36, ['node_modules/vite/bin/vite.js', '--clearScreen', 'false', ...(lan ? ['--host'] : [])])

const addresses = lan
  ? Object.values(networkInterfaces())
      .flat()
      .filter(n => n.family === 'IPv4' && !n.internal)
      .map(n => `http://${n.address}:${game}`)
  : []
console.log(`\n  Wykolejka: http://localhost:${game}\n${addresses.map(a => `  Telefon: ${a}\n`).join('')}`)

process.on('SIGINT', () => stop())
process.on('SIGTERM', () => stop())
