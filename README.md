# Here are your Instructions

## Run with Docker (one command)

Requirements: Docker with Compose v2 and Buildx.

```bash
bash .devcontainer/start.sh
```

Then open **http://localhost:3000**.

- The startup script configures BuildKit and the app network with MTU 1400 before building; this avoids TLS download failures on Codespaces networking.
- No `.env` file and no API keys are needed. MongoDB runs as a bundled service (data kept in the `mongo-data` volume).
- `web` (nginx) serves the app on port 3000 and proxies `/api/*` to the `backend` service (FastAPI, port 8001, internal only).
- Optional keys: copy `.env.example` to `.env` and fill in `SARVAM_API_KEY` to turn on the "Listen" (read-aloud) buttons. Without it, Listen shows "voice API key not set" and everything else works.
- Weather and photo diagnosis use clearly labelled **demo** data until real providers are added.
- Check which optional features are on: `curl http://localhost:3000/api/status`
- Stop: `docker compose down` (add `-v` to also delete the database volume).

## GitHub Codespaces

Create a Codespace from the repository. The Dev Container installs Docker Compose
support and automatically builds and starts the web app, backend, and MongoDB.
Open the forwarded **Kisan Bol** port (3000) to use the app. No `.env` file or API
keys are required for the demo setup.
