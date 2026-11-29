@echo off
title Push to GitHub branch "ashutoshupdates"
cd /d "%~dp0"
where git >nul 2>nul || (echo Git is not installed. Install it from https://git-scm.com and run this again. & pause & exit /b 1)
if not exist ".git" (
  echo This folder is not a clone of your GitHub repository.
  echo Clone it first, copy this update over it, then run this file again. See GITHUB_PUSH.md.
  pause & exit /b 1
)
echo Creating / switching to branch "ashutoshupdates" with your current files...
git fetch origin
git checkout -B ashutoshupdates || (pause & exit /b 1)
git add -A
git commit -m "Final update: Jamakkol exaltation fix, D9 North Indian, prediction age windows, Nadi tab, fixed stars, save chart fix"
git push -u origin ashutoshupdates || (echo Push failed - check that you are signed in to GitHub ^(VS Code or Git Credential Manager^). & pause & exit /b 1)
echo.
echo Done. Open your repository on GitHub - the "ashutoshupdates" branch is there; use "Compare ^& pull request" to merge it into main when ready.
pause
