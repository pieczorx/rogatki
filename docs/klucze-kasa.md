# Kasa: co kliknąć, żeby zaczęła działać

Kod jest gotowy. Brakuje tylko trzech rzeczy, których nie da się zrobić za ciebie: konta Stripe, dwóch kluczy i hasła do panelu. Bez nich w grze nie ma ani jednego przycisku kupna.

Kasa sprzedaje banery, grę bez reklam i **bilet miesięczny**. Bilet potrzebuje jeszcze jednej rzeczy: działającego logowania (e-mail, Google albo Facebook, patrz `klucze-logowanie.md`). Dopóki brakuje kasy albo logowania, biletów nie ma, a wszystko w grze jest dla wszystkich.

Zrób to najpierw **na próbę** (nikt nie płaci naprawdę), a potem to samo na poważnie.

## 1. Konto Stripe

1. Wejdź na [stripe.com](https://stripe.com/pl) i załóż konto albo użyj tego, które masz.
2. Uzupełnij dane sprzedawcy i konto bankowe, gdy Stripe o nie poprosi. Bez tego działa tylko tryb próbny.
3. W ustawieniach metod płatności (**Settings → Payment methods**) włącz **karty**, **BLIK**, **Przelewy24**, **Apple Pay** i **Google Pay**, a **Klarnę** wyłącz: odroczona płatność za bilet za 15 zł nie ma sensu. Kasa sama pokaże te, które pasują do waluty.
4. W ustawieniach maili do klientów (**Settings → Customer emails**) włącz **Successful payments** i **Refunds**. Kupujący dostaje wtedy potwierdzenie, a jest w nim zapisana zgoda, którą zaznaczył w grze. Prawo każe takie potwierdzenie wysłać.

5. Dla biletu, który odnawia się sam, otwórz **[Settings → Billing → Subscriptions and emails](https://dashboard.stripe.com/settings/billing/automatic)** i włącz:
   - **Send emails about upcoming renewals**: przypomnienie przed każdą opłatą,
   - **Send emails about expiring cards**: karta kupującego niedługo straci ważność,
   - **Send emails when card payments fail**: bank odmówił, a w liście jest link do dopłaty,
   - linki w tych listach ustaw na strony Stripe (**Link to a Stripe-hosted page**), bo gra nie ma własnej strony z kartą,
   - niżej, w **Manage payments that require confirmation**: **Send a Stripe-hosted link for customers to confirm their payments** i koniec abonamentu po **7 days**.
6. W **Billing → Revenue recovery → Retries → Card payments → Manage** zostaw ponawianie nieudanych opłat, ale najwyżej przez tydzień (**1 week**). Po 7 dniach gra i tak sama kończy abonament i Stripe nic już nie pobierze.

Produktów ani cen w Stripe nie zakładasz: gra podaje je sama przy każdym zakupie.

U góry panelu jest przełącznik na tryb próbny (**Sandbox** albo **Test mode**). Teraz go włącz.

## 2. Klucz do kasy

1. Otwórz [dashboard.stripe.com/apikeys](https://dashboard.stripe.com/apikeys) i kliknij **Create secret key**.
2. Wybierz własne uprawnienia (custom), a nie pełny dostęp. Ustaw **Write** tylko przy trzech: **Checkout Sessions**, **Charges and Refunds** oraz **Subscriptions**, a **Read** przy jednym: **Invoices**. Cała reszta zostaje na **None**. Gdyby ktoś ten klucz ukradł, nie wypłaci nim twoich pieniędzy.
3. Nazwij go `rogatki`, kliknij **Create key** i skopiuj. Stripe pokaże go tylko raz.

Klucz próbny ma w środku `_test_`, a prawdziwy `_live_`.

## 3. Powiadomienia o wpłatach (webhook)

Tędy gra od razu dowiaduje się o wpłatach, odnowieniach, zwrotach i sporach. Gdyby wiadomość o wpłacie zginęła, serwer i tak sam zapyta Stripe: zaraz po powrocie gracza z kasy, a potem co minutę. Zwroty i spory przychodzą tylko tędy, więc webhook musi być.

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
   - `invoice.paid`
   - `invoice.payment_failed`
   - `invoice.payment_action_required`
   - `customer.subscription.updated`
   - `customer.subscription.deleted`

   Ostatnie pięć jest dla biletu, który odnawia się sam. Kto ma już webhook z ośmioma zdarzeniami, niech je dopisze (**Edit destination**), a kluczowi z punktu 2 doda dwa uprawnienia.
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
ADMIN_KLUCZ=tu długie hasło do panelu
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
4. Baner kosztuje 5 zł, 5 euro albo 5 dolarów za miesiąc i nic nie pobiera się samo. Czeka teraz pod `https://rogatki.apkeo.pl/admin`. Wejdź tam z hasłem z punktu 4, zatwierdź go i zobacz, że w grze pojawił się wszystkim.
5. Kup drugi i go odrzuć. W Stripe, w **Payments**, ma się pokazać zwrot.
6. Kliknij pierwszy baner w grze. Ma być widać, do kiedy wisi, i przycisk **Przedłuż**.
7. Zaloguj się w grze i kup bilet w **Menu → Bilet** (ikona jest od poziomu 15, wcześniej wejdź przez ustawienia). Przy twoim imieniu ma się pojawić mały żółty bilet, a w **Budynki → Cuda** znikają szare rzeczy.

### Miesiące biletu w parę minut

Nie trzeba czekać miesiąca, żeby zobaczyć odnowienie. W trybie próbnym Stripe umie przesunąć czas:

1. Kup w grze bilet **co miesiąc** kartą 4242 4242 4242 4242.
2. W Stripe otwórz **Subscriptions**, kliknij ten abonament, a na jego stronie **Run simulation**.
3. Kliknij **Advance time** i przesuń zegar za dzień odnowienia, najwyżej o dwa miesiące naraz. Panel biletu w grze ma pokazać nową datę, a w Stripe przybywa wpłata.
4. Odmowa banku: na stronie klienta w Stripe dodaj kartę **4000 0000 0000 0341**, ustaw ją jako domyślną dla tego abonamentu i przesuń czas jeszcze raz. Gra ma pokazać czerwoną kartkę „Bank nie przepuścił opłaty” z przyciskiem do dopłaty.
5. Bank, który pyta o potwierdzenie: to samo z kartą **4000 0027 6000 3184**.
6. Zrezygnuj w grze przyciskiem **Zrezygnuj z odnawiania**. W Stripe abonament ma mieć napis, że kończy się z tym miesiącem.

Przesuwa się tylko zegar w Stripe, a gra liczy czas naprawdę, więc bilet „na próbę” może dostać datę w przyszłym kwartale. Bez konta Stripe to samo przeklikasz na własnym komputerze: jak, mówi początek pliku `scripts/atrapy.ts`, a panel udawanego Stripe ma przyciski „Minął miesiąc”, „Minął, a bank odmówił”, zwroty i spory.


Gra podziękowała, ale rzeczy nie ma? Otwórz w Stripe swój webhook i zakładkę **Event deliveries**. Błąd 400 znaczy, że `STRIPE_WEBHOOK_SECRET` jest z innego trybu albo źle skopiowany. Każde zdarzenie można tam wysłać jeszcze raz przyciskiem **Resend** i nic się przez to nie podwoi.

Kasa mówi, że nie odpowiada? Powód zapisuje dziennik: `docker logs --tail 50 rogatki`. Najczęściej brakuje uprawnienia przy kluczu, a Stripe pisze którego.

## 6. Na poważnie

Najpierw wpisz w `src/strona/tresc/prawne/kto.ts`, w miejscu `SELLER`, kto sprzedaje: imię i nazwisko albo firmę, adres i e-mail, a przy firmie także NIP, po polsku i po angielsku. Pokaże się to w regulaminie na stronie i w publicznym repozytorium. Bez tego gra nie przyjmie prawdziwych kluczy, bo sprzedaż bez podania sprzedawcy jest niezgodna z prawem. Potem wdróż grę jeszcze raz. Zapytaj też księgowego, jak rozliczyć te wpłaty (sprzedaż usług cyfrowych do innych krajów Unii ma własne zasady VAT).

Na koniec wyłącz w Stripe tryb próbny, powtórz punkty 2 i 3, bo prawdziwe klucze są inne, i podmień dwa wiersze w `.env`. **Nie zostawiaj na serwerze kluczy próbnych**: każdy kupi wtedy wszystko za darmo kartą 4242.

## Zatwierdzanie banerów

Panel `https://rogatki.apkeo.pl/admin` działa też na telefonie i pamięta cię przez 12 godzin.

**List, gdy coś czeka.** Jeśli gra wysyła już listy z kodem do logowania (`RESEND_API_KEY` i `MAIL_FROM`, patrz `klucze-logowanie.md`), dopisz w `/opt/rogatki/.env` jeszcze jeden wiersz ze swoim adresem i uruchom `docker compose up -d`:

```
ADMIN_MAIL=tu adres, na który mają przychodzić listy
```

Dostaniesz jeden list z liczbą czekających i linkiem do panelu, najwyżej co kwadrans i tylko wtedy, gdy doszło coś nowego. Nie ma w nim grafiki ani imion graczy. Adresu nie zna repozytorium, baza ani dziennik. Bez tego wiersza zaglądaj do panelu raz dziennie.

- **Zatwierdź**: od tej chwili baner widzą wszyscy.
- **Odrzuć i oddaj pieniądze**: gracz widzi powód, a pieniądze wracają same. Przy zmianie grafiki przepada tylko nowa i nic nie oddajesz.
- **Zdejmij i oddaj pieniądze**: dla banera, który już wisi. Wraca miesiąc, który trwa, i wszystkie następne.
- **Nie sprzedawaj tej osobie więcej banerów**: dla kogoś, kto robi to złośliwie. Po dwóch odrzuconych banerach gra robi to sama. Takie osoby są na liście **Nie kupią banera**, a przycisk **Odblokuj** wpuszcza je z powrotem.
- Pod każdym banerem stoi, do kiedy jest opłacony i ile razy ktoś go przedłużył. Po końcu znika sam.
- Baner zgłoszony przez trzy osoby z różnych miejsc chowa się sam i czeka na górze listy.
- **Pieniądze, które czekają**: zwroty, które się nie udały, i spory w banku. Gra ponawia zwroty co 5 minut, najczęściej brakuje pieniędzy na koncie Stripe.

Hasło trafiło w niepowołane ręce? Zmień `ADMIN_KLUCZ` w `.env` i uruchom `docker compose up -d`. Wszyscy zostaną wylogowani.

## Bilety i kody

Zakładka **Bilety** w tym samym panelu (`https://rogatki.apkeo.pl/admin/bilety`):

- **Działa teraz**: ile osób ma bilet i skąd (abonament, jeden miesiąc, kod, od nas), a niżej lista z imionami i datami.
- **Co miesiąc z abonamentów**: ile wpadnie w następnym miesiącu, jeśli nikt nie zrezygnuje, przed opłatami Stripe.
- **Nowe kody**: wybierz, na ile miesięcy, ile kodów i ile osób może użyć każdego. Kod na stream to jeden kod dla wielu osób, a kody na nagrody to wiele kodów po jednej osobie. Gotowe stoją obok, do skopiowania. Gracz wpisuje kod w **Ustawienia → Bilet miesięczny**, także bez konta.
- **Wyłącz**: kod przestaje działać, a kto zdążył go użyć, zachowuje bilet.
- **Bilet od razu dla gracza**: po imieniu albo numerze, bez żadnego kodu.

Zwrot za bilet robi się w Stripe przyciskiem **Refund**, a gra sama zabierze opłacony czas i skończy abonament. Gracz ma też własny przycisk odstąpienia od umowy przez 14 dni od każdej opłaty.

## Ile z tego zostaje

Stripe bierze w Polsce stałą złotówkę od każdej wpłaty i do tego procent: 1,5% od karty z Europy, 1,6% od BLIK-a, 1,9% od Przelewów24, 2,5% od karty z Wielkiej Brytanii, 3,25% od karty spoza Europy oraz 2% za przewalutowanie na złotówki. Źródło: [cennik Stripe](https://stripe.com/en-pl/pricing/local-payment-methods), grudzień 2026. Przy euro po 4,25 zł i dolarze po 3,65 zł wychodzi mniej więcej tyle, przed podatkiem:

| Cena | Zostaje | Odrzucony baner kosztuje |
|---|---|---|
| miesiąc banera 5,00 zł | 3,92 zł | 1,08 zł |
| miesiąc banera 5 EUR (21,25 zł) | 19,51 zł | 1,74 zł |
| miesiąc banera 5 USD (18,25 zł) | 16,29 zł | 1,96 zł |
| bez reklam 19,99 zł | 18,67 zł | |
| bez reklam 4,99 EUR (21,21 zł) | 19,47 zł | |
| bez reklam 4,99 USD (18,21 zł) | 16,26 zł | |

Złotówki to BLIK, euro to karta z Europy, a dolary karta spoza Europy.

Od biletu, który odnawia się sam, Stripe bierze jeszcze 0,7% za obsługę abonamentów (Billing). Miesiąc biletu zostawia więc tyle:

| Bilet | Co miesiąc | Jeden miesiąc |
|---|---|---|
| 14,99 zł, karta z Europy | 13,66 zł | 13,77 zł |
| 14,99 zł, BLIK | nie da się | 13,75 zł |
| 14,99 zł, Przelewy24 | nie da się | 13,71 zł |
| 3,49 EUR (14,83 zł), karta z Europy | 13,21 zł | 13,31 zł |
| 3,99 USD (14,56 zł), karta spoza Europy | 12,70 zł | 12,80 zł |

Stripe ma też powtarzalny BLIK, ale trzeba go osobno włączyć, obsługuje go tylko część banków, a w kasie musi stać przy nim nazwa „Płatności Powtarzalne BLIK”. Dlatego gra obiecuje przy abonamencie tylko kartę.

- Przy zwrocie Stripe nie oddaje swojej opłaty, dlatego odrzucony baner kosztuje. Najdroższy jest za 5 EUR kartą spoza Europy: 2,12 zł.
- **Na złośliwych banerach stracisz najwyżej około 42 zł na dobę.** Gra przyjmuje naraz 20 nowych banerów, których nikt nie zatwierdził, i 3 z jednego miejsca. Odrzucony zajmuje miejsce jeszcze przez dobę, a zatwierdzony od razu je zwalnia. Kto nie ma żadnego zatwierdzonego, kupi tylko jeden. Liczby stoją w `src/server/limity-banerow.ts`.
- Kupujący może odstąpić od umowy w 14 dni i zapłacić tylko za dni, które minęły. Taki zwrot też kosztuje cię opłatę Stripe. Po dwóch w miesiącu gra przez jakiś czas nic tej osobie nie sprzeda. Usunięcie konta z opłaconym banerem działa tak samo: pieniądze za resztę dni wracają, a limit się nie zeruje.
- Spór w banku kosztuje 90 zł za sztukę, nawet o baner za 2 zł. Kto prosi o zwrot, temu taniej oddać od razu, przyciskiem **Refund** w Stripe. Gra sama zabierze wtedy rzecz.

Ceny zmienia się w jednym pliku, `src/shared/ceny.ts`.
