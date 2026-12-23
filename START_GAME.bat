@echo off
setlocal
title Stick the Landing
cd /d "%~dp0"
if not exist "server.mjs" (
  echo Extract the entire ZIP before starting the game.
  goto failed
)
node -e "process.exit(Number(process.versions.node.split('.')[0]) >= 20 ? 0 : 1)" >nul 2>&1
if errorlevel 1 (
  echo Install Node.js LTS from https://nodejs.org/ and run this file again.
  goto failed
)
if not exist "node_modules\three\build\three.module.js" (
  echo First start: downloading the game engine. Internet is required once.
  call npm ci --ignore-scripts --no-audit --no-fund
  if errorlevel 1 goto failed
)
echo Keep this window open while playing. Press Ctrl+C to stop.
set "PORT=8150"
node server.mjs --open
if errorlevel 1 goto failed
exit /b 0
:failed
pause
exit /b 1
