# Kasa: co kliknąć, żeby zaczęła działać

Kod jest gotowy. Brakuje tylko trzech rzeczy, których nie da się zrobić za ciebie: konta Stripe, dwóch kluczy i hasła do zatwierdzania banerów. Bez nich w grze nie ma ani jednego przycisku kupna.

Zrób to najpierw **na próbę** (nikt nie płaci naprawdę), a potem to samo na poważnie.

## 1. Konto Stripe

1. Wejdź na [stripe.com](https://stripe.com/pl) i załóż konto albo użyj tego, które masz.
2. Uzupełnij dane sprzedawcy i konto bankowe, gdy Stripe o nie poprosi. Bez tego działa tylko tryb próbny.
3. W ustawieniach metod płatności (**Settings → Payment methods**) włącz **karty**, **BLIK** i **Przelewy24**. Gra sama pokaże te, które pasują do waluty.
4. W ustawieniach maili do klientów (**Settings → Customer emails**) włącz **Successful payments** i **Refunds**. Kupujący dostaje wtedy potwierdzenie, a jest w nim zapisana zgoda, którą zaznaczył w grze. Prawo każe takie potwierdzenie wysłać.

U góry panelu jest przełącznik na tryb próbny (**Sandbox** albo **Test mode**). Teraz go włącz.

## 2. Klucz do kasy

1. Otwórz [dashboard.stripe.com/apikeys](https://dashboard.stripe.com/apikeys) i kliknij **Create secret key**.
2. Wybierz własne uprawnienia (custom), a nie pełny dostęp. Ustaw **Write** tylko przy dwóch: **Checkout Sessions** oraz **Charges and Refunds**. Cała reszta zostaje na **None**. Gdyby ktoś ten klucz ukradł, nie wypłaci nim twoich pieniędzy.
3. Nazwij go `rogatki`, kliknij **Create key** i skopiuj. Stripe pokaże go tylko raz.

Klucz próbny ma w środku `_test_`, a prawdziwy `_live_`.

## 3. Powiadomienia o wpłatach (webhook)

To jedyna droga, którą gra dowiaduje się, że ktoś zapłacił.

1. Otwórz [dashboard.stripe.com/webhooks](https://dashboard.stripe.com/webhooks) i kliknij **Add destination**.
2. Zaznacz dokładnie te zdarzenia:
   - `checkout.session.completed`
   - `checkout.session.async_payment_succeeded`
   - `checkout.session.async_payment_failed`
   - `checkout.session.expired`
   - `charge.refunded`
   - `charge.dispute.created`
   - `charge.dispute.closed`
   - `refund.failed`
3. Jeśli Stripe zapyta o rodzaj treści, wybierz **Snapshot** (pełna treść), a nie **Thin**.
4. Wybierz **Webhook endpoint** i wpisz adres `https://rogatki.apkeo.pl/api/kasa/webhook`
5. Zapisz, kliknij **Reveal secret** i skopiuj sekret. Zaczyna się od `whsec_`.

## 4. Wpisz to na serwerze

Zaloguj się na serwer przez ssh i otwórz plik z ustawieniami:

```
nano /opt/rogatki/.env
```

Dopisz na końcu trzy wiersze. Wiersza `TAG=` nie ruszaj.

```
STRIPE_SECRET_KEY=tu klucz z punktu 2
STRIPE_WEBHOOK_SECRET=tu sekret z punktu 3
ADMIN_KLUCZ=tu długie hasło do zatwierdzania banerów
```

Hasło wymyśl nowe, co najmniej 16 liter i cyfr, bez znaku `$`. Dobre zrobi polecenie `openssl rand -hex 16`. Krótszego niż 12 znaków gra nie przyjmie.

Zapisz (Ctrl+O, Enter, Ctrl+X) i uruchom grę z nowymi ustawieniami:

```
chmod 600 /opt/rogatki/.env
cd /opt/rogatki && docker compose up -d
```

Świat się nie zmieni, a gracze stracą połączenie na kilka sekund. Kluczy nie wysyłaj nikomu mailem ani na czacie i nie wpisuj ich do repozytorium.

## 5. Zakup na próbę

1. Wejdź do gry. W kasie ma być napis, że działa na próbę.
2. Kup baner albo wyłączenie reklam. Na stronie Stripe wpisz kartę **4242 4242 4242 4242**, dowolną przyszłą datę i dowolne trzy cyfry.
3. Po powrocie gra ma podziękować i dać rzecz w parę sekund.
4. Baner czeka teraz pod `https://rogatki.apkeo.pl/admin`. Wejdź tam z hasłem z punktu 4, zatwierdź go i zobacz, że w grze pojawił się wszystkim.
5. Kup drugi i go odrzuć. W Stripe, w **Payments**, ma się pokazać zwrot.

Gra podziękowała, ale rzeczy nie ma? Otwórz w Stripe swój webhook i zakładkę **Event deliveries**. Błąd 400 znaczy, że `STRIPE_WEBHOOK_SECRET` jest z innego trybu albo źle skopiowany. Każde zdarzenie można tam wysłać jeszcze raz przyciskiem **Resend** i nic się przez to nie podwoi.

Kasa mówi, że nie odpowiada? Powód zapisuje dziennik: `docker logs --tail 50 rogatki`. Najczęściej brakuje uprawnienia przy kluczu, a Stripe pisze którego.

## 6. Na poważnie

Najpierw wpisz w `src/strona/tresc/prawne/kto.ts`, w miejscu `SELLER`, kto sprzedaje: imię i nazwisko albo firmę, adres i e-mail, a przy firmie także NIP, po polsku i po angielsku. Pokaże się to w regulaminie na stronie i w publicznym repozytorium. Bez tego gra nie przyjmie prawdziwych kluczy, bo sprzedaż bez podania sprzedawcy jest niezgodna z prawem. Potem wdróż grę jeszcze raz. Zapytaj też księgowego, jak rozliczyć te wpłaty (sprzedaż usług cyfrowych do innych krajów Unii ma własne zasady VAT).

Na koniec wyłącz w Stripe tryb próbny, powtórz punkty 2 i 3, bo prawdziwe klucze są inne, i podmień dwa wiersze w `.env`. **Nie zostawiaj na serwerze kluczy próbnych**: każdy kupi wtedy wszystko za darmo kartą 4242.

## Zatwierdzanie banerów

Panel `https://rogatki.apkeo.pl/admin` działa też na telefonie i pamięta cię przez 12 godzin. Nikt cię nie powiadomi o nowym banerze, więc zaglądaj tam raz dziennie.

- **Zatwierdź**: od tej chwili baner widzą wszyscy.
- **Odrzuć i oddaj pieniądze**: gracz widzi powód, a pieniądze wracają same. Przy zmianie grafiki przepada tylko nowa i nic nie oddajesz.
- **Nie sprzedawaj tej osobie więcej banerów**: dla kogoś, kto robi to złośliwie. Po trzech odrzuconych banerach gra robi to sama.
- Baner zgłoszony przez trzy osoby z różnych miejsc chowa się sam i czeka na górze listy.
- **Pieniądze, które czekają**: zwroty, które się nie udały, i spory w banku. Gra ponawia zwroty co 5 minut, najczęściej brakuje pieniędzy na koncie Stripe.

Hasło trafiło w niepowołane ręce? Zmień `ADMIN_KLUCZ` w `.env` i uruchom `docker compose up -d`. Wszyscy zostaną wylogowani.

## Ile z tego zostaje

Stripe bierze w Polsce stałą złotówkę od każdej wpłaty i do tego procent: 1,5% od karty z Europy, 1,6% od BLIK-a, 1,9% od Przelewów24, 2,5% od karty z Wielkiej Brytanii, 3,25% od karty spoza Europy oraz 2% za przewalutowanie na złotówki. Źródło: [cennik Stripe](https://stripe.com/en-pl/pricing/local-payment-methods), grudzień 2026. Przy euro po 4,25 zł i dolarze po 3,65 zł wychodzi mniej więcej tyle, przed podatkiem:

| Cena | Zostaje |
|---|---|
| baner 2,00 zł | 0,97 zł |
| baner 1 EUR (4,25 zł) | 3,10 zł |
| baner 1 USD (3,65 zł) | 2,46 zł |
| bez reklam 19,99 zł | 18,67 zł |
| bez reklam 4,99 EUR (21,21 zł) | 19,47 zł |
| bez reklam 4,99 USD (18,21 zł) | 16,26 zł |

- Baner za 1 zł jest niemożliwy: [Stripe nie przyjmuje mniej niż 2,00 zł](https://docs.stripe.com/currencies#minimum-and-maximum-charge-amounts), a po opłacie i tak nic by nie zostało.
- Przy zwrocie Stripe nie oddaje swojej opłaty, więc **każdy odrzucony baner kosztuje cię około 1 zł**.
- Spór w banku kosztuje 90 zł za sztukę, nawet o baner za 2 zł. Kto prosi o zwrot, temu taniej oddać od razu, przyciskiem **Refund** w Stripe. Gra sama zabierze wtedy rzecz.

Ceny zmienia się w jednym pliku, `src/shared/ceny.ts`.
