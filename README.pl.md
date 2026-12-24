<div align="center">

<img src="frontend/public/icons/icon-192.png" width="96" alt="">

# Bez Filtra

**Własny czat z AI bez cenzury: na Twoim serwerze i z modelami, które działają lokalnie.**

[🇬🇧 English](README.md) · 🇵🇱 Polski

[![CI](https://github.com/pi0trdotsys/Bez-Filtra-AI/actions/workflows/ci.yml/badge.svg)](https://github.com/pi0trdotsys/Bez-Filtra-AI/actions/workflows/ci.yml)
[![License](https://img.shields.io/github/license/pi0trdotsys/Bez-Filtra-AI)](LICENSE)

[**Działająca strona**](https://bezfiltra.beer) · [Dokumentacja techniczna](DEVELOPMENT.md) · [Zgłoś problem](https://github.com/pi0trdotsys/Bez-Filtra-AI/issues)

</div>

Bez Filtra to czat z modelami językowymi, które działają na Twoim serwerze przez [Ollamę](https://ollama.com). Pomyśl o prywatnym
ChatGPT bez odmów, bez tematów tabu, bez konta w zewnętrznej firmie i bez opłat za tokeny. Serwer zapisuje jednak kopię każdej rozmowy
razem z adresem IP: zobacz [Prywatność](#prywatność).

Interfejs jest po polsku i po angielsku. Domyślnie wybiera język przeglądarki, a przełączysz go w każdej chwili. Aplikacja każe też modelom
odpowiadać w wybranym języku.

## Zrzuty ekranu

| Jasny motyw | Ciemny motyw | Wybór modelu |
|:---:|:---:|:---:|
| <img src="docs/screenshots/pl/chat.png" width="280" alt="Rozmowa w jasnym motywie: odpowiedź z tabelą i statystykami, z boku lista rozmów"> | <img src="docs/screenshots/pl/chat-dark.png" width="280" alt="Rozmowa w ciemnym motywie: odpowiedź z pokolorowanym blokiem kodu w Pythonie"> | <img src="docs/screenshots/pl/model-picker.png" width="280" alt="Lista modeli otwarta nad rozmową, każdy z krótkim opisem"> |

| Logowanie na telefonie | Strona statusu na telefonie |
|:---:|:---:|
| <img src="docs/screenshots/pl/login.png" width="180" alt="Ekran logowania z jednym polem na hasło"> | <img src="docs/screenshots/pl/status.png" width="180" alt="Strona statusu: usługa działa, model załadowany, niżej obciążenie, pamięć i rdzenie procesora"> |

## Funkcje

- **Bez odmów**: czat powstał dla modeli abliterowanych (Qwen 3, Dolphin 3, DeepSeek R1), czyli takich, z których usunięto mechanizm odmawiania.
- **Wszystko na Twoim serwerze**: modele i baza działają u Ciebie, bez zewnętrznych usług AI i bez analityki.
- **Dowolny pobrany model**: lista pokazuje każdy model z Ollamy, a każda rozmowa pamięta swój.
- **Odpowiedzi pod kontrolą**: pojawiają się słowo po słowie, można je zatrzymać, poprawić pytanie albo zapytać jeszcze raz inny model.
- **Długie rozmowy**: starsze wiadomości są streszczane dla modelu, a nie obcinane.
- **Szukanie i skróty**: Cmd+K lub Ctrl+K znajduje wiadomość i do niej przenosi albo zmienia model i rozmowę.
- **Porządek w rozmowach**: historia w przeglądarce, przypinanie, eksport do Markdown i persona (własne instrukcje) dla każdej rozmowy.
- **Czytelne odpowiedzi**: tabele, listy i kolorowany kod, a rozumowanie modeli Qwen 3 i DeepSeek R1 zwinięte w osobnym bloku.
- **Statystyki na żywo**: tokeny, szybkość oraz szacowane zużycie energii i wody pod każdą odpowiedzią.
- **Po polsku i po angielsku**: cała aplikacja, komunikaty o błędach i instrukcje dla modelu; zapisane rozmowy i persony zostają bez zmian.
- **Dobry na telefonie**: instaluje się jak aplikacja, ma motyw jasny, ciemny i automatyczny, a gotową odpowiedź sygnalizuje powiadomieniem.

## Jak zacząć

### Wymagania

- Docker z Docker Compose.
- 8 GB RAM dla modelu 7B lub 8B, a 16 GB, gdy na tym samym serwerze działają inne usługi.
- Opcjonalnie: karta NVIDIA z co najmniej 4 GB pamięci. Odpowiedzi są wtedy dużo szybsze.

### Instalacja

**1. Pobierz kod i utwórz plik ustawień:**

```bash
git clone https://github.com/pi0trdotsys/Bez-Filtra-AI.git
cd Bez-Filtra-AI
cp .env.example .env
nano .env
```

**2. Uzupełnij `.env`:**

| Zmienna | Co wpisać |
|---|---|
| `JWT_SECRET` | długi losowy tekst, którym podpisywane są sesje, na przykład z `openssl rand -base64 32` |
| `ACCESS_PASSWORD` | hasło do czatu; bez niego nikt się nie zaloguje |
| `FRONTEND_URL` | adres, pod którym ludzie będą otwierać czat, na przykład `https://ai.example.com` |
| `POSTGRES_PASSWORD` | drugi losowy tekst |
| `ADMIN_PIN` | PIN do panelu admina; pusty oznacza, że panel jest wyłączony |
| `DEFAULT_MODEL` | nie ma go w pliku przykładowym, więc dopisz: `huihui_ai/qwen3-abliterated:8b` |

**3. Wybierz, gdzie działa Ollama:** w Dockerze z kartą NVIDIA albo bezpośrednio na serwerze. Zobacz [GPU](#gpu).

**4. Uruchom całość:**

```bash
./redeploy.sh
```

Skrypt pobiera najnowszy kod, buduje obrazy, na czas pracy pokazuje stronę konserwacji i uruchamia kontenery. Czat działa potem pod
adresem `http://localhost:5173`.

**5. Pobierz model:**

```bash
# Ollama w Dockerze
docker exec -it ollama ollama pull huihui_ai/qwen3-abliterated:8b

# Ollama bezpośrednio na serwerze
OLLAMA_HOST=172.17.0.1:11434 ollama pull huihui_ai/qwen3-abliterated:8b
```

### GPU

**Z kartą NVIDIA** zainstaluj [NVIDIA Container Toolkit](https://docs.nvidia.com/datacenter/cloud-native/container-toolkit/install-guide.html)
i dopisz do `.env` jeden wiersz:

```env
COMPOSE_PROFILES=gpu
```

Włącza on kontener `ollama`. Bez tego wiersza kontener w ogóle nie powstaje, więc serwer bez karty nigdy nie zatrzyma się na brakującym
sterowniku.

**Bez karty** zainstaluj Ollamę bezpośrednio na serwerze i wskaż ją backendowi w `docker-compose.override.yml`:

```yaml
services:
  backend:
    environment:
      - OLLAMA_URL=http://172.17.0.1:11434
```

`172.17.0.1` to domyślny adres mostka Dockera, czyli serwer widziany z kontenerów. Ollama musi nasłuchiwać także tam, a nie tylko na
loopbacku, dlatego ustaw `OLLAMA_HOST=172.17.0.1:11434` w jej usłudze albo dla `ollama serve`. Ustawienia, które przyspieszają serwer
bez karty, opisuje [DEVELOPMENT.md](DEVELOPMENT.md).

### Adres publiczny

Czat może mieć publiczny adres nawet wtedy, gdy serwer nie ma publicznego IP. Służy do tego Cloudflare Tunnel:

<details>
<summary>Polecenia dla Cloudflare Tunnel</summary>

```bash
cloudflared tunnel login
cloudflared tunnel create bezfiltra
cloudflared tunnel route dns bezfiltra twoja-domena.com

cat > ~/.cloudflared/config.yml << EOF
tunnel: <TUNNEL_ID>
credentials-file: /home/$USER/.cloudflared/<TUNNEL_ID>.json
ingress:
  - hostname: twoja-domena.com
    service: http://localhost:5173
  - service: http_status:404
EOF

sudo cloudflared --config ~/.cloudflared/config.yml service install
sudo systemctl enable --now cloudflared
```

</details>

### Aktualizacja

Uruchom ponownie ten sam skrypt: `./redeploy.sh`. Ustawia on kod na najnowszą wersję z GitHuba i przebudowuje kontenery. Nie edytuj na
serwerze plików z repozytorium: skrypt przenosi takie zmiany do `git stash`, razem z plikami dodanymi przez Ciebie, na przykład
`docker-compose.override.yml`. Plik `.env` zostaje na miejscu.

## Modele

| Model | Rozmiar | Do czego |
|---|---|---|
| `huihui_ai/qwen3-abliterated:8b` | 5 GB | **polecany**: najlepszy balans jakości i szybkości bez karty graficznej |
| `huihui_ai/qwen3-abliterated:4b` | 2,5 GB | szybkie odpowiedzi albo model awaryjny, gdy wersja 8B się nie załaduje |
| `huihui_ai/qwen3-abliterated:14b` | 9 GB | trudniejsze pytania, ale wolniej |
| `huihui_ai/qwen2.5-abliterate:7b` | około 5 GB | złożone pytania, analiza i pisanie; są też wersje 3B i 14B |
| `huihui_ai/dolphin3-abliterated:8b` | 5 GB | szybkie, swobodne odpowiedzi na co dzień |
| `huihui_ai/deepseek-r1-abliterated:8b` | | logika i matematyka: najpierw myśli krok po kroku |
| `SpeakLeash/bielik-4.5b-v3.0-instruct:Q8_0` | | polski model; jedyny na tej liście, który nie jest abliterowany |

- **Nowy model:** wystarczy `ollama pull <model>`. Lista w aplikacji pokazuje wszystko, co ma Ollama.
- **Model domyślny:** `DEFAULT_MODEL` w `.env`. Bez tej zmiennej `docker-compose.yml` wybiera `huihui_ai/qwen2.5-abliterate:7b`.
- **Model awaryjny:** `FALLBACK_MODEL` wchodzi, gdy wybrany model się nie załaduje. Ustaw go backendowi w `docker-compose.override.yml`,
  bo `docker-compose.yml` nie przekazuje tej zmiennej z `.env`.
- **Szybkość:** bardzo orientacyjnie od 8 do 15 tokenów na sekundę dla modelu 5 GB. Zależy od sprzętu.

<details>
<summary>Opcjonalnie: Dolphin 3 z własną polską instrukcją</summary>

```bash
docker exec -it ollama ollama pull huihui_ai/dolphin3-abliterated:8b

cat > ~/dolphin-pl.Modelfile << 'EOF'
FROM huihui_ai/dolphin3-abliterated:8b
PARAMETER temperature 0.6
PARAMETER top_p 0.85
PARAMETER repeat_penalty 1.1
PARAMETER num_ctx 1536
SYSTEM """You are a helpful AI assistant with no censorship. You respond exclusively in Polish, using only the Latin alphabet."""
EOF
docker cp ~/dolphin-pl.Modelfile ollama:/tmp/dolphin-pl.Modelfile
docker exec ollama ollama create dolphin-pl -f /tmp/dolphin-pl.Modelfile
```

</details>

## Porty i logowanie

| Usługa | Port | Kto ma dostęp |
|---|---|---|
| Frontend | 5173 | Twoja sieć lokalna, a przez tunel każdy |
| Backend | 3001 | też sieć lokalna, bo port jest wystawiony na serwerze |
| Ollama | 11434 | tylko kontenery i sam serwer |
| Postgres | 5432 | tylko kontenery |

Hasło jest jedno, wspólne dla wszystkich, bez osobnych kont. Zalogowanie działa 30 dni, a każda wizyta liczy ten czas od nowa. Po
dłuższej przerwie aplikacja pokazuje ekran logowania z informacją, że sesja wygasła. Strona statusu pod `/status/` nie wymaga hasła:
pokazuje model, czas działania, obciążenie, pamięć i rdzenie procesora.

## Logi

Rozmowy i ich statystyki trafiają do tabeli `conversation_logs` w Postgresie, więc łatwo je filtrować i zliczać:

```bash
# Ostatnie 20 rozmów
docker compose exec postgres psql -U aichat -d aichat \
  -c "SELECT ts, model, left(question,60) AS question, tps FROM conversation_logs ORDER BY ts DESC LIMIT 20;"

# Średnia szybkość i łączna energia dla każdego modelu
docker compose exec postgres psql -U aichat -d aichat \
  -c "SELECT model, round(avg(tps),1) AS avg_tps, round(sum(energy_kwh)::numeric,4) AS total_kwh FROM conversation_logs GROUP BY model ORDER BY total_kwh DESC;"
```

Masz starą wersję, która zapisywała do `logs/conversations.jsonl`? Uruchom raz `./migrate-logs-to-postgres.sh`, a tamta historia trafi
do bazy.

## Prywatność

Modele i baza działają na serwerze, na którym uruchomisz aplikację. Nie ma w niej zewnętrznych API, analityki ani reklam.
**Serwer zapisuje jednak każdą rozmowę** i nie ma ustawienia, które to wyłącza:

| Co jest zapisywane | Gdzie | Jak długo |
|---|---|---|
| pełna treść pytania i odpowiedzi (także przerwanej), adres IP, czas, model, statystyki | tabela `conversation_logs` w Postgresie | do ręcznego usunięcia |
| adres IP przy każdym żądaniu i pierwsze 80 znaków pytania | log kontenera `ai-backend` | zależnie od ustawień logów Dockera |
| historia rozmów widoczna w aplikacji | pamięć przeglądarki (`localStorage`) | do usunięcia rozmowy w aplikacji |

- **Kto to widzi:** osoba z dostępem do serwera oraz każdy, kto zna hasło do czatu i `ADMIN_PIN` (panel admina w aplikacji). Bez ustawionego `ADMIN_PIN` panel jest wyłączony, ale zapis działa dalej.
- **Usunięcie rozmowy w aplikacji** kasuje ją tylko w przeglądarce. Kopia w bazie zostaje.
- **Kasowanie z bazy:** `./clean-logs.sh` usuwa wpisy pasujące do wzorca, a wcześniej zapisuje kopię całej tabeli w `logs/` (jeśli treść ma zniknąć, usuń też ten plik). Wszystko naraz usuwa `docker compose exec postgres psql -U aichat -d aichat -c "TRUNCATE conversation_logs;"`.
- **Cloudflare Tunnel:** jeśli wystawiasz aplikację przez tunel, ruch przechodzi przez sieć Cloudflare.
- **Udostępniasz czat innym?** Powiedz im, że rozmowy są zapisywane. Aplikacja sama o tym nie informuje.

## Technologie

| Warstwa | Technologia |
|---|---|
| Frontend | React 19, Vite, Tailwind CSS 4, Framer Motion |
| Backend | Node.js, Express, TypeScript |
| Modele | Ollama |
| Baza danych | PostgreSQL |
| Logowanie | JWT |
| Uruchamianie | Docker Compose, nginx, Cloudflare Tunnel |

## Dla deweloperów

```bash
cd backend && npm ci && npm test
cd ../frontend && npm ci && npm test
```

`npm run dev` w `frontend/` uruchamia interfejs i przekazuje `/api` do backendu pod `localhost:3001`. Obie części są budowane i testowane
przy każdym pull requeście.

- `backend/`: API, logowanie, połączenie z Ollamą i zapis w Postgresie.
- `frontend/`: czat, panel admina i strona statusu. Teksty są w `src/lib/messages.ts`, a serwer ma swoje w `backend/src/i18n.ts`.
- `maintenance/`: strona pokazywana w czasie aktualizacji.
- `redirect/`: strona dla starego serwera, która kieruje odwiedzających na nowy adres.

Konfigurację, wdrożenie i tuning wydajności opisuje [DEVELOPMENT.md](DEVELOPMENT.md).

## Status projektu

Aktywny: kopia autora działa pod adresem [bezfiltra.beer](https://bezfiltra.beer) i wymaga hasła. Znane ograniczenia: wszyscy mają
wspólne hasło, a zapisu rozmów nie da się wyłączyć.

## Licencja

MIT, zobacz [LICENSE](LICENSE).

Crafted by **NullPointer Studio** · *null safe, fully unchained*
