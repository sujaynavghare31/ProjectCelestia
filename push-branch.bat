@echo off
setlocal EnableDelayedExpansion
title Push this folder to a GitHub branch
cd /d "%~dp0"

rem ---- Safety checks: run only inside the project's own git clone ----
where git >nul 2>nul || (echo Git is not installed. Install it from https://git-scm.com and run this again. & pause & exit /b 1)
if not exist "package.json" (echo This file must be inside the project folder ^(next to package.json^). & pause & exit /b 1)
if not exist ".git" (
  echo This folder is not a git clone of the repository.
  echo Clone it first:  git clone https://github.com/sujaynavghare31/ProjectCelestia.git C:\JyotishiGit
  echo then copy this release INTO that folder and run this file from there.
  pause & exit /b 1
)
for /d %%D in (*) do if exist "%%D\.git" (
  echo STOP: the subfolder "%%D" contains its own .git folder ^(a second repository^).
  echo Pushing now would upload only a link instead of the code. Move or delete "%%D" first.
  pause & exit /b 1
)

set "BRANCH=ashutoshupdates"
set /p "BRANCH=Branch name [ashutoshupdates]: "
if "%BRANCH%"=="" set "BRANCH=ashutoshupdates"

git fetch origin
git checkout -B %BRANCH% || (pause & exit /b 1)
git add -A
echo.
echo Files that will be committed (first 40):
powershell -NoProfile -Command "git status --short | Select-Object -First 40"
echo.
set /p "OK=Do these look like project files (app\, components\, lib\ ...)? [Y/n] "
if /i "%OK%"=="n" (echo Cancelled. Nothing was pushed. & pause & exit /b 1)
git commit -m "Update 12: SEO pages, Help and tutorials, sitemap, robots, structured data, Jyotishi branding"
rem --force-with-lease replaces a broken earlier push of the same branch, but never someone else's newer work.
git push --force-with-lease -u origin %BRANCH% || (echo Push failed - sign in to GitHub ^(browser window^) and make sure you are a collaborator. & pause & exit /b 1)
echo.
echo Done. Check https://github.com/sujaynavghare31/ProjectCelestia/tree/%BRANCH%
echo At the top level you should see app, components, lib, public, package.json, README.md.
pause
