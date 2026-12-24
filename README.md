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

**Bez Filtra** to samodzielnie hostowany interfejs do modeli językowych (LLM) uruchamianych lokalnie przez [Ollama](https://ollama.com). Działa na własnym serwerze, nie wysyła żadnych danych do zewnętrznych serwisów i nie nakłada żadnych ograniczeń na tematy rozmów.

Pomyśl o tym jak o prywatnym ChatGPT - ale bez cenzury, bez logowania do zewnętrznych serwisów i bez opłat za tokeny.

---

## Funkcje

- **Bez cenzury** - abliterowane modele (Qwen3, Dolphin, DeepSeek, Bielik...) bez odmów i moralizowania
- **W pełni lokalnie** - zero chmury, zero śledzenia, Twoje dane zostają u Ciebie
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

Domyślnie serwis używa **`huihui_ai/qwen3-abliterated:8b`** (Q4_K_M, 5 GB) - najlepszy balans jakości do szybkości na CPU. Jako awaryjny mniejszy model ustawiony jest `huihui_ai/qwen3-abliterated:4b` (2.5 GB).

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
