# EvidenRoute - Local Demo Launcher (Windows PowerShell)
# Starts the FastAPI backend and Vite frontend in separate PowerShell windows.

$RepoRoot = $PSScriptRoot
$FrontendDir = Join-Path $RepoRoot "frontend"

Write-Host "Starting EvidenRoute demo services..." -ForegroundColor Cyan

# Start FastAPI backend (port 8000)
Start-Process powershell -ArgumentList @(
    "-NoExit",
    "-Command",
    "Set-Location '$RepoRoot'; python -m uvicorn backend.app.main:app --reload --port 8000"
)

# Start Vite frontend (port 5173)
Start-Process powershell -ArgumentList @(
    "-NoExit",
    "-Command",
    "Set-Location '$FrontendDir'; npm run dev"
)

Write-Host ""
Write-Host "EvidenRoute is starting in separate windows:" -ForegroundColor Green
Write-Host "  Frontend (Chat UI):  http://localhost:5173"
Write-Host "  Backend API Docs:    http://127.0.0.1:8000/docs"
Write-Host ""
