@echo off
title Jyotishi - update
cd /d "%~dp0"
echo Pulling the latest code from GitHub (if this folder is a git clone) and rebuilding...
where git >nul 2>nul && if exist ".git" git pull
call npm install --no-audit --no-fund
call npm run build
echo Updated. Start with start-windows.bat
pause
