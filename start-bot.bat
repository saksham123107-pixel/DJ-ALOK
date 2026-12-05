@echo off
setlocal
cd /d "%~dp0"

if not exist ".env" (
  echo [!] Missing .env - copy .env.example to .env and fill in your token.
  pause
  exit /b 1
)

echo [1/2] Starting Lavalink...
start "Lavalink" /high /D "%~dp0" cmd /k node scripts\run-lavalink.js

echo [2/2] Waiting for Lavalink to boot...
timeout /t 10 /nobreak >nul

echo [bot] Starting Discord bot...
node src\index.js
pause
