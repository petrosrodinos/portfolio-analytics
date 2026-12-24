@echo off
rem Double-click to start Portfolio analytics and open it in your browser.
rem Close this window to stop the server.
title Portfolio analytics
cd /d "%~dp0"

where npm >nul 2>nul
if errorlevel 1 (
  echo Node.js is not installed. Get it from https://nodejs.org and try again.
  pause
  exit /b 1
)

if not exist "node_modules\" (
  echo First run: installing dependencies, this takes a minute...
  call npm install
  if errorlevel 1 (
    echo Installing dependencies failed. See the messages above.
    pause
    exit /b 1
  )
)

echo Starting Portfolio analytics. Your browser opens when it is ready.
echo Close this window to stop it.
call npm run dev -- --open
pause
