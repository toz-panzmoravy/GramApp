@echo off
setlocal enabledelayedexpansion

set ROOT_DIR=%~dp0
set APP_DIR=%ROOT_DIR%GramApp
set PORT=5173

echo GramApp launcher (Windows)
echo.

where node >nul 2>nul
if errorlevel 1 (
  echo Chybi Node.js.
  echo Nainstaluj Node.js (LTS) z: https://nodejs.org/
  exit /b 1
)

where npm >nul 2>nul
if errorlevel 1 (
  echo Chybi npm.
  echo Nainstaluj Node.js (LTS) z: https://nodejs.org/
  exit /b 1
)

for /f "usebackq delims=" %%i in (`node -v`) do set NODE_VER=%%i
for /f "usebackq delims=" %%i in (`npm -v`) do set NPM_VER=%%i
echo Node: %NODE_VER%
echo npm:  %NPM_VER%
echo.

if not exist "%APP_DIR%" (
  echo Nenalezen adresar aplikace: %APP_DIR%
  exit /b 1
)

cd /d "%APP_DIR%"

echo Kontroluji port :%PORT% ...
set PID=
for /f "tokens=5" %%a in ('netstat -ano ^| findstr /R /C:":%PORT% *LISTENING"') do (
  set PID=%%a
)
if not "%PID%"=="" (
  echo Port :%PORT% je obsazen. Ukoncuji proces PID %PID% ...
  taskkill /PID %PID% >nul 2>nul
  taskkill /F /PID %PID% >nul 2>nul
  timeout /t 1 /nobreak >nul
  set PID2=
  for /f "tokens=5" %%a in ('netstat -ano ^| findstr /R /C:":%PORT% *LISTENING"') do (
    set PID2=%%a
  )
  if not "%PID2%"=="" (
    echo Nepodarilo se uvolnit port :%PORT% (PID %PID2%).
    echo Zavri prosim aplikaci, ktera port pouziva, a spust znovu.
    exit /b 1
  )
  echo Port :%PORT% uvolnen.
) else (
  echo Port :%PORT% je volny.
)

echo Kontroluji zavislosti...
if not exist "node_modules\" (
  echo Instaluji (npm install)...
  call npm install
  if errorlevel 1 exit /b 1
) else (
  echo node_modules existuje, preskakuji instalaci.
)

echo.
echo Spoustim aplikaci na http://127.0.0.1:%PORT% ...
echo Pro ukonceni stiskni Ctrl+C
echo.

call npm run dev -- --port %PORT% --strictPort

