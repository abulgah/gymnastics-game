@echo off
setlocal
title Stick the Landing TYCOON
cd /d "%~dp0"
echo.
echo   STICK THE LANDING  (tycoon version)
echo.
if not exist "server.mjs" goto notextracted
if not exist "vendor\three\build\three.module.js" goto notextracted

rem This file only starts the game that is in this folder. It downloads nothing.
rem It needs Node.js, a free program from nodejs.org. A copy that an earlier version of the game fetched will do.
for /d %%D in ("%LOCALAPPDATA%\StickTheLanding\node-v22*") do if exist "%%D\node.exe" set "PATH=%PATH%;%%D"
node -e "process.exit(Number(process.versions.node.split('.')[0]) >= 20 ? 0 : 1)" >nul 2>&1
if errorlevel 1 goto neednode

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
:neednode
echo   The game needs Node.js, version 20 or newer. It is free.
echo   Get the LTS version from  https://nodejs.org  and install it.
echo   Then open START_GAME again.
:failed
echo.
pause
exit /b 1
