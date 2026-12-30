# MedFusion Demo Runbook (Windows PowerShell)

Run every command from the repo root (`D:\Aayush_Work\minor project\Minor-Project`) unless a step says
to `cd` first. No `.env` file is needed - the frontend's default API URL already matches the backend's
default port (see "Why no .env is needed" below).

## 1. Start the backend

```powershell
cd "backend"
.\.venv\Scripts\Activate.ps1
python -m uvicorn app.main:app --host 127.0.0.1 --port 8000
```

Leave this window open. Wait for `Application startup complete.` before moving on.

## 2. Start the frontend

In a **second** PowerShell window, back at the repo root:

```powershell
npm run dev
```

Wait for the `Local:` URL line, then open:

```
http://localhost:5173
```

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

Expected: `"status": "ok"`, 8 entries under `models` with **6** of them `"state": "loaded"`
(`tb-efficientnet_b0`, `malaria-resnet18`, `diabetes_lab`, `diabetes_clinical`, `diabetes_combined`,
`hypertension_clinical`) and 2 `"state": "missing"` (`leukemia`, `ecg` - expected, no trained model),
and `"llmEnabled": false`.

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

## 6. One-shot startup

`start_demo.ps1` (repo root) opens both windows above for you:

```powershell
.\start_demo.ps1
```

## Troubleshooting

- **Port 8000 already in use**: find and stop the old process (`netstat -ano | findstr :8000`, then
  `taskkill /PID <pid> /F`), or pass a different `--port` to uvicorn AND set `VITE_API_URL` to match in a
  frontend `.env` file.
- **`/health` shows fewer than 6 loaded models**: the `backend/artifacts/` files are missing or
  corrupted - re-check they're present (see "model file tracking" note below) before the demo.
- **CORS error in the browser console**: you started the frontend on a port other than 5173, or the
  backend's `CORS_ORIGINS` env var was overridden - see the table above.
