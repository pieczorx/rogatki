# Wykolejka: o czym pamiętać przy każdej zmianie

- **Nowa funkcja albo rzecz w katalogu: zdecyduj, czy jest dla wszystkich, czy na bilet miesięczny.** Pytania i zasady są w [docs/BILET.md](docs/BILET.md). Domyślnie dla wszystkich. Decyzję zapisz w `src/shared/bilet.ts` i w polu `bilet` nowości, bo inaczej nie przejdzie `tests/bilet.test.ts`, i napisz o niej w opisie PR.
- Zmiana, którą gracz zauważy, ma wpis w nowościach: [docs/NOWOSCI.md](docs/NOWOSCI.md).
- Teksty dla gracza idą przez słownik, po polsku i angielsku: [docs/JEZYKI.md](docs/JEZYKI.md).
- Nowe dane o graczu (ciasteczko, wpis w pamięci przeglądarki, pole w bazie) trzeba dopisać do polityki prywatności i strony o cookies w `src/strona/tresc/prawne/`, w obu językach.
