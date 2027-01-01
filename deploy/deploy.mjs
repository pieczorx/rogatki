/**
 * Wdrożenie: buduje obraz na tym komputerze, wysyła go przez ssh i podmienia działającą wersję.
 *   node deploy/deploy.mjs [--tylko-obraz]
 * Świat leży w /opt/wykolejka/dane i przeżywa podmianę. Przed nią powstaje kopia, a gdy nowa wersja nie wstanie, wraca poprzednia.
 * Pierwsze wdrożenie pod nową nazwą samo przenosi świat z /opt/rogatki, ale dopiero wtedy, gdy nowa domena już działa.
 */
import {spawn, spawnSync} from 'node:child_process'
import {readFileSync} from 'node:fs'
import {createGzip} from 'node:zlib'

const HOST = process.env.DEPLOY_HOST ?? 'debian@57.131.192.5'
const DIRECTORY = '/opt/wykolejka'
const STARY = '/opt/rogatki'
const ADRES = 'https://wykolejka.pl'
const tag = new Date().toISOString().replaceAll(/[-:T]/g, '').slice(0, 12)

function run(command, args, options = {}) {
  const {status, stdout} = spawnSync(command, args, {
    stdio: ['pipe', options.quiet ? 'pipe' : 'inherit', 'inherit'],
    encoding: 'utf8',
    ...options
  })
  if (status !== 0) throw new Error(`${command} ${args.slice(0, 3).join(' ')}… skończyło się błędem ${status}`)
  return stdout
}
const remote = (script, options) =>
  run('ssh', ['-o', 'BatchMode=yes', HOST, 'bash -s'], {input: `set -euo pipefail\n${script}`, ...options})

const text = file => readFileSync(file, 'utf8').replaceAll('\r\n', '\n')

/** Obraz idzie spakowaną rurą prosto do Dockera na serwerze, bez pliku po drodze i bez rejestru */
const ship = image =>
  new Promise((resolve, reject) => {
    const save = spawn('docker', ['save', image], {stdio: ['ignore', 'pipe', 'inherit']})
    const load = spawn('ssh', ['-o', 'BatchMode=yes', HOST, 'gunzip | docker load'], {stdio: ['pipe', 'inherit', 'inherit']})
    save.stdout.pipe(createGzip({level: 4})).pipe(load.stdin)
    save.once('exit', code => code && reject(new Error('docker save się nie udało')))
    load.once('exit', code => (code ? reject(new Error('docker load na serwerze się nie udało')) : resolve()))
  })

const gdzie = remote(`[ -d ${DIRECTORY} ] && echo nowy || { [ -d ${STARY} ] && echo stary || echo brak; }`, {quiet: true}).trim()
const przeprowadzka = gdzie === 'stary' && !process.argv.includes('--tylko-obraz')
if (przeprowadzka) {
  // Stary adres odsyła graczy na nowy. Gdyby nowy nie działał, nikt nie wszedłby do gry, więc sprawdzamy go, zanim cokolwiek się zmieni.
  console.log(`Przeprowadzka z ${STARY}: najpierw domena i certyfikat`)
  run('ssh', ['-o', 'BatchMode=yes', HOST, 'bash -s'], {input: text('deploy/domena.sh')})
  const stan = await fetch(`${ADRES}/api/stan`)
  if (!stan.ok) throw new Error(`${ADRES} odpowiada błędem ${stan.status}, więc niczego nie przenoszę`)
}

run('docker', ['build', '--platform', 'linux/amd64', '-f', 'deploy/Dockerfile', '-t', `wykolejka:${tag}`, '.'])
if (process.argv.includes('--tylko-obraz')) {
  console.log(`Obraz gotowy: wykolejka:${tag}`)
  process.exit(0)
}

await ship(`wykolejka:${tag}`)
if (przeprowadzka)
  // Obraz dostaje drugą nazwę, żeby było do czego wrócić, gdyby nowa wersja nie wstała
  remote(`cd ${STARY}
stara=$(grep ^TAG= .env | cut -d= -f2)
docker tag "rogatki:$stara" "wykolejka:$stara"
docker compose down --timeout 30
cd /
sudo mv ${STARY} ${DIRECTORY}`)
remote(`sudo mkdir -p ${DIRECTORY}/dane ${DIRECTORY}/kopie && sudo chown debian:debian ${DIRECTORY} ${DIRECTORY}/kopie && sudo chown 1000:1000 ${DIRECTORY}/dane
cat > ${DIRECTORY}/compose.yml <<'PLIK'\n${text('deploy/compose.yml').trimEnd()}\nPLIK
# W .env mieszkają też klucze do logowania i kasy: dopisujemy najwyżej brakujący TAG, a treści nigdy nie wypisujemy
touch ${DIRECTORY}/.env && chmod 600 ${DIRECTORY}/.env
grep -q ^TAG= ${DIRECTORY}/.env || printf '\\nTAG=brak\\n' >> ${DIRECTORY}/.env`)
const before = remote(`grep ^TAG= ${DIRECTORY}/.env | cut -d= -f2`, {quiet: true}).trim()

// Kopia zatrzymanego świata jest zawsze spójna; zostaje siedem ostatnich
if (before !== 'brak')
  remote(`cd ${DIRECTORY}
docker compose stop
tar czf kopie/${tag}.tgz dane
ls -1 kopie | sort -r | tail -n +8 | xargs -r -I{} rm "kopie/{}"`)
const use = version =>
  remote(`cd ${DIRECTORY}
sed -i 's/^TAG=.*/TAG=${version}/' .env
docker compose up -d --wait --wait-timeout 60`)
try {
  use(tag)
} catch (error) {
  remote(`cd ${DIRECTORY} && docker compose logs --tail 40 || true`)
  if (before !== 'brak') {
    console.error(`Nowa wersja nie wstała, wracam do ${before} razem ze światem sprzed podmiany`)
    remote(`cd ${DIRECTORY} && docker compose stop && rm -rf dane/* && tar xzf kopie/${tag}.tgz`)
    use(before)
  }
  throw error
} finally {
  // Nginx ma od teraz kierować do kontenera pod nową nazwą, także wtedy, gdy wróciła poprzednia wersja
  if (przeprowadzka) run('ssh', ['-o', 'BatchMode=yes', HOST, 'bash -s'], {input: text('deploy/domena.sh')})
}
// Zostają trzy ostatnie wersje, żeby było do czego wrócić
remote('docker images wykolejka --format "{{.Tag}}" | sort -r | tail -n +4 | xargs -r -I{} docker rmi "wykolejka:{}" > /dev/null || true')
if (przeprowadzka) remote('docker images rogatki --format "{{.Tag}}" | xargs -r -I{} docker rmi "rogatki:{}" > /dev/null || true')
console.log(`Działa wersja ${tag}`)
