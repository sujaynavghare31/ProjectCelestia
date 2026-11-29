@echo off
rem Opens the portal in its own app window (Microsoft Edge app mode), or the default browser.
timeout /t 6 >nul
set "EDGE=%ProgramFiles(x86)%\Microsoft\Edge\Application\msedge.exe"
if not exist "%EDGE%" set "EDGE=%ProgramFiles%\Microsoft\Edge\Application\msedge.exe"
if exist "%EDGE%" (
  start "" "%EDGE%" --app=http://localhost:3000 --window-size=1440,920
) else (
  start "" http://localhost:3000
)
