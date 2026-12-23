@echo off
setlocal
title Stick the Landing TYCOON
cd /d "%~dp0"
echo.
echo   STICK THE LANDING  (tycoon version)
echo.
if not exist "server.mjs" goto notextracted
if not exist "package-lock.json" goto notextracted

rem 1. Use Node if this computer has it. Otherwise fetch a private copy: nothing is installed.
node -e "process.exit(Number(process.versions.node.split('.')[0]) >= 20 ? 0 : 1)" >nul 2>&1
if not errorlevel 1 goto engine
set "VER=v22.24.0"
set "ARCH=x64"
set "SUM=4263b6f719b291ceec663d4416100e745429f3981e76eb97d362409e635e3366"
if /i "%PROCESSOR_ARCHITECTURE%"=="ARM64" set "ARCH=arm64"
if /i "%PROCESSOR_ARCHITECTURE%"=="ARM64" set "SUM=05f458a6f16a9f035b1ee8e007416892b081fc3e3ce89f8f60feba99a8efae61"
set "HOLD=%LOCALAPPDATA%\StickTheLanding"
set "NODEDIR=%HOLD%\node-%VER%-win-%ARCH%"
if exist "%NODEDIR%\ready.txt" goto havenode
echo   First start: getting what the game needs. This takes a minute or two.
echo   You need the internet this once. After that it works offline.
echo.
if not exist "%HOLD%" mkdir "%HOLD%"
curl.exe -fL --retry 3 --progress-bar -o "%HOLD%\node.zip" "https://nodejs.org/dist/%VER%/node-%VER%-win-%ARCH%.zip"
if errorlevel 1 goto nonet
certutil -hashfile "%HOLD%\node.zip" SHA256 | findstr /i "%SUM%" >nul
if errorlevel 1 goto nonet
"%SystemRoot%\System32\tar.exe" -xf "%HOLD%\node.zip" -C "%HOLD%"
if errorlevel 1 goto nonet
del "%HOLD%\node.zip" >nul 2>&1
echo ok> "%NODEDIR%\ready.txt"
:havenode
set "PATH=%NODEDIR%;%PATH%"

rem 2. The 3D engine, once.
:engine
if exist "node_modules\three\build\three.module.js" goto play
echo   Getting the 3D engine...
call npm ci --ignore-scripts --no-audit --no-fund --loglevel=error
if errorlevel 1 goto nonet

:play
echo   Opening the game in your browser.
echo   Keep this window open while you play. Close it to stop.
echo.
set "PORT=8151"
node server.mjs --open
if errorlevel 1 goto failed
exit /b 0

:notextracted
echo   This is still inside the ZIP file.
echo   Right-click the ZIP, choose "Extract All", then open START_GAME in the new folder.
goto failed
:nonet
echo.
echo   The download did not finish. Check the internet and open START_GAME again.
:failed
echo.
pause
exit /b 1
