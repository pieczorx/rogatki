import type {Naglowki} from './czysto.ts'

/** Kto przyszedł i skąd, odczytane z samych nagłówków. Czyste funkcje, więc wszystko da się sprawdzić w testach. */

type Lista = readonly (readonly [string, RegExp])[]
const znajdz = (list: Lista, text: string): string => list.find(([, what]) => what.test(text))?.[0] ?? ''

// --- Boty ---

const BOTY: Lista = [
  ['Googlebot', /Googlebot|Google-InspectionTool|GoogleOther|Storebot-Google|AdsBot-Google|Mediapartners-Google/i],
  ['Google (inne)', /Google-Read-Aloud|Google-Site-Verification|FeedFetcher-Google|APIs-Google|Google-Extended/i],
  ['Bing', /bingbot|BingPreview|msnbot|adidxbot/i],
  ['Yandex', /YandexBot|YandexImages|YandexMobileBot|YandexRenderResourcesBot/i],
  ['DuckDuckGo', /DuckDuckBot|DuckAssistBot/i],
  ['Baidu', /Baiduspider/i],
  ['Apple', /Applebot/i],
  ['Seznam', /SeznamBot/i],
  ['Facebook', /facebookexternalhit|facebookcatalog|meta-external/i],
  ['WhatsApp', /WhatsApp/i],
  ['X (Twitter)', /Twitterbot/i],
  ['LinkedIn', /LinkedInBot/i],
  ['Slack', /Slackbot|Slack-ImgProxy/i],
  ['Discord', /Discordbot/i],
  ['Telegram', /TelegramBot/i],
  ['Skype i Teams', /SkypeUriPreview|MicrosoftPreview/i],
  ['OpenAI', /GPTBot|ChatGPT-User|OAI-SearchBot/i],
  ['Anthropic', /ClaudeBot|Claude-User|Claude-SearchBot|anthropic-ai/i],
  ['Perplexity', /PerplexityBot|Perplexity-User/i],
  ['Common Crawl', /CCBot/i],
  ['ByteDance', /Bytespider/i],
  ['Amazon', /Amazonbot/i],
  ['Ahrefs', /AhrefsBot|AhrefsSiteAudit/i],
  ['Semrush', /SemrushBot|SiteAuditBot/i],
  ['Majestic', /MJ12bot/i],
  ['Moz', /DotBot|rogerbot/i],
  ['Huawei (Petal)', /PetalBot/i],
  ['Censys', /Censys/i],
  ['Shodan i skanery portów', /Shodan|zgrab|masscan|Nmap|InternetMeasurement|Expanse|Palo Alto/i],
  ['Pilnowanie strony', /UptimeRobot|Pingdom|StatusCake|BetterUptime|Better Stack|Site24x7|uptime-kuma/i],
  ['Lighthouse', /Lighthouse|PageSpeed/i],
  ['Przeglądarka bez okna', /HeadlessChrome|PhantomJS|Puppeteer|Playwright/i],
  [
    'Skrypt',
    /curl\/|Wget|python-requests|python-urllib|aiohttp|httpx|Go-http-client|node-fetch|axios\/|undici|Java\/|okhttp|libwww-perl|Scrapy|HTTPie|Postman/i
  ]
]
const PEWNIE_BOT = /bot\b|bot\/|crawl|spider|slurp|scanner|fetcher|preview|monitor|checker|validator|archiver/i
/** Takich adresów nie ma tu i nie było: pyta o nie tylko ktoś, kto szuka dziur */
const WLAM =
  /\.(?:php\d?|asp|aspx|jsp|cgi|env|sql|bak|ini|ya?ml)$|^\/(?:wp-|wordpress|phpmyadmin|vendor\/|cgi-bin|\.git|\.env|\.aws|\.vscode|actuator|solr|boaform)/i

/** Nazwa bota albo pusty napis, gdy to zwykła przeglądarka */
export function bot(agent: string): string {
  if (!agent.trim()) return 'Bez przedstawienia się'
  return znajdz(BOTY, agent) || (PEWNIE_BOT.test(agent) ? 'Inny bot' : '')
}
export const wlamywacz = (sciezka: string): boolean => WLAM.test(sciezka)

// --- Urządzenie ---

const PRZEGLADARKI = [
  ['Edge', /Edg(?:e|A|iOS)?\/(\d+)/],
  ['Opera', /(?:OPR|Opera)\/(\d+)/],
  ['Samsung Internet', /SamsungBrowser\/(\d+)/],
  ['Firefox', /(?:Firefox|FxiOS)\/(\d+)/],
  ['Chrome', /(?:Chrome|CriOS)\/(\d+)/],
  ['Safari', /Version\/(\d+).*Safari/]
] as const
const SYSTEMY: Lista = [
  ['iOS', /iPhone|iPad|iPod/],
  ['Android', /Android/],
  ['Windows', /Windows/],
  ['macOS', /Mac OS X/],
  ['ChromeOS', /CrOS/],
  ['Linux', /Linux/]
]

export interface Urzadzenie {
  urzadzenie: 'telefon' | 'tablet' | 'komputer'
  przegladarka: string
  system: string
}

export function opisz(agent: string): Urzadzenie {
  const [nazwa, wzor] = PRZEGLADARKI.find(([, what]) => what.test(agent)) ?? []
  const wersja = wzor?.exec(agent)?.[1]
  const tablet = /iPad|Tablet/i.test(agent) || (/Android/.test(agent) && !/Mobile/.test(agent))
  return {
    urzadzenie: tablet ? 'tablet' : /Mobi|iPhone|iPod|Android/.test(agent) ? 'telefon' : 'komputer',
    przegladarka: nazwa ? `${nazwa} ${wersja}` : 'inna',
    system: znajdz(SYSTEMY, agent) || 'inny'
  }
}

/** Pierwszy język z nagłówka, na przykład `pl`; pusty, gdy przeglądarka nic nie mówi */
export const jezyk = (n: Naglowki): string => /^\s*([a-z]{2,3})\b/i.exec(n['accept-language'] ?? '')?.[1]?.toLowerCase() ?? ''
/** Wszystkie języki po kolei, do zgadywania kraju */
export const jezyki = (n: Naglowki): string[] =>
  (n['accept-language'] ?? '')
    .split(',')
    .slice(0, 8)
    .map(part => part.split(';')[0]!.trim())
    .filter(Boolean)

// --- Skąd przyszedł ---

export const KANALY = {
  email: 'E-mail',
  'platne-szukanie': 'Płatne wyszukiwanie',
  'platne-spolecznosci': 'Płatne media społecznościowe',
  szukanie: 'Wyszukiwarki',
  spolecznosci: 'Media społecznościowe',
  kampania: 'Kampanie',
  polecenie: 'Inne strony',
  wprost: 'Wejście wprost',
  wewnatrz: 'Wewnątrz serwisu'
} as const
export type Kanal = keyof typeof KANALY

const SZUKAJKI = /(?:^|\.)(?:google|bing|yahoo|duckduckgo|ecosia|yandex|baidu|startpage|qwant|seznam|naver)\.|^search\.brave\.com/i
const SPOLECZNOSCI =
  /(?:^|\.)(?:facebook|fb|instagram|twitter|linkedin|lnkd|tiktok|pinterest|reddit|youtube|snapchat|threads|mastodon|telegram|whatsapp|discord|discordapp|twitch|wykop|vk)(?:\.|$)|^(?:t\.co|x\.com|youtu\.be|bsky\.app)$/i
const POCZTA = /(?:^|\.)(?:mail|outlook|gmail|poczta|proton)\.|^(?:newsletter|email|e-mail|gmail|outlook)$|android\.gm$/i
const PLATNE = /^(?:cpc|ppc|paid|paid[-_ ]?search|paid[-_ ]?social|display|cpm|banner|ads?)$/i
const KLIK_SZUKANIA = new Set(['gclid', 'gbraid', 'wbraid', 'dclid', 'msclkid', 'yclid'])
const KLIK_SPOLECZNY = new Set(['fbclid', 'ttclid', 'twclid', 'li_fat_id'])
/** Powrót z logowania albo z kasy to nie jest nowe źródło: ten ktoś już tu był */
const WRACA = /^(?:accounts\.google\.com|.*\.facebook\.com\/(?:login|dialog)|checkout\.stripe\.com)/i

export interface Zrodlo {
  kanal: Kanal
  /** Strona albo nazwa, na przykład `google.com` */
  zrodlo: string
  utm: {source: string; medium: string; campaign: string; content: string; term: string}
  /** Numer kliknięcia z reklamy, razem z nazwą */
  klik: string
}

/** `zapytanie` i `host` są już po `czysto.ts` */
export function skadPrzyszedl(zapytanie: string, host: string, adres: string, swoj: boolean): Zrodlo {
  const q = new URLSearchParams(zapytanie)
  const wez = (name: string): string => (q.get(name) ?? '').trim()
  const utm = {
    source: wez('utm_source') || wez('ref'),
    medium: wez('utm_medium'),
    campaign: wez('utm_campaign') || wez('utm_id'),
    content: wez('utm_content'),
    term: wez('utm_term')
  }
  const kliki = [...q.keys()].filter(k => KLIK_SZUKANIA.has(k) || KLIK_SPOLECZNY.has(k))
  const klik = kliki.map(k => `${k}=${wez(k)}`).join('&')
  const obcy = WRACA.test(adres) ? '' : host.replace(/^www\./, '')
  const medium = utm.medium.toLowerCase()
  const source = utm.source.toLowerCase()
  const spoleczne = SPOLECZNOSCI.test(source) || SPOLECZNOSCI.test(obcy)

  const kanal = ((): Kanal => {
    if (/^(?:e-?mail|newsletter)$/.test(medium) || POCZTA.test(source)) return 'email'
    const placone = kliki.find(k => k !== 'fbclid')
    if (PLATNE.test(medium) || placone)
      return spoleczne || /social/.test(medium) || KLIK_SPOLECZNY.has(placone ?? '') ? 'platne-spolecznosci' : 'platne-szukanie'
    // Facebook dokleja fbclid do każdego odnośnika, także wklejonego przez kogoś za darmo
    if (/^(?:social|social-network|sm)$/.test(medium) || spoleczne || kliki.length) return 'spolecznosci'
    // Poczta Google też ma w nazwie google
    if (!source && POCZTA.test(obcy)) return 'email'
    if (medium === 'organic' || SZUKAJKI.test(obcy)) return 'szukanie'
    if (source || medium || utm.campaign) return 'kampania'
    if (obcy) return 'polecenie'
    return swoj ? 'wewnatrz' : 'wprost'
  })()
  const nazwaSieci = kliki.some(k => k === 'fbclid') ? 'facebook.com' : ''
  return {kanal, zrodlo: (source || obcy || nazwaSieci).slice(0, 100), utm, klik: klik.slice(0, 300)}
}
