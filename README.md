# tic-tac-toe

![Logo](logo.png)

Aplikacja webowa do gry w kółko i krzyż dla wielu graczy na różnych komputerach.

## Cechy

- Gra online między dwoma graczami
- Gra lokalna na jednym komputerze dla dwóch osób
- WebSocket dla komunikacji w czasie rzeczywistym
- Responsywny design (działa na komputerach i urządzeniach mobilnych)
- Możliwość zagrania wielu pojedynków
- Licznik wyników
- Łatwe dołączanie do gry poprzez ID

## Wymagania

- Python 3.7 lub wyżej
- pip

## Instalacja

1. Przejdź do folderu projektu:
```bash
cd tic-tac-toe
```

2. Zainstaluj wymagane pakiety:
```bash
pip install -r requirements.txt
```

## Uruchomienie

```bash
python main.py
```

Aplikacja będzie dostępna pod adresem: http://localhost:5000

## Jak grać

### Opcja 1: Gra lokalna na jednym komputerze
1. Kliknij "Graj na tym komputerze"
2. Wpisz imiona obydwu graczy
3. Kliknij "Rozpocznij grę"
4. Gracze na zmianę klikają na pola planszy

### Opcja 2: Utworzenie nowej gry online
1. Wpisz swoją nazwę
2. Kliknij "Utwórz nową grę"
3. Skopiuj ID gry (pojawi się na ekranie)
4. Poproś drugiego gracza aby przejdź do sekcji "Dołącz do gry" i wpisał to ID

### Opcja 3: Dołączenie do istniejącej gry online
1. Wpisz swoją nazwę
2. Kliknij "Dołącz do gry"
3. Wpisz ID gry, do której chcesz dołączyć
4. Gra się automatycznie começnie gdy obaj gracze dołączą

## Instrukcje gry

- Gracz X zaczyna pierwszy
- Gracze na zmianę klikają na pola planszy
- Wygrywa gracz, który ułoży 3 swoje symbole w linii (poziomej, pionowej lub przekątnej)
- Po zakończeniu gry można zagrać nowy pojedynek lub wrócić do menu głównego

## Architektura

- **Backend**: Flask + Flask-SocketIO (Python)
- **Frontend**: HTML5 + CSS3 + JavaScript
- **Komunikacja**: WebSocket (Socket.IO)

## Struktura projektu

```
tic-tac-toe/
├── main.py                 # Backend aplikacji Flask
├── requirements.txt        # Zależności Pythona
├── logo.ico               # Favicon
├── logo.png               # Logo aplikacji
├── templates/
│   └── index.html         # Szablon HTML
├── static/
│   ├── style.css          # Style CSS
│   └── script.js          # Logika JavaScriptu
└── README.md              # Ten plik
```

## Rozgrywka w sieci

Aby grać między komputerami w tej samej sieci:

1. Wdrożyć aplikację na jakiś serwer dostępny w sieci
2. Lub zmienić localhost na adres IP hosta w URLs zamiast localhost:5000

## Uwagi

- Aplikacja jest przeznaczona do prototypowania i testowania
- Do produkcji zaleca się konfiguracja bezpieczeństwa i dodanie bazy danych
- Dla wielu równoczesnych użytkowników może być wymagane skalowanie z WSGI serverem (np. Gunicorn)

## Licencja

MIT

