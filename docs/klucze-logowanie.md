# Logowanie: co kliknąć, żeby zaczęło działać

Kod jest gotowy. Brakuje kluczy do trzech usług. Każda działa osobno: wpiszesz tylko Resend, w grze będzie tylko logowanie e-mailem, hasłem albo kodem z listu. Bez żadnego klucza przyciski logowania znikają, a gra działa jak dotąd.

Najłatwiej zacząć od Resend (10 minut i czekanie na DNS), potem Google (10 minut), na końcu Facebook (20 minut).

Kluczy nie wysyłaj nikomu, także na czacie, i nie wpisuj ich do repozytorium. Ich miejsce jest tylko na serwerze (punkt 4).

## 1. Resend, czyli e-mail, hasła i listy z kodem

Hasła nie potrzebują osobnego klucza, ale bez Resend ich nie ma: nie byłoby jak potwierdzić adresu ani odzyskać zapomnianego hasła. List wychodzi przy zakładaniu konta i przy nowym haśle, a zwykłe logowanie hasłem go nie zużywa.

1. Zaloguj się na [resend.com](https://resend.com) i otwórz **Domains → Add Domain**.
2. Wpisz `rogatki.apkeo.pl` i wybierz region **Ireland (eu-west-1)**. Darmowy plan ma ograniczoną liczbę domen. Jeśli nie da się dodać kolejnej, użyj tej, którą już tam masz, i wpisz ją dalej w `MAIL_FROM`.
3. Resend pokaże rekordy DNS. Otwórz panel, w którym ustawiasz DNS domeny `apkeo.pl`, i dodaj je **dokładnie tak, jak pokazuje Resend** (przyciskiem kopiowania, bez przepisywania). Będą to:

   | Typ | Nazwa                           | Po co                                   |
   | --- | ------------------------------- | --------------------------------------- |
   | TXT | `resend._domainkey.rogatki`     | DKIM, podpis listów                     |
   | MX  | `send.rogatki`                  | odbiera zwroty, priorytet jak w Resend  |
   | TXT | `send.rogatki`                  | SPF, pozwolenie na wysyłanie            |
   | TXT | `_dmarc.rogatki`                | wartość `v=DMARC1; p=none;`             |

   Niektóre panele same dopisują `.apkeo.pl` na końcu nazwy, inne chcą pełnej nazwy. Istniejących rekordów nie ruszaj: strona i poczta w `apkeo.pl` działają dalej bez zmian.

4. Wciśnij **Verify DNS Records**. Zwykle trwa to kwadrans, czasem do trzech dni. Czekasz na zielone **Verified**.
5. W ustawieniach domeny zostaw **Click tracking** i **Open tracking** wyłączone. Śledzenie podmieniłoby odnośnik w liście, a w polityce prywatności obiecujemy, że go nie ma.
6. **API Keys → Create API Key**: nazwa `rogatki`, uprawnienia **Sending access**, domena `rogatki.apkeo.pl`. Skopiuj klucz (`re_…`), bo Resend pokaże go tylko raz.

Darmowy plan daje 100 listów dziennie. Gra pilnuje, żeby nie wysłać więcej niż 95. Po przejściu na płatny plan dopisz w punkcie 4 na przykład `MAIL_NA_DOBE=2000`.

## 2. Google

1. Otwórz [console.cloud.google.com/auth](https://console.cloud.google.com/auth/overview), u góry załóż nowy projekt `Rogatki` i kliknij **Get started**.
2. Wpisz nazwę `Rogatki` i swój e-mail do kontaktu. W **Audience** wybierz **External**.
3. **Branding**: strona `https://rogatki.apkeo.pl`, prywatność `https://rogatki.apkeo.pl/en/privacy`, regulamin `https://rogatki.apkeo.pl/en/terms`, domena `apkeo.pl`. Logo na razie pomiń, bo z logo Google każe czekać na sprawdzenie.
4. **Clients → Create client → Web application**, nazwa `Rogatki`. W **Authorized redirect URIs** dodaj dokładnie:

   ```
   https://rogatki.apkeo.pl/api/konto/powrot/google
   ```

5. Skopiuj **Client ID** i **Client secret**. Sekret widać tylko teraz.
6. **Audience → Publish app**. Bez tego zalogują się tylko osoby z listy testowej. Zgód ani uprawnień nie trzeba nigdzie dodawać: prosimy tylko o adres e-mail.

## 3. Facebook

1. Otwórz [developers.facebook.com/apps](https://developers.facebook.com/apps) i kliknij **Create app**. Nazwa `Rogatki`, zastosowanie (use case) **Authenticate and request data from users with Facebook Login**.
2. **App settings → Basic**:
   - App domains: `rogatki.apkeo.pl`
   - Privacy Policy URL: `https://rogatki.apkeo.pl/en/privacy`
   - Terms of Service URL: `https://rogatki.apkeo.pl/en/terms`
   - User data deletion: wybierz **Data deletion instructions URL** i wpisz `https://rogatki.apkeo.pl/en/delete-account`
   - Kategoria: gry. Ikona 1024×1024 też jest wymagana.
   - Skopiuj **App ID** i **App secret**.
3. **Use cases → Customize → Settings** (Facebook Login): w **Valid OAuth Redirect URIs** wpisz dokładnie:

   ```
   https://rogatki.apkeo.pl/api/konto/powrot/facebook
   ```

   **Client OAuth login** i **Web OAuth login** mają być włączone, a **Login with the JavaScript SDK** wyłączone.

4. **App settings → Advanced → Security**: włącz **Require app secret**.
5. Uprawnienie wystarczy jedno, `public_profile`, i jest od początku. Usuń `email`, jeśli Facebook dodał je sam: nie używamy go.
6. Wciśnij **Publish**, żeby aplikacja przeszła na żywo. Do tej chwili zalogujesz się tylko ty. Meta może po drodze poprosić o potwierdzenie danych albo firmy; bez Facebooka reszta logowania i tak działa.

## 4. Wpisz klucze na serwerze

Najpierw wdróż wersję gry z kontami. Potem zaloguj się na serwer przez ssh i otwórz plik z ustawieniami:

```
nano /opt/rogatki/.env
```

Dopisz na końcu to, co masz. Wiersza `TAG=` i innych kluczy nie ruszaj.

```
RESEND_API_KEY=re_…
MAIL_FROM=Rogatki <gra@rogatki.apkeo.pl>
GOOGLE_CLIENT_ID=….apps.googleusercontent.com
GOOGLE_CLIENT_SECRET=…
FACEBOOK_APP_ID=…
FACEBOOK_APP_SECRET=…
```

Zapisz (Ctrl+O, Enter, Ctrl+X) i uruchom grę z nowymi ustawieniami:

```
chmod 600 /opt/rogatki/.env
cd /opt/rogatki && docker compose up -d
```

Gracze stracą połączenie na kilka sekund. Następne wdrożenia kluczy nie ruszają i ich nie wypisują.

## 5. Sprawdź

1. Otwórz `https://rogatki.apkeo.pl/api/uslugi`. Przy `google`, `facebook` i `mail` ma być `true` tam, gdzie wpisane są klucze.
2. Zagraj chwilę, wciśnij kłódkę „Zapisz postać” i załóż konto: e-mail, hasło i kod z listu. List ma przyjść w parę sekund i nie wpaść do spamu.
3. Na telefonie wybierz na starcie „Mam już postać” i zaloguj się tym samym hasłem, tym razem bez listu. Ma czekać ta sama postać.
4. Wyloguj telefon i sprawdź „Nie pamiętam hasła”. Po wpisaniu kodu komputer ma się wylogować.
5. W komputerze, w ustawieniach pod „Konto”, dodaj drugi sposób: Google albo Facebooka.

## Gdy coś nie działa

- **`redirect_uri_mismatch` u Google albo „URL Blocked” na Facebooku:** adres powrotu różni się choć jednym znakiem. Ma być `https`, bez ukośnika na końcu.
- **„List nie wyszedł”:** domena w Resend nie jest jeszcze **Verified** albo `MAIL_FROM` ma inną domenę niż ta w Resend.
- **„Poczta ma na dziś dość listów”:** skończył się dzienny limit z punktu 1.
- **Powód błędu** widać w dzienniku: `cd /opt/rogatki && docker compose logs --tail 50 | grep konta`. Nie ma tam adresów ani kluczy.
- **Klucz wyciekł:** w panelu danej usługi zrób nowy, stary usuń i powtórz punkt 4. Kont graczy to nie rusza.

## Hasła

- W bazie jest tylko skrót hasła (scrypt, 32 MB na jedno liczenie). Hasła nie da się odczytać, także z kopii zapasowej. Gdy ktoś je zapomni, robi nowe sam, kodem z listu.
- Naraz liczą się najwyżej dwa, żeby zmieścić się w pamięci serwera. Koszt podnosi się w `src/server/hasla.ts`, a stare hasła dostają nowy skrót przy najbliższym logowaniu.
- Po pięciu pomyłkach w jednym miejscu trzeba chwilę odczekać, za każdym razem dłużej, najwyżej godzinę. Kod z listu działa zawsze, więc nikt nie zablokuje cudzego konta.

## Na próbę, bez żadnych kluczy

```
node scripts/atrapy.ts 4936
```

To udawany Google, Facebook i Resend na tym komputerze. Na początku pliku `scripts/atrapy.ts` jest gotowe polecenie, które uruchamia z nimi grę. Ostatni „wysłany” list widać pod `http://localhost:4936/resend/ostatni`.
