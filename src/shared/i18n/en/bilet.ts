import type {Dict} from '../tlumacz.ts'

/** Bilet miesięczny: panel, kasa, znaki na półkach i odmowy serwera */
export default {
  'Bilet miesięczny': 'Monthly Pass',
  Bilet: 'Pass',
  'Mój bilet': 'My pass',
  'Ma bilet miesięczny': 'Has a Monthly Pass',

  // --- Na półkach ---
  'Z biletem miesięcznym': 'With the Monthly Pass',
  'i od poziomu {n}': 'and from level {n}',
  'w grze kosztuje {cena}': 'costs {cena} in the game',
  'Zobacz bilet': 'See the pass',
  '{nazwa}, {cena}, z biletem miesięcznym od poziomu {n}': '{nazwa}, {cena}, with the Monthly Pass from level {n}',
  '{co}: z biletem miesięcznym': '{co}: comes with the Monthly Pass',

  // --- Panel ---
  'Dla tych, którzy grają długo': 'For players in it for the long haul',
  'Na tym serwerze biletów nie ma i wszystko jest otwarte dla wszystkich.': 'This server has no passes: everything is open to everyone.',
  'Co jest na bilet': 'What comes with the pass',
  '{n} {n|rzecz|rzeczy|rzeczy} więcej do zbudowania': '{n} more {n|thing|things} to build',
  '{budowle}, {auta}, {statki}, {pociagi}, {wagony} i {tramwaje}.': '{budowle}, {auta}, {statki}, {pociagi}, {wagony} and {tramwaje}.',
  '{n} {n|budowla|budowle|budowli}': '{n} {n|building|buildings}',
  '{n} {n|tramwaj|tramwaje|tramwajów}': '{n} {n|tram|trams}',
  'Płacisz za nie jak zwykle, złotówkami z gry.': 'You pay for them as usual, in game money.',
  'Bez reklam, w grze i na stronie': 'No adverts, in the game or on the website',
  'Półtora raza więcej drobiazgów na działkach': 'One and a half times the trinkets on your plots',
  'Mały bilet przy twoim imieniu': 'A little ticket next to your name',
  'Co postawisz, zostaje twoje także po końcu biletu': 'What you build stays yours, even after the pass ends',
  'Tory, drogi, stacje, cele i misje są dla wszystkich i żaden cel nie wymaga biletu.':
    'Tracks, roads, stations, goals and missions are for everyone, and no goal needs a pass.',
  'Rzeczy na bilet zaczynają się od poziomu {od}, więc na razie niczego ci nie brakuje.':
    'The things on the pass start at level {od}, so you aren’t missing anything yet.',
  'Na dłużej': 'For longer',
  'Dwa sposoby, ta sama cena': 'Two ways, one price',
  'Co miesiąc': 'Every month',
  'co miesiąc': 'every month',
  'Odnawia się sam, aż zrezygnujesz. Rezygnujesz tutaj, jednym przyciskiem. Płacisz kartą.':
    'Renews by itself until you cancel. You cancel right here, with one button. Pay by card.',
  'Kup bilet': 'Get the pass',
  'Jeden miesiąc': 'One month',
  'jeden raz': 'just once',
  'Płacisz raz i nic się nie odnawia. BLIK, Przelewy24 albo karta.': 'You pay once and nothing renews. BLIK, Przelewy24 or card.',
  'Płacisz raz i nic się nie odnawia.': 'You pay once and nothing renews.',
  'Najpierw poprosimy o konto: bilet działa wtedy na każdym twoim urządzeniu.':
    'We’ll ask for an account first: that way the pass works on all your devices.',
  'Cała lista i zasady': 'The full list and the rules',

  // --- Bilet w ręku ---
  'Działa do: {data}': 'Valid until {data}',
  'Potem kończy się sam i nic się nie pobierze.': 'Then it simply ends, and nothing will be charged.',
  'Tego dnia pobierze się {cena} i zacznie się następny miesiąc.': 'On that day you pay {cena} and the next month begins.',
  'Odnawianie jest wyłączone. Nic więcej się nie pobierze.': 'Renewal is off. You won’t be charged again.',
  'Bank nie przepuścił opłaty': 'The bank turned the payment down',
  'Bilet działa jeszcze do: {data}. Dopłać {cena} albo podaj inną kartę, a wszystko zostanie po staremu.':
    'Your pass still works until {data}. Pay {cena} or use another card, and everything carries on as before.',
  'W zapasie masz jeszcze {n} {n|dzień|dni|dni} z kodów i pojedynczych miesięcy. Ruszą, gdy abonament się skończy.':
    'You have {n} more {n|day|days} in reserve from codes and single months. They start when the subscription ends.',
  'Dokończ płatność': 'Complete the payment',
  'Zrezygnuj z odnawiania': 'Cancel renewal',
  'Włącz odnawianie z powrotem': 'Turn renewal back on',
  'Gotowe. Nic więcej się nie pobierze.': 'Done. You won’t be charged again.',
  'Bilet znowu odnawia się sam.': 'The pass renews by itself again.',
  'Ten bilet pamięta tylko ta przeglądarka. Z kontem nie przepadnie.':
    'Only this browser remembers your pass. With an account it can’t get lost.',

  // --- Kod ---
  'Masz kod?': 'Got a code?',
  'Kod na bilet': 'Pass code',
  'Użyj kodu': 'Use the code',
  'Kod działa. Dostajesz {n} {n|miesiąc|miesiące|miesięcy} biletu.': 'The code works. You get {n} {n|month|months} of the pass.',

  // --- Odstąpienie od umowy ---
  'Odstąpienie od umowy': 'Withdrawing from the contract',
  'Masz na to czas do: {data}. Wróci {cena} za niewykorzystane dni, a opłacony miesiąc skończy się od razu.':
    'You can do this until {data}. You get {cena} back for the unused days, and the month you paid for ends at once.',
  'Odstępuję od umowy': 'Withdraw from the contract',
  'Tak, oddajcie {cena}': 'Yes, give me {cena} back',
  'Umowa rozwiązana. Zwrot dociera zwykle w 5 do 10 dni roboczych.': 'The contract is over. Refunds usually take 5 to 10 working days.',

  // --- Kasa ---
  'Odnawia się sam co miesiąc, za tę samą cenę, aż zrezygnujesz. Rezygnujesz w grze, jednym przyciskiem.':
    'Renews by itself every month at the same price until you cancel. You cancel in the game, with one button.',
  'Bilet na jeden miesiąc': 'Pass for one month',
  'Miesiąc liczy się od zapłaty, a gdy masz już bilet, od jego końca. Potem nic się nie odnawia.':
    'The month starts when you pay or, if you already have a pass, when that one ends. Nothing renews afterwards.',
  'Chcę, żeby bilet działał od razu, zanim minie 14 dni na odstąpienie od umowy. Odstępując, płacę tylko za wykorzystane dni. Wiem, że {cena} pobierze się co miesiąc, aż zrezygnuję w panelu „Bilet miesięczny”.':
    'I want the pass to start now, before my 14-day withdrawal period ends. If I withdraw, I pay only for the days used. I know that {cena} will be charged every month until I cancel in the “Monthly Pass” panel.',
  'Chcę, żeby bilet działał od razu, zanim minie 14 dni na odstąpienie od umowy. Odstępując, płacę tylko za wykorzystane dni.':
    'I want the pass to start now, before my 14-day withdrawal period ends. If I withdraw, I pay only for the days used.',
  '{n} {n|rzecz|rzeczy|rzeczy} więcej do zbudowania i kupienia, od poziomu {od}.':
    '{n} more {n|thing|things} to build and buy, from level {od} up.',
  'Bilet kupuje się na konto. Dzięki temu działa na każdym twoim urządzeniu.':
    'The pass belongs to an account. That way it works on all your devices.',
  'Płacę co miesiąc': 'Pay every month',
  'Następna opłata za miesiąc. Po rezygnacji nie będzie żadnej.': 'The next payment is in a month. Cancel and there won’t be one.',
  'Bilet już działa. Odnowi się za miesiąc, a zrezygnować możesz w każdej chwili.':
    'Your pass is working. It renews in a month, and you can cancel at any time.',
  'Bilet już działa. Po miesiącu skończy się sam.': 'Your pass is working. It ends by itself after a month.',
  'Pokaż mój bilet': 'Show my pass',

  // --- Konto, ustawienia i reklamy ---
  'odnowi się: {data}': 'renews on {data}',
  'działa do: {data}': 'valid until {data}',
  'Najpierw konto, a zaraz po nim kasa z biletem.': 'Account first, and the till with your pass right after it.',
  'Za niewykorzystane dni banerów i biletu pieniądze wracają do ciebie, a za baner bez akceptacji cała kwota. Bilet przestaje się odnawiać. Wyłączone reklamy przepadają.':
    'You get money back for the unused days of your banners and your pass, and the full price of any banner not yet approved. The pass stops renewing. The ad-free purchase is lost.',
  'Co daje i gdzie wpisać kod': 'What it gives you and where to enter a code',
  'Wyłączone z biletem': 'Off with your pass',
  'Cisza z biletem miesięcznym': 'Peace and quiet with the Monthly Pass',
  'Dopóki bilet działa, reklam nie ma ani w grze, ani na stronie.':
    'As long as your pass is valid, there are no adverts in the game or on the website.',
  'Wyłączone, dopóki działa bilet.': 'Off for as long as your pass is valid.',

  // --- Wersja 0.11 ---
  'Dla tych, co grają długo': 'For the long haul',
  'Bilet miesięczny daje więcej budowli, pociągów, tramwajów, aut i statków od poziomu 20. Grać nadal można za darmo.':
    'The Monthly Pass gives you more buildings, trains, trams, cars and boats from level 20 up. Playing is still free.',
  'Kosmodrom, lotniskowiec i dziesiątki innych okazów. Płacisz co miesiąc albo raz, a rezygnujesz jednym przyciskiem.':
    'A spaceport, an aircraft carrier and dozens of other showpieces. Pay monthly or just once, and cancel with one button.',
  'Żółty znaczek przy największych okazach': 'A yellow mark on the biggest showpieces',
  'Część rzeczy od poziomu 20 kupuje się teraz z biletem. Kliknij, żeby je obejrzeć. Co już masz, zostaje twoje.':
    'Some things from level 20 up now come with the pass. Click one to have a look. Whatever you already own stays yours.',
  'Kod na darmowy bilet': 'A code for a free pass',
  'Masz kod ze streama albo w nagrodę? Wpisz go w ustawieniach, pod „Bilet miesięczny”. Działa też bez konta.':
    'Got a code from a stream or as a prize? Enter it in the settings, under “Monthly Pass”. No account needed.',

  // --- Odmowy i wieści z serwera ---
  'Biletów na razie tu nie ma': 'There are no passes here yet',
  'Biletów na razie nie sprzedajemy': 'We aren’t selling passes at the moment',
  'Najpierw się zaloguj. Bilet jest na konto, żeby nie przepadł razem z przeglądarką.':
    'Please log in first. The pass belongs to an account, so it can’t get lost along with your browser.',
  'Masz już bilet, który odnawia się sam': 'You already have a pass that renews by itself',
  'Ten bilet jeszcze działa. Zamiast kupować, wznów go.': 'That pass is still valid. Turn renewal back on instead of buying another.',
  'Nie masz biletu, który odnawia się sam': 'You don’t have a pass that renews by itself',
  'Kasa z biletami ma teraz dla ciebie przerwę. Zapraszamy za parę tygodni.':
    'The ticket office is closed to you for now. Please come back in a few weeks.',
  'Za dużo nietrafionych kodów. Spróbuj za godzinę.': 'Too many wrong codes. Try again in an hour.',
  'Nie ma takiego kodu. Sprawdź, czy wszystko się zgadza.': 'There is no such code. Check that you typed it correctly.',
  'Ten kod już u ciebie zadziałał': 'You have already used this code',
  'Ten kod już nie działa': 'This code no longer works',
  'Ten kod stracił ważność': 'This code has expired',
  'Ten kod ktoś już wykorzystał': 'This code has already been used',
  'Bank nie przepuścił opłaty za bilet miesięczny. Zajrzyj do panelu biletu.':
    'The bank turned down the payment for your Monthly Pass. Have a look at the pass panel.',
  'Nie udało się pobrać opłaty, więc bilet się skończył. Nic więcej nie pobierzemy, a wszystko, co masz, zostaje twoje.':
    'We couldn’t take the payment, so your pass has ended. We won’t charge you again, and everything you have stays yours.',
  'Dostajesz bilet miesięczny w prezencie: {n} {n|miesiąc|miesiące|miesięcy}.':
    'You’ve been given a Monthly Pass as a present: {n} {n|month|months}.',
  'Bilet miesięczny się skończył. Wszystko, co masz, zostaje twoje.': 'Your Monthly Pass has ended. Everything you have stays yours.'
} satisfies Dict
