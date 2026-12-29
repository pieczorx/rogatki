import type {Dict} from '../tlumacz.ts'

/** Tory: wiadukty, dwa tory naraz, drut przy układaniu i zgoda na cudzy tor */
export default {
  // Karta narzędzia
  'Jak minąć przeszkody': 'How to get past obstacles',
  'W poziomie': 'On the level',
  Górą: 'Over the top',
  Semafory: 'Signals',
  'Z drutem': 'With wire',
  'Pociągi trzymają się wtedy prawej strony': 'Keeps trains on the right-hand track',
  'Drut dla pociągów elektrycznych, od razu nad nowym torem': 'Wire for electric trains, hung as the track goes down',
  'Przy torach: jeden albo dwa naraz, w poziomie albo wiaduktem': 'With track in hand: one or two at a time, on the level or on a viaduct',
  '{n} {n|semafor|semafory|semaforów}': '{n} {n|signal|signals}',
  '{n} {n|wiadukt|wiadukty|wiaduktów}': '{n} {n|viaduct|viaducts}',

  // Jak to działa?
  'Górą tor przejdzie nad wszystkim': 'Over the top, track clears everything',
  'Wybierz „Górą”, a droga, rzeka i cudzy tor zostaną pod spodem, bez rogatek. Rampy chcą po {n} prostych pól z obu stron.':
    'Pick “Over the top” and the road, the river and other people’s track stay below, no barriers. Ramps need {n} straight tiles on each side.',
  'Dwa tory, czyli koniec czekania': 'Two tracks, no more waiting',
  'Każdy kierunek ma swój tor, a przejazdy między nimi robią się same. Z semaforami pociągi trzymają się prawej strony.':
    'Each direction gets its own track, and the crossovers build themselves. With signals trains keep to the right.',

  // Podgląd
  'Na górze jedzie się najwyżej {n}% prędkości.': 'Trains do {n}% of their speed up there, at most.',
  'Na górze jedzie się pełną prędkością.': 'Trains keep their full speed up there.',
  'W poziomie się tu nie da.': 'There is no way across on the level.',
  'Na wiadukt trzeba po {n} {n|proste pole|proste pola|prostych pól} z obu stron przeszkody.':
    'A viaduct needs {n} straight {n|tile|tiles} on each side of the obstacle.',

  // Czemu się nie da
  'Wzdłuż pasów szerokiej drogi tor się nie zmieści. Aleja z torowiskiem ma na niego miejsce.':
    'Track won’t fit between the lanes of a wide road. An avenue with a tram bed has room for it.',
  'Rampa wiaduktu potrzebuje prostego, pustego kawałka': 'A viaduct ramp needs a straight, empty stretch',
  'Wiadukt chce płaskiego i suchego gruntu pod nogami': 'A viaduct wants flat, dry ground under its feet',
  'Pod przęsłem coś stoi': 'Something is in the way under the span',
  'Tu już coś wisi nad głową': 'There is already something overhead here',
  'Pod wiaduktem przechodzi się tylko w poprzek': 'You can only pass straight under a viaduct, not along it',
  'Pod wiaduktem tor musi biec prosto, bez łuków i zwrotnic': 'Under a viaduct track has to run straight, no bends or points',
  'Za daleko na jedno przęsło': 'Too far for a single span',
  'Pod wiaduktem droga przechodzi tylko w poprzek': 'A road can only pass straight under a viaduct',
  'Tędy biegnie wiadukt pod tor': 'A railway viaduct runs through here',
  'Nad tą wodą biegnie już wiadukt': 'A viaduct already crosses this water',
  'Nie ma takiego wiaduktu': 'There is no such viaduct',
  'Na wiadukcie i pod nim semafor się nie zmieści': 'A signal won’t fit on a viaduct or under it',
  'Na wiadukcie i pod nim mijanka się nie zmieści': 'A passing loop won’t fit on a viaduct or under it',
  'Na wiadukcie ani pod nim przystanek się nie zmieści': 'A stop won’t fit on a viaduct or under it',

  // Cudzy tor
  '{kto} ma tu swój tor, ale może pozwolić ci go ruszać: telefon, Znajomi.':
    'This track belongs to {kto}, who can let you work on it: phone, Friends.',
  'To cudzy tor: {kto}. Zgodę na wspólne budowanie dają tylko znajomi.':
    'Someone else’s track: {kto}. Only friends can give you permission to build.',

  // Co nowego
  'Wiadukty: tor nad torem': 'Viaducts: track over track',
  'Poprowadź tor przez przeszkodę, a gra policzy przejście w poziomie i górą. Wybierasz jednym kliknięciem.':
    'Lay track across an obstacle and the game prices both ways: on the level and over the top. One click decides.',
  'Dwa tory kolejowe naraz': 'Two railway tracks at once',
  'Przełącznik na karcie torów. Przejazdy między torami powstają same, a z semaforami pociągi trzymają się prawej strony.':
    'A switch on the track card. Crossovers build themselves, and with signals trains keep to the right-hand track.',
  'Tor od razu z drutem': 'Track with the wire already up',
  'Włącz „Z drutem” na karcie torów, a trakcja zawiśnie razem z szynami. Cena na podglądzie już ją liczy.':
    'Turn on “With wire” on the track card and the wire goes up with the rails. The price in the preview includes it.',
  'Tor łączy się z torem znajomego': 'Your track joins your friend’s',
  'Pole, na którym leżą już szyny, nie wymaga kupna ziemi. Do cudzego toru wystarczy zgoda w telefonie.':
    'A tile that already has rails needs no land purchase. Permission on the phone is enough to join someone else’s track.',

  // Katalog
  'Estakada z bali': 'Log trestle',
  'Kinsol Trestle, Kanada': 'Kinsol Trestle, Canada',
  'Las na dole, las na górze, a pomiędzy ktoś z młotkiem.': 'Forest below, forest above, and somebody with a hammer in between.',
  'Wiadukt kratowy': 'Truss viaduct',
  'Pod spodem słychać każdy pociąg. Na górze słychać tylko ptaki.': 'Down below you hear every train. Up on top you only hear birds.',
  'Wiadukt ceglany': 'Brick viaduct',
  'Göltzschtalbrücke, Saksonia': 'Göltzsch Viaduct, Saxony',
  'Pół miliona cegieł. Jedna nie pasuje, ale nikt nie pamięta która.':
    'Half a million bricks. One does not fit, but nobody remembers which.',
  'Estakada betonowa': 'Concrete flyover',
  'Gładka jak stół. Mewy już wybrały sobie słup.': 'Smooth as a table. The seagulls have already picked their pillar.'
} satisfies Dict
