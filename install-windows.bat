@echo off
title Jyotishi - local installer
echo Installing Jyotishi (Project Celestia) on this computer...
echo Prerequisites (Node.js, Python, C++ build tools) are installed automatically if missing.
echo.
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0scripts\windows\install.ps1"
if errorlevel 1 (
  echo.
  echo Installation did not finish. Read the message above, fix it, and run install-windows.bat again.
  pause
  exit /b 1
)
echo.
set /p START=Start the portal now? [Y/n] 
if /i "%START%"=="n" exit /b 0
call "%~dp0start-windows.bat"
