# Opens two PowerShell windows: one running the backend (uvicorn on :8000), one running
# the frontend (`npm run dev` on :5173). See DEMO_RUNBOOK.md for the same commands run
# by hand, and for why no .env file is needed.
# Read-only / side-effect-only-via-the-two-new-windows: this script itself never
# modifies any file.

$repoRoot = Split-Path -Parent $MyInvocation.MyCommand.Path

$backendCmd = "cd `"$repoRoot\backend`"; .\.venv\Scripts\Activate.ps1; python -m uvicorn app.main:app --host 127.0.0.1 --port 8000"
$frontendCmd = "cd `"$repoRoot`"; npm run dev"

Start-Process powershell -ArgumentList "-NoExit", "-Command", $backendCmd
Start-Process powershell -ArgumentList "-NoExit", "-Command", $frontendCmd

Write-Host "Backend starting in a new window (http://127.0.0.1:8000) ..."
Write-Host "Frontend starting in a new window (http://127.0.0.1:5173) ..."
Write-Host "Once both windows show they're ready, open http://localhost:5173 in your browser."
Write-Host "To verify everything is wired up correctly, run scripts/preflight.py (see DEMO_RUNBOOK.md)."
