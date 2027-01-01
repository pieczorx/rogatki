/**
 * Hasła, od których zaczyna każdy, kto zgaduje: z polskich i światowych zestawień wycieków, plus kilka naszych. Są tu
 * tylko takie od ośmiu znaków, bo krótszych i tak nie przyjmujemy, i tylko małymi literami.
 */
const LISTA = `
12345678 123456789 1234567890 0123456789 01234567 012345678 123456789a 123456789q a123456789 q123456789 12345678a 12345678q
a12345678 1234567a 1234567q 1234qwer 1234567891 12345678910 123123123 123123123a 123321123 12341234 123454321 1234554321
87654321 987654321 9876543210 0987654321 098765432 147258369 147852369 159357159 159753456 123654789 321654987 741852963
789456123 456789123 963852741 112233445566 11223344 1122334455 12121212 13131313 10203040 102030405060 1020304050 11112222
19871987 19881988 19891989 19901990 19911991 19921992 20002000 20102010 20202020 20242024 20252025 20262026 20272027

qwertyui qwertyuiop qwertyuiop123 qwerty12 qwerty123 qwerty1234 qwerty12345 qwerty123456 qwerty321 qwerty11 qwerty22 qwerty77
1qwerty1 123qwerty 12345qwerty 123456qwerty qwertyqwerty qwerqwer qwer1234 qwer1234qwer 1q2w3e4r 1q2w3e4r5t 1q2w3e4r5t6y 1qaz2wsx
1qaz2wsx3edc 1qazxsw2 1qaz1qaz 2wsx3edc q1w2e3r4 q1w2e3r4t5 q1w2e3r4t5y6 qazwsxedc qazwsx123 qazwsxedcrfv qazxswedc asdfghjk
asdfghjkl asdfghjkl123 asdf1234 asdfasdf asdasdasd asdasd123 zxcvbnm123 zxcvbnm1 zxcvbnmm zxcvbnm, 1234asdf qweasdzxc qweasd123
qweqweqwe qwe123qwe qwe123456 123qweasd 123qweasdzxc 123qwe123 123qwe456 zaq12wsx zaq1xsw2 zaq123wsx zaqwsxcde zaq1zaq1 !qaz2wsx
q1q1q1q1 a1b2c3d4 a1a1a1a1 a1s2d3f4 abcd1234 abcd12345 abc12345 abc123456 abcdefgh abcdefghi abcdefg1 aa123456 aa12345678 1234abcd

password password1 password12 password123 password1234 password! passw0rd p@ssw0rd p@ssword p@ssw0rd1 pa55word pa$$word passwort
mypassword newpassword letmein1 letmein123 welcome1 welcome123 iloveyou iloveyou1 iloveyou2 iloveyou123 ilovegod sunshine sunshine1
princess princess1 football football1 baseball baseball1 basketball superman superman1 batman123 pokemon1 pokemon123 starwars
starwars1 dragon123 monkey123 michael1 michelle jennifer jordan23 jessica1 charlie1 computer computer1 internet internet1 trustno1
whatever whatever1 liverpool liverpool1 chelsea1 arsenal1 barcelona barcelona1 realmadrid juventus cristiano ronaldo7 samsung1
samsung123 google123 facebook facebook1 minecraft minecraft1 minecraft123 fortnite fortnite1 fortnite123 roblox123 changeme
changeme123 default1 access14 administrator admin123 admin1234 admin12345 administrator1 root1234 test1234 test12345 testtest
guest123 login123 secret123 hello123 hellohello master123 shadow123 corvette mercedes mercedes1 midnight nothing1 blink182 slipknot
metallica metallica1 nirvana1 myspace1 zxcvbn123 welcome2 summer2026 summer2027 winter2026 winter2027 chocolate butterfly cheese123

haslo123 haslo1234 haslo12345 haslohaslo mojehaslo mojehaslo1 nowehaslo tajnehaslo niepamietam niewiem1 niewiem123 niemamhasla
polska12 polska123 polska1234 polska11 polska2012 polska1918 polskagola polak123 warszawa warszawa1 warszawa12 warszawa123 krakow12
krakow123 wroclaw1 wroclaw123 poznan12 poznan123 gdansk12 gdansk123 lodz1234 szczecin szczecin1 katowice katowice1 lublin12 lublin123
legia1916 legiawarszawa wislakrakow lechpoznan lech1922 widzew1910 ruch1920 gornik1948 cracovia cracovia1906 slask1947 bialystok
mateusz1 mateusz12 mateusz123 bartek12 bartek123 marcin12 marcin123 michal12 michal123 damian12 damian123 dawid123 kamil123 lukasz12
lukasz123 tomek123 pawel123 piotrek1 piotrek123 przemek1 przemek123 krzysiek krzysiek1 krystian krystian1 sebastian sebastian1
dominik1 dominik123 patryk12 patryk123 adrian12 adrian123 jakub123 kacper12 kacper123 wojtek12 wojtek123 grzesiek grzegorz maciek12
maciek123 mariusz1 radek123 rafal123 monika12 monika123 natalia1 natalia123 karolina karolina1 karolina12 paulina1 paulina123
agnieszka agnieszka1 katarzyna katarzyna1 magdalena magdalena1 aleksandra aleksandra1 weronika weronika1 wiktoria wiktoria1 dominika
dominika1 patrycja patrycja1 klaudia1 klaudia123 sylwia12 justyna1 martyna1 malgosia malgorzata joanna12 joanna123 zuzanna1 zuzia123
kasia123 kasia1234 basia123 ania1234 asia1234 gosia123 misiek12 misiek123 misiaczek misiaczek1 misiu123 kochanie kochanie1 kochanie123
kochamcie kochamcie1 kochamciebie kocham123 kochamkotki kotek123 kotek1234 piesek12 piesek123 reksio12 burek123 puszek12 skarbie1
sloneczko sloneczko1 slonko12 kwiatek1 kwiatuszek truskawka truskawka1 czekolada czekolada1 ziemniak ziemniak1 samochod samochod1
komputer komputer1 komputer123 telefon1 telefon123 internet123 dupadupa dupa1234 dupa12345 dupa123456 kurwa123 kurwamac kurwa1234
matrix12 matrix123 master12 lol12345 lol123456 lollol123 piotrus1 jozefina stokrotka stokrotka1 biedronka biedronka1 marihuana
pomidor1 pomidor123 kaczor123 kaczka12 krowa123 wakacje1 wakacje123 pilkanozna lewandowski robertlewandowski janpawel2 jp2gmd2137 21372137

rogatki1 rogatki12 rogatki123 rogatkirogatki wykolejka wykolejka1 wykolejka12 wykolejka123 szlaban1 szlaban123 pociag12 pociag123 lokomotywa lokomotywa1 tramwaj1 tramwaj123 droznik1
maszynista trainsim railway1 thetrain
`

export const POPULARNE: ReadonlySet<string> = new Set(LISTA.trim().split(/\s+/))
