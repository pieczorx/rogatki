"""
Odsłuch gotowych plików uszami earshot: czy dźwięk brzmi jak rzecz, którą ma być.

    python scripts/dzwieki/sluchaj.py             wszystko
    python scripts/dzwieki/sluchaj.py krok- bum   tylko nazwy z tym początkiem

Wynik trafia do sluch.json. z to miara podobieństwa do opisu: od 3 mocne, 2,5 wiarygodne, 2 słabe, niżej brak.
Potrzebne: earshot z dodatkiem listen (pobiera dwa modele, około 1 GB).
"""
import json
import os
import re
import sys
import tempfile

TU = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, TU)
CEL = os.path.normpath(os.path.join(TU, '..', '..', 'public', 'dzwieki'))
WYNIK = os.path.join(TU, 'sluch.json')

# Po dwa, trzy opisy tej samej rzeczy: liczy się najlepszy. Po kresce rzeczy, z którymi łatwo ją pomylić
OPISY = {
    'ui-klik': ['a short soft click', 'a tap on a key', 'a small button click'],
    'ui-otworz': ['a sheet of paper sliding', 'paper pulled out and a small click', 'a card slid on a table'],
    'ui-zamknij': ['a sheet of paper sliding', 'paper put down on a desk', 'a card slid on a table'],
    'ui-blad': ['two dull low knocks', 'an error buzzer', 'a wrong answer buzzer'],
    'zakup': ['coins and a small desk bell', 'a cash register', 'coins jingling and a bell ring'],
    'brak-pieniedzy': ['a coin dropped on a table and a sad buzzer', 'a coin dropped on a table', 'a wrong answer buzzer'],
    'pieczatka': ['a rubber stamp pressed onto paper', 'a stamp hit on a desk', 'a heavy thud on a wooden desk'],
    'awans': ['a short brass fanfare', 'a triumphant fanfare with a steam whistle', 'a level up fanfare'],
    'tor': ['a steel rail dropped and hammered', 'a hammer hitting metal', 'a heavy metal bar put down'],
    'stacja': ['hammering wood on a building site', 'a hammer driving nails into wood', 'carpentry and a small bell'],
    'zburz': ['a wooden crate smashed', 'wood breaking and debris falling', 'demolition of a wooden building'],
    'most': ['hammering on steel', 'a blacksmith hammering an anvil', 'hammer blows on metal'],
    'tunel': ['an explosion in a tunnel with falling rocks', 'a deep explosion', 'a dynamite blast in a quarry'],
    'trakcja': ['a ratchet wrench tightening', 'a wire plucked and stretched', 'a steel cable twang'],
    'krok-trawa': ['a footstep on grass', 'a soft footstep outdoors', 'a footstep in dry grass'],
    'krok-zwir': ['a footstep on gravel', 'a crunchy footstep', 'footsteps on gravel'],
    'krok-deski': ['a footstep on a wooden floor', 'a footstep on a wooden deck', 'a knock on hollow wood'],
    'drzwi-otworz': ['train doors opening with a hiss of air', 'pneumatic bus doors opening', 'a sliding door opening'],
    'drzwi-zamknij': ['train doors closing with warning beeps', 'a door closing with a thud', 'a sliding door closing'],
    'zapowiedz': ['a vibraphone chime before an announcement', 'a public address chime', 'a short vibraphone melody'],
    'gwizdek': ['a whistle blown', 'a referee whistle', "a train conductor's whistle"],
    'trabka-diesel': ['a train horn', 'a diesel locomotive horn blowing', 'a loud deep horn'],
    'trabka-elektryk': ['a train horn', 'a two tone electric train horn', 'a loud horn'],
    'gwizd-parowy': ['a steam train whistle', 'a steam locomotive whistle blowing', 'a train whistle'],
    'dzwonek-tramwaju': ['a tram bell', 'a streetcar bell ringing twice', 'a metal bell struck'],
    'trabka-tir': ['a truck horn', 'a loud air horn of a truck', 'a train horn'],
    'dzwonek-drezyny': ['a bicycle bell', 'a bicycle bell ringing', 'a small bell'],
    'drezyna': ['a squeaky wheel turning', 'rhythmic squeaking of a rusty hinge', 'a wooden cart creaking'],
    'diesel': ['a diesel engine idling', 'a diesel locomotive engine', 'a tractor engine running'],
    'elektryk': ['an electric motor humming', 'an electric train motor hum', 'electrical hum'],
    'para': ['a steam locomotive chuffing', 'a steam train', 'a steam engine'],
    'tramwaj': ['a tram rolling on rails', 'a low rumble of a train', 'inside a train, rumble of wheels'],
    'tory': ['train wheels clattering over rail joints', 'a train rolling over tracks, clickety clack', 'rhythmic clacking of train wheels'],
    'hamowanie': ['train brakes squealing', 'a metallic squeal', 'a train braking'],
    'hamulec': ['a train braking to a stop with squealing brakes and air release', 'squealing brakes', 'a train arriving at a station'],
    'przejazd': ['a railway crossing bell', 'a level crossing warning bell ringing', 'an alarm bell ringing'],
    'szlaban-trzask': ['wood snapping and breaking', 'a wooden pole breaking', 'a branch snapping'],
    'klakson': ['a car horn', 'a car horn honking', 'a short car horn beep'],
    'poslizg': ['car tyres screeching', 'a car skidding', 'tires squealing on asphalt'],
    'bum': ['a cartoon car crash with a spring boing', 'a car crash with metal parts falling', 'metal lids rattling on the ground'],
    'mamrot': ['a man mumbling', 'a man grumbling angrily', 'a person muttering'],
    'krowa': ['a cow mooing', 'a cow', 'cattle'],
    'kasa': ['a cash register', 'a cash register opening and coins', 'coins jingling'],
    'las': ['birds singing in a forest', 'morning birdsong', 'a quiet forest with birds'],
    'woda': ['a stream and small waves', 'water flowing gently', 'waves on a lake shore'],
    'miasto': ['distant city traffic', 'a quiet town street', 'a city street with people'],
    'wiatr': ['wind blowing over open land', 'a strong wind', 'wind'],
    'noc': ['crickets at night', 'crickets chirping at night in the countryside', 'a summer night with crickets'],
    'czolowka': ['a massive train crash with metal and glass', 'a violent car crash with metal parts falling', 'a huge metal collision'],
    'szczatki': ['sheet metal falling on the ground', 'metal parts clattering on the floor', 'scrap metal falling'],
    'rozjechany': ['a wet cartoon splat', 'something squashed in mud', 'a gooey squelch'],
    'burzenie': ['a building being demolished', 'a wall collapsing with rubble falling', 'demolition with falling debris'],
    'dzwonek-sklepu': ['a shop door bell jingling', 'a small bell ringing as a door opens', 'a small bell'],
    'sms': ['a text message notification', 'a phone notification chime', 'two bright bell notes'],
    'telefon': ['a mobile phone ringing', 'a telephone ringing', 'a phone ringtone and vibration'],
    'drzwi-auta': ['a car door closing', 'a car door slammed shut', 'a car door'],
    'zgasl': ['an engine sputtering and dying', 'a car engine stalling', 'a motor running out of fuel'],
    'mandat': ['a whistle and a stamp on paper', 'a referee whistle then a thud on a desk', 'a whistle blown'],
    'mlotek': ['a hammer hitting a nail', 'hammering wood on a building site', 'a single hammer blow'],
    'semafor': ['a relay clicking', 'a small electric switch click', 'a quiet click'],
    'pukanie': ['knocking on a door', 'someone knocking on a wooden door', 'three knocks'],
    'silnik': ['a car engine running', 'a car engine idling', 'a petrol engine'],
    'silnik-sportowy': ['a sports car engine revving', 'a powerful race car engine', 'a motorcycle engine running'],
    'silnik-elektryczny': ['an electric car driving', 'an electric motor humming', 'electrical hum'],
    'syrena': ['a police siren', 'a two-tone emergency siren', 'an ambulance siren'],
    'plywanie': ['a hand splashing in water', 'splashing in water', 'a swimming stroke'],
    'tankowanie': ['fuel pouring into a tank', 'a petrol pump running', 'liquid poured into a metal container'],
    'ladowanie': ['an electric charger humming', 'electrical hum of a transformer', 'a soft electronic pulse and a hum'],
    'dzwig': ['a construction crane working', 'a motorised winch lifting a load', 'heavy machinery with a chain'],
    'dzungla': ['a jungle with birds and insects', 'tropical rainforest ambience', 'exotic birds in a rainforest'],
    'pustynia': ['dry wind blowing over sand', 'a desert wind', 'wind'],
    'bagno': ['frogs croaking in a swamp', 'a marsh with frogs at night', 'a frog croaking'],
    'wulkan': ['a volcano rumbling', 'a deep low rumble', 'lava bubbling and a low rumble'],
    'mewy': ['seagulls crying over the sea', 'waves and seagulls', 'seagulls'],
}


def jak_w_grze(sciezka, nazwa, katalog):
    """pętla powtórzona tyle razy, żeby trwała co najmniej 10 s, bez zakładek: tak słyszy ją gracz"""
    with open(os.path.join(TU, 'petle.json'), encoding='utf-8') as f:
        petle = json.load(f)
    if nazwa not in petle:
        return sciezka
    import numpy as np
    import soundfile
    from generuj import SR, ZAKLADKA, _odczytaj
    y = _odczytaj(sciezka, True)[int(ZAKLADKA * SR):][:int(petle[nazwa] * SR)]
    cel = os.path.join(katalog, nazwa + '.wav')
    soundfile.write(cel, np.tile(y, (int(np.ceil(10 / petle[nazwa])), 1)), SR)
    return cel


def ocen(p, opisy):
    from earshot import api
    m, o, r = api.match(p, opisy), api.describe(p), api.realness(p)
    return {'z': round(m['z'], 2), 'opis': m['query'],
            'brzmi': [f"{x['term']} {x['z']:.1f}" for x in m['closest_vocab'][:3]],
            'klasy': [f"{x['label']} {x['p']:.2f}" for x in o['audioset'][:3]],
            'prawdziwe': None if r['p_real'] is None else round(r['p_real'], 2)}


def main():
    filtr = sys.argv[1:]
    wyniki = json.load(open(WYNIK, encoding='utf-8')) if os.path.exists(WYNIK) else {}
    pliki = sorted(f for f in os.listdir(CEL) if f.endswith('.mp3'))
    wyniki = {k: v for k, v in wyniki.items() if k in pliki}
    for plik in pliki:
        nazwa = re.sub(r'(-\d+)?\.mp3$', '', plik)
        if filtr and not any(nazwa.startswith(f) for f in filtr):
            continue
        with tempfile.TemporaryDirectory() as katalog:
            w = wyniki[plik] = ocen(jak_w_grze(os.path.join(CEL, plik), nazwa, katalog), OPISY[nazwa])
        print(f"{plik:24} z {w['z']:5.2f} {w['opis'][:44]:44} real {w['prawdziwe']}  | {'; '.join(w['brzmi'])} | {'; '.join(w['klasy'])}", flush=True)
    json.dump(dict(sorted(wyniki.items())), open(WYNIK, 'w', encoding='utf-8', newline='\n'), indent=0, ensure_ascii=False)


if __name__ == '__main__':
    main()
