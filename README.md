<div align="center">

<img src="frontend/public/icons/icon-192.png" width="96" alt="">

# Bez Filtra

**Your own uncensored AI chat, on your own server, with models that run locally.**

🇬🇧 English · [🇵🇱 Polski](README.pl.md)

[![CI](https://github.com/pi0trdotsys/Bez-Filtra-AI/actions/workflows/ci.yml/badge.svg)](https://github.com/pi0trdotsys/Bez-Filtra-AI/actions/workflows/ci.yml)
[![License](https://img.shields.io/github/license/pi0trdotsys/Bez-Filtra-AI)](LICENSE)

[**Live site**](https://bezfiltra.beer) · [Technical guide (in Polish)](DEVELOPMENT.md) · [Report a problem](https://github.com/pi0trdotsys/Bez-Filtra-AI/issues)

</div>

Bez Filtra ("No Filter" in Polish) is a chat for language models that run on your own server through [Ollama](https://ollama.com).
Think of a private ChatGPT with no refusals, no taboo topics, no account at an outside company and no fee for every token.
The server does keep a copy of every conversation, together with the IP address: see [Privacy](#privacy).

The interface is in English and Polish. It follows your browser, and you can switch it at any time. The app also tells the models to answer in
the language you picked.

## Screenshots

| Light theme | Dark theme | Choosing a model |
|:---:|:---:|:---:|
| <img src="docs/screenshots/en/chat.png" width="280" alt="Chat in the light theme: an answer with a table and statistics, the list of conversations on the side"> | <img src="docs/screenshots/en/chat-dark.png" width="280" alt="Chat in the dark theme: an answer with a coloured block of Python code"> | <img src="docs/screenshots/en/model-picker.png" width="280" alt="List of models opened over the chat, each with a short description"> |

| Sign-in on a phone | Status page on a phone |
|:---:|:---:|
| <img src="docs/screenshots/en/login.png" width="180" alt="Sign-in screen with one password field"> | <img src="docs/screenshots/en/status.png" width="180" alt="Status page: the service works, the model is loaded, below them load, memory and processor cores"> |

## Features

- **No refusals**: made for abliterated models (Qwen 3, Dolphin 3, DeepSeek R1), which had their refusal mechanism removed.
- **Everything on your server**: the models and the database run on your machine, with no external AI services and no analytics.
- **Any model you pull**: the list shows every model in Ollama, and each conversation remembers its own.
- **Answers you can steer**: they appear word by word, and you can stop them, edit the question, or ask again with a different model.
- **Long conversations**: older messages are summarised for the model instead of being cut off.
- **Search and shortcuts**: Cmd+K or Ctrl+K finds a message and jumps to it, or switches the model and the conversation.
- **Conversations in order**: history in the browser, pinned chats, export to Markdown and a persona (your own instructions) for each chat.
- **Readable answers**: tables, lists and coloured code, with the reasoning of Qwen 3 and DeepSeek R1 folded into a separate block.
- **Live statistics**: tokens, speed, and an estimate of the energy and water used, under every answer.
- **English and Polish**: the whole app, its error messages and the instructions for the model; saved chats and personas stay as you wrote them.
- **At home on a phone**: installs like an app, has a light, dark and automatic theme, and tells you when an answer is ready.

## Getting started

### Requirements

- Docker with Docker Compose.
- 8 GB of RAM for a 7B or 8B model, 16 GB if other services run on the same machine.
- Optional: an NVIDIA card with at least 4 GB of memory. It makes answers much faster.

### Install

**1. Get the code and create the settings file:**

```bash
git clone https://github.com/pi0trdotsys/Bez-Filtra-AI.git
cd Bez-Filtra-AI
cp .env.example .env
nano .env
```

**2. Fill in `.env`:**

| Variable | What to put there |
|---|---|
| `JWT_SECRET` | a long random text that signs sessions, for example from `openssl rand -base64 32` |
| `ACCESS_PASSWORD` | the password to the chat; without it nobody can sign in |
| `FRONTEND_URL` | the address people will open, for example `https://ai.example.com` |
| `POSTGRES_PASSWORD` | a second random text |
| `ADMIN_PIN` | the PIN to the admin panel; empty means that the panel is off |
| `DEFAULT_MODEL` | not in the example file, so add it yourself: `huihui_ai/qwen3-abliterated:8b` |

**3. Choose where Ollama runs:** in Docker with an NVIDIA card, or directly on the server. See [GPU](#gpu).

**4. Start everything:**

```bash
./redeploy.sh
```

The script downloads the latest code, builds the images, shows a maintenance page while it works and starts the containers. The chat
is then at `http://localhost:5173`.

**5. Pull a model:**

```bash
# Ollama in Docker
docker exec -it ollama ollama pull huihui_ai/qwen3-abliterated:8b

# Ollama directly on the server
OLLAMA_HOST=172.17.0.1:11434 ollama pull huihui_ai/qwen3-abliterated:8b
```

### GPU

**With an NVIDIA card**, install the [NVIDIA Container Toolkit](https://docs.nvidia.com/datacenter/cloud-native/container-toolkit/install-guide.html)
and add one line to `.env`:

```env
COMPOSE_PROFILES=gpu
```

It turns on the `ollama` container. Without this line the container is not even created, so a server without a card never stops on a
missing driver.

**Without a card**, install Ollama directly on the server and point the backend at it in `docker-compose.override.yml`:

```yaml
services:
  backend:
    environment:
      - OLLAMA_URL=http://172.17.0.1:11434
```

`172.17.0.1` is the default address of the Docker bridge: the server as the containers see it. Ollama has to listen there too, not only
on loopback, so set `OLLAMA_HOST=172.17.0.1:11434` for its service or for `ollama serve`. Settings that speed up a server without a card
are in [DEVELOPMENT.md](DEVELOPMENT.md) (in Polish).

### Public address

The chat can have a public address even when the server has no public IP. Cloudflare Tunnel does that:

<details>
<summary>Commands for Cloudflare Tunnel</summary>

```bash
cloudflared tunnel login
cloudflared tunnel create bezfiltra
cloudflared tunnel route dns bezfiltra your-domain.com

cat > ~/.cloudflared/config.yml << EOF
tunnel: <TUNNEL_ID>
credentials-file: /home/$USER/.cloudflared/<TUNNEL_ID>.json
ingress:
  - hostname: your-domain.com
    service: http://localhost:5173
  - service: http_status:404
EOF

sudo cloudflared --config ~/.cloudflared/config.yml service install
sudo systemctl enable --now cloudflared
```

</details>

### Update

Run the same script again: `./redeploy.sh`. It sets the code to the latest version from GitHub and rebuilds the containers. Do not edit
files from the repository on the server: the script moves such edits to `git stash`, together with files you added, such as
`docker-compose.override.yml`. Your `.env` stays where it is.

## Models

| Model | Size | Good for |
|---|---|---|
| `huihui_ai/qwen3-abliterated:8b` | 5 GB | **recommended**: the best balance of quality and speed without a graphics card |
| `huihui_ai/qwen3-abliterated:4b` | 2.5 GB | quick answers, or a backup when the 8B version does not load |
| `huihui_ai/qwen3-abliterated:14b` | 9 GB | harder questions, but slower |
| `huihui_ai/qwen2.5-abliterate:7b` | about 5 GB | complex questions, analysis and writing; there are also 3B and 14B versions |
| `huihui_ai/dolphin3-abliterated:8b` | 5 GB | quick, casual everyday answers |
| `huihui_ai/deepseek-r1-abliterated:8b` | | logic and maths: it thinks step by step first |
| `SpeakLeash/bielik-4.5b-v3.0-instruct:Q8_0` | | Polish; the only model here that is not abliterated |

- **Adding a model:** `ollama pull <model>` is enough. The list in the app shows everything that Ollama has.
- **Default model:** `DEFAULT_MODEL` in `.env`. Without it `docker-compose.yml` picks `huihui_ai/qwen2.5-abliterate:7b`.
- **Backup model:** `FALLBACK_MODEL` takes over when the chosen model does not load. Set it for the backend in
  `docker-compose.override.yml`, because `docker-compose.yml` does not pass it on from `.env`.
- **Speed:** very roughly 8 to 15 tokens per second for a 5 GB model. It depends on the hardware.

<details>
<summary>Optional: Dolphin 3 with its own Polish instructions</summary>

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

## Ports and sign-in

| Service | Port | Who can reach it |
|---|---|---|
| Frontend | 5173 | your local network, and everyone when you use a tunnel |
| Backend | 3001 | your local network too, because the port is published on the server |
| Ollama | 11434 | only the containers and the server |
| Postgres | 5432 | only the containers |

There is one shared password and no user accounts. You stay signed in for 30 days, and every visit starts that time again. After a longer
break the app shows the sign-in screen and says that the session has expired. The status page at `/status/` needs no password: it shows
the model, uptime, load, memory and processor cores.

## Logs

Conversations and their statistics go into the `conversation_logs` table in Postgres, which makes them easy to filter and count:

```bash
# Last 20 conversations
docker compose exec postgres psql -U aichat -d aichat \
  -c "SELECT ts, model, left(question,60) AS question, tps FROM conversation_logs ORDER BY ts DESC LIMIT 20;"

# Average speed and total energy for each model
docker compose exec postgres psql -U aichat -d aichat \
  -c "SELECT model, round(avg(tps),1) AS avg_tps, round(sum(energy_kwh)::numeric,4) AS total_kwh FROM conversation_logs GROUP BY model ORDER BY total_kwh DESC;"
```

Coming from an old version that wrote to `logs/conversations.jsonl`? Run `./migrate-logs-to-postgres.sh` once to bring that history over.

## Privacy

The models and the database run on the server where you install the app. It uses no third-party APIs, no analytics and no ads.
**The server does record every conversation**, though, and there is no setting that turns this off:

| What is stored | Where | For how long |
|---|---|---|
| the full question and answer (also an interrupted one), IP address, time, model, statistics | the `conversation_logs` table in Postgres | until you delete it by hand |
| the IP address of every request and the first 80 characters of the question | the log of the `ai-backend` container | depends on your Docker log settings |
| the conversation history you see in the app | browser storage (`localStorage`) | until you delete the conversation in the app |

- **Who can read it:** anyone with access to the server, and anyone who knows both the chat password and `ADMIN_PIN` (the admin panel in the app). Without `ADMIN_PIN` the panel is off, but the recording still happens.
- **Deleting a conversation in the app** removes it from the browser only. The copy in the database stays.
- **Deleting from the database:** `./clean-logs.sh` removes entries that match a pattern, but first saves a copy of the whole table in `logs/` (delete that file too if the content has to go). `docker compose exec postgres psql -U aichat -d aichat -c "TRUNCATE conversation_logs;"` removes everything.
- **Cloudflare Tunnel:** if you publish the app through a tunnel, the traffic passes through Cloudflare's network.
- **Sharing the chat with other people?** Tell them that conversations are recorded. The app itself does not say so.

## Tech stack

| Layer | Technology |
|---|---|
| Frontend | React 19, Vite, Tailwind CSS 4, Framer Motion |
| Backend | Node.js, Express, TypeScript |
| Models | Ollama |
| Database | PostgreSQL |
| Sign-in | JWT |
| Hosting | Docker Compose, nginx, Cloudflare Tunnel |

## Development

```bash
cd backend && npm ci && npm test
cd ../frontend && npm ci && npm test
```

`npm run dev` in `frontend/` starts the interface and passes `/api` on to the backend at `localhost:3001`. Both parts are built and tested
on every pull request.

- `backend/`: the API, sign-in, the connection to Ollama and the log in Postgres.
- `frontend/`: the chat, the admin panel and the status page. The texts are in `src/lib/messages.ts`; the server has its own in `backend/src/i18n.ts`.
- `maintenance/`: the page shown during an update.
- `redirect/`: a page for the old server that sends visitors to the new address.

Configuration, deployment and performance tuning are described in [DEVELOPMENT.md](DEVELOPMENT.md) (in Polish).

## Project status

Active: the author's own copy runs at [bezfiltra.beer](https://bezfiltra.beer) and needs a password. Known limits: everyone shares
one password, and recording conversations cannot be switched off.

## License

MIT, see [LICENSE](LICENSE).

Crafted by **NullPointer Studio** · *null safe, fully unchained*
