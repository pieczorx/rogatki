---
adres: wiadukty
tytul: Wiadukty w Rogatkach: jak poprowadzić tor nad torem
nazwa: Wiadukty
opis: Tor nad torem, tramwajem, drogą i wodą. Ile kosztuje wiadukt, ile miejsca zajmuje rampa i kiedy opłaca się bardziej niż rogatki.
grupa: kolej
kolejnosc: 10
obrazek: /obrazy/wiki/wiadukty.webp
zmiana: 2026-12-29
---

Dwa tory przecięte w poziomie działają, dopóki jeździ nimi mało pociągów. Potem jeden zawsze czeka na drugi, a maszyniści uczą się nawzajem swoich imion. Wiadukt kończy tę znajomość: jeden pociąg jedzie dołem, drugi górą i nikt na nikogo nie patrzy.

## Jak zbudować wiadukt

1. Weź tory (klawisz **1**) albo tory tramwajowe (klawisz **6**).
2. Poprowadź je na wprost przez inny tor, ulicę albo szeroką drogę.
3. Na karcie pojawią się dwie ceny: **W poziomie** i **Górą**. Wybierz jedną, kliknięciem albo klawiszem **N**.
4. Obok ceny stoi rodzaj wiaduktu. Kliknij go, żeby zobaczyć następny.
5. Postaw. Rampy, przęsło i szyny pojawią się razem, a z włączonym „Z drutem” także [trakcja](@wiki/tunele-i-trakcja).

Gra sama wybiera najtańszy wiadukt, który przeskoczy wszystko po drodze. Jeśli w poziomie w ogóle się nie da, od razu proponuje górę.

## Który wiadukt wybrać?

| Wiadukt                           | Poziom                    | Przeskoczy                 | Rampa                   | Nad jednym torem    | Prędkość                 |
| --------------------------------- | ------------------------- | -------------------------- | ----------------------- | ------------------- | ------------------------ |
| [Z bali](@baza/wiadukty/bale)     | {poziom:wiadukty/bale}    | {przeslo:wiadukty/bale}    | {wiadukt-rampa:bale}    | {wiadukt:bale/1}    | {wiadukt-tempo:bale}%    |
| [Kratowy](@baza/wiadukty/krata)   | {poziom:wiadukty/krata}   | {przeslo:wiadukty/krata}   | {wiadukt-rampa:krata}   | {wiadukt:krata/1}   | {wiadukt-tempo:krata}%   |
| [Ceglany](@baza/wiadukty/ceglany) | {poziom:wiadukty/ceglany} | {przeslo:wiadukty/ceglany} | {wiadukt-rampa:ceglany} | {wiadukt:ceglany/1} | {wiadukt-tempo:ceglany}% |
| [Betonowy](@baza/wiadukty/beton)  | {poziom:wiadukty/beton}   | {przeslo:wiadukty/beton}   | {wiadukt-rampa:beton}   | {wiadukt:beton/1}   | {wiadukt-tempo:beton}%   |

Bale są tanie i trzeszczą, więc pociąg się na nich nie spieszy. Beton nie trzeszczy, za to rachunek owszem. Ograniczenie działa, dopóki na wiadukcie jest choć jeden wagon.

## Czego potrzebuje?

- **Miejsca na rampy.** Po każdej stronie przeszkody musi być od {wiadukt-rampa:bale} do {wiadukt-rampa:beton} prostych pól, płaskich i suchych. Bez zakrętów, domów i drzew, do których ktoś jest przywiązany.
- **Prostego przejścia pod spodem.** Tor i droga przechodzą pod wiaduktem tylko w poprzek, bez łuków i zwrotnic.
- **Ziemi.** Twojej albo kogoś, kto dał ci zgodę w telefonie.

Przystanki, [semafory](@wiki/semafory) i [mijanki](@wiki/mijanki) na wiadukcie się nie mieszczą, pod nim też nie. Zostaw im kilka pól za rampą.

> Tor na wiadukcie nie łączy się z tym pod spodem, nawet gdy na mapie leżą na sobie. Jeśli pociąg ma móc zjechać z jednego na drugi, potrzebna jest łącznica obok.

## Wiadukt czy przejazd?

Nad zwykłą drogą masz trzy wyjścia: [rogatki](@wiki/przejazdy), które ulepsza się po trochu, wiadukt drogowy kategorii W, gdy górą idzie droga, albo wiadukt kolejowy, gdy górą idzie tor. Ten ostatni zaczyna się od {wiadukt:bale/1} i nie zna słowa „szlaban”. Przydaje się tam, gdzie droga jest szeroka, bo przez kilka pasów w poziomie tor nie przejdzie.

Nad samą rzeką taniej wychodzi zwykły [most](@wiki/mosty). Wiadukt ma sens dopiero wtedy, gdy przy brzegu biegnie jeszcze droga albo cudzy tor. [Statki](@wiki/statki) przepłyną między jego filarami, byle bez wysokiego masztu.

## A gdy się znudzi?

Wiadukt burzy się w całości: wskaż dowolne pole, a gra podświetli go razem z rampami. Wraca {odkup}% ceny. Najpierw poczekaj, aż zjedzie pociąg. Fizyka w Rogatkach bywa wyrozumiała, ale bez przesady.
