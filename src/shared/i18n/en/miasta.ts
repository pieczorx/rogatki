import type {Dict} from '../tlumacz.ts'

export default {
  // --- Pierwsze cele ---
  'Kieszenie są puste, a w trawie coś świeci. Podejdź i podnieś.':
    'Your pockets are empty and something in the grass is glowing. Walk up and grab it.',
  'Sprzedaj znaleziska w kramie': 'Sell your finds at the stall',
  'Kram stoi we wsi i skupuje wszystko. Muchomory też.': 'The village stall buys anything. Even toadstools.',
  'Kup gacie': 'Buy some pants',
  'Ciucholand ma używane, ale z gwarancją. Mamut już się krzywi.':
    'The charity shop has them used, but guaranteed. The mammoth is starting to complain.',
  'Postaw pierwszy dach': 'Put a roof over someone',
  'Byle jaki, byle własny: lokator zapłaci czynsz. Ziemia dolicza się sama.':
    'Any roof will do, as long as it is yours: the tenant pays rent. Land is added automatically.',
  'Postaw przystanek przy wsi': 'Build a stop by the village',
  'Przyjdą na niego ludzie z domów w kółku. Strzałka zna dobre miejsce.':
    'People from the homes in the circle will use it. The arrow knows a good spot.',
  'Postaw drugi w sąsiedniej wsi': 'Build a second one in the next village',
  'Za róg każdy dojdzie pieszo, a do sąsiadów już pojedzie.': 'Nobody takes a train round the corner. To the next village they will.',
  'Połóż 25 pól toru': 'Lay 25 tiles of track',
  'Od drugiego przystanku w stronę pierwszego. Strzałka idzie przodem.': 'From the second stop towards the first. The arrow leads the way.',
  'Połącz przystanki torem': 'Join the two stops with track',
  'Idź do pierwszego i kładź po drodze. Drezyna czeka na ostatnią szynę.':
    'Walk to the first one and lay as you go. The handcar is waiting for the last rail.',
  'Domy przy przystanku to pasażerowie, a pokoje to czynsz.': 'Homes by a stop mean passengers, and rooms mean rent.',
  'Miej w miejscowości najwięcej albo postaw dom z dala od innych i załóż własną.':
    'Own the biggest share of a place, or build a home far from everyone and found your own.',
  'Połącz dwie miejscowości': 'Merge two towns',
  'Gdy zetkną się granicami, burmistrz robi z nich jedno miasto. Zgodę daje się w panelu miejscowości.':
    'Once their borders meet, the mayor can make them one. Consent is given in the town panel.',

  // --- Strzałka celu ---
  '{n}. {miasto}: {cena:zl}': '{n}. {miasto}: {cena:zl}',
  'Na przystanek brakuje {ile:zl}': '{ile:zl} short of a stop',
  'Najszybciej płacą ci z wykrzyknikiem nad głową. Kram skupi też, co leży w trawie.':
    'People with an exclamation mark overhead pay fastest. The stall also buys whatever you find in the grass.',
  'Postaw przystanek · {cena:zl}': 'Build the stop · {cena:zl}',
  'Postaw tu: {co}': 'Build here: {co}',
  'Połóż {n} {n|pole|pola|pól} toru · {cena:zl}': 'Lay {n} {n|tile|tiles} of track · {cena:zl}',
  'Na tor brakuje {ile:zl}': '{ile:zl} short of track',
  'Na dalszy tor trzeba zarobić': 'More track needs more money',
  'Do toru gmina dołoży {cena:zl}': 'The council adds {cena:zl} towards the track',
  '{co}, warte {cena:zl}': '{co}, worth {cena:zl}',
  'Sprzedaj {n} {n|znalezisko|znaleziska|znalezisk}': 'Sell {n} {n|find|finds}',
  'Tu będą naklejki. Pierwsza za to, co leży w trawie.': 'Your stickers go here. The first is for whatever is lying in the grass.',
  'Połącz torem dwa przystanki, a pierwsza drezyna przyjedzie sama i za darmo.':
    'Join two stops with track and your first handcar turns up by itself, free of charge.',

  // --- Do której miejscowości trafi dom ---
  'Powiększy miejscowość {miasto}, a ty tu rządzisz.': '{miasto} will grow, and you run the place.',
  'Stanie w miejscowości {miasto}, a ty tu rządzisz.': 'Goes up in {miasto}, and you run the place.',
  'Powiększy miejscowość {miasto}. Lokatorzy i klienci już tu są.': '{miasto} will grow. Tenants and customers already live here.',
  'Stanie w miejscowości {miasto}. Lokatorzy i klienci już tu są.': 'Goes up in {miasto}. Tenants and customers already live here.',
  'Założysz nową osadę: od razu rządzisz i masz 10% z biletów do niej.':
    'You will found a new settlement: mayor from day one, with 10% of every ticket to it.',
  'Załóż osadę · {cena:zl}': 'Found settlement · {cena:zl}',
  'Nazwa nowej osady': 'Name of the new settlement',
  'Nazwa osady': 'Settlement name',

  // --- Przystanek i jego okolica ---
  'Wskaż miejsce blisko domów. Trzy pola toru są w zestawie.': 'Pick a spot near homes. Three tiles of track are included.',
  'Przystanek nie ma tu miejsca na tor i peron': 'No room here for track and a platform',
  'Postaw mimo to · {cena:zl}': 'Build it anyway · {cena:zl}',
  'Tu nikt nie mieszka. Najbliżej jest {cel}, {far} {far|pole|pola|pól} {dokad}.':
    'Nobody lives here. The nearest place is {cel}, {far} {far|tile|tiles} {dokad}.',
  'Tu nikt nie mieszka, więc nikt nie wsiądzie.': 'Nobody lives here, so nobody will board.',
  'Za blisko poprzedniego: każdy dojdzie pieszo.': 'Too close to the last one: everybody will walk.',
  'Obsłuży {n} {n|osobę|osoby|osób}{skad}.': 'Serves {n} {n|person|people}{skad}.',
  'Przyjadą tu goście, choć nikt nie mieszka.': 'Visitors will come, though nobody lives here.',
  'Tylko nie ma ich dokąd zawieźć.': 'There is just nowhere to take them.',
  'Pojadą do: {cel}, {far} {far|pole|pola|pól} {dokad}, po {cena:zl}.':
    'They will ride to {cel}, {far} {far|tile|tiles} {dokad}, at {cena:zl} each.',
  'Najbliżej czeka {cel}, {far} {far|pole|pola|pól} {dokad}, bilet {cena:zl}.':
    'Nearest in line is {cel}, {far} {far|tile|tiles} {dokad}, ticket {cena:zl}.',
  'Postaw obok domy albo przenieś przystanek bliżej ludzi.': 'Build homes next to it, or move the stop closer to people.',
  'Następny przystanek postaw co najmniej kilkanaście pól dalej.': 'Put the next stop at least fifteen tiles away.',
  'Dociągnij tor do przystanku {cel}: {far} {far|pole|pola|pól} {dokad}.': 'Run track to the {cel} stop: {far} {far|tile|tiles} {dokad}.',
  'Postaw drugi przystanek tam, gdzie {cel}: {far} {far|pole|pola|pól} {dokad}.':
    'Build a second stop at {cel}: {far} {far|tile|tiles} {dokad}.',
  'Na dłuższej trasie ten sam człowiek zapłaci kilka razy więcej.': 'On a longer line the same person pays several times more.',
  'na północ': 'north',
  'na północny wschód': 'north-east',
  'na wschód': 'east',
  'na południowy wschód': 'south-east',
  'na południe': 'south',
  'na południowy zachód': 'south-west',
  'na zachód': 'west',
  'na północny zachód': 'north-west',

  // --- Dwie miejscowości, które się zetkną ---
  'Za miedzą': 'Over the fence',
  'Dzielnice: {lista}': 'Districts: {lista}',
  'Z każdego biletu do tej miejscowości masz {n}%. Do tej pory {cena}.': 'You get {n}% of every ticket to this place. So far {cena}.',
  'też twoje': 'yours too',
  'bez burmistrza': 'no mayor',
  'Połącz w jedno miasto': 'Merge into one town',
  'Jak się będzie nazywać?': 'What shall we call it?',
  'Razem {n} {n|mieszkaniec|mieszkańców|mieszkańców}, czyli {ranga}. Domy, pociągi i ludzie zostają na swoich miejscach.':
    '{n} {n|resident|residents} together, so: {ranga}. Homes, trains and people all stay where they are.',
  Zaproponuj: 'Propose',
  'Zapłacisz dopiero, gdy {kto} się zgodzi.': 'You only pay once {kto} agrees.',
  'Burmistrzem będziesz ty, bo masz tu najwięcej.': 'You will be the mayor, because you own the most here.',
  'Burmistrzem będzie {kto}, bo ma tu najwięcej.': '{kto} will be the mayor, because they own the most here.',
  'Połączysz je, gdy zostaniesz burmistrzem i tam.': 'You can merge them once you are mayor over there too.',
  '{kto} proponuje jedno miasto: {nazwa}. Zapłaci {cena}, dawne nazwy zostaną dzielnicami.':
    '{kto} proposes one town: {nazwa}. They pay {cena}, and the old names live on as districts.',
  Łączymy: 'Merge',
  'Zostajemy osobno': 'Stay separate',
  'Propozycja „{nazwa}” czeka na odpowiedź.': 'The "{nazwa}" proposal is awaiting an answer.',
  Wycofaj: 'Withdraw',

  // --- Odpowiedzi serwera ---
  'Tor dochodzi, więc i drezyna doszła. Czeka na peronie!': 'The track is through, and so is the handcar. It is waiting at the platform!',
  'Kieszenie są puste. W trawie coś świeci.': 'Your pockets are empty. Something in the grass is glowing.',
  'Miejscowości łączy burmistrz': 'Only the mayor can merge towns',
  'Te miejscowości jeszcze się nie stykają': 'These places do not touch yet',
  '{miasto}: nie ma tu burmistrza, który mógłby się zgodzić. Możesz nim zostać.':
    '{miasto}: there is no mayor here to agree. The job is open.',
  'Poczta jeszcze niesie poprzednią propozycję': 'The post is still delivering your last proposal',
  '{imie} chce połączyć {a} i {b} w jedno miasto: {nazwa}. Odpowiedz w panelu miejscowości.':
    '{imie} wants to merge {a} and {b} into one town: {nazwa}. Answer in the town panel.',
  'Tej propozycji już nie ma': 'That proposal is gone',
  'Odpowiada tylko burmistrz': 'Only the mayor can answer',
  '{miasto} woli zostać osobno. Tablice stoją dalej.': '{miasto} would rather stay separate. The signs stay up.',
  '{imie} nie ma teraz {ile:zl} na połączenie': '{imie} does not have {ile:zl} for the merger right now',
  '{a} i {b} to od dziś jedno miasto: {nazwa}': '{a} and {b} are one town from today: {nazwa}'
} satisfies Dict
