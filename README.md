<div align="center">

# Bez Filtra (Bez-Filtra-AI)

**Private uncensored AI assistant - local LLM via Ollama on your GPU · Prywatny asystent AI bez cenzury - lokalny LLM przez Ollama na GPU**

W pełni prywatny, lokalny asystent AI bez żadnej cenzury.

Żadnych filtrów. Żadnych tematów tabu. Żadnych danych w chmurze.

[![Live](https://img.shields.io/badge/LIVE-bezfiltra.beer-D9401E?style=for-the-badge&logo=cloudflare&logoColor=white)](https://bezfiltra.beer)
[![License](https://img.shields.io/github/license/pi0trdotsys/Bez-Filtra-AI?style=for-the-badge)](LICENSE)

🇵🇱 Polski (ten plik) · 🇬🇧 [English](README.en.md)

</div>

---

## Zrzuty ekranu

<div align="center">
<table>
<tr>
<td align="center"><img src="docs/screenshot-chat.png" width="390" alt="Rozmowa w jasnym motywie: odpowiedź z tabelą i statystykami, z boku lista rozmów"/><br/><sub>Rozmowa (jasny motyw)</sub></td>
<td align="center"><img src="docs/screenshot-chat-dark.png" width="390" alt="Rozmowa w ciemnym motywie: odpowiedź z blokiem kodu w Pythonie"/><br/><sub>Rozmowa (ciemny motyw)</sub></td>
</tr>
</table>
<table>
<tr>
<td align="center"><img src="docs/screenshot-login.png" width="160" alt="Ekran logowania z polem na hasło"/><br/><sub>Logowanie (telefon)</sub></td>
<td align="center"><img src="docs/screenshot-model-picker.png" width="420" alt="Rozwinięta lista modeli z krótkimi opisami"/><br/><sub>Wybór modelu</sub></td>
<td align="center"><img src="docs/screenshot-status.png" width="160" alt="Strona statusu: usługa działa, model załadowany, obciążenie i pamięć"/><br/><sub>Strona statusu (PWA)</sub></td>
</tr>
</table>
</div>

---

## Co to jest?

**Bez Filtra** to samodzielnie hostowany interfejs do modeli językowych (LLM) uruchamianych lokalnie przez [Ollama](https://ollama.com). Działa na własnym serwerze, nie wysyła żadnych danych do zewnętrznych serwisów i nie nakłada żadnych ograniczeń na tematy rozmów. Rozmowy zapisuje jednak na tym serwerze, razem z adresem IP - szczegóły w sekcji [Prywatność](#prywatność).

Pomyśl o tym jak o prywatnym ChatGPT - ale bez cenzury, bez logowania do zewnętrznych serwisów i bez opłat za tokeny.

---

## Funkcje

- **Bez cenzury** - abliterowane modele (Qwen3, Dolphin, DeepSeek, Bielik...) bez odmów i moralizowania
- **W pełni lokalnie** - model i baza działają na Twoim serwerze, bez zewnętrznych API i bez analityki (co serwer zapisuje: [Prywatność](#prywatność))
- **Dowolne modele** - picker pokazuje każdy model pobrany w Ollamie
- **Model per rozmowa** - każda konwersacja pamięta swój model
- **Jasny / ciemny / auto motyw** - przełącznik z zapamiętywaniem wyboru
- **Widok „rozumowania"** - zwijane bloki myślenia (Qwen3 / DeepSeek)
- **Auto-streszczanie** - długie rozmowy nie gubią kontekstu
- **Wyszukiwanie** - pełnotekstowe z przeskokiem do wiadomości (Cmd+K)
- **Przypinanie i eksport** - pin rozmów, eksport do Markdown
- **Regeneracja innym modelem** - porównuj odpowiedzi jednym kliknięciem
- **Live stats** - tokeny, tok/s, energia i woda w czasie rzeczywistym
- **PWA** - instalowalna aplikacja + osobna strona statusu
- **Markdown** - tabele, kod, listy renderowane natywnie

---

## Prywatność

Modele i baza działają na serwerze, na którym uruchomisz aplikację. Nie ma w niej zewnętrznych API, analityki ani reklam. **Serwer zapisuje jednak każdą rozmowę** i nie ma ustawienia, które to wyłącza:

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

---

## Technologie

| Warstwa | Technologia |
|---------|-------------|
| **Frontend** | React 19 + Vite + Tailwind CSS v4 + Framer Motion |
| **Backend** | Node.js + Express + TypeScript |
| **AI** | Ollama (lokalne LLM) |
| **Infra** | Docker Compose + Cloudflare Tunnel + nginx |
| **Auth** | JWT |

---

## Jak zacząć

Wymagania: Docker + Docker Compose (GPU NVIDIA opcjonalnie). Pełny opis krok po kroku (konfiguracja `.env`, GPU, modele, Cloudflare Tunnel) znajdziesz w [README.en.md](README.en.md#getting-started), a szczegóły techniczne w [DEVELOPMENT.md](DEVELOPMENT.md).

```bash
git clone https://github.com/pi0trdotsys/Bez-Filtra-AI.git
cd Bez-Filtra-AI
cp .env.example .env     # uzupełnij wartości
./redeploy.sh
```

---

## Modele

Polecany model to **`huihui_ai/qwen3-abliterated:8b`** (Q4_K_M, 5 GB) - najlepszy balans jakości do szybkości na CPU. Ustaw go w `.env` jako `DEFAULT_MODEL`; bez tej zmiennej `docker-compose.yml` wybiera `huihui_ai/qwen2.5-abliterate:7b`. Mniejszy model awaryjny, np. `huihui_ai/qwen3-abliterated:4b` (2.5 GB), włącza zmienna `FALLBACK_MODEL`, którą trzeba przekazać backendowi w `docker-compose.override.yml`.

Picker w aplikacji pokazuje **każdy model faktycznie pobrany w Ollamie** - wystarczy `ollama pull <model>` i pojawia się w UI automatycznie, bez zmian w kodzie.

Sprawdzone modele abliterowane: Qwen3 (4B/8B/14B), Dolphin 3, DeepSeek R1, Qwen 2.5 - oraz polski Bielik (nie abliterowany).

---

## Dla deweloperów

Pełna dokumentacja techniczna - konfiguracja, wdrożenie, tuning wydajności, logi i utrzymanie - znajduje się w [**DEVELOPMENT.md**](DEVELOPMENT.md).

---

## Status projektu

Aktywny (Active)

---

## Licencja

MIT - zobacz [LICENSE](LICENSE).

---

<div align="center">

crafted by **NullPointer Studio** · *null safe, fully unchained*

</div>
