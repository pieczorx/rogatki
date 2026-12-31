/** Człony nazw sklejanych z dwóch słów: Krzywopłoty, Ciemnobór, Straszywrony, Zawiadukcie */

/** Jakie: przed drugim członem */
export const JAKIE = `
  krzywo prosto krótko długo szeroko wąsko ciasno pusto pełno mokro sucho zimno ciepło gorąco biało rdzawo zielono siwo łyso
  cicho głucho głośno wolno szybko późno wczesno nowo staro drobno grubo cienko tłusto słodko kwaśno gorzko słono ostro tępo
  gładko szorstko twardo miękko lekko ciężko marno miło chudo wielko mało wysoko nisko głęboko płytko rzadko gęsto wielo jedno
  obco swojsko dziko dziwno smutno wesoło śmieszno skromno blado jasno ciemno mętno brudno czysto boso goło lewo kulawo żwawo
  senno leniwo ospało luźno kruszo sztywno pstro modro szaro sino złoto srebrno miedzio kiepsko tanio drogo krucho ślisko
  dwu trój cztero pięcio siedmio dziewięcio stu tysiąco pół
  koto kozo wilko żabo mucho komaro krowo wrono sroko kreto grzybo zupo sero miodo chlebo grocho rzepo błoto śniego
  deszczo wiatro burzo mgło lodo toro szyno paro smoło żwiro piasko węglo drzewo słomo siano dymo kapusto burako
`

/** Co robi: przed rzeczą albo zwierzęciem, którego to dotyczy */
export const CO_ROBI = `
  łapi męczy pędzi liczy gubi nosi pasi waży chwali wozi goni czyści budzi straszy płoszy tropi nęci kusi wabi karmi zdobi
  dzieli mnoży traci kupi ceni chroni broni strzeży zwozi zwodzi wodzi rządzi przegapi zapomni obudzi zgubi schowi przegoni
  wystraszy wymieni zamieni przeliczy zmyli dziwi sprosi zaprosi uczy bawi zbawi pogoni policzy przewozi dogoni gości
  zwabi złapi zliczy uśpi ucieszy obłaskawi rozpędzi rozgoni przepłoszy
`

/** Co psuje, pali i kroi: tylko przed rzeczami, bo zwierząt w tych nazwach nikt nie rusza */
export const CO_PSUJE = `
  kręci łami gryzi wyrwi drapi skubi burzy toczy pali mąci wierci urwi gasi suszy kosi młóci tłuczy kisi studzi mrozi warzy soli
  słodzi rzuci krzywi dziurawi wędzi smoli bieli złoci skróci trwoni trąci kopi sadzi stawi opóźni zastawi przesoli przypali
  ugasi obali zwali rozwali przewróci zaliczy odkurzy połami poplączy zakręci ostudzi wysuszy wygasi
`

/** Czego jest dużo: drugi człon, zawsze w liczbie mnogiej */
export const RZECZY = `
  płoty mosty szyny tory drogi łąki pola lasy góry doły rowy wody brzegi brody stawy bagna błota piaski kamienie głazy domy
  dachy kominy piece okna progi bramy ławki budy chaty stodoły młyny wieże dzwony garnki łyżki miski kubki czapki buty kalosze
  sznurki worki kosze beczki koła wozy łby głowy nogi łapy nosy rogi kopyta pióra gniazda dzioby wąsy pięty grosze bilety
  rozkłady semafory szlabany wagony perony zwrotnice podkłady rozjazdy hamulce gwizdki drzemki
  grzyby kapusty buraki dynie groszki pierogi bigosy kluski zupy sery chleby bułki placki kasze miody
  kotły patelnie rondle wiadra taczki łopaty młotki gwoździe śruby cegły deski pustaki rury krany klucze zamki klamki zegary
  budziki lampy świece żarówki druty kable korki dziury kałuże koleiny wyboje zakręty objazdy ronda mandaty słupki pachołki
  drzewa krzaki sosny brzozy dęby lipy wierzby szyszki kasztany żołędzie liście pokrzywy chwasty snopy stogi kłosy
  deszcze burze mgły wiatry śniegi zaspy sople mrozy chmury pioruny kapcie skarpety guziki kapelusze poduszki pierzyny leżaki
  druki kwity stemple pieczątki teczki biurka kolejki numerki podatki pączki pierniki rogale cebule marchewki ogórki
  płotki furtki ścieżki schody mury bruki strychy piwnice studnie szopy kurniki obory rynny balkony mostki kładki rampy tunele
  walizki plecaki parasole beczułki sosy kisiele budynie zakwasy makowce serniki rosoły barszcze pasztety kiełbasy
`
export const ZWIERZETA = `
  koty kury gęsi kozy woły krowy konie wrony sroki sowy muchy komary żaby raki karpie śledzie lisy wilki dziki borsuki bobry
  krety jeże myszy zające gołębie wróble bociany kaczki koguty barany osły źrebaki prosiaki sarny jelenie łosie żubry
  chomiki szczury ślimaki trzmiele pszczoły żuki świerszcze pająki szczupaki sumy leszcze żurawie czaple kruki gawrony szpaki
`
/** Drugi człon w liczbie pojedynczej: męski, żeński, nijaki */
export const MIEJSCA_W_SRODKU = [
  'most las bród dół stok staw róg bór młyn dwór kąt gaj brzeg grzbiet potok szlak targ sad',
  'góra woda wola łąka dolina wieś buda chata struga droga skała brama polana grobla kępa',
  'pole błoto sioło gniazdo jezioro bagno źródło kolano'
] as const

/** Zatorze, Podpłocie, Międzyrondzie: przyimek zrośnięty z tym, przy czym stoi */
export const PRZEDROSTKI = 'za pod nad przy między przed śród'
export const ZROSNIETE = `
  torze moście rowie płocie lesie górze stawie rzecze błocie bagnie dole mieście siole chacie stodole krzacze kominie
  semaforze szlabanie peronie wagonie dworze sadzie rondzie wiadukcie kurnicze oborze chlewie stajnie studnie kałuże
  wertepie młynie brucze budzie groble pole jarze wąwozie nasypie potocze sośnie dębie brzezie olsze gaje
`
