import type {Dict} from '../../tlumacz.ts'

/** Pierwsze kroki, misje i dźwięk */
export default {
  Dźwięk: 'Sound',
  Głośność: 'Volume',
  'Wycisz grę': 'Mute the game',

  // Główny cel i sprawy poboczne
  'Główny cel': 'Main goal',
  Poboczne: 'Side jobs',
  'Pokaż sprawy poboczne': 'Show side jobs',
  'Zwiń sprawy poboczne': 'Hide side jobs',
  'Pokaż mi, gdzie': 'Show me where',
  'Strzałka prowadzi teraz gdzie indziej. Kliknij tę kartę, żeby wróciła do celu.':
    'The arrow is pointing somewhere else right now. Click this card to bring it back to the goal.',

  'Wybierz most z półki na dole i wskaż wodę między brzegami.': 'Choose Bridge at the bottom and point at the water between the banks.',
  'Materiały przyjadą nawet z innej krainy, ale z własnego magazynu wychodzą dużo taniej.':
    'Materials will come even from another region, but your own warehouse is much cheaper.',

  // Krok po kroku
  'Twój dom jeszcze się buduje. Wprowadzą się, gdy ekipa skończy.':
    'Your house is still going up. People move in when the crew is done.',
  'Kliknij wodę między brzegami.': 'Click the water between the banks.',
  'Kliknij tor, drogę albo wodę, nad którą ma stanąć.': 'Click the track, road or water it should go over.',
  'Wybierz most. Drogę albo tor poprowadzisz po nim potem.': 'Choose a bridge. The road or track goes over it afterwards.',
  'Otwórz „Most”. Są tam mosty na rzeki i wiadukty nad torami.':
    'Open “Bridge”. It has bridges for rivers and viaducts for going over tracks.',
  'Wróć do widoku z góry, wtedy pojawi się „Buduj”.': 'Go back to the top view and “Build” will show up.',
  'Wróć do widoku z góry klawiszem V.': 'Press V to go back to the top view.',
  'Otwórz koło gestów klawiszem G.': 'Press G to open the gesture wheel.',
  'Wyjdź na brzeg. Z wody nie da się budować.': "Get out onto the bank. You can't build from the water.",
  'Zamknij to okno, żeby iść dalej.': 'Close this window to carry on.',
  'Naciśnij „{co}”.': 'Press “{co}”.',
  'Idź za żółtą strzałką. Chodzi się klawiszami W, A, S, D.': 'Follow the yellow arrow. Walk with W, A, S and D.',
  'Idź za żółtą strzałką. Chodzi się lewą gałką.': 'Follow the yellow arrow. Walk with the left stick.',
  'Idź za żółtą strzałką. Przeciągnij palcem w lewym dolnym rogu.': 'Follow the yellow arrow. Drag your finger in the bottom left corner.',
  'Idź za strzałką. W trawie coś świeci.': 'Follow the arrow. Something is glowing in the grass.',
  'W pobliżu nic już nie świeci. Przejdź kawałek dalej.': 'Nothing left glowing around here. Walk a bit further.',
  'Brakuje {ile:zl}. Sprzedaj w kramie to, co masz w kieszeni.': "You're {ile:zl} short. Sell what's in your pocket at the stall.",
  'Brakuje {ile:zl}. Podnoś, co świeci w trawie, albo pomóż komuś z wykrzyknikiem.':
    "You're {ile:zl} short. Pick up what glows in the grass, or help someone with an exclamation mark.",
  'Naciśnij „Sprzedaj” na samej górze.': 'Press “Sell” at the very top.',
  'Kieszenie są puste. Zamknij kram i podnieś coś, co świeci w trawie.':
    'Your pockets are empty. Close the stall and pick up something glowing in the grass.',
  'Kieszenie są puste. Najpierw podnieś coś, co świeci w trawie.': 'Your pockets are empty. Pick up something glowing in the grass first.',
  'Masz w ręku narzędzie. Odłóż je, żeby wrócić do celu.': "You're holding a tool. Put it away to get back to the goal.",
  'Tu się nie da, bo coś stoi na drodze. Spróbuj kawałek dalej.': "Can't do it here, something is in the way. Try a bit further along.",
  'Kliknij początek toru. Trasę pokazują żółte strzałki na ziemi.':
    'Click where the track should start. The yellow arrows on the ground show the way.',
  'Teraz kliknij koniec toru.': 'Now click where the track should end.',
  'Kliknij pole pod żółtym znacznikiem.': 'Click the tile under the yellow marker.',
  'Idź za strzałką. Tu stanie przystanek: {miasto}.': 'Follow the arrow. This stop goes here: {miasto}.',
  'Idź za strzałką. Tam zaczyna się następny kawałek toru.': 'Follow the arrow. The next bit of track starts there.',
  'Idź za strzałką do kramu we wsi.': 'Follow the arrow to the stall in the village.',
  'Idź za strzałką do sklepu z używanymi ubraniami.': 'Follow the arrow to the second-hand clothes shop.',
  'Wybierz spodnie i naciśnij „Kup i załóż”.': 'Pick some trousers and press “Buy and wear”.',
  'Idź za strzałką do swojej drezyny.': 'Follow the arrow to your handcar.',
  'Idź na swój przystanek. Tam czeka drezyna, a nowy pociąg kupisz na miejscu.':
    'Go to your stop. Your handcar is there, and you can buy a new train on the spot.',
  'Teraz jedziesz jako pasażer. Wysiądź i wsiądź do własnej drezyny.': "You're riding as a passenger. Get off and board your own handcar.",
  'Naciśnij „{co}”, a drezyna sama stanie przy peronie.': 'Press “{co}” and the handcar will pull up at the platform by itself.',
  'Jedziesz! Przystanek i odległość widać na pulpicie.': 'Off you go! The dashboard shows the next stop and how far it is.',
  'Poczekaj chwilę na peronie, aż ktoś wsiądzie.': 'Wait at the platform for a moment until someone gets on.',
  'Ludzie siedzą. Naciśnij „{co}”.': "Everyone's seated. Press “{co}”.",
  'Dalej nie ma toru. Naciśnij „{co}”.': "There's no more track ahead. Press “{co}”.",
  'Jedź do drugiego przystanku.': 'Drive to the other stop.',
  'Wysiądź, do tego celu idzie się pieszo.': 'Get off, this goal is done on foot.',
  'Kliknij wolną trawę. Zielony podgląd znaczy, że się zmieści.': 'Click some empty grass. A green preview means it fits.',
  'Wybierz dom, na który cię stać: {co}, półka „{polka}”.': 'Pick a home you can afford: {co}, on the “{polka}” shelf.',
  'Idź za strzałką na wolną działkę.': 'Follow the arrow to a free plot.',
  'Otwórz „Budynki” i wybierz dom.': 'Open “Buildings” and pick a home.',
  'Ktoś już u ciebie mieszka. Czynsz wpadnie za chwilę.': 'Someone already lives in your place. The rent will drop in shortly.',
  'Twój dom stoi w miejscowości bez przystanku. Postaw tam przystanek albo dom przy swojej linii.':
    "Your home is in a town without a stop. Build a stop there, or a home by your own line.",
  'Kliknij miejsce blisko domów w tej wsi.': 'Click a spot close to the houses in this village.',
  'Wybierz gest. Widzą go wszyscy obok.': 'Pick a gesture. Everyone nearby can see it.',
  'Otwórz koło gestów: klawisz G albo ten przycisk.': 'Open the gesture wheel: press G or this button.',
  'Otwórz menu i wybierz „Gesty i rzuty”.': 'Open the menu and pick “Gestures and throws”.',
  'Zlecenie jest wzięte. Co zrobić, mówi pasek pod tą kartą.': 'You have a job. The strip below this card says what to do.',
  'Wybierz kartkę i naciśnij „Biorę”.': 'Pick a note and press “I’ll do it”.',
  'Idź za strzałką na przystanek. Wisi tam tablica zleceń.': "Follow the arrow to the stop. There's a job board on it.",

  // Towar z innej krainy i pierwszy ładunek
  'Kup towar tu, sprzedaj w innej krainie': 'Buy goods here, sell them in another region',
  'Kram ma zakładkę „Towary krain”. Kup tutejszy towar i sprzedaj go w kramie innej krainy. Znaleziska się nie liczą.':
    'The stall has a “Regional goods” tab. Buy the local goods and sell them at a stall in another region. Things you found don’t count.',
  'Postaw tartak na złożu, przystanek do 7 pól od niego i puść wagon towarowy tam, gdzie to kupią.':
    'Build a sawmill on a deposit, a stop within 7 tiles of it, and send a freight wagon to someone who buys the goods.',
  'Kup tutejszy towar: tu kosztuje najmniej.': 'Buy the local goods: this is where they cost the least.',
  'Tu go nie kupią, bo jest stąd. Zawieź go do innej krainy.': "They won't buy it here, it's from here. Take it to another region.",
  'Naciśnij „Sprzedaj” przy swoim towarze.': 'Press “Sell” next to your goods.',
  'Towar jest w plecaku. Strzałka prowadzi do innej krainy, tam go kupią.':
    "The goods are in your backpack. The arrow leads to another region, where they'll buy them.",
  'Idź do kramu i kup tutejszy towar w zakładce „Towary krain”.': 'Go to the stall and buy the local goods in the “Regional goods” tab.',
  'Kliknij złoże. Najbliższe pokaże „Prowadź” obok podglądu.': 'Click a deposit. “Lead the way” next to the preview shows the nearest one.',
  'W okolicy nie masz tartaku ani kopalni. Postaw je na złożu.': 'You have no sawmill or mine around here. Build one on a deposit.',
  '{co}: budowa trwa. Tymczasem postaw obok przystanek.': '{co}: under construction. Meanwhile, build a stop next to it.',
  '{co}: postaw przystanek najdalej {n} pól od ściany, a towar sam na niego trafi.':
    '{co}: build a stop within {n} tiles of the wall, and the goods will get there by themselves.',
  'Kup na przystanku {nazwa} pociąg i doczep wagon towarowy.': 'Buy a train at {nazwa} and couple a freight wagon to it.',
  'Jedź z towarem do wsi albo zakładu, który go kupi. Na innym przystanku rozładuje się sam.':
    'Take the goods to a village or a plant that buys them. At another stop they unload by themselves.',

  // Dlaczego coś nie działa
  'Przywieź ludzi pociągiem: kto znajdzie wolny dom, wprowadzi się i zapłaci.':
    'Bring people by train: whoever finds a free home moves in and pays.',
  'Przywieź ludzi z innej miejscowości: co czwarty pasażer szuka tu mieszkania.':
    'Bring people from another town: every fourth passenger is looking for a home here.',
  'Ludzie przyjeżdżają tu tylko pojazdami. Postaw w tej miejscowości przystanek.':
    'People only get here by public transport. Build a stop in this town.',
  'Do małej wsi przychodzi parę osób na minutę. Z przystankiem dom zapełni się szybciej.':
    'A small village gets a few walkers a minute. With a stop the home fills up faster.',
  'Nikt nie mieszka: {dom}. {czemu}': 'Nobody lives here: {dom}. {czemu}',
  'Droga nie pójdzie po wodzie. Kliknij i postaw najpierw most na {n} {n|pole|pola|pól}.':
    "A road can't run on water. Click and build a bridge first, {n} {n|tile|tiles} long.",
  'Tor nie pójdzie po wodzie. Kliknij i postaw najpierw most na {n} {n|pole|pola|pól}.':
    "Track can't run on water. Click and build a bridge first, {n} {n|tile|tiles} long.",
  'Skąd się biorą materiały': 'Where materials come from',
  'Przyjadą same: z twojego składu, z najbliższego magazynu, a resztę dowiezie droga hurtownia. Własny tartak albo huta wychodzi taniej.':
    'They come by themselves: from your depot, the nearest warehouse, and the rest from a pricey wholesaler. Your own sawmill or steelworks is cheaper.',

  // Strajk gołębi
  'Podejdź i krzycz albo trąb, aż wszystkie ustąpią': 'Walk up and shout or honk until they all give in',
  'Krzyknij na gołębie: jeszcze {n}': 'Shout at the pigeons: {n} left',
  'Gołębie cię nie słyszą. Siedzą tu: {miejsce}, {n} m stąd.': "The pigeons can't hear you. They're at {miejsce}, {n} m from here.",
  'po wszystkim': 'all over',
  'Gołębie dostały okruszki i zwolniły tory.': 'The pigeons got their crumbs and cleared the track.',

  // Zaproszenie
  'Zagraj ze znajomymi': 'Play with friends',
  'Kto wejdzie z twojego linku, zacznie niedaleko ciebie, ale na swoich dwóch wsiach.':
    'Whoever joins from your link starts near you, but with two villages of their own.',
  'Skopiuj link': 'Copy link',
  'Link dla znajomych': 'Link for friends',
  'Link skopiowany. Wyślij go znajomym.': 'Link copied. Send it to your friends.',

  // Nowości
  'Każdy zaczyna u siebie': 'Everyone starts on their own patch',
  'Nowa osoba dostaje dwie sąsiednie wsie z planem pierwszej linii, z dala od cudzych torów i z miejscem na więcej.':
    "New players get two neighbouring villages with a first line planned, away from other people's tracks and with room to grow.",
  'Główny cel mówi, co kliknąć': 'The main goal says what to click',
  'Karta prowadzi krok po kroku, a żółta ramka pokazuje właściwy przycisk. Naklejka w celach przypomni, jak to było.':
    'The card guides you step by step and a yellow frame shows the right button. Stickers in Goals remind you how it went.',
  'Skopiuj go w ustawieniach. Kto z niego wejdzie, zacznie niedaleko ciebie, ale na swoich dwóch wsiach.':
    'Copy it in Settings. Whoever uses it starts near you, but with two villages of their own.',
  'Sprawy poboczne stoją osobno': 'Side jobs stand apart',
  'Misje, zlecenia i wydarzenia mają własny nagłówek pod głównym celem. Kliknij go, żeby je zwinąć.':
    'Missions, jobs and events have their own heading under the main goal. Click it to fold them away.',
  'Ściszysz grę jeszcze przed wejściem': 'Turn it down before you even enter',
  'Głośnik na ekranie startowym ma te same suwaki co ustawienia. Jeden przycisk wycisza wszystko.':
    'The speaker on the start screen has the same sliders as Settings. One button mutes everything.',
  'Wiadomo, czemu dom stoi pusty': 'You can tell why a home is empty',
  'Panel domu mówi, skąd wezmą się lokatorzy, a gdy w miejscowości nie ma przystanku, od razu daje go do ręki.':
    'The home panel says where tenants will come from, and if the town has no stop, it hands you one.',
  'Towar krain ma jasny cel': 'The regional goods goal is clear',
  'Kup go w kramie i sprzedaj w innej krainie. Strzałka pokaże jedno i drugie miejsce.':
    'Buy them at a stall and sell them in another region. The arrow shows you both places.',
  'Do strajku gołębi da się trafić': 'You can find the pigeon strike',
  'Kalendarz prowadzi do nich strzałką, krzyk słychać z daleka, a na przycisku widać, ile gołębi jeszcze siedzi.':
    'The calendar leads you there with an arrow, shouts carry further, and the button shows how many pigeons are left.',
  'Zapalona latarnia naprawdę świeci': 'A lit street lamp really shines',
  'W misji z latarniami lampa gasła po zapaleniu. Od tej wersji świeci do rana i widzą ją wszyscy obok.':
    'In the lamplighter mission the lamp went out once lit. From this version on it shines till morning and everyone nearby sees it.'
} satisfies Dict
