@echo off
setlocal
cd /d "%~dp0"
title BlockBlaster - start

set "PORT=5173"
set "URL=http://localhost:%PORT%"
set "LOG=%~dp0blockblaster.log"

echo.
echo  ==============================
echo     BlockBlaster - starting
echo  ==============================
echo.

where node >nul 2>nul
if errorlevel 1 (
  echo [ERROR] Node.js was not found on PATH.
  echo         Install Node.js 20.19+ from https://nodejs.org and try again.
  pause
  exit /b 1
)

where npm >nul 2>nul
if errorlevel 1 (
  echo [ERROR] npm was not found on PATH. Reinstall Node.js and try again.
  pause
  exit /b 1
)

netstat -ano | findstr ":%PORT% " | findstr "LISTENING" >nul
if not errorlevel 1 (
  echo [INFO] Something is already listening on port %PORT%.
  echo        Opening %URL% - run stop.bat first if you want a fresh server.
  start "" "%URL%"
  exit /b 0
)

if not exist "node_modules\" (
  echo [SETUP] Installing dependencies - first run only...
  call npm install
  if errorlevel 1 (
    echo [ERROR] npm install failed.
    pause
    exit /b 1
  )
)

echo [START] Launching dev server in a minimized window "BlockBlaster Server"...
echo         Log file: %LOG%
start "BlockBlaster Server" /min cmd /c "npm run dev > "%LOG%" 2>&1"

set /a WAITED=0
:wait_for_server
netstat -ano | findstr ":%PORT% " | findstr "LISTENING" >nul
if not errorlevel 1 goto server_up
set /a WAITED+=1
if %WAITED% geq 60 goto server_failed
ping -n 2 127.0.0.1 >nul
goto wait_for_server

:server_up
echo [READY] BlockBlaster is running at %URL%
echo         To play on your phone, open the "Network" URL shown in the log
echo         while on the same Wi-Fi. Run stop.bat to shut the server down.
start "" "%URL%"
ping -n 4 127.0.0.1 >nul
exit /b 0

:server_failed
echo [ERROR] The server did not start within 60 seconds. Log output:
echo ------------------------------------------------------------
type "%LOG%"
echo ------------------------------------------------------------
pause
exit /b 1
