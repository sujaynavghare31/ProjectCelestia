# Push this version to a GitHub branch

**Repository:** https://github.com/sujaynavghare31/ProjectCelestia
Use the **GitHub zip** (`ProjectCelestia-Update15-github.zip`). It has no `.bat` files.

> The project files (app, components, lib, package.json …) must sit directly in your clone, never in a sub-folder.

## First time on this computer
```bat
git clone https://github.com/sujaynavghare31/ProjectCelestia.git C:\JyotishiGit
git config --global user.name "Your Name"
git config --global user.email "you@example.com"
```

## Push Update 15 as a new branch
1. Update the clone and start a branch from the latest `main`:
   ```bat
   cd C:\JyotishiGit
   git checkout main
   git pull origin main
   git checkout -b ashutosh-update15
   ```
2. Unzip the GitHub zip. Open its `ProjectCelestia-main` folder, select everything **inside** it (Ctrl+A), copy and paste **into** `C:\JyotishiGit`, choose **Replace**.
3. Remove the old root page (it is deleted in this update) and the Windows scripts if they are in your clone:
   ```bat
   git rm --ignore-unmatch app/page.tsx push-ashutosh-branch.bat push-ashutoshupdates-branch.bat
   ```
4. Commit and push:
   ```bat
   git add -A
   git status
   git commit -m "Update 15: My Dashboard midpoints and Deha, Vitality, Jamakkol place"
   git push -u origin ashutosh-update15
   ```
   `git status` should list files like `lib/astrology/prediction/hyleg.ts` and `src/lib/nadi/patelEventful.ts`.
5. Open https://github.com/sujaynavghare31/ProjectCelestia/tree/ashutosh-update15, click **Compare & pull request**, review and merge into `main`.

## If the push is refused
- **403 / Permission denied:** the owner must add your account under Settings → Collaborators, or push to your fork.
- **Rejected / stale:** `git pull --rebase origin ashutosh-update15`, then push again.
- **Sign-in window does not appear:** `git credential-manager erase` (or remove the GitHub entry in Windows Credential Manager) and push again.
