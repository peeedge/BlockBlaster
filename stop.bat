@echo off
setlocal EnableDelayedExpansion
cd /d "%~dp0"
title BlockBlaster - stop

set "PORT=5173"
set "FOUND=0"
set "KILLED= "

echo.
echo  ==============================
echo     BlockBlaster - stopping
echo  ==============================
echo.

rem The port shows up once for IPv4 and once for IPv6, so skip PIDs already handled.
for /f "tokens=5" %%P in ('netstat -ano ^| findstr ":%PORT% " ^| findstr "LISTENING"') do (
  if not "%%P"=="0" (
    echo !KILLED! | findstr /C:" %%P " >nul
    if errorlevel 1 (
      echo [STOP] Killing process tree for PID %%P on port %PORT%...
      taskkill /PID %%P /T /F >nul 2>&1
      set "KILLED=!KILLED!%%P "
      set "FOUND=1"
    )
  )
)

rem Close the launcher window started by start.bat, if it is still open.
tasklist /FI "WINDOWTITLE eq BlockBlaster Server*" 2>nul | findstr /I "cmd.exe" >nul
if not errorlevel 1 (
  taskkill /FI "WINDOWTITLE eq BlockBlaster Server*" /T /F >nul 2>&1
  set "FOUND=1"
)

if "!FOUND!"=="1" (
  echo [DONE] BlockBlaster server stopped.
) else (
  echo [INFO] No BlockBlaster server was running on port %PORT%.
)

ping -n 3 127.0.0.1 >nul
exit /b 0
