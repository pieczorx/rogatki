/**
 * Rdzenie, z których names.ts robi Pierogowo, Pierożyska i Pierogobrzeg. Zapisane tak, jak stoją przed -owo.
 * Kreska na końcu znaczy, że rdzeń nie znosi zmiękczania: z „cukr” wyszłaby choroba, a z „kork” nic, co da się wymówić.
 * Rdzeń na „i” jest miękki: koni-, gęsi-.
 */
export const RDZENIE = `
  semafor szyn tor peron wagon parowoz bilet dworc- podkład rozjazd szlaban szlak tunel wiadukt nasyp przejazd konduktor
  dróżnik gwizdk- lokomotyw drezyn kolej tender zderzak hamulc- pantograf kolein tramwaj zajezdni pociąg- ekspres- rozkład
  przesiadk- kas kasownik plomb- tłuczni smar dym kotł gwizdawk- lamp drut prąd iskr- węgl żużl kork- wajch- latarni
  bagaż walizk- kufer- pasażer gapowicz zawiadowc- mijank- rogatk- poręcz stopni-

  asfalt bruk beton żwir piask- dziur wyboj objazd zakręt rond mandat radar pachołk- krawężnik chodnik most kładk- barierk-
  klakson opon gaźnik wydech bak gum korb sprzęgł- kierownik kapsl taczk- woz bryczk- furmank- traktor przyczep kombajn
  maluch autobus przystank- rower hulajnog lawet łat kałuż skrót- pobocz drogowskaz- skrzyżowani- parking- garaż

  pierog bigos żurk- rosoł barszcz kapuśniak ogórk- kiszonk- kapust burak marchewk- pietruszk- cebul czosnk- grzyb kurk- maślak
  borowik rydz pieczark- ser twarog masł mlek śmietan kefir jogurt- jajk- kiełbas szynk- boczk- salceson kaszank- parówk-
  pasztet smalc- skwark- schab kotlet kopyt klusk- kluch gołąbk- naleśnik plack- racuch pączk- piernik sernik mak szarlotk-
  drożdż bułk- chleb chałk- obwarzank- precl kromk- okruszk- kasz groch fasol bob dyni kompot kisiel budyni galaret dżem
  powidł- miod herbat kaw cukr- sol pieprz- musztard chrzan oct- śledzi karp szprot dorsz oscypk- landryn lizak cukierk- wafl
  andrut oranżad zapiekank- frytk- keczup majonez jabłk- gruszk- śliwk- malin agrest porzeczk- czereśni wiśni truskawk-
  rabarbar pokrzyw szczaw koperk- lubczyk rzodkiewk- kalafior brukselk- kalarep ziemniak kartofl pyz zup garnk- patelni
  łyżk- widelc- chochl talerz spiżarni słoik wiaderk- durszlak imbryk czajnik kubk- rondl zakwas ogon flak- pyr żur

  kot kocur piesk- kundl burk- azor kogut kur kurczak kaczk- gęsi gąsior indyk gołębi wróbl sikork- bocian żuraw wron kruk
  gawron sow puszczyk dzięcioł jastrzębi bażant kuropatw- przepiórk- szpak jaskółk- czapl kukułk- kormoran mew łabędzi krow
  cielak byk baran owieczk- koz kozł koni kobył źrebak osł świni prosiak knur dzik wilk lis borsuk bobr wydr jeż kret
  chomik mysz szczur nietoperz wiewiórk- zając królik sarn jeleni łosi żubr niedźwiedzi rysi żab ropuch traszk- jaszczur
  żmij ślimak komar much bąk trzmiel pszczoł os szerszeni mrówk- żuk świerszcz pająk stonog kleszcz pchł- rak szczupak sum
  leszcz karasi węgorz lin płotk- kijank- pijawk- bizon gąsienic motyl ćm- kozioroż- jamnik mops- chart kanark- papug sokoł

  deszcz mżawk- mgł burz grad piorun grzmot wiatr wichur wichr- śnieg zasp mroz szron sopl lod zawiej zamieci chmur- tęcz ros
  skwar upał błot bagn- szlam roztop odwilż przeciąg- parasol kalosz kapot szalik czapk- rękawic plusk- ulew zawieruch
  słot kapuz- tajfun- mokradł-

  drzemk- chrap leżak kanap hamak poduszk- piernat koc pierzyn kołdr- piżam kapci pantofl bambosz leni leniuch leser wałkoni
  obibok śpioch ziew- gapi ciamajd fajtłap maruder guzdrał jutr- sjest- nud łazęg przerw- urlop niedziel weekend- fajrant
  bumelant plotk- kołysk- materac podusi- ziewacz

  remont młotk- młot gwoździ śrub śrubk- nakrętk- wiertark- wiertł- łopat kilof cegł pustak cement zapraw tynk- pędzl farb
  lakier drabin dźwig kopark- walc- betoniark- szpachl pap smoł desk- dech trocin opiłk- usterk- prowizork- fuszerk- partacz
  majstr- hydraulik kran rur uszczelk- syfon kafl komin dachówk- rynn- plandek sznurk- łom pił szlifierk- nit blach złom
  zawias kątownik poziomic wkręt taśm- klej śrubokręt- kombinerk- obcęg- imadł- heblark- styropian gips- wapni

  urzęd pieczątk- stempl podani petent papier formularz druk druczk- kwit paragon faktur podatk- opłat danin składk- teczk-
  segregator spinacz zszywk- biurk- okienk- kolejk- numerk- sołtys wójt burmistrz sekretark- referent protokoł paragraf
  regulamin wniosk- podpis parafk- ankiet termin narad kontrol inspektor dekret ustaw gmin powiat etat emeryt biurokrat
  kalkulator- dziurkacz atrament kałamarz skoroszyt gablot rubryk ewidencj notes

  dęb brzoz sosn świerk- jodł lip olch buk klon grab wierzb jarzębin kasztan żołędzi szyszk- paproci wrzos poziomk- jagod
  jeżyn borówk- krzak chaszcz chrust trzcin tatarak pni- korzeni konar sęk dziupl gniazd- polan łąk pol ugor snop stog sian
  słom żyt pszenic rzep rzepak chwast łopian mlecz stokrotk- bławat koniczyn kamieni głaz skał glin torf muł strumyk
  potok staw jezior brod dołk- górk- pagórk- wzgórz szuwar kaczeńc- rumiank- łubin słonecznik jemioł porost huragan-
  żywic igliwi- mchowisk- leszczyn

  gaci skarpet guzik sznurówk- kapelusz beret wąs łysin pięt kolan łokci nos zęb czkawk- katar drapak siniak plastr- termos
  kanapk- plecak tobołk- work- kosz koszyk beczk- baniak bidon wiadr- mop miotł szczotk- mydł ręcznik wann- świec żarówk-
  lampk- bezpiecznik anten gramofon akordeon trąbk- bębn- skrzypc- gitar harmoni dzwonk- dzwon zegar budzik klucz kłódk-
  zamk- klamk- furtk- płot sztachet bud szop stodoł obor chlew kurnik gołębnik studni piwnic strych okn- prog piec
  pokrywk- stołk- taboret fotel szaf komod dywan firan wazon parapet balkon ganek- szyld- latawc- bączk- huśtawk- karuzel
  skakank- katapult- armat konewk- grabi wideł- kosiark- sekator nawoz- kompost- szklarni donic- grządk- dzban miednic

  krasnal skrzat czart strach upior smok rycerz pirat rybak kowal młynarz piekarz szewc- stolarz listonosz kominiarz
  muzykant kapel wesel imienin potańcówk- babk- dziadk- wujk- szwagr- sąsiad kuzyn chłop gospodarz kibic wędkarz harcerz
  bałagan ambaras hałas rwetes harmider galimatias kłopot pech- fart psikus figl kawał żart fikołk- koziołk- wygibas hopk-
  guz cud grat szmelc- bibelot rupieci kapral- woźnic zbój bednarz garncarz drwal pasterz zegarmistrz organist-
  bajarz gawęd facecj- oberk- mazurk- kujawiak polk- orkiestr- swat drużb kum- bliźniak pradziad- jubilat stryj wagarowicz

  nastawni bufor resor sprężyn łożysk- wentyl- manometr- syren gong- pomost estakad barier zapor konduktork- bileterk- kasjerk-
  rewizor kontroler kurier depesz telegraf telegram lornetk- kompas map atlas globus bagażnik kolejarz pojemnik kontener
  cystern węglark- salonk- kuszetk- wagonik ciuchci peleryn

  kołacz strucl- bab pampuch knedl- krokiet zraz gulasz- bryndz- podpłomyk proziak makaron sałat sos korniszon patison cukini-
  por- seler szparag botwin sałatk- krupnik zalewajk- flaczk- pulpet klopsik kwas maślank- serwatk- żelatyn- orzech migdał
  rodzynk- cynamon wanili- goździk kmink- majerank- bazyli- mięt melis tymiank- lawend szałwi- anyż imbir papryk

  jelonk- szczygl czyżyk zięb kawk- gil perkoz bekas czajk- pelikan flaming- pingwin strusi perliczk- kapłon łasic kun nork-
  tchórz świstak susł ryjówk- tur osiołk- pudl- ogar wilczur szarańcz karaluch padalc- żółwi jesiotr łososi pstrąg sandacz
  okoni miętus ważk- cykad

  zefir- śnieżk- bałwan sank- łyżw- nart- gołoledzi zorz świt- zmierzch południ księżyc- gwiazd- komet planet słoneczk- cieni

  kocyk zasłon obrus serwet serwetk- haft- szelk- kamizel kufajk- walonk- gumiak trampk- chodak klapk- szlafrok szlafmyc
  kożuch fartuch krawat parawan wieszak kredens skrzyni szuflad półk- stolik ław wiklin bursztyn koral kryształ lusterk-
  grzebieni pralk- pralni suszark- magl żelazk- młynk- tark- moździerz patyk badyl kołk- palik szczebl belk- gont- podłog
  zapałk- ognisk- popioł hydrant- remiz strażak topor siekier

  tkacz kołodziej cieśl zdun druciarz szklarz murarz tynkarz dekarz brukarz flisak przewoźnik furman stangret cyrulik aptekarz
  kramarz karczmarz zielarz bartnik pszczelarz leśnik ogrodnik kucharz kelner krawc- zecer

  marud zrzęd gaduł plotkarz chichot śmiech uśmiech mruk ponurak mądral spryciarz cwaniak kombinator niezdar gamoni gałgan
  łobuz urwis huncwot hultaj nicponi wiercipięt- powsinog włóczykij łakomczuch żarłok niejadk- zmarzluch zmarźlak zuch chwat
  dobosz trębacz grajk- skrzypk-

  akt- sygnatur załącznik poczt- paczk- kopert- znaczk- pocztówk- list depozyt- rachunk- grosik talar dukat skarbonk- skarb

  dolin wąwoz wydm- plaż wysepk- zatok przystani łódk- kajak wiosł żagl kotwic tratw- prom grobl kanał studzienk- mostk-
  ścieżk- dróżk- bezdroż- rozdroż- zaułk- zakątk- zacisz ustroni podwórk- opłotk- wiosk- osad zagrod chat chałup lepiank-
  ziemiank- szałas namiot wigwam-

  kąkol chabr sasank- krokus tulipan narcyz piwoni malw- nagietk- fiołk- storczyk kaktus paprotk- bluszcz chmiel kalin
  berberys głog tarnin cis modrzewi topol osik jawor jesion wiąz dziewann- trawk- turzyc skrzyp perz lebiod łopuch dmuchawc-
`
