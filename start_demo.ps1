# Starts the full MedFusion demo in one command: frees the ports it needs, launches
# the backend (uvicorn on :8000) and frontend (vite on :5173) each in their own
# PowerShell window, waits for the backend to actually be healthy before starting the
# frontend, and only opens the browser once everything is confirmed up.
#
# Usage:
#   .\start_demo.ps1
#
# See DEMO_RUNBOOK.md for the equivalent commands run by hand, and for what to do if a
# port is still busy afterwards.

$ErrorActionPreference = 'Stop'

$repoRoot = Split-Path -Parent $MyInvocation.MyCommand.Path
# Escape for embedding in a single-quoted PowerShell literal (doubles any embedded ').
$repoRootLiteral = $repoRoot -replace "'", "''"

function Free-Port {
    param([int]$Port)
    $conns = Get-NetTCPConnection -LocalPort $Port -State Listen -ErrorAction SilentlyContinue
    if ($conns) {
        foreach ($c in $conns) {
            Write-Host "Port $Port is in use by PID $($c.OwningProcess) - stopping it."
            Stop-Process -Id $c.OwningProcess -Force -ErrorAction SilentlyContinue
        }
        Start-Sleep -Milliseconds 500
    }
}

Write-Host "Freeing ports 8000, 5173, 5174, 5175 ..."
foreach ($p in 8000, 5173, 5174, 5175) { Free-Port -Port $p }

# --- Backend --------------------------------------------------------------
$backendCmd = @"
Set-Location -LiteralPath '$repoRootLiteral\backend'
Set-ExecutionPolicy -Scope Process Bypass -Force
. .\.venv\Scripts\Activate.ps1
python -m uvicorn app.main:app --host 127.0.0.1 --port 8000
"@

Write-Host "Starting backend (new window) ..."
Start-Process powershell -ArgumentList "-NoExit", "-Command", $backendCmd | Out-Null

Write-Host "Waiting for http://127.0.0.1:8000/health ..."
$backendReady = $false
for ($i = 0; $i -lt 40; $i++) {
    try {
        $resp = Invoke-WebRequest -Uri 'http://127.0.0.1:8000/health' -UseBasicParsing -TimeoutSec 2
        if ($resp.StatusCode -eq 200) { $backendReady = $true; break }
    } catch {
        # not up yet - keep polling
    }
    Start-Sleep -Seconds 1
}

if (-not $backendReady) {
    Write-Host ""
    Write-Host "ERROR: backend did not become healthy at http://127.0.0.1:8000/health within 40s." -ForegroundColor Red
    Write-Host "Check the backend PowerShell window for the actual error (e.g. a missing venv, a port still in use, or a startup exception)." -ForegroundColor Red
    exit 1
}

Write-Host "Backend is healthy."

# --- Frontend ---------------------------------------------------------------
$frontendCmd = @"
Set-Location -LiteralPath '$repoRootLiteral'
npm run dev -- --port 5173 --strictPort
"@

Write-Host "Starting frontend (new window) ..."
Start-Process powershell -ArgumentList "-NoExit", "-Command", $frontendCmd | Out-Null

Write-Host "Waiting for http://localhost:5173 ..."
$frontendReady = $false
for ($i = 0; $i -lt 40; $i++) {
    try {
        $resp = Invoke-WebRequest -Uri 'http://localhost:5173' -UseBasicParsing -TimeoutSec 2
        if ($resp.StatusCode -eq 200) { $frontendReady = $true; break }
    } catch {
        # not up yet - keep polling
    }
    Start-Sleep -Seconds 1
}

if (-not $frontendReady) {
    Write-Host ""
    Write-Host "ERROR: frontend did not respond at http://localhost:5173 within 40s." -ForegroundColor Red
    Write-Host "Check the frontend PowerShell window - port 5173 may still be busy (the --strictPort flag refuses to move to 5174/5175)." -ForegroundColor Red
    exit 1
}

Write-Host "Frontend is up. Opening http://localhost:5173 ..."
Start-Process "http://localhost:5173"
Write-Host "Done. To verify, run: python scripts\preflight.py (from the repo root, with the backend venv active)."
