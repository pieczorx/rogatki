# Strona, wiki i baza: umowa między częściami

Pod `/` stoi strona po polsku, pod `/en` po angielsku, a gra pod `/graj` i `/en/play`. Stare adresy (`/pl/…` i angielskie bez `/en`) serwer przekierowuje, patrz `movedTo` w `adresy.ts`. Strony są statyczne: Vue składa je przy budowaniu, a w przeglądarce działa tylko mały skrypt danej strony. Bez hydracji, bez zewnętrznych skryptów, czcionek i liczników.

## Gdzie co jest

| Plik | Co robi |
|---|---|
| `src/shared/i18n/jezyki.ts` | lista języków; nowy język to wiersz tutaj i teksty, których zażądają typy |
| `src/strona/typy.ts` | `Page`: adres, tytuł i opis w każdym języku, komponent, dodatki dla wyszukiwarek |
| `src/strona/strony/*.ts` | spis stron, jeden plik na część serwisu |
| `src/strona/strona.ts` | `useHere()`: `lang`, `href(numer)`, `titleOf(numer)`, `pick(teksty)`, `game('napis z gry')` |
| `src/strona/Uklad.vue` | nagłówek, stopka, miejsce na okno zgody; wspólne dla wszystkich stron |
| `src/strona/style/podstawa.css` | kolory, czcionki, przyciski (`.guzik`, `.duzy`, `.cichy`), `.tekst`, `.wstep`, `.okruszki` |
| `src/strona/klient/<nazwa>.ts` | skrypt i style (`import '../style/<nazwa>.css'`) stron, które mają `assets: ['<nazwa>']` |
| `src/strona/tresc/` | teksty |
| `src/strona/glowa.ts` | tytuły, opisy, canonical, hreflang, Open Graph, schema.org |
| `src/strona/mapa.ts` | mapa strony, `robots.txt` i `llms.txt` |
| `src/strona/tresc/prawne/kto.ts` | kto odpowiada za grę i gdzie pisać; zmiana tutaj zmienia wszystkie regulaminy |
| `src/strona/pasek.ts` | pasek z propozycją języka przeglądarki; wstawia go serwer |
| `src/strona/zgoda.ts` + `klient/zgoda.ts` | jedno pytanie o zgodę na statystyki i reklamy; te same słowa widać w grze (`client/ui/Zgoda.vue`) |
| `src/strona/klient/analityka.ts` | co strona i gra mówią o sobie po zgodzie ([ANALITYKA.md](ANALITYKA.md)) |
| `src/strona/reklamy.ts` + `Ogloszenie.vue` | reklamy: znacznik wypełnia `www.ts` według cookie `reklamy`; bez zgody nie zostaje po nim ślad |
| `src/strona/Wstawka.vue` + `PARTS` w `src/server/strona.ts` | HTML, który zna tylko działający serwer: `ranking`, `na-zywo`, `bilet` |
| `src/strona/pliki.ts` | dodatkowe pliki obok stron: spis do wyszukiwarki i kanał RSS |
| `src/strona/nowosci.ts` + `Nowosci.vue` | historia zmian prosto z `src/shared/nowosci` ([NOWOSCI.md](NOWOSCI.md)) |
| `scripts/strona.ts` | składa dokumenty po `vite build`, robi mapę strony i `dist/strony.json` |
| `scripts/og.ts` | obrazki do udostępniania, `/obrazy/404.webp` i ikony z `public/ikona.svg`; scenki są w `studio/og.ts` |
| `scripts/wtyczka-strony.ts` | to samo na żywo w `npm run dev` |

Style w plikach `.vue` nie działają, bo komponenty nie trafiają do przeglądarki. Piszemy je w `src/strona/style/`.

## Numery stron

`start`, `gra`, `wiki`, `wiki/<poradnik>`, `baza`, `baza/<dział>`, `baza/<dział>/<rzecz>`, `ranking`, `nowosci`, `prywatnosc`, `regulamin`, `cookies`, `usuwanie`, `kontakt`, `404`. Odnośnik to zawsze `href('wiki/pierwsze-kroki')`, nigdy adres wpisany ręcznie. Zły numer zatrzymuje budowanie.

Działy bazy: `pociagi`, `tramwaje`, `autobusy`, `trolejbusy`, `przystanki`, `auta`, `domy`, `cuda`, `sklepy`, `mosty`, `drogi`, `krainy`, `cuda-natury`, `przedmioty`, `towary`, `zwierzeta`, `ryby`, `znaleziska`, `stroje`. Obrazek rzeczy leży pod `/obrazy/<dział>/<id>.webp`, 640×480, na przezroczystym tle.

## Poradniki

`src/strona/tresc/wiki/<poradnik>/en.md` i `pl.md`. Na górze nagłówek:

```
---
adres: first-steps
tytul: First steps in Wykolejka: from zero to your first rent
nazwa: First steps
opis: What to do in your first fifteen minutes, how to earn the first złoty and why you should not stand on the track.
grupa: start
kolejnosc: 1
obrazek: /obrazy/wiki/pierwsze-kroki.webp
zmiana: 2026-12-28
---
```

Grupy: `start`, `kolej`, `ziemia`, `auta`, `handel`, `ludzie`, `swiat`. Odnośniki: `[handcar](@baza/pociagi/drezyna)`, `[signals](@wiki/semafory)`. Obrazek: `![opis](/obrazy/wiki/plik.webp)`. Ramka z radą: akapit zaczynający się od `> `. Tabela to zwykła tabela Markdown.

Nagłówek i odnośniki sprawdza budowanie. Zły numer strony albo brak obrazka zatrzymuje je; z `LUZEM=1` tylko się wypisują,
więc jedną część serwisu da się obejrzeć, zanim powstaną inne. Poradnik z listą numerowaną trafia do wyszukiwarek jako instrukcja (`HowTo`),
a jej punkty to kroki. Główny obrazek ma 1200 × 675 i do 90 KB; miniatury na karty robi `node scripts/obrazki-wiki.mjs`.

## Wyszukiwarka

Spis `/szukaj/<język>.json` powstaje sam z listy stron (bez `hidden`): tytuł, opis, dział, czyli ostatni z `parents`, obrazek i `keywords`.
Rzeczy z działów bazy bez osobnych stron (`pages: false`, na przykład jedzenie i stroje) też w nim są, a wynik prowadzi do karty: `/przedmioty/rzeczy-ze-sklepow#zloty-burger`.
Pole to `<Szukaj />` albo `<Szukaj duze />`, najwyżej jedno na stronie. Podpowiedzi działają, gdy skrypt strony ma `import './szukaj.ts'`.
Bez skryptów pole otwiera wiki ze zwykłą listą poradników.

## Zasady

- Każdy tekst jest napisany w obu językach od nowa, żeby śmieszył w obu. Bez emoji, bez form zdradzających płeć, krótko.
- Liczby i nazwy bierzemy z kodu gry, a nie z głowy. Czego gra nie ma, tego strona nie obiecuje.
- Tekst najmniej 16 px, cel dotyku 44 px, kontrast 4.5:1, wszystko działa klawiaturą i bez skryptów. Przy `prefers-reduced-motion` nic nie jeździ samo.
- Obrazek ma `width`, `height` i `alt`, a poza pierwszym ekranem `loading="lazy"`.
- Lighthouse na telefonie: każdy wskaźnik zielony. Skrypty ruszają dopiero, gdy strona już stoi.
- Żadnych skryptów wpisanych w dokument, atrybutów `onclick` ani plików z innych serwerów: blokuje je Content-Security-Policy w `src/server/www.ts`.
- Wiki i bazę czyta się też w oknie w trakcie grania. Zachęta do gry ma na tych stronach `data-graj` i tam znika. Reszta jest w [KLIENT.md](KLIENT.md#wiki-w-grze).
- Nowy wpis w pamięci przeglądarki trafia też do obu tekstów `tresc/prawne/*/cookies.md`. Pilnuje tego `tests/seo.test.ts`, tak jak tytułów, opisów, nagłówków i odnośników.
- Każdy język ma swój manifest: `wykolejka.webmanifest` po angielsku, `wykolejka-<język>.webmanifest` w pozostałych.
- Barwy, czcionki i ścięte rogi jak w grze (`corner-shape: bevel`), dużo oddechu.
