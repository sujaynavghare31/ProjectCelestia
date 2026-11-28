@echo off
title Jyotishi (Local) - keep this window open
cd /d "%~dp0"
if not exist ".next\BUILD_ID" (
  echo The portal is not built yet. Running the installer first...
  call "%~dp0install-windows.bat"
  exit /b
)
echo Starting Jyotishi on http://localhost:3000  (close this window to stop it)
start "" /min cmd /c "%~dp0scripts\windows\open-app.bat"
call npm run local:start
pause
