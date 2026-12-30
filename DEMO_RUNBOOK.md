# MedFusion Demo Runbook (Windows PowerShell)

Run every command from the repo root (`D:\Aayush_Work\minor project\Minor-Project`) unless a step says
to `cd` first. No `.env` file is needed - the frontend's default API URL already matches the backend's
default port (see "Why no .env is needed" below).

## 1. Start everything (recommended)

From the repo root:

```powershell
.\start_demo.ps1
```

This frees ports 8000/5173/5174/5175 if anything stale is still holding them, starts the
backend in its own window, waits until `http://127.0.0.1:8000/health` actually responds
before touching the frontend, starts the frontend in a second window with
`--strictPort` (so it never silently moves to 5174), and opens your browser at
`http://localhost:5173` only once both are confirmed up. If the backend doesn't become
healthy within ~40s it prints a clear error and stops - check the backend window it
opened for the real exception.

**Always open `http://localhost:5173`, never `http://127.0.0.1:5173`** - the backend's
CORS is configured for the `localhost` origin specifically, so loading the app via
`127.0.0.1` will show "backend offline" even though the backend is actually up.

**If a port is still busy** (e.g. you see `EADDRINUSE` or the script's own port-free step
didn't catch an elevated/other-user process): find and stop it yourself, then re-run
the script -
```powershell
Get-NetTCPConnection -LocalPort 8000,5173,5174,5175 -State Listen | Select-Object LocalPort, OwningProcess
Stop-Process -Id <OwningProcess> -Force
```

### Manual alternative (two windows by hand)

If you'd rather not use the script:

```powershell
cd "backend"
.\.venv\Scripts\Activate.ps1
python -m uvicorn app.main:app --host 127.0.0.1 --port 8000
```

Leave this window open. Wait for `Application startup complete.`, then in a **second**
PowerShell window, back at the repo root:

```powershell
npm run dev -- --port 5173 --strictPort
```

Wait for the `Local:` URL line, then open `http://localhost:5173` (not `127.0.0.1`).

## 3. Why no `.env` editing is needed

| Setting | Backend default | Frontend default | Match? |
|---|---|---|---|
| Backend port | `8000` (the `--port 8000` above) | `VITE_API_URL` defaults to `http://localhost:8000` (`src/services/inference/realInferenceService.ts`, `.env.example`) | Yes |
| Inference mode | n/a | `VITE_INFERENCE_MODE` defaults to `real` when unset (`src/services/inference/index.ts`) | Yes - real backend is used automatically |
| CORS | `CORS_ORIGINS` defaults to `http://localhost:5173` (`backend/app/config.py`) | Vite dev server defaults to port `5173` | Yes |

As long as you start the backend on port **8000** and the frontend on its default port **5173**, nothing
needs to be configured. If you ever need to override this (e.g. a port is already taken), create
`backend/.env` and/or a frontend `.env` from the matching `.env.example` file and edit the values there -
but for a normal demo you should never need to.

## 4. Verify the backend is healthy

```powershell
Invoke-RestMethod http://127.0.0.1:8000/health | ConvertTo-Json -Depth 6
```

or with curl:

```powershell
curl http://127.0.0.1:8000/health
```

Expected: `"status": "ok"`, 6 entries under `models`, all `"state": "loaded"`
(`tb-efficientnet_b0`, `malaria-resnet18`, `diabetes_lab`, `diabetes_clinical`, `diabetes_combined`,
`hypertension_clinical`), and `"llmEnabled": false`.

## 5. Automated checks

Run the preflight script instead of checking by hand:

```powershell
cd "backend"
.\.venv\Scripts\Activate.ps1
python ..\scripts\preflight.py
```

It never modifies anything - it only reads `/health`, hits the frontend's root page, checks demo files
exist, and runs one real `/analyze` call per demo case. See `scripts/preflight.py` for exactly what it
checks.

## Troubleshooting

- **Port 8000 (or 5173/5174/5175) already in use**: `start_demo.ps1` frees these automatically on every
  run; to do it by hand, `Get-NetTCPConnection -LocalPort 8000 -State Listen` then
  `Stop-Process -Id <OwningProcess> -Force`, or pass a different `--port` to uvicorn AND set `VITE_API_URL`
  to match in a frontend `.env` file.
- **`/health` shows fewer than 6 loaded models**: the `backend/artifacts/` files are missing or
  corrupted - re-check they're present before the demo.
- **Dashboard shows "backend offline" even though the backend window looks fine**: you're almost
  certainly viewing `http://127.0.0.1:5173` instead of `http://localhost:5173` - the backend's CORS only
  allows the `localhost` origin. Reload at `http://localhost:5173`.
- **CORS error in the browser console**: same as above, or the backend's `CORS_ORIGINS` env var was
  overridden - see the table in section 3.
