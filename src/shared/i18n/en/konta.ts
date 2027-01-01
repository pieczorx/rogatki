import type {Dict} from '../tlumacz.ts'

export default {
  Konto: 'Account',

  // Logowanie
  'Mam już postać': 'I’ve been here before',
  'Wróć do swojej postaci': 'Welcome back',
  'Pierwszy raz?': 'First time?',
  'Prawie gotowe': 'Almost there',
  'Kod z listu': 'Code from the email',
  'Kontynuuj z {kto}': 'Continue with {kto}',
  albo: 'or',
  'albo kodem postaci': 'or with your character code',
  'Kod postaci': 'Character code',
  'Kod skopiujesz w Ustawieniach gry, na urządzeniu, na którym jest twoja postać.':
    'Copy the code from Settings in the game, on the device your character lives on.',
  'To {imie}, poziom {n}. Postać, która jest tu teraz, zniknie z tej przeglądarki. Jeśli ma zostać, najpierw skopiuj jej kod.':
    'That’s {imie}, level {n}. The character here now will be gone from this browser. To keep it, copy its code first.',
  'Twój e-mail': 'Your email',
  'Wyślij kod': 'Send code',
  'Bez listów z reklamami. Adres widzi tylko serwer.': 'No newsletters. Only the server sees your address.',
  'Polityka prywatności': 'Privacy policy',
  'Kod poszedł na adres': 'The code is on its way to',
  'Jeśli go nie widać, zajrzyj do spamu.': 'If it’s not there, have a rummage in the spam.',
  'Nowy list za {n} s': 'Another in {n} s',
  'Wyślij jeszcze raz': 'Send it again',
  'Inny adres': 'Different address',
  'To ty prosisz o wejście? Jedno kliknięcie i jesteś u siebie.': 'Is that you at the gate? One click and you’re home.',
  'Zaloguj na tym urządzeniu': 'Sign in on this device',
  'Ten kod wpisz tam, gdzie ktoś o niego poprosił:': 'Type this code on the device that asked for it:',
  'To nie twoja prośba? Zamknij to i nikomu nie podawaj kodu.': 'Wasn’t you? Close this, and don’t give the code to anyone.',
  'Adres potwierdzony. Wejdź do gry, a konto założy się samo.': 'Address confirmed. Join the game and your account makes itself.',
  'Nikogo takiego jeszcze nie znamy. Wejdź do gry, a konto założy się samo.':
    'We don’t believe we’ve met. Step into the game and the account will sort itself out.',
  'Wejdź i załóż konto': 'Come in and sign up',
  'Spróbuję inaczej': 'Try another way',
  'Dróżnik sprawdza papiery…': 'The signalman is checking your papers…',
  'Zalogowano. Od teraz ta postać czeka na każdym twoim urządzeniu.':
    'Signed in. Your character will now be waiting on any device you own.',
  'Logowanie się nie udało. Spróbuj jeszcze raz.': 'That didn’t work. Give it another go.',

  // Hasło
  Hasło: 'Password',
  'Hasło, min. {n} znaków': 'Password, {n}+ characters',
  'Pokaż hasło': 'Show password',
  'Zaloguj się': 'Sign in',
  'Mam już konto': 'Sign in instead',
  'Nie pamiętam hasła': 'Forgot password',
  'Wyślij mi kod': 'Email me a code',
  'Nowe hasło': 'New password',
  'Obecne hasło': 'Current password',
  'Zapisz hasło': 'Save password',
  'Tak, razem z hasłem': 'Yes, password too',
  'Ustaw hasło': 'Set a password',
  Zmień: 'Change',
  'razem z e-mailem': 'together with your email',
  'Wymyśl nowe hasło. Zacznie działać, gdy przepiszesz kod z listu.':
    'Think of a new password. It starts working once you type in the code from the email.',
  'Inne urządzenia trzeba będzie zalogować od nowa.': 'You’ll have to sign in again on your other devices.',
  'Chcesz wchodzić hasłem? Najpierw dodaj e-mail.': 'Want to use a password? Add your email first.',
  'Nowe hasło działa. Inne urządzenia trzeba zalogować od nowa.': 'Your new password works. Sign in again on your other devices.',
  'Hasło zapisane. Od teraz wejdziesz nim razem z e-mailem.': 'Password saved. From now on you can sign in with it and your email.',

  // Dwie postacie
  'Dwie postacie': 'Two of you',
  'Na tym koncie ktoś już mieszka. Można was połączyć.': 'Somebody already lives in this account. You two can become one.',
  'Tamto konto ma już swoją postać. Można je połączyć.': 'That account already has its own character. The two can become one.',
  'Czyje imię i wygląd zostaje': 'Whose name and looks to keep',
  'Na koncie': 'On the account',
  'Na tamtym koncie': 'On the other account',
  'Na tym urządzeniu': 'On this device',
  'Poziom {n}': 'Level {n}',
  '{n} {n|budynek|budynki|budynków}': '{n} {n|building|buildings}',
  '{n} {n|działka|działki|działek}': '{n} {n|plot|plots}',
  '{n} {n|przystanek|przystanki|przystanków}': '{n} {n|stop|stops}',
  '{n} {n|pociąg|pociągi|pociągów}': '{n} {n|train|trains}',
  '{n} {n|auto|auta|aut}': '{n} {n|car|cars}',
  '{n} {n|statek|statki|statków}': '{n} {n|boat|boats}',
  '{n} {n|stempel|stemple|stempli}': '{n} {n|stamp|stamps}',
  'Majątek: sama postać': 'No worldly goods',
  'Połącz obie': 'Join them together',
  'Cały majątek trafia do jednej postaci, a poziom zostaje wyższy. Imię i wygląd bierze z zaznaczonej karty.':
    'One character ends up with everything, at the higher level. Name and looks come from the card you picked.',
  'Zostaw tylko tę z konta': 'Keep only the account one',
  'Zostaw tylko tę stąd': 'Keep only this one',
  'Tak, żegnam tę stąd': 'Yes, goodbye to this one',
  'Tak, żegnam tę z konta': 'Yes, goodbye to the account one',
  'Przejdź na tamto konto': 'Switch to the other account',
  'Tak, przesiadam się': 'Yes, all change',

  // Panel
  'Teraz gra tylko ta przeglądarka': 'Living in this browser only',
  'Z kontem twoja postać przeżyje czyszczenie ciasteczek, nowy telefon i kota na klawiaturze.':
    'With an account, your character survives cleared cookies, a new phone and a cat on the keyboard.',
  'To urządzenie zostało wylogowane. Zaloguj się, żeby wrócić do swojej postaci.':
    'This device has been signed out. Sign back in to return to your character.',
  'Na tym serwerze nie ma logowania. Postać mieszka w tej przeglądarce, a przeniesiesz ją kodem.':
    'This server has no sign-in. Your character lives in this browser, and you can move it with a code.',
  'Bezpieczna na koncie': 'Safe in your account',
  'Logujesz się przez': 'You sign in with',
  'Kod na e-mail': 'Code by email',
  'Dodaj inny sposób': 'Add another way',
  Odepnij: 'Remove',
  'Tak, odepnij': 'Yes, remove it',
  Urządzenia: 'Devices',
  'to urządzenie': 'this device',
  Wyloguj: 'Sign out',
  'Wyloguj wszystkie inne': 'Sign out all the others',
  'Tak, zostaje tylko to': 'Yes, just this one',
  'Wyloguj się tutaj': 'Sign out here',
  'Tak, wychodzę': 'Yes, I’m off',
  'Usuń konto i postać': 'Delete account and character',
  'Usuń postać': 'Delete character',
  'Usuń na zawsze': 'Delete for good',
  'Znikają imię, pieniądze, pociągi, znajomi i wiadomości. Domy zostają, a ziemia idzie na sprzedaż.':
    'Your name, money, trains, friends and messages all go. The houses stay, and the land goes up for sale.',
  'Za niewykorzystane dni banerów pieniądze wracają do ciebie, a za baner bez akceptacji cała kwota. Wyłączone reklamy przepadają.':
    'Unused days on banners are refunded, and a banner still waiting for approval is refunded in full. Advert-free play is lost.',

  // Zachęta
  'Zapisz postać': 'Save character',
  'Zapisz postać na koncie': 'Save your character',
  'Dokończ logowanie': 'Finish signing in',
  'Postać mieszka tylko w tej przeglądarce. Załóż konto, żeby jej nie stracić.':
    'Your character lives in this browser and nowhere else. Get an account to keep it.',
  'Załóż konto': 'Sign up',
  'Nie teraz': 'Not now',
  'Twoje imperium mieszka tylko w tej przeglądarce. Załóż konto, zanim ktoś wyczyści ciasteczka.':
    'Your empire lives in this one browser. Get an account before somebody clears the cookies.',
  'Kopie zapasowe twojej postaci: zero. Konto zakłada się szybciej, niż otwiera się szlaban.':
    'Backups of your character: none. Signing up is quicker than waiting for a barrier.',
  'Telefony lubią wpaść do wody, a twoja postać siedzi w środku. Z kontem wyjdzie sucha.':
    'Phones do love a swim, and your character is inside this one. An account keeps it dry.',
  'Ktoś w domu kiedyś „zrobi porządek w komputerze”. Z kontem twoje miasto to przetrwa.':
    'One day, somebody will “tidy up the computer”. With an account, your town will live to tell the tale.',
  'Tory mają szlaban, a twój majątek stoi otworem. Konto to jedna kłódka i po kłopocie.':
    'The railway has a barrier. Your fortune has a gap in the hedge. An account is a proper gate.',

  // Odpowiedzi serwera
  'Najpierw otwórz grę': 'Open the game first',
  'Serwer nic z tego nie rozumie': 'The server has no idea what you mean',
  'Poczta tu nie dochodzi': 'There’s no post out here',
  'To nie wygląda na adres e-mail': 'That doesn’t look like an email address',
  'Za dużo prób naraz. Odpocznij chwilę i spróbuj znowu.': 'Too many tries at once. Have a cuppa and try again.',
  'Za dużo pomyłek. Spróbuj za {n} s albo wejdź kodem z listu.': 'Too many misses. Try again in {n} s, or use a code by email.',
  'Za dużo pomyłek. Spróbuj za {n} min albo wejdź kodem z listu.': 'Too many misses. Try again in {n} min, or use a code by email.',
  'Za dużo prób z tego miejsca. Wejdź kodem z listu albo spróbuj za godzinę.':
    'Too many tries from where you are. Use a code by email, or come back in an hour.',
  'Dużo osób loguje się naraz. Spróbuj za chwilę.': 'There’s a queue at the gate. Try again in a moment.',
  'E-mail albo hasło się nie zgadza. Możesz też wejść kodem z listu.': 'Wrong email or password. You can also use a code by email.',
  'Obecne hasło się nie zgadza': 'That’s not your current password',
  'Hasło działa razem z e-mailem, więc najpierw go dodaj.': 'A password goes with an email address, so add one first.',
  'Hasło właśnie zmieniło się gdzie indziej. Spróbuj jeszcze raz.': 'The password has just been changed elsewhere. Try again.',
  'Hasło ma za mało znaków. Potrzeba co najmniej ośmiu.': 'That password is too short. It needs at least eight characters.',
  'Hasło jest za długie. Zmieści się 128 znaków.': 'That password is too long. There’s room for 128 characters.',
  'Hasło nie może być twoim adresem. Od niego zacznie każdy, kto zgaduje.':
    'Your password can’t be your address. It’s the first thing anyone would guess.',
  'To hasło zna pół internetu. Wymyśl inne, na przykład kilka słów.':
    'Half the internet knows that password. Pick another, say a few words in a row.',
  'Poczta ma na dziś dość listów. Spróbuj inaczej albo jutro.': 'The post office is done for the day. Try another way, or tomorrow.',
  'List nie wyszedł. Spróbuj za chwilę.': 'The email never left. Try again in a moment.',
  'Ten kod już nie działa. Poproś o nowy.': 'That code has expired. Ask for a new one.',
  'Pięć pudeł. Poproś o nowy kod.': 'Five misses. Ask for a new code.',
  'To nie ten kod': 'That’s not the code',
  'Nie ma postaci z takim kodem. Sprawdź, czy jest cały.': 'No character has that code. Check that you pasted all of it.',
  'To logowanie już przepadło. Spróbuj jeszcze raz.': 'That sign-in has lapsed. Give it another go.',
  'To logowanie zaczęło się na innym urządzeniu. Zacznij je tutaj.': 'That sign-in was started on another device. Start again from here.',
  'Minęło za dużo czasu. Zaloguj się jeszcze raz.': 'That took a while. Please sign in again.',
  'To urządzenie nie jest zalogowane': 'This device isn’t signed in',
  'Na tym urządzeniu nikogo nie ma': 'There’s nobody on this device',
  'Tego sposobu tu nie ma': 'You can’t sign in that way here',
  'Obie postacie mają swoje konta. Połącz je albo przejdź na tamto.':
    'Both characters have accounts. Join them, or switch to the other one.',
  'To ostatni sposób. Najpierw dodaj inny.': 'That’s your last way in. Add another one first.',
  'To jest ta sama postać': 'That’s the same character',
  'Trwa pościg. Najpierw policja, potem papiery.': 'There’s a chase on. Police first, paperwork later.',
  'Łączyć postacie można raz na dobę. Wróć tu jutro.': 'You can only join characters once a day. Come back tomorrow.',
  'Ta postać jest na to za młoda: trzeba 10 minut gry i 2. poziomu.':
    'This character is too young for that: it takes 10 minutes of play and level 2.'
} satisfies Dict
